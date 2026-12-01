import Image from "next/image";
import { business } from "@/data/business";
import { whatsappUrl } from "@/lib/whatsapp";
import { HoursTable } from "@/components/ui/HoursTable";

export function Footer() {
  const year = new Date().getFullYear();
  const socials = [
    business.instagram && { label: "Instagram", href: `https://instagram.com/${business.instagram}` },
    business.tiktok && { label: "TikTok", href: `https://www.tiktok.com/@${business.tiktok}` },
  ].filter((s): s is { label: string; href: string } => Boolean(s));

  return (
    <footer className="border-line bg-surface/40 mt-16 border-t pb-28">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-8 md:grid-cols-3">
        <div>
          <Image
            src="/marca/logo.webp"
            alt={`Logo de ${business.name}`}
            width={96}
            height={96}
            className="size-24 rounded-full"
          />
          <p className="font-display mt-3 text-xl">{business.name}</p>
        </div>
        <div>
          <h2 className="font-semibold">Contacto</h2>
          <ul className="text-muted mt-3 space-y-2 text-sm">
            <li>
              <a
                className="hover:text-accent"
                href={whatsappUrl(business.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            </li>
            {socials.map((s) => (
              <li key={s.label}>
                <a className="hover:text-accent" href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 font-semibold">Horario</h2>
          <HoursTable />
        </div>
      </div>
      <p className="text-muted text-center text-xs">
        © {year} {business.name}. Todos los derechos reservados.
      </p>
    </footer>
  );
}
