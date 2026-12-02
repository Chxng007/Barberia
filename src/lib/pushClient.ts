/** Navegador: suscribirse a los avisos de turno (Web Push). */
const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export type PushSupport = "ok" | "sin-llave" | "no-soportado" | "ios-instalar";

export function pushSupport(): PushSupport {
  if (!PUBLIC_KEY) return "sin-llave";
  if (typeof window === "undefined") return "no-soportado";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window))
    return ios && !standalone ? "ios-instalar" : "no-soportado";
  return "ok";
}

function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Pide permiso, registra el service worker y guarda la suscripción para la cita `code`. */
export async function subscribeTurno(code: string): Promise<"ok" | "denegado" | "error"> {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return "denegado";
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(PUBLIC_KEY),
      }));
    const r = await fetch(`/api/turno/${code}/avisos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: sub.toJSON() }),
    });
    if (!r.ok) return "error";
    localStorage.setItem(`aviso-${code}`, "1");
    return "ok";
  } catch {
    return "error";
  }
}

export const alreadySubscribed = (code: string) =>
  typeof window !== "undefined" &&
  localStorage.getItem(`aviso-${code}`) === "1" &&
  Notification.permission === "granted";
