// Demo-only confetti for the Mock Host arrival-day celebration.
// Fires at most once per arrival date per browser session (sessionStorage key).
// Honors prefers-reduced-motion. No real notifications or external calls.
import { useEffect, useMemo, useState } from "react";

const CONFETTI_KEY = "trembly-mock-confetti";
const PALETTE = ["#25422F", "#B96032", "#E3A06F", "#A4BE83", "#F5D064"];

export function Confetti({ fireKey }: { fireKey: string }) {
  const [show, setShow] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
  }, []);

  useEffect(() => {
    if (!fireKey || reduced) return;
    let already = false;
    try {
      already = window.sessionStorage.getItem(CONFETTI_KEY) === fireKey;
    } catch {
      // sessionStorage unavailable — fire once for this mount
    }
    if (already) return;
    setShow(true);
    try {
      window.sessionStorage.setItem(CONFETTI_KEY, fireKey);
    } catch {
      // ignore
    }
    const t = window.setTimeout(() => setShow(false), 4500);
    return () => window.clearTimeout(t);
  }, [fireKey, reduced]);

  const pieces = useMemo(() => {
    if (!show || reduced) return [];
    return Array.from({ length: 48 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 2.2 + Math.random() * 1.8,
      color: PALETTE[i % PALETTE.length]!,
      rotate: Math.random() * 360,
      w: 6 + Math.random() * 8,
      h: 8 + Math.random() * 10,
    }));
  }, [show, reduced]);

  if (!show || reduced) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute top-[-20px] rounded-[2px]"
          style={{
            left: `${p.left}%`,
            width: `${p.w}px`,
            height: `${p.h}px`,
            backgroundColor: p.color,
            transform: `rotate(${p.rotate}deg)`,
            animation: `mock-confetti-fall ${p.duration}s ease-in ${p.delay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}
