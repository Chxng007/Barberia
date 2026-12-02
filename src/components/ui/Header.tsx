"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Menu, X } from "lucide-react";
import { business } from "@/data/business";
import { useUi } from "@/store/useUi";

const links = [
  { href: "#sala", label: "Sala" },
  { href: "#servicios", label: "Servicios" },
  { href: "#cortes", label: "Cortes" },
  { href: "#barbero", label: "Barbero" },
  { href: "#ubicacion", label: "Ubicación" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const openModal = useUi((s) => s.openModal);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={clsx(
        "fixed inset-x-0 top-0 z-40 transition-colors duration-300",
        scrolled || open ? "glass border-x-0 border-t-0" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
        <a
          href="#sala"
          className="flex items-center gap-2 rounded-full"
          aria-label={`${business.name}, inicio`}
        >
          <Image src="/marca/logo.webp" alt="" width={40} height={40} className="size-10 rounded-full" />
          <span className="font-display chrome-text text-lg">JB Barber Shop</span>
        </a>
        <nav aria-label="Principal" className="hidden md:block">
          <ul className="text-muted flex items-center gap-6 text-sm">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="nav-link">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => openModal({ id: "booking" })}>
            Agendar cita
          </button>
          <button
            ref={toggleRef}
            type="button"
            className="btn btn-ghost px-3 md:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
            <span className="sr-only">{open ? "Cerrar menú" : "Abrir menú"}</span>
          </button>
        </div>
      </div>
      <nav id="menu-movil" aria-label="Menú móvil" hidden={!open} className="border-line border-t md:hidden">
        <ul className="flex flex-col px-4 py-2">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="text-ink block py-3 text-lg" onClick={() => setOpen(false)}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
