import React, { useState } from "react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";
import Lightbox from "./Lightbox.jsx";

export default function GangSection() {
  const { content } = useContent();
  const [lightbox, setLightbox] = useState(null);

  return (
    <section id="gang" className="max-w-6xl mx-auto px-6 py-20">
      <SectionHeading
        eyebrow="The Gang"
        title="Together, every year"
        description="The friends and volunteers who show up every year and make the celebration feel like home."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {content.gang.map((src, i) => (
          <Reveal key={i} delay={(i % 4) * 0.07}>
            <button
              onClick={() => setLightbox({ images: content.gang, startIndex: i })}
              className="block w-full"
            >
              <img
                src={src}
                alt={`Gang photo ${i + 1}`}
                className="w-full h-40 sm:h-48 object-cover rounded-xl hover:scale-[1.02] transition-transform"
              />
            </button>
          </Reveal>
        ))}
      </div>

      {lightbox && (
        <Lightbox images={lightbox.images} startIndex={lightbox.startIndex} onClose={() => setLightbox(null)} />
      )}
    </section>
  );
}
