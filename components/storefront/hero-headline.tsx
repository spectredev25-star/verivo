"use client";

import { useEffect, useState } from "react";

const phrases = [
  "Shop with confidence.",
  "Know who you are buying from.",
  "Trust every step of the experience.",
];

export default function HeroHeadline() {
  const [activePhrase, setActivePhrase] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) return;

    let transitionTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setIsVisible(false);
      transitionTimeout = window.setTimeout(() => {
        setActivePhrase((current) => (current + 1) % phrases.length);
        setIsVisible(true);
      }, 280);
    }, 3600);

    return () => {
      window.clearInterval(interval);
      if (transitionTimeout !== undefined) window.clearTimeout(transitionTimeout);
    };
  }, []);

  return (
    <h1 className="mt-7 max-w-2xl text-[2.35rem] font-semibold leading-[1.08] tracking-[-0.055em] text-[#F5F1E8] sm:text-5xl lg:text-[4.25rem]">
      <span className="block">Trust is the foundation.</span>
      <span
        aria-hidden="true"
        className={`mt-2 block min-h-[1.12em] text-[#E5C76B] transition-opacity duration-300 ${isVisible ? "opacity-100" : "opacity-0"}`}
      >
        {phrases[activePhrase]}
      </span>
      <span className="sr-only">Shop with confidence.</span>
    </h1>
  );
}
