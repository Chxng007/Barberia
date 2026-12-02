"use client";

import { MapPin, Navigation } from "lucide-react";
import { directionsUrl, fullAddress } from "@/lib/maps";
import { HoursTable } from "@/components/ui/HoursTable";
import { scrollToSection } from "@/components/room/actions";
import { Modal } from "./Modal";

/** "Cómo llegar": dirección, horario y accesos rápidos (hotspot de la puerta). */
export function InfoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const directions = directionsUrl();
  return (
    <Modal open={open} onClose={onClose} title="Cómo llegar" testId="info-modal">
      <p className="mb-4 flex items-start gap-2">
        <MapPin className="text-accent mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <span>{fullAddress}</span>
      </p>
      <HoursTable />
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <a className="btn btn-primary" href={directions} target="_blank" rel="noopener noreferrer">
          <Navigation className="size-4" aria-hidden="true" /> Abrir en Google Maps
        </a>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            onClose();
            window.setTimeout(() => scrollToSection("ubicacion"), 250);
          }}
        >
          Ver ubicación y horario
        </button>
      </div>
    </Modal>
  );
}
