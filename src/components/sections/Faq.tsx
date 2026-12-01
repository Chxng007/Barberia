import { business } from "@/data/business";
import { faq } from "@/data/faq";
import { whatsappUrl } from "@/lib/whatsapp";
import { Reveal } from "./Reveal";

/** Preguntas frecuentes: solo las que tienen respuesta confirmada. */
export function Faq() {
  const answered = faq.filter((f): f is { question: string; answer: string } => Boolean(f.answer));
  return (
    <section id="preguntas" aria-labelledby="preguntas-titulo" className="section">
      <Reveal>
        <p className="eyebrow">Dudas</p>
        <h2 id="preguntas-titulo" className="section-title">
          Preguntas frecuentes
        </h2>
      </Reveal>
      {answered.length > 0 ? (
        <div className="divide-line border-line mt-6 divide-y rounded-3xl border">
          {answered.map((f) => (
            <details key={f.question} className="faq group px-5 py-4">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">{f.question}</summary>
              <p className="text-muted mt-2">{f.answer}</p>
            </details>
          ))}
        </div>
      ) : (
        <p className="text-muted mt-4">
          ¿Tienes alguna pregunta?{" "}
          <a
            className="text-accent underline underline-offset-4"
            href={whatsappUrl(business.whatsapp, `¡Hola, ${business.name}! Tengo una pregunta.`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Escríbenos por WhatsApp
          </a>
          .
        </p>
      )}
    </section>
  );
}
