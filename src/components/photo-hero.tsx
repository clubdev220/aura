import type { ReactNode } from "react";
import Image from "next/image";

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
    <section className="zone-sombre relative overflow-hidden py-24 text-white">
      <Image src={src} alt={alt} fill preload sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-aura-navy via-aura-navy/85 to-aura-navy/60" />
      <div className="relative mx-auto max-w-3xl px-6 text-center">{children}</div>
    </section>
  );
}
