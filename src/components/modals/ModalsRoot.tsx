"use client";

import { useUi } from "@/store/useUi";
import { BookingModal } from "./BookingModal";
import { ServiceModal } from "./ServiceModal";
import { GalleryLightbox } from "./GalleryLightbox";
import { InfoModal } from "./InfoModal";

/** Todos los modales, controlados por el store. Al cerrar, la cámara vuelve a la vista libre. */
export function ModalsRoot() {
  const modal = useUi((s) => s.modal);
  const closeModal = useUi((s) => s.closeModal);
  const setActiveHotspot = useUi((s) => s.setActiveHotspot);
  const close = () => {
    closeModal();
    setActiveHotspot(null);
  };
  return (
    <>
      <BookingModal
        open={modal?.id === "booking"}
        onClose={close}
        initialServiceId={modal?.id === "booking" ? modal.serviceId : undefined}
      />
      <ServiceModal open={modal?.id === "services"} onClose={close} />
      <GalleryLightbox
        open={modal?.id === "gallery"}
        onClose={close}
        startIndex={modal?.id === "gallery" ? (modal.index ?? 0) : 0}
      />
      <InfoModal open={modal?.id === "info"} onClose={close} />
    </>
  );
}
