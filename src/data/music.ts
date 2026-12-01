export interface Track {
  title: string;
  artist: string;
  /** ID del video oficial en YouTube. */
  youtubeId: string;
}

/**
 * Videos oficiales en YouTube, verificados el 2026-12-01 en los canales de cada artista
 * (todos permiten reproducción embebida). Se reproducen con la YouTube IFrame API: no se aloja audio.
 * Para cambiar la lista, reemplaza los IDs (la parte después de "v=" en el enlace del video).
 */
export const tracks: Track[] = [
  { title: "Amo Aquí", artist: "Héctor Nazza", youtubeId: "45qXTjrn710" },
  { title: "Madrid", artist: "Hamilton, Zaider, The Prodigiez", youtubeId: "Z8CU2bkfF7U" },
  { title: "Las Cartas", artist: "Luister La Voz, Maikol El Insoportable", youtubeId: "kDGTioCorTY" },
  { title: "Peli De Terror", artist: "Køddy G", youtubeId: "X8gidbVqflw" },
  { title: "Mentira", artist: "El Americano 4KT", youtubeId: "oazzSnw5WV0" },
  { title: "¿Qué Sigue?", artist: "Zaider, The Prodigiez", youtubeId: "RD4NrSKZHyI" },
  { title: "Calle 4", artist: "Héctor Nazza, Dj Jac", youtubeId: "oRzGgeYwr84" },
  { title: "Quién Me Mandó?", artist: "Hamilton, Zaider", youtubeId: "PFqlgNSQMIM" },
  { title: "La María", artist: "Luister La Voz", youtubeId: "bJ1Y9S6SR9I" },
  { title: "Hágalo", artist: "Køddy G", youtubeId: "D4ZKVZB2zs8" },
  { title: "Batman Coleto", artist: "Héctor Nazza, Zaider", youtubeId: "fjfJ9ZCrK0Y" },
  { title: "Ibiza", artist: "Hamilton, Lil Silvio, Dj Jac", youtubeId: "eGaU0Ql3IGo" },
  { title: "Y Por Ahí Me Dicen Y Que", artist: "Hamilton", youtubeId: "zNrtkYzm2Eg" },
  { title: "Poli y Bitches", artist: "El Americano 4KT, Jaime El King", youtubeId: "RAcCo1kgtXg" },
  { title: "Plenitud", artist: "Zaider", youtubeId: "B_DxJR0IKLY" },
  { title: "Ozono", artist: "Luister La Voz, Maikol El Insoportable", youtubeId: "mFX6n-VTVlc" },
  { title: "Lento", artist: "Køddy G", youtubeId: "6bijgU88-vk" },
  { title: "Afro Time Mix Vol. 5", artist: "Dj Jac", youtubeId: "4wH5U36tVcI" },
  { title: "Bajo Cero Mix Ep. 1", artist: "Andy Alaska", youtubeId: "G57_-6bR4ZM" },
  { title: "Bajo Cero Mix Ep. 2.0", artist: "Andy Alaska", youtubeId: "C0ovQvK_bnA" },
];
