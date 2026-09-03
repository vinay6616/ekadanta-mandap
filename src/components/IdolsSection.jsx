import React, { useState } from "react";
import { motion } from "framer-motion";
import { Images, Film } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";
import Lightbox from "./Lightbox.jsx";

const toMediaItems = (images = [], videos = []) => [
  ...images.map((url) => ({ type: "image", url })),
  ...videos.map((url) => ({ type: "video", url })),
];

export default function IdolsSection() {
  const { content } = useContent();
  const [lightbox, setLightbox] = useState(null); // { items, startIndex }

  return (
    <section id="idols" className="max-w-6xl mx-auto px-6 py-20">
      <SectionHeading
        eyebrow="Gallery"
        title="Our idols, year by year"
        description="A living archive of the Ganesha idols welcomed home, with donor notes and photo and video albums collected in one place."
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {content.idols.map((idol, i) => {
          const items = toMediaItems(idol.images, idol.videos);
          const hasAlbum = items.length > 0;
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
                    <div className="mt-4 space-y-3">
                      {/* Thumbnail grid — click opens lightbox at that index */}
                      <div className="grid grid-cols-4 gap-1.5">
                        {items.map((item, idx) => (
                          <button
                            key={idx}
                            onClick={() => setLightbox({ items, startIndex: idx })}
                            className="relative aspect-square rounded overflow-hidden border border-maroon-100 hover:border-saffron-500 transition group"
                            aria-label={`Open ${item.type} ${idx + 1}`}
                          >
                            {item.type === "video" ? (
                              <>
                                <video
                                  src={item.url}
                                  className="w-full h-full object-cover"
                                  muted
                                  preload="metadata"
                                />
                                <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/10 transition">
                                  <Film className="w-4 h-4 text-white" />
                                </div>
                              </>
                            ) : (
                              <img src={item.url} alt="" className="w-full h-full object-cover" />
                            )}
                          </button>
                        ))}
                      </div>
                      <p className="inline-flex items-center gap-1.5 text-xs text-maroon-600 font-medium">
                        <Images className="w-3.5 h-3.5" />
                        {items.length} item{items.length !== 1 ? "s" : ""} in gallery
                      </p>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-maroon-400 italic">Gallery coming soon</p>
                  )}
                </div>
              </motion.div>
            </Reveal>
          );
        })}
      </div>

      {lightbox && (
        <Lightbox
          items={lightbox.items}
          startIndex={lightbox.startIndex}
          onClose={() => setLightbox(null)}
        />
      )}
    </section>
  );
}
