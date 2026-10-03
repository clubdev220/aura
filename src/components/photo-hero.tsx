import type { ReactNode } from "react";

export function PhotoHero({
  src,
  alt,
  children,
}: {
  src: string;
  alt: string;
  children: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden py-24 text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" loading="eager" />
      <div className="absolute inset-0 bg-gradient-to-t from-aura-navy via-aura-navy/85 to-aura-navy/60" />
      <div className="relative mx-auto max-w-3xl px-6 text-center">{children}</div>
    </section>
  );
}
