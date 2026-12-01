export type CutStyle = "fade" | "mullet" | "afro" | "barba" | "rizos";

export interface Cut {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  styles: CutStyle[];
}

export const styleLabels: Record<CutStyle, string> = {
  fade: "Fade",
  mullet: "Mullet",
  afro: "Afro",
  barba: "Barba",
  rizos: "Rizos",
};

/** Fotos reales de cortes (public/cortes). Para agregar más, copia la foto ahí y súmala aquí. */
export const cuts: Cut[] = [
  {
    id: "fade-rizos",
    src: "/cortes/corte-fade-rizos.jpg",
    width: 1200,
    height: 1600,
    alt: "Mid fade con rizos definidos arriba, vista de perfil",
    styles: ["fade", "rizos"],
  },
  {
    id: "fade-afro-linea",
    src: "/cortes/corte-fade-afro-linea.jpg",
    width: 1200,
    height: 1600,
    alt: "Fade alto con línea marcada y afro corto, el barbero acomoda el cabello",
    styles: ["fade", "afro"],
  },
  {
    id: "mullet-burst",
    src: "/cortes/corte-mullet-burst.jpg",
    width: 1200,
    height: 1600,
    alt: "Mullet liso con burst fade alrededor de la oreja",
    styles: ["mullet", "fade"],
  },
  {
    id: "fade-barba",
    src: "/cortes/corte-fade-barba.jpg",
    width: 1200,
    height: 1600,
    alt: "Fade bajo con textura arriba y barba perfilada",
    styles: ["fade", "barba"],
  },
  {
    id: "taper-afro",
    src: "/cortes/corte-taper-afro.jpg",
    width: 1200,
    height: 1600,
    alt: "Taper en la nuca con afro corto, cliente en la silla",
    styles: ["afro", "fade"],
  },
  {
    id: "mullet-rizado",
    src: "/cortes/corte-mullet-rizado.jpg",
    width: 1200,
    height: 1600,
    alt: "Mullet rizado con burst fade, visto en el espejo de la barbería",
    styles: ["mullet", "rizos"],
  },
];
