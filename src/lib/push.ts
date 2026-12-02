/**
 * Avisos Web Push "falta 1 turno" / "sigues tú". Solo servidor.
 * Se disparan cuando el barbero cambia el estado de una cita de hoy (la fila avanza).
 * Requiere NEXT_PUBLIC_VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY; sin ellas no se envía nada.
 */
import webpush from "web-push";
import { business, siteUrl } from "@/data/business";
import { queueOf } from "./agenda";
import { dateKey } from "./schedule";
import { getStore } from "./store";

let ready: boolean | null = null;

export function pushEnabled(): boolean {
  if (ready !== null) return ready;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (ready = false);
  const subject =
    process.env.VAPID_SUBJECT || (siteUrl.startsWith("https://") ? siteUrl : "mailto:avisos@example.com");
  webpush.setVapidDetails(subject, pub, priv);
  return (ready = true);
}

/** Valida lo mínimo de una PushSubscription antes de guardarla. */
export function parseSubscription(v: unknown): string | null {
  if (!v || typeof v !== "object") return null;
  const s = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof s.endpoint !== "string" || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000)
    return null;
  if (typeof s.keys?.p256dh !== "string" || typeof s.keys?.auth !== "string") return null;
  return JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } });
}

/** Revisa la fila de `date` y avisa a quien ahora va de primero o de segundo. Nunca lanza. */
export async function notifyQueue(date: string): Promise<void> {
  try {
    if (!pushEnabled()) return;
    const store = getStore();
    const { timeZone } = await store.getConfig();
    if (date !== dateKey(new Date(), timeZone)) return;
    const day = (await store.listDays([date]))[date] ?? [];
    const queue = queueOf(day, new Date(), timeZone).slice(0, 2);
    const subs = await store.getPush(
      date,
      queue.map((b) => b.id),
    );
    await Promise.all(
      queue.map(async (b, i) => {
        const which = i === 0 ? "ya" : "uno";
        const sub = subs[b.id];
        if (!sub || b.avisos?.[which]) return;
        const payload = JSON.stringify({
          title: i === 0 ? "¡Sigues tú! 💈" : "Falta 1 turno para el tuyo",
          body:
            i === 0
              ? `${b.name.split(" ")[0]}, ya casi te toca en ${business.name}. Ven acercándote.`
              : `${b.name.split(" ")[0]}, hay una persona antes que tú en ${business.name}.`,
          url: `/turno/${b.code}`,
          tag: `turno-${b.code}`,
        });
        try {
          await webpush.sendNotification(JSON.parse(sub), payload, { TTL: 60 * 60, urgency: "high" });
          await store.update({ ...b, avisos: { ...b.avisos, [which]: true } }, false);
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          // 404/410: el cliente revocó el permiso o la suscripción venció.
          if (status === 404 || status === 410) await store.removePush(date, b.id);
          else console.error("push", status ?? e);
        }
      }),
    );
  } catch (e) {
    console.error("notifyQueue", e);
  }
}
