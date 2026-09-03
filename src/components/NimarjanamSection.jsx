import React, { useState } from "react";
import { Images } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";
import Lightbox from "./Lightbox.jsx";

export default function NimarjanamSection() {
  const { content } = useContent();
  const [lightbox, setLightbox] = useState(null);

  return (
    <section id="nimarjanam" className="bg-maroon-50/60 py-20">
      <div className="max-w-6xl mx-auto px-6">
        <SectionHeading
          eyebrow="Immersion"
          title="Nimarjanam memories"
          description="The final send-off each year, with colors, water, drums, and the walk that closes the celebration."
        />

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {content.nimarjanam.map((n, i) => {
            const images = n.images || [];
            const videos = n.videos || [];
            const total = images.length + videos.length;
            const hasAlbum = total > 0;
            const openLightbox = () => setLightbox({ items: [...images, ...videos] });
            return (
              <Reveal key={n.id} delay={(i % 3) * 0.08}>
                <div className="rounded-2xl overflow-hidden bg-white border border-maroon-100 shadow-sm hover:shadow-lg transition-shadow">
                  <img src={n.coverImage} alt={`${n.year} nimarjanam`} className="w-full h-52 object-cover" />
                  <div className="p-5">
                    <h3 className="text-xl font-bold text-maroon-900">{n.year}</h3>
                    <p className="text-sm text-maroon-700 mt-2">{n.note}</p>
                    {hasAlbum ? (
                      <button
                        onClick={openLightbox}
                        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-maroon-800 hover:text-saffron-600"
                      >
                        <Images className="w-4 h-4" />
                        View album ({total})
                      </button>
                    ) : (
                      <p className="mt-4 text-sm text-maroon-400 italic">Album coming soon</p>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>

      {lightbox && <Lightbox images={lightbox.items} onClose={() => setLightbox(null)} />}
    </section>
  );
}
