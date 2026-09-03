import React, { useState } from "react";
import { motion } from "framer-motion";
import { Images } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";
import AlbumGrid from "./AlbumGrid.jsx";

const toMediaItems = (images = [], videos = []) => [
  ...images.map((url) => ({ type: "image", url })),
  ...videos.map((url) => ({ type: "video", url })),
];

export default function IdolsSection() {
  const { content } = useContent();
  // album = { items, title } | null
  const [album, setAlbum] = useState(null);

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
                    <button
                      onClick={() => setAlbum({ items, title: `${idol.year} · ${idol.donor}` })}
                      className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-maroon-800 hover:bg-maroon-900 text-white text-sm font-semibold rounded-full transition shadow-sm"
                    >
                      <Images className="w-4 h-4" />
                      View Album ({items.length})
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

      {album && (
        <AlbumGrid
          items={album.items}
          title={album.title}
          onClose={() => setAlbum(null)}
        />
      )}
    </section>
  );
}
