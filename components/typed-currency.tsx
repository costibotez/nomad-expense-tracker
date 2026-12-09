"use client";

import { useEffect, useState } from "react";

/**
 * Pairs of the currency a trip is paid in and the home currency its total is
 * shown in. Every account chooses its own home currency.
 */
const PAIRS: [paid: string, home: string][] = [
  ["baht", "pounds"],
  ["yen", "dollars"],
  ["pesos", "euro"],
  ["dong", "francs"],
  ["rupees", "rand"],
  ["lira", "yen"],
  ["som", "krona"],
];

type Phase = "typePaid" | "typeHome" | "hold" | "deleteHome" | "deletePaid";

/**
 * "Pay in baht. One clear total in pounds." Each loop types the paid currency,
 * then the home currency, holds and deletes both. It starts on a whole
 * sentence, so the server HTML reads complete, and it stays still for anyone
 * who prefers reduced motion. Screen readers get one plain sentence.
 */
export function TypedCurrency({ className }: { className?: string }) {
  const [paid, setPaid] = useState(PAIRS[0][0]);
  const [home, setHome] = useState(PAIRS[0][1]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("hold");
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setAnimate(!query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!animate) return;
    const [paidWord, homeWord] = PAIRS[index];
    let timer: ReturnType<typeof setTimeout>;
    switch (phase) {
      case "typePaid":
        timer =
          paid.length < paidWord.length
            ? setTimeout(() => setPaid(paidWord.slice(0, paid.length + 1)), 85)
            : setTimeout(() => setPhase("typeHome"), 350);
        break;
      case "typeHome":
        timer =
          home.length < homeWord.length
            ? setTimeout(() => setHome(homeWord.slice(0, home.length + 1)), 85)
            : setTimeout(() => setPhase("hold"), 0);
        break;
      case "hold":
        timer = setTimeout(() => setPhase("deleteHome"), 2200);
        break;
      case "deleteHome":
        timer = home.length > 0 ? setTimeout(() => setHome(home.slice(0, -1)), 40) : setTimeout(() => setPhase("deletePaid"), 80);
        break;
      case "deletePaid":
        timer =
          paid.length > 0
            ? setTimeout(() => setPaid(paid.slice(0, -1)), 40)
            : setTimeout(() => {
                setIndex((i) => (i + 1) % PAIRS.length);
                setPhase("typePaid");
              }, 150);
        break;
    }
    return () => clearTimeout(timer);
  }, [paid, home, phase, index, animate]);

  // The caret sits on the word being typed or deleted, and hides while the sentence holds.
  const caretOnPaid = animate && (phase === "typePaid" || phase === "deletePaid");
  const caretOnHome = animate && (phase === "typeHome" || phase === "deleteHome");
  const caret = <span className="typed-caret">|</span>;

  return (
    <p className={className}>
      <span className="sr-only">Pay in any currency. One clear total in yours.</span>
      <span aria-hidden className="typed-line">
        Pay in <strong>{paid}</strong>
        {caretOnPaid && caret}.
      </span>
      <span aria-hidden className="typed-line">
        One clear total in <strong>{home}</strong>
        {caretOnHome && caret}.
      </span>
    </p>
  );
}
