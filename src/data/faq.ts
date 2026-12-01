export interface FaqItem {
  question: string;
  /** `null` = respuesta sin confirmar: la pregunta no se muestra. */
  answer: string | null;
}

/** TODO: completar las respuestas con el barbero. Solo se publican las que tienen respuesta. */
export const faq: FaqItem[] = [
  { question: "¿Qué medios de pago reciben?", answer: null },
  { question: "¿Cuánto dura un turno?", answer: null },
  { question: "¿Atienden niños?", answer: null },
  { question: "¿Puedo llegar sin turno?", answer: null },
];
