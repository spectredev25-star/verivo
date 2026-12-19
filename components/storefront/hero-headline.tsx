"use client";

import { useEffect, useState } from "react";

const phrases = [
  "Shop with confidence.",
  "Support local businesses.",
  "Discover something local.",
];

export default function HeroHeadline() {
  const [activePhrase, setActivePhrase] = useState(0);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) return;

    const interval = window.setInterval(() => {
      setActivePhrase((current) => (current + 1) % phrases.length);
    }, 3600);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <h1 className="mt-7 max-w-2xl text-[2.65rem] font-semibold leading-[1.08] tracking-[-0.055em] text-[#F5F1E8] sm:text-6xl lg:text-[4.25rem]">
      <span className="block">Discover local.</span>
      <span
        aria-hidden="true"
        className="mt-2 block min-h-[1.12em] text-[#E5C76B] transition-opacity duration-500"
      >
        {phrases[activePhrase]}
      </span>
      <span className="sr-only">Shop with confidence.</span>
    </h1>
  );
}
