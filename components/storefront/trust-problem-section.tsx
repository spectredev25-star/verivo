"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ImageOff,
  UserRoundSearch,
  MessageCircleWarning,
} from "lucide-react";

const problems = [
  {
    number: "01",
    title: "Product misrepresentation",
    description:
      "What arrives doesn’t always match what was advertised. Images and descriptions can set expectations that the actual product fails to meet.",
    Icon: ImageOff,
  },
  {
    number: "02",
    title: "Unverified seller identities",
    description:
      "A convincing profile or conversation doesn’t necessarily tell you who is really behind the seller account.",
    Icon: UserRoundSearch,
  },
  {
    number: "03",
    title: "Lack of accountability",
    description:
      "When a transaction goes wrong, reaching the seller, getting clear answers or resolving the issue can be difficult.",
    Icon: MessageCircleWarning,
  },
];

export default function TrustProblemSection() {
  const [visibleItems, setVisibleItems] = useState<number[]>([]);

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>("[data-problem-reveal]");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = Number((entry.target as HTMLElement).dataset.problemReveal);
          setVisibleItems((current) =>
            current.includes(index) ? current : [...current, index],
          );
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -48px 0px" },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const revealClass = (index: number) =>
    `transition-[opacity,transform] duration-700 ease-out motion-reduce:transform-none motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${
      visibleItems.includes(index)
        ? "translate-y-0 opacity-100"
        : "translate-y-5 opacity-0"
    }`;

  return (
    <section
      aria-labelledby="trust-problem-heading"
      className="relative isolate overflow-hidden border-y border-[#292621] bg-[#0e1626]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_18%,rgba(212,175,55,0.09),transparent_38%),radial-gradient(ellipse_at_90%_85%,rgba(57,78,112,0.16),transparent_42%)]"
      />
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(250px,0.55fr)] lg:items-end">
          <div
            data-problem-reveal="0"
            className={`max-w-3xl ${revealClass(0)}`}
          >
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#E5C76B]">
              <AlertCircle aria-hidden="true" className="size-4" strokeWidth={1.8} />
              The problem
            </p>
            <h2
              id="trust-problem-heading"
              className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-[#F5F1E8] sm:text-4xl lg:text-5xl"
            >
              Online shopping has a{" "}
              <span className="relative inline-block text-[#E5C76B]">
                trust problem.
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 left-0 h-px w-full origin-left bg-gradient-to-r from-[#D4AF37] to-transparent"
                />
              </span>
            </h2>
          </div>

          <p
            data-problem-reveal="1"
            className={`max-w-xl text-base leading-8 text-[#C4C0B8] sm:text-lg lg:pb-1 ${revealClass(1)}`}
            style={{ transitionDelay: "100ms" }}
          >
            Buying something online shouldn’t mean taking a chance on who
            you’re buying from, what you’ll receive, or whether anyone will
            take responsibility when things go wrong.
          </p>
        </div>

        <ul className="mt-14 divide-y divide-white/10 border-y border-white/10">
          {problems.map(({ number, title, description, Icon }, index) => (
            <li
              key={number}
              data-problem-reveal={index + 2}
              className={`grid gap-4 py-7 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-5 sm:py-8 ${revealClass(index + 2)}`}
              style={{ transitionDelay: `${index * 110}ms` }}
            >
              <span
                aria-hidden="true"
                className="pt-1 text-sm font-semibold tracking-wider text-[#D4AF37]"
              >
                {number}
              </span>
              <div className="flex items-start gap-4 sm:gap-5">
                <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#E5C76B]/20 bg-[#D4AF37]/[0.07] text-[#E5C76B] transition duration-300 group-hover:border-[#E5C76B]/40">
                  <Icon aria-hidden="true" className="size-5" strokeWidth={1.7} />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#F5F1E8] transition-colors duration-300 sm:text-xl">
                    {title}
                  </h3>
                  <p className="mt-2 max-w-3xl text-sm leading-7 text-[#A8A29A] sm:text-base">
                    {description}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <p
          data-problem-reveal="4"
          className={`mt-10 text-center text-base font-medium tracking-wide text-[#E5C76B] sm:text-lg ${revealClass(4)}`}
          style={{ transitionDelay: "120ms" }}
        >
          Buying online shouldn’t require blind faith.
        </p>
      </div>
    </section>
  );
}
