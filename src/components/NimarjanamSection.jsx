import React, { useState } from "react";
import { Images } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";
import AlbumGrid from "./AlbumGrid.jsx";

const toMediaItems = (images = [], videos = []) => [
  ...images.map((url) => ({ type: "image", url })),
  ...videos.map((url) => ({ type: "video", url })),
];

export default function NimarjanamSection() {
  const { content } = useContent();
  const [album, setAlbum] = useState(null); // { items, title } | null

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
                  <img src={n.coverImage} alt={`${n.year} nimarjanam`} className="w-full aspect-[3/4] object-cover" />
                  <div className="p-5">
                    <h3 className="text-xl font-bold text-maroon-900">{n.year}</h3>
                    <p className="text-sm text-maroon-700 mt-2">{n.note}</p>
                    {hasAlbum ? (
                      <button
                        onClick={() => setAlbum({ items, title: `Nimarjanam ${n.year}` })}
                        className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-maroon-800 hover:bg-maroon-900 text-white text-sm font-semibold rounded-full transition shadow-sm"
                      >
                        <Images className="w-4 h-4" />
                        View Album ({items.length})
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
