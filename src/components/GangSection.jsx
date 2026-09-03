import React, { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading } from "./Reveal.jsx";
import Lightbox from "./Lightbox.jsx";

const isVideoUrl = (url) =>
  typeof url === "string" &&
  /\.(mp4|mov|webm|mkv|avi)(?:\?.*)?$/i.test(url);

// Single media item carousel (photos or videos)
function MediaCarousel({ items, renderItem, autoDuration = 5, containerClassName = "" }) {
  const [active, setActive] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(true);
  const hasManuallyScrolled = useRef(false);
  const total = items.length;
  const isActiveVideo = isVideoUrl(items[active]);

  const goTo = useCallback(
    (idx) => {
      setActive(idx);
      hasManuallyScrolled.current = true;
      setAutoPlaying(false);
    },
    []
  );

  const prev = () => goTo((active - 1 + total) % total);
  const next = () => goTo((active + 1) % total);

  useEffect(() => {
    if (!autoPlaying || total <= 1) return;
    const delay = isActiveVideo ? 8 : autoDuration;
    const interval = setInterval(() => {
      setActive((a) => (a + 1) % total);
    }, delay * 1000);
    return () => clearInterval(interval);
  }, [autoPlaying, active, total, isActiveVideo, autoDuration]);

  useEffect(() => {
    if (!autoPlaying || !hasManuallyScrolled.current) return;
    const timeout = setTimeout(() => {
      hasManuallyScrolled.current = false;
      setAutoPlaying(true);
    }, 3000);
    return () => clearTimeout(timeout);
  }, [autoPlaying]);

  if (total === 0) return null;

  return (
    <div className="relative" onMouseEnter={() => setAutoPlaying(false)} onMouseLeave={() => { if (hasManuallyScrolled.current) setAutoPlaying(true); }}>
      <div className={`relative overflow-hidden rounded-2xl h-[460px] bg-maroon-100 ${containerClassName}`}>
        {items.map((item, i) => (
          <div
            key={i}
            className={`absolute inset-0 transition-opacity duration-500 ${i === active ? "opacity-100 z-10" : "opacity-0 z-0"}`}
          >
            {renderItem(item, i)}
          </div>
        ))}
      </div>

      {total > 1 && (
        <>
          <button onClick={prev} className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/80 hover:bg-white text-maroon-800 shadow flex items-center justify-center transition" aria-label="Previous">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={next} className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/80 hover:bg-white text-maroon-800 shadow flex items-center justify-center transition" aria-label="Next">
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {total > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {items.map((item, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`rounded-full transition-all ${i === active ? "w-6 h-2.5 bg-maroon-700" : "w-2.5 h-2.5 bg-maroon-200 hover:bg-maroon-400"}`}
              aria-label={`Go to item ${i + 1}`}
            />
          ))}
        </div>
      )}

      {total > 1 && (
        <div className="mx-12 mt-3 h-1 rounded-full bg-maroon-100 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-maroon-600 to-teal-500 transition-all duration-500" style={{ width: `${((active + 1) / total) * 100}%` }} />
        </div>
      )}
    </div>
  );
}

export default function GangSection() {
  const { content } = useContent();
  const photos = (content.gang || []).filter((src) => !isVideoUrl(src));
  const videos = content.gangVideos || [];
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const renderPhoto = (src, i) => (
    <img
      src={src}
      alt={`Gang photo ${i + 1}`}
      className="w-full h-full object-cover cursor-pointer"
      onClick={() => setLightboxOpen(true)}
    />
  );

  const renderVideo = (src, i) => (
    <div className="relative w-full h-full bg-black">
      <video
        src={src}
        controls
        autoPlay={i === 0}
        muted
        loop
        playsInline
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-16 h-16 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
          <Play className="w-7 h-7 text-white fill-white" />
        </div>
      </div>
    </div>
  );

  return (
    <section id="gang" className="max-w-6xl mx-auto px-6 py-20">
      <SectionHeading
        eyebrow="The Gang"
        title="Together, every year"
        description="The friends and volunteers who show up every year and make the celebration feel like home."
      />

      {/* Photo carousel */}
      {photos.length > 0 && (
        <MediaCarousel
          items={photos}
          renderItem={renderPhoto}
          autoDuration={5}
        />
      )}

      {/* Video carousel */}
      {videos.length > 0 && (
        <div className="mt-12">
          <h3 className="text-lg font-bold text-maroon-800 mb-4">Videos</h3>
          <MediaCarousel
            items={videos}
            renderItem={renderVideo}
            autoDuration={8}
          />
        </div>
      )}

      {lightboxOpen && (
        <Lightbox
          images={photos}
          startIndex={0}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </section>
  );
}
