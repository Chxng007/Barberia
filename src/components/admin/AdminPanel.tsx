"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import clsx from "clsx";
import {
  Ban,
  Bell,
  CalendarDays,
  Check,
  Clock,
  LoaderCircle,
  Phone,
  Plus,
  RefreshCw,
  Settings,
  Trash2,
  UserX,
  X,
} from "lucide-react";
import { business } from "@/data/business";
import { currency, durationLabel, findService, services } from "@/data/services";
import {
  addDays,
  formatDayLong,
  formatDayShort,
  timeLabel,
  timesFor,
  type AgendaConfig,
  type Booking,
  type BookingStatus,
  type TimeOption,
} from "@/lib/agenda";
import { WEEKDAYS_ES, dateKey } from "@/lib/schedule";
import { refreshAgendaConfig, useAgendaConfig } from "@/lib/useAgenda";
import { whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppButton";

const RANGE = 15;
const STATUS_LABEL: Record<BookingStatus, string> = {
  confirmada: "Agendada",
  completada: "Atendida",
  "no-asistio": "No vino",
  cancelada: "Cancelada",
  bloqueo: "Bloqueado",
};

type Citas = Record<string, Booking[]>;

function useApi(adminKey: string) {
  return useCallback(
    async <T,>(url: string, init?: RequestInit): Promise<T> => {
      const r = await fetch(url, {
        ...init,
        cache: "no-store",
        headers: { "Content-Type": "application/json", "x-admin-key": adminKey, ...init?.headers },
      });
      const data = (await r.json().catch(() => ({}))) as T & { error?: string };
      if (!r.ok) throw new Error(data.error ?? `Error ${r.status}`);
      return data;
    },
    [adminKey],
  );
}

export function AdminPanel({ adminKey }: { adminKey: string }) {
  const api = useApi(adminKey);
  const config = useAgendaConfig();
  const [tab, setTab] = useState<"agenda" | "horario">("agenda");
  const [today, setToday] = useState(() => dateKey(new Date(), config.timeZone));
  const [day, setDay] = useState(today);
  const [citas, setCitas] = useState<Citas>({});
  const [storage, setStorage] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const known = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    const t = dateKey(new Date(), config.timeZone);
    try {
      const data = await api<{ citas: Citas; almacenamiento: string }>(
        `/api/admin/citas?desde=${t}&dias=${RANGE}`,
      );
      setToday(t);
      setCitas(data.citas);
      setStorage(data.almacenamiento);
      setError(null);
      // Citas nuevas desde la última carga: se resaltan y se avisa.
      const ids = new Set(
        Object.values(data.citas)
          .flat()
          .map((b) => b.id),
      );
      if (known.current) {
        const nuevas = Object.values(data.citas)
          .flat()
          .filter((b) => !known.current!.has(b.id) && b.source === "web");
        if (nuevas.length) {
          setFresh((f) => new Set([...f, ...nuevas.map((b) => b.id)]));
          notify(nuevas, config.timeZone);
        }
      }
      known.current = ids;
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [api, config.timeZone]);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const id = window.setInterval(() => void load(), 30_000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  const days = useMemo(() => Array.from({ length: RANGE }, (_, i) => addDays(today, i)), [today]);
  const list = citas[day] ?? [];
  const active = list.filter((b) => b.status !== "cancelada" && b.status !== "bloqueo");
  const income = active.filter((b) => b.status !== "no-asistio").reduce((s, b) => s + (b.price ?? 0), 0);

  async function setStatus(b: Booking, estado: BookingStatus) {
    try {
      await api("/api/admin/citas", {
        method: "PATCH",
        body: JSON.stringify({ fecha: b.date, id: b.id, estado }),
      });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function remove(b: Booking) {
    if (
      !window.confirm(
        b.status === "bloqueo"
          ? "¿Quitar este bloqueo?"
          : `¿Borrar la cita de ${b.name}? No se puede deshacer.`,
      )
    )
      return;
    try {
      await api(`/api/admin/citas?fecha=${b.date}&id=${b.id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="min-h-svh">
      <header className="glass sticky top-0 z-30 border-b border-white/10">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Image src="/marca/logo.webp" alt="" width={40} height={40} className="size-10 rounded-full" />
          <div className="flex-1">
            <p className="font-display chrome-text text-lg leading-tight">Panel de {business.brand}</p>
            <p className="text-muted text-xs">Solo tú ves esta página. No compartas el enlace.</p>
          </div>
          <NotifyButton />
          <button type="button" className="icon-btn" onClick={() => void load()} aria-label="Actualizar">
            <RefreshCw className={clsx("size-5", loading && "animate-spin")} aria-hidden="true" />
          </button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-2 px-4 pb-3" aria-label="Secciones del panel">
          <button
            type="button"
            className={clsx("chip", tab === "agenda" && "chip-active")}
            onClick={() => setTab("agenda")}
          >
            <CalendarDays className="mr-2 size-4" aria-hidden="true" /> Agenda
          </button>
          <button
            type="button"
            className={clsx("chip", tab === "horario" && "chip-active")}
            onClick={() => setTab("horario")}
          >
            <Settings className="mr-2 size-4" aria-hidden="true" /> Horario
          </button>
        </nav>
      </header>

      <main className="relative mx-auto max-w-5xl px-4 py-6">
        {storage === "archivo" && (
          <p className="glass-soft mb-4 rounded-2xl px-4 py-3 text-xs">
            Modo local: las citas se guardan en <code>.data/agenda.json</code>. En producción se usa la base
            de datos.
          </p>
        )}
        {error && (
          <p
            className="mb-4 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-100"
            role="alert"
          >
            {error}
          </p>
        )}

        {tab === "agenda" ? (
          <>
            <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-3">
              {days.map((k) => {
                const f = formatDayShort(k, config.timeZone);
                const n = (citas[k] ?? []).filter((b) => b.status === "confirmada").length;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={day === k}
                    className={clsx("day-chip relative snap-start", day === k && "day-chip-on")}
                    onClick={() => setDay(k)}
                  >
                    <span className="text-[10px] tracking-widest uppercase opacity-70">
                      {k === today ? "Hoy" : f.weekday}
                    </span>
                    <span className="font-display text-2xl leading-none">{f.day}</span>
                    <span className="text-[10px] uppercase opacity-60">{f.month}</span>
                    {n > 0 && (
                      <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-white text-[10px] font-bold text-black">
                        {n}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              <Stat label="Citas" value={String(active.length)} />
              <Stat label="Por cobrar / cobrado" value={currency.format(income)} />
              <Stat label="Día" value={formatDayLong(day, config.timeZone)} small />
            </div>

            <div className="mt-6 flex items-center justify-between gap-2">
              <h1 className="font-display text-2xl first-letter:uppercase">
                {formatDayLong(day, config.timeZone)}
              </h1>
              <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
                <Plus className="size-4" aria-hidden="true" /> Agregar
              </button>
            </div>

            <p className="text-muted mt-2 text-xs">
              Toca «Atendida» al terminar cada corte: así la fila avanza y al cliente que sigue le llega el
              aviso de que falta 1 turno para el suyo.
            </p>

            {adding && (
              <AddForm
                api={api}
                day={day}
                config={config}
                taken={new Set(list.filter((b) => b.status !== "cancelada").flatMap((b) => b.cells))}
                onDone={async () => {
                  setAdding(false);
                  await load();
                }}
                onCancel={() => setAdding(false)}
              />
            )}

            <ul className="mt-4 space-y-3">
              {!loading && list.length === 0 && (
                <li className="glass-soft text-muted rounded-3xl p-8 text-center">No hay citas este día.</li>
              )}
              {list.map((b) => (
                <li
                  key={b.id}
                  className={clsx(
                    "glass relative rounded-3xl p-4 sm:p-5",
                    b.status === "cancelada" && "opacity-50",
                    fresh.has(b.id) && "ring-2 ring-white/70",
                  )}
                >
                  <div className="flex flex-wrap items-start gap-4">
                    <div className="min-w-20">
                      <p className="font-display chrome-text text-2xl leading-none">
                        {timeLabel(b.date, b.time, config.timeZone)}
                      </p>
                      <p className="text-muted mt-1 flex items-center gap-1 text-xs">
                        <Clock className="size-3" aria-hidden="true" /> {durationLabel(b.minutes)}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        {b.status === "bloqueo" ? b.serviceName : b.name}{" "}
                        <span className={clsx("status-tag", `status-${b.status}`)}>
                          {STATUS_LABEL[b.status]}
                        </span>
                        {fresh.has(b.id) && <span className="status-tag bg-white text-black">Nueva</span>}
                      </p>
                      {b.status !== "bloqueo" && (
                        <p className="text-muted text-sm">
                          {b.serviceName} ·{" "}
                          {b.price === null ? "Precio a convenir" : currency.format(b.price)}
                          {b.source === "barbero" && " · agregada por ti"}
                        </p>
                      )}
                      {b.note && b.status !== "bloqueo" && <p className="mt-1 text-sm">“{b.note}”</p>}
                      {b.phone && (
                        <p className="mt-2 flex flex-wrap gap-2">
                          <a className="chip min-h-9 text-xs" href={`tel:+57${b.phone}`}>
                            <Phone className="mr-1 size-3" aria-hidden="true" /> {b.phone}
                          </a>
                          <a
                            className="chip min-h-9 text-xs"
                            href={whatsappUrl(
                              `57${b.phone}`,
                              `¡Hola, ${b.name}! Te escribimos de ${business.name} por tu cita de ${b.serviceName.toLowerCase()} el ${formatDayLong(b.date, config.timeZone)} a las ${timeLabel(b.date, b.time, config.timeZone)}.`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <WhatsAppIcon className="mr-1 size-3" /> WhatsApp
                          </a>
                        </p>
                      )}
                      <p className="text-muted mt-2 text-[11px]">Código {b.code}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {b.status !== "bloqueo" && b.status !== "completada" && b.status !== "cancelada" && (
                      <button
                        type="button"
                        className="btn btn-primary min-h-9 px-3 py-1 text-xs"
                        onClick={() => setStatus(b, "completada")}
                      >
                        <Check className="size-4" aria-hidden="true" /> Atendida
                      </button>
                    )}
                    {b.status === "confirmada" && (
                      <button
                        type="button"
                        className="btn btn-ghost min-h-9 px-3 py-1 text-xs"
                        onClick={() => setStatus(b, "no-asistio")}
                      >
                        <UserX className="size-4" aria-hidden="true" /> No vino
                      </button>
                    )}
                    {b.status !== "bloqueo" && b.status !== "cancelada" && (
                      <button
                        type="button"
                        className="btn btn-ghost min-h-9 px-3 py-1 text-xs"
                        onClick={() => setStatus(b, "cancelada")}
                      >
                        <Ban className="size-4" aria-hidden="true" /> Cancelar (libera la hora)
                      </button>
                    )}
                    {(b.status === "cancelada" || b.status === "completada" || b.status === "no-asistio") && (
                      <button
                        type="button"
                        className="btn btn-ghost min-h-9 px-3 py-1 text-xs"
                        onClick={() => setStatus(b, "confirmada")}
                      >
                        Volver a agendada
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost min-h-9 px-3 py-1 text-xs"
                      onClick={() => remove(b)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />{" "}
                      {b.status === "bloqueo" ? "Quitar bloqueo" : "Borrar"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <HoursEditor key={JSON.stringify(config)} api={api} config={config} />
        )}
      </main>
    </div>
  );
}

function Stat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="glass rounded-3xl p-4">
      <p className="text-muted text-xs tracking-widest uppercase">{label}</p>
      <p
        className={clsx(
          "mt-1 font-semibold first-letter:uppercase",
          small ? "text-base" : "chrome-text text-2xl",
        )}
      >
        {value}
      </p>
    </div>
  );
}

type Api = ReturnType<typeof useApi>;

/** Agregar una cita (cliente que llegó o llamó) o bloquear un rato. */
function AddForm({
  api,
  day,
  config,
  taken,
  onDone,
  onCancel,
}: {
  api: Api;
  day: string;
  config: AgendaConfig;
  taken: Set<string>;
  onDone: () => Promise<void>;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<"cita" | "bloqueo">("cita");
  const [serviceId, setServiceId] = useState(services[0]!.id);
  const [blockMinutes, setBlockMinutes] = useState(60);
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const minutes = kind === "cita" ? (findService(serviceId)?.minutes ?? 40) : blockMinutes;
  // El barbero puede agendar horas que ya pasaron hoy (cliente que llegó sin cita): se usa un "ahora" al inicio del día.
  const options: TimeOption[] = timesFor(
    day,
    minutes,
    new Date(`${day}T00:00:00-05:00`),
    { ...config, leadMinutes: 0, daysAhead: 62 },
    taken,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!time) return setError("Elige la hora.");
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/citas", {
        method: "POST",
        body: JSON.stringify(
          kind === "cita"
            ? { serviceId, date: day, time, name, phone, note }
            : { date: day, time, blockMinutes, note },
        ),
      });
      await onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="glass mt-4 space-y-4 rounded-3xl p-5">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            className={clsx("chip", kind === "cita" && "chip-active")}
            onClick={() => setKind("cita")}
          >
            Cita
          </button>
          <button
            type="button"
            className={clsx("chip", kind === "bloqueo" && "chip-active")}
            onClick={() => setKind("bloqueo")}
          >
            Bloquear rato
          </button>
        </div>
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Cerrar">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      {kind === "cita" ? (
        <label className="block text-sm">
          Servicio
          <select className="field mt-1" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {durationLabel(s.minutes)}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label className="block text-sm">
          Cuánto tiempo
          <select
            className="field mt-1"
            value={blockMinutes}
            onChange={(e) => setBlockMinutes(Number(e.target.value))}
          >
            {[20, 40, 60, 90, 120, 180, 240, 480].map((m) => (
              <option key={m} value={m}>
                {durationLabel(m)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block text-sm">
        Hora
        <select className="field mt-1" value={time} onChange={(e) => setTime(e.target.value)} required>
          <option value="">Elige…</option>
          {options
            .filter((o) => o.available)
            .map((o) => (
              <option key={o.time} value={o.time}>
                {o.label}
              </option>
            ))}
        </select>
      </label>
      {kind === "cita" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            Nombre
            <input
              className="field mt-1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={60}
            />
          </label>
          <label className="block text-sm">
            Celular (opcional)
            <input
              className="field mt-1"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              maxLength={16}
            />
          </label>
        </div>
      )}
      <label className="block text-sm">
        {kind === "cita" ? "Nota (opcional)" : "Motivo (opcional, ej. almuerzo)"}
        <input
          className="field mt-1"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={120}
        />
      </label>
      {error && <p className="text-sm text-red-200">{error}</p>}
      <button type="submit" className="btn btn-primary w-full" disabled={busy}>
        {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />} Guardar
      </button>
    </form>
  );
}

/** Horario semanal, intervalo, margen, días para reservar y días cerrados. */
function HoursEditor({ api, config }: { api: Api; config: AgendaConfig }) {
  const [draft, setDraft] = useState<AgendaConfig>(config);
  const [closed, setClosed] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const setDay = (d: number, value: { open: string; close: string } | null) =>
    setDraft((c) => ({ ...c, hours: { ...c.hours, [d]: value } }));

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ config: AgendaConfig }>("/api/admin/config", {
        method: "PUT",
        body: JSON.stringify(draft),
      });
      refreshAgendaConfig(r.config);
      setMsg("Guardado. La página ya muestra el horario nuevo.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="glass rounded-3xl p-5">
        <h2 className="font-display text-xl">Horario de la semana</h2>
        <ul className="mt-4 divide-y divide-white/10">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const h = draft.hours[d as 0];
            return (
              <li key={d} className="flex flex-wrap items-center gap-3 py-3">
                <label className="flex w-36 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-5 accent-white"
                    checked={Boolean(h)}
                    onChange={(e) => setDay(d, e.target.checked ? { open: "09:00", close: "20:00" } : null)}
                  />
                  {WEEKDAYS_ES[d]}
                </label>
                {h ? (
                  <span className="flex items-center gap-2">
                    <input
                      type="time"
                      className="field w-32 py-2"
                      value={h.open}
                      onChange={(e) => setDay(d, { ...h, open: e.target.value })}
                      aria-label={`${WEEKDAYS_ES[d]} abre`}
                    />
                    a
                    <input
                      type="time"
                      className="field w-32 py-2"
                      value={h.close}
                      onChange={(e) => setDay(d, { ...h, close: e.target.value })}
                      aria-label={`${WEEKDAYS_ES[d]} cierra`}
                    />
                  </span>
                ) : (
                  <span className="text-muted">Cerrado</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="glass grid gap-4 rounded-3xl p-5 sm:grid-cols-3">
        <label className="block text-sm">
          Ofrecer horas cada
          <select
            className="field mt-1"
            value={draft.stepMinutes}
            onChange={(e) => setDraft({ ...draft, stepMinutes: Number(e.target.value) })}
          >
            {[10, 15, 20, 30].map((m) => (
              <option key={m} value={m}>
                {m} minutos
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Reservar con al menos
          <select
            className="field mt-1"
            value={draft.leadMinutes}
            onChange={(e) => setDraft({ ...draft, leadMinutes: Number(e.target.value) })}
          >
            {[0, 15, 30, 60, 120].map((m) => (
              <option key={m} value={m}>
                {m === 0 ? "sin margen" : `${durationLabel(m)} de anticipación`}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Se puede reservar hasta
          <select
            className="field mt-1"
            value={draft.daysAhead}
            onChange={(e) => setDraft({ ...draft, daysAhead: Number(e.target.value) })}
          >
            {[1, 3, 7, 14, 21, 30].map((d) => (
              <option key={d} value={d}>
                {d === 1 ? "solo hoy" : `${d} días`}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="glass rounded-3xl p-5">
        <h2 className="font-display text-xl">Días sin atención</h2>
        <p className="text-muted text-sm">Festivos, viajes o días libres: ese día no se puede agendar.</p>
        <div className="mt-3 flex gap-2">
          <input
            type="date"
            className="field w-48 py-2"
            value={closed}
            onChange={(e) => setClosed(e.target.value)}
            aria-label="Fecha cerrada"
          />
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!closed}
            onClick={() => {
              setDraft({ ...draft, closedDates: [...new Set([...draft.closedDates, closed])].sort() });
              setClosed("");
            }}
          >
            <Plus className="size-4" aria-hidden="true" /> Agregar
          </button>
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {draft.closedDates.map((d) => (
            <li key={d} className="chip">
              <span className="first-letter:uppercase">{formatDayLong(d, draft.timeZone)}</span>
              <button
                type="button"
                className="ml-2"
                aria-label={`Quitar ${d}`}
                onClick={() => setDraft({ ...draft, closedDates: draft.closedDates.filter((x) => x !== d) })}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>
          {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />} Guardar cambios
        </button>
        {msg && <p className="text-sm">{msg}</p>}
      </div>
    </div>
  );
}

/** Avisos del navegador cuando entra una cita nueva (mientras el panel está abierto). */
function NotifyButton() {
  const initial = useSyncExternalStore(
    () => () => undefined,
    () => ("Notification" in window ? Notification.permission : "na"),
    () => "na" as const,
  );
  const [asked, setPerm] = useState<NotificationPermission | null>(null);
  const perm = asked ?? initial;
  if (perm === "na" || perm === "granted") return null;
  return (
    <button
      type="button"
      className="btn btn-ghost hidden px-3 sm:inline-flex"
      onClick={async () => setPerm(await Notification.requestPermission())}
    >
      <Bell className="size-4" aria-hidden="true" /> Activar avisos
    </button>
  );
}

function notify(nuevas: Booking[], timeZone: string) {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.6);
  } catch {
    /* sin sonido */
  }
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  for (const b of nuevas)
    new Notification(`Nueva cita: ${b.name}`, {
      body: `${b.serviceName} · ${formatDayLong(b.date, timeZone)} · ${timeLabel(b.date, b.time, timeZone)}`,
      icon: "/marca/logo-256.png",
    });
}
