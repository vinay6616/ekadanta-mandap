import React, { useState } from "react";
import { Images, Film } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";
import Lightbox from "./Lightbox.jsx";

const toMediaItems = (images = [], videos = []) => [
  ...images.map((url) => ({ type: "image", url })),
  ...videos.map((url) => ({ type: "video", url })),
];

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
            const items = toMediaItems(n.images, n.videos);
            const hasAlbum = items.length > 0;
            return (
              <Reveal key={n.id} delay={(i % 3) * 0.08}>
                <div className="rounded-2xl overflow-hidden bg-white border border-maroon-100 shadow-sm hover:shadow-lg transition-shadow">
                  <img src={n.coverImage} alt={`${n.year} nimarjanam`} className="w-full h-52 object-cover" />
                  <div className="p-5">
                    <h3 className="text-xl font-bold text-maroon-900">{n.year}</h3>
                    <p className="text-sm text-maroon-700 mt-2">{n.note}</p>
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
                          {items.length} item{items.length !== 1 ? "s" : ""} in album
                        </p>
                      </div>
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
