import React, { useState } from "react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";
import HorizontalCarousel from "./HorizontalCarousel.jsx";
import Lightbox from "./Lightbox.jsx";

export default function GangSection() {
  const { content } = useContent();
  const gang = content.gang || [];
  const [lightbox, setLightbox] = useState(null);

  return (
    <section id="gang" className="max-w-6xl mx-auto px-6 py-20">
      <SectionHeading
        eyebrow="The Gang"
        title="Together, every year"
        description="The friends and volunteers who show up every year and make the celebration feel like home."
      />

      <div className="max-w-6xl mx-auto">
        <HorizontalCarousel
          items={gang.map((src, i) => ({ src, index: i }))}
          autoDuration={Math.max(gang.length, 3)}
          cardWidth="w-64"
          onItemClick={(item) => setLightbox({ images: gang, startIndex: item.index })}
          renderItem={(item) => (
            <Reveal>
              <img
                src={item.src}
                alt={`Gang photo ${item.index + 1}`}
                className="w-full h-40 sm:h-48 object-cover rounded-xl"
              />
            </Reveal>
          )}
        />
      </div>

      {lightbox && (
        <Lightbox
          images={lightbox.images}
          startIndex={lightbox.startIndex}
          onClose={() => setLightbox(null)}
        />
      )}
    </section>
  );
}
