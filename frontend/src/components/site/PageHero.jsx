import React from "react";

export default function PageHero({ eyebrow, title, subtitle, image, testId }) {
  return (
    <section data-testid={testId} className="relative overflow-hidden border-b border-border">
      <div className="container-edge grid grid-cols-1 md:grid-cols-12 gap-10 py-16 md:py-24 items-center">
        <div className="md:col-span-7">
          {eyebrow && <div className="eyebrow mb-5">{eyebrow}</div>}
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.05] text-primary">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-6 text-base md:text-lg text-foreground/75 max-w-xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
        {image && (
          <div className="md:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden">
              <img src={image} alt="" className="absolute inset-0 w-full h-full object-cover" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
