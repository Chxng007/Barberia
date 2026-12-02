/**
 * Almacenamiento de la agenda (solo servidor).
 * - Producción: Upstash Redis por REST (UPSTASH_REDIS_REST_URL/TOKEN o KV_REST_API_URL/TOKEN de Vercel).
 * - Desarrollo sin esas variables: archivo .data/agenda.json.
 * Reservar es atómico: cada celda de 20 min de la silla se toma con un script Lua (todo o nada),
 * así dos clientes no pueden quedarse con la misma hora.
 * Todo lo de un día (citas, celdas y avisos) se borra solo RETENTION_DAYS días después.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { business, TIME_ZONE } from "@/data/business";
import { addDays, expiresAt, RETENTION_DAYS, type AgendaConfig, type Booking } from "./agenda";
import { dateKey } from "./schedule";

export const DEFAULT_CONFIG: AgendaConfig = {
  timeZone: TIME_ZONE,
  hours: business.hours,
  stepMinutes: 20,
  leadMinutes: 30,
  daysAhead: 14,
  closedDates: [],
};

export interface AgendaStore {
  kind: "redis" | "archivo";
  getConfig(): Promise<AgendaConfig>;
  setConfig(config: AgendaConfig): Promise<void>;
  /** Citas de varios días (incluye canceladas). */
  listDays(dates: string[]): Promise<Record<string, Booking[]>>;
  /** Celdas ocupadas de un día. */
  takenCells(date: string): Promise<Set<string>>;
  /** Guarda la cita si todas sus celdas están libres. */
  create(booking: Booking): Promise<boolean>;
  /** Actualiza una cita; si `release`, libera sus celdas. */
  update(booking: Booking, release: boolean): Promise<void>;
  remove(booking: Booking): Promise<void>;
  get(date: string, id: string): Promise<Booking | null>;
  /** Suscripción Web Push del cliente para avisarle su turno (JSON de PushSubscription). */
  savePush(b: Booking, subscription: string): Promise<void>;
  getPush(date: string, ids: string[]): Promise<Record<string, string>>;
  removePush(date: string, id: string): Promise<void>;
}

export class StoreUnavailableError extends Error {}

const P = "jb";
const cellKey = (date: string, cell: string) => `${P}:celda:${date}:${cell}`;
const dayKey = (date: string) => `${P}:dia:${date}`;
const pushKey = (date: string) => `${P}:avisos:${date}`;
const expiry = (date: string) => expiresAt(date, TIME_ZONE);

// ---------------------------------------------------------------- Redis (Upstash REST)
function redisEnv() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

const RESERVE = `
for i = 1, #KEYS - 1 do
  if redis.call('EXISTS', KEYS[i]) == 1 then return 0 end
end
for i = 1, #KEYS - 1 do
  redis.call('SET', KEYS[i], ARGV[1])
  redis.call('EXPIREAT', KEYS[i], tonumber(ARGV[3]))
end
redis.call('HSET', KEYS[#KEYS], ARGV[1], ARGV[2])
redis.call('EXPIREAT', KEYS[#KEYS], tonumber(ARGV[3]))
return 1`;

function redisStore(env: { url: string; token: string }): AgendaStore {
  async function pipeline(commands: (string | number)[][]): Promise<unknown[]> {
    if (!commands.length) return [];
    const res = await fetch(`${env.url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands.map((c) => c.map(String))),
      cache: "no-store",
    });
    if (!res.ok) throw new StoreUnavailableError(`Redis respondió ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const failed = out.find((r) => r.error);
    if (failed) throw new StoreUnavailableError(failed.error);
    return out.map((r) => r.result);
  }
  const one = async (cmd: (string | number)[]) => (await pipeline([cmd]))[0];

  const parseHash = (flat: unknown): Booking[] => {
    const arr = Array.isArray(flat) ? (flat as string[]) : [];
    const list: Booking[] = [];
    for (let i = 1; i < arr.length; i += 2) {
      try {
        list.push(JSON.parse(arr[i] ?? "") as Booking);
      } catch {
        /* registro dañado: se ignora */
      }
    }
    return list;
  };

  return {
    kind: "redis",
    async getConfig() {
      const raw = (await one(["GET", `${P}:config`])) as string | null;
      return raw ? { ...DEFAULT_CONFIG, ...(JSON.parse(raw) as AgendaConfig) } : DEFAULT_CONFIG;
    },
    async setConfig(config) {
      await one(["SET", `${P}:config`, JSON.stringify(config)]);
    },
    async listDays(dates) {
      const res = await pipeline(dates.map((d) => ["HGETALL", dayKey(d)]));
      return Object.fromEntries(dates.map((d, i) => [d, parseHash(res[i])]));
    },
    async takenCells(date) {
      const list = parseHash(await one(["HGETALL", dayKey(date)]));
      return new Set(list.filter((b) => b.status !== "cancelada").flatMap((b) => b.cells));
    },
    async create(b) {
      const keys = [...b.cells.map((c) => cellKey(b.date, c)), dayKey(b.date)];
      const r = await one(["EVAL", RESERVE, keys.length, ...keys, b.id, JSON.stringify(b), expiry(b.date)]);
      return Number(r) === 1;
    },
    async update(b, release) {
      const cmds: (string | number)[][] = [
        ["HSET", dayKey(b.date), b.id, JSON.stringify(b)],
        ["EXPIREAT", dayKey(b.date), expiry(b.date)],
      ];
      if (release && b.cells.length) cmds.push(["DEL", ...b.cells.map((c) => cellKey(b.date, c))]);
      await pipeline(cmds);
    },
    async remove(b) {
      const cmds: (string | number)[][] = [
        ["HDEL", dayKey(b.date), b.id],
        ["HDEL", pushKey(b.date), b.id],
      ];
      if (b.cells.length) cmds.push(["DEL", ...b.cells.map((c) => cellKey(b.date, c))]);
      await pipeline(cmds);
    },
    async get(date, id) {
      const raw = (await one(["HGET", dayKey(date), id])) as string | null;
      return raw ? (JSON.parse(raw) as Booking) : null;
    },
    async savePush(b, subscription) {
      await pipeline([
        ["HSET", pushKey(b.date), b.id, subscription],
        ["EXPIREAT", pushKey(b.date), expiry(b.date)],
      ]);
    },
    async getPush(date, ids) {
      if (!ids.length) return {};
      const res = (await one(["HMGET", pushKey(date), ...ids])) as (string | null)[];
      return Object.fromEntries(ids.flatMap((id, i) => (res[i] ? [[id, res[i]]] : [])));
    },
    async removePush(date, id) {
      await one(["HDEL", pushKey(date), id]);
    },
  };
}

// ---------------------------------------------------------------- Archivo local (desarrollo)
interface FileData {
  config: AgendaConfig | null;
  days: Record<string, Record<string, Booking>>;
  push?: Record<string, Record<string, string>>;
}

function fileStore(): AgendaStore {
  const file = path.join(process.cwd(), ".data", "agenda.json");
  let queue: Promise<unknown> = Promise.resolve();
  const read = async (): Promise<FileData> => {
    try {
      return JSON.parse(await fs.readFile(file, "utf8")) as FileData;
    } catch {
      return { config: null, days: {} };
    }
  };
  const write = async (data: FileData) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(data, null, 2));
  };
  /** Serializa las escrituras (equivale a la atomicidad del script de Redis). */
  const locked = <T>(fn: (d: FileData) => Promise<T> | T): Promise<T> => {
    const run = queue.then(async () => {
      const data = await read();
      // Igual que en Redis: los días más viejos que RETENTION_DAYS se borran.
      const oldest = addDays(dateKey(new Date(), TIME_ZONE), -RETENTION_DAYS);
      for (const k of Object.keys(data.days)) if (k < oldest) delete data.days[k];
      for (const k of Object.keys(data.push ?? {})) if (k < oldest) delete data.push![k];
      const result = await fn(data);
      await write(data);
      return result;
    });
    queue = run.catch(() => undefined);
    return run;
  };
  const taken = (d: FileData, date: string) =>
    new Set(
      Object.values(d.days[date] ?? {})
        .filter((b) => b.status !== "cancelada")
        .flatMap((b) => b.cells),
    );

  return {
    kind: "archivo",
    async getConfig() {
      const d = await read();
      return d.config ? { ...DEFAULT_CONFIG, ...d.config } : DEFAULT_CONFIG;
    },
    setConfig: (config) =>
      locked((d) => {
        d.config = config;
      }),
    async listDays(dates) {
      const d = await read();
      return Object.fromEntries(dates.map((k) => [k, Object.values(d.days[k] ?? {})]));
    },
    async takenCells(date) {
      return taken(await read(), date);
    },
    create: (b) =>
      locked((d) => {
        const t = taken(d, b.date);
        if (b.cells.some((c) => t.has(c))) return false;
        (d.days[b.date] ??= {})[b.id] = b;
        return true;
      }),
    update: (b) =>
      locked((d) => {
        (d.days[b.date] ??= {})[b.id] = b;
      }),
    remove: (b) =>
      locked((d) => {
        delete d.days[b.date]?.[b.id];
        delete d.push?.[b.date]?.[b.id];
      }),
    async get(date, id) {
      return (await read()).days[date]?.[id] ?? null;
    },
    savePush: (b, subscription) =>
      locked((d) => {
        ((d.push ??= {})[b.date] ??= {})[b.id] = subscription;
      }),
    async getPush(date, ids) {
      const all = (await read()).push?.[date] ?? {};
      return Object.fromEntries(ids.flatMap((id) => (all[id] ? [[id, all[id]]] : [])));
    },
    removePush: (date, id) =>
      locked((d) => {
        delete d.push?.[date]?.[id];
      }),
  };
}

let cached: AgendaStore | null = null;

/** Almacenamiento configurado. En Vercel sin Redis lanza StoreUnavailableError (no hay disco persistente). */
export function getStore(): AgendaStore {
  if (cached) return cached;
  const env = redisEnv();
  if (env) return (cached = redisStore(env));
  if (process.env.VERCEL) throw new StoreUnavailableError("Falta conectar la base de datos (Upstash Redis).");
  return (cached = fileStore());
}
