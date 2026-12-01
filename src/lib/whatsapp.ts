/** Enlaces de WhatsApp. Si el número está vacío, se usa wa.me/?text= (el cliente elige el chat). */
export function whatsappUrl(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, "");
  const base = digits ? `https://wa.me/${digits}` : "https://wa.me/";
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export interface BookingMessage {
  businessName: string;
  service: string;
  date: string;
  time: string;
  name: string;
  note?: string;
}

export function bookingText({ businessName, service, date, time, name, note }: BookingMessage): string {
  const lines = [
    `¡Hola, ${businessName}! Quiero agendar un turno.`,
    `• Servicio: ${service}`,
    `• Fecha: ${date}`,
    `• Hora: ${time}`,
    `• Nombre: ${name}`,
  ];
  if (note?.trim()) lines.push(`• Nota: ${note.trim()}`);
  return lines.join("\n");
}
