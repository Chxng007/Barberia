export interface FaqItem {
  question: string;
  /** `null` = respuesta sin confirmar: la pregunta no se muestra. */
  answer: string | null;
}

/** TODO: completar las respuestas con el barbero. Solo se publican las que tienen respuesta. */
export const faq: FaqItem[] = [
  { question: "¿Qué medios de pago reciben?", answer: null },
  {
    question: "¿Cómo agendo mi cita?",
    answer:
      "Aquí mismo en la página: toca «Agendar cita», elige el servicio, el día y la hora, y deja tu nombre y celular. La cita queda reservada al instante y te mostramos un código.",
  },
  {
    question: "¿Cuánto dura cada servicio?",
    answer:
      "Corte adulto o de niño unos 40 minutos, corte + barba una hora, barba, cerquillo o cejas unos 20 minutos. La colorimetría depende del trabajo.",
  },
  { question: "¿Atienden niños?", answer: "Sí. El corte de niño vale $17.000." },
  { question: "¿Puedo llegar sin turno?", answer: null },
];
