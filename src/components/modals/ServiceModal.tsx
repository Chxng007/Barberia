"use client";

import { Clock } from "lucide-react";
import { priceLabel, services } from "@/data/services";
import { useUi } from "@/store/useUi";
import { Modal } from "./Modal";

export function ServiceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const openModal = useUi((s) => s.openModal);
  return (
    <Modal open={open} onClose={onClose} title="Servicios y precios" testId="services-modal">
      <ul className="divide-line divide-y">
        {services.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="font-semibold">{s.name}</p>
              {s.description && <p className="text-muted text-sm">{s.description}</p>}
              {s.minutes !== null && (
                <p className="text-muted mt-1 flex items-center gap-1 text-xs">
                  <Clock className="size-3" aria-hidden="true" /> {s.minutes} min
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-accent text-sm">{priceLabel(s)}</p>
              <button
                type="button"
                className="hover:text-accent mt-1 text-xs underline underline-offset-4"
                onClick={() => openModal({ id: "booking", serviceId: s.id })}
              >
                Agendar {s.name.toLowerCase()}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
