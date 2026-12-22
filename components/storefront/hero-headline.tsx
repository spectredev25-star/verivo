"use client";

import { useEffect, useState } from "react";

const phrases = [
  "Know who you're buying from.",
  "Shop with greater confidence.",
  "Transparency at every step.",
  "Credibility should matter.",
];

export default function HeroHeadline() {
  const [activePhrase, setActivePhrase] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setReducedMotion(mediaQuery.matches);
    updateMotionPreference();
    mediaQuery.addEventListener("change", updateMotionPreference);

    if (mediaQuery.matches) {
      return () => mediaQuery.removeEventListener("change", updateMotionPreference);
    }

    let transitionTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setIsLeaving(true);
      transitionTimeout = window.setTimeout(() => {
        setActivePhrase((current) => (current + 1) % phrases.length);
        setIsLeaving(false);
      }, 420);
    }, 4200);

    return () => {
      window.clearInterval(interval);
      if (transitionTimeout !== undefined) window.clearTimeout(transitionTimeout);
      mediaQuery.removeEventListener("change", updateMotionPreference);
    };
  }, []);

  const phrase = phrases[activePhrase];

  return (
    <h1 className="mt-7 max-w-3xl text-[2.65rem] font-semibold leading-[1.06] tracking-[-0.055em] text-[#F5F1E8] sm:text-6xl lg:text-[5rem]">
      <span className="block">Trust shouldn’t</span>
      <span className="block text-[#E5C76B]">be a gamble.</span>
      <span className="sr-only"> {phrase}</span>
      <span
        aria-hidden="true"
        className="mt-5 block min-h-[1.35em] max-w-2xl text-[1.35rem] font-medium leading-snug tracking-[-0.025em] text-[#F5F1E8] sm:text-2xl lg:text-[1.8rem]"
      >
        {Array.from(phrase).map((character, index) => (
          <span
            key={`${activePhrase}-${index}-${character}`}
            className={reducedMotion ? "inline-block" : `inline-block [transform-style:preserve-3d] ${isLeaving ? "hero-letter-out" : "hero-letter-in"}`}
            style={reducedMotion ? undefined : { animationDelay: `${isLeaving ? (phrase.length - index - 1) * 16 : index * 28}ms` }}
          >
            {character === " " ? "\u00a0" : character}
          </span>
        ))}
      </span>
    </h1>
  );
}
