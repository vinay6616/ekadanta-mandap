import React, { useState } from "react";
import { motion } from "framer-motion";
import { Images, Film } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";
import Lightbox from "./Lightbox.jsx";

export default function IdolsSection() {
  const { content } = useContent();
  const [lightbox, setLightbox] = useState(null); // { items }

  return (
    <section id="idols" className="max-w-6xl mx-auto px-6 py-20">
      <SectionHeading
        eyebrow="Gallery"
        title="Our idols, year by year"
        description="A living archive of the Ganesha idols welcomed home, with donor notes and photo and video albums collected in one place."
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {content.idols.map((idol, i) => {
          const images = idol.images || [];
          const videos = idol.videos || [];
          const total = images.length + videos.length;
          const hasAlbum = total > 0;
          const openLightbox = () => setLightbox({ items: [...images, ...videos] });
          return (
            <Reveal key={idol.id} delay={(i % 3) * 0.08}>
              <motion.div
                whileHover={{ y: -6 }}
                className="rounded-2xl overflow-hidden bg-white border border-maroon-100 shadow-sm hover:shadow-lg transition-shadow"
              >
                <div className="relative">
                  <img src={idol.coverImage} alt={`${idol.year} idol`} className="w-full aspect-[3/4] object-cover" />
                  {idol.status === "upcoming" && (
                    <span className="absolute top-3 right-3 bg-saffron-500 text-white text-xs font-semibold px-2 py-1 rounded-full">
                      Soon
                    </span>
                  )}
                </div>
                <div className="p-5">
                  <h3 className="text-xl font-bold text-maroon-900">{idol.year}</h3>
                  <p className="text-sm text-maroon-500 mt-0.5">{idol.date}</p>
                  <p className="text-sm text-maroon-700 mt-2">
                    Idol donated by <span className="font-semibold">{idol.donor}</span>
                  </p>

                  {hasAlbum ? (
                    <button
                      onClick={openLightbox}
                      className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-maroon-800 hover:text-saffron-600"
                    >
                      <Images className="w-4 h-4" />
                      View gallery ({total})
                    </button>
                  ) : (
                    <p className="mt-4 text-sm text-maroon-400 italic">Gallery coming soon</p>
                  )}
                </div>
              </motion.div>
            </Reveal>
          );
        })}
      </div>

      {lightbox && <Lightbox images={lightbox.items} onClose={() => setLightbox(null)} />}
    </section>
  );
}
