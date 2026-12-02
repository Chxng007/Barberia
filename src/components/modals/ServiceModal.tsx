"use client";

import { Clock } from "lucide-react";
import { durationLabel, priceLabel, services } from "@/data/services";
import { useUi } from "@/store/useUi";
import { ServiceIcon } from "@/components/ui/ServiceIcon";
import { Modal } from "./Modal";

export function ServiceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const openModal = useUi((s) => s.openModal);
  return (
    <Modal open={open} onClose={onClose} title="Servicios y precios" description="La lista de precios de la barbería." testId="services-modal">
      <ul className="divide-y divide-white/10">
        {services.map((s) => (
          <li key={s.id} className="flex items-center gap-4 py-4">
            <span className="icon-orb">
              <ServiceIcon kind={s.icon} className="size-4" />
            </span>
            <div className="flex-1">
              <p className="font-semibold">{s.name}</p>
              <p className="text-muted text-sm">{s.description}</p>
              <p className="text-muted mt-1 flex items-center gap-1 text-xs">
                <Clock className="size-3" aria-hidden="true" /> {durationLabel(s.minutes)}
              </p>
            </div>
            <div className="text-right">
              <p className="chrome-text font-bold">{priceLabel(s)}</p>
              <button
                type="button"
                className="btn btn-ghost mt-2 min-h-9 px-3 py-1 text-xs"
                onClick={() => openModal({ id: "booking", serviceId: s.id })}
              >
                Agendar <span className="sr-only">{s.name}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
