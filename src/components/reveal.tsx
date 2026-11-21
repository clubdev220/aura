"use client";

import { useEffect, useRef, type ReactNode } from "react";

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.classList.add("is-visible");
            io.disconnect();
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -48px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return ref;
}

type Props = {
  children: ReactNode;
  className?: string;
  // Délai de la transition en ms (pour les effet de cascade).
  delay?: number;
};

export function Reveal({ children, className = "", delay = 0 }: Props) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export function RevealItem({ children, className = "", delay = 0 }: Props) {
  const ref = useReveal<HTMLLIElement>();
  return (
    <li ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </li>
  );
}

export function TimelineLine({ className = "" }: { className?: string }) {
  const ref = useReveal<HTMLSpanElement>();
  return <span ref={ref} aria-hidden className={`reveal-line ${className}`} />;
}
