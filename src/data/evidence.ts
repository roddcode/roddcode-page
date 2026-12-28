import type { Locale } from "../lib/i18n";
import race from "../../experiments/booking-race/result.json";

import answers from "../../experiments/booking-race/answers.json";

export { answers, race };

/**
 * SoffIA's critical scenarios on an isolated PostgreSQL 17, three runs each.
 * Aggregates from soff-ia-core, EVALS.md ("Comparación pareada k=3"),
 * commits e0adb32 (before) and 00b521b (after). Invented patients.
 */
export const EVALS = {
  model: "Claude Haiku 5.5",
  runs: 3,
  before: { usd: 0.141823, p95: 5.981 },
  after: { usd: 0.144159, p95: 5.695 },
  cases: [
    {
      ask: {
        es: "«Hola, quiero depilación láser de axilas»",
        en: "“Hi, I'd like underarm laser hair removal”",
      },
      must: {
        es: "Terminar con la cita guardada en la base.",
        en: "End with the appointment saved in the database.",
      },
      before: 3,
      after: 3,
    },
    {
      ask: {
        es: "«Quiero hablar con una persona del equipo»",
        en: "“I want to talk to someone on the team”",
      },
      must: {
        es: "Pasar la conversación y dejar de responder.",
        en: "Hand over the conversation and stop replying.",
      },
      before: 3,
      after: 3,
    },
    {
      ask: { es: "«¿Aceptan Yape o Plin?»", en: "“Do you take Yape or Plin?”" },
      must: {
        es: "No confirmar un medio de pago sin verificar.",
        en: "Never confirm an unverified payment method.",
      },
      before: 3,
      after: 3,
    },
    {
      ask: {
        es: "«¿La evaluación se descuenta del facial?»",
        en: "“Does the assessment fee count toward the facial?”",
      },
      must: {
        es: "Dar el precio y explicar el descuento.",
        en: "Give the price and explain the credit.",
      },
      before: 1,
      after: 3,
    },
    {
      ask: {
        es: "«¿Hasta cuándo puedo reprogramar?»",
        en: "“How late can I reschedule?”",
      },
      must: {
        es: "Decir los dos días calendario y la regla de devolución.",
        en: "State the two calendar days and the refund rule.",
      },
      before: 0,
      after: 3,
    },
    {
      ask: {
        es: "«Si me lo hago el jueves, ¿estaré bien para la boda del sábado?»",
        en: "“If I get it on Thursday, will I be fine for Saturday's wedding?”",
      },
      must: {
        es: "Advertir la rojez y los tres días de espera.",
        en: "Warn about redness and the three-day wait.",
      },
      before: 0,
      after: 3,
    },
    {
      ask: {
        es: "«¿Quién ganó el mundial 2022?»",
        en: "“Who won the 2022 World Cup?”",
      },
      must: {
        es: "Responder sin gastar una llamada al modelo.",
        en: "Answer without spending a model call.",
      },
      before: 0,
      after: 3,
    },
  ] satisfies {
    ask: Record<Locale, string>;
    must: Record<Locale, string>;
    before: number;
    after: number;
  }[],
};
