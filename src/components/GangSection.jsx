import React, { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading } from "./Reveal.jsx";
import Lightbox from "./Lightbox.jsx";

const isVideoUrl = (url) =>
  typeof url === "string" &&
  /\.(mp4|mov|webm|mkv|avi)(?:\?.*)?$/i.test(url);

export default function GangSection() {
  const { content } = useContent();
  const gang = content.gang || [];
  const [active, setActive] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const hasManuallyScrolled = useRef(false);
  const total = gang.length;

  const isActiveVideo = isVideoUrl(gang[active]);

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

  // Auto-advance every 5 seconds (videos get more time)
  useEffect(() => {
    if (!autoPlaying || total <= 1) return;
    const delay = isActiveVideo ? 8000 : 4000;
    const interval = setInterval(() => {
      setActive((a) => (a + 1) % total);
    }, delay);
    return () => clearInterval(interval);
  }, [autoPlaying, active, total, isActiveVideo]);

  // Resume auto-play after 3s of inactivity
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
    <section id="gang" className="max-w-6xl mx-auto px-6 py-20">
      <SectionHeading
        eyebrow="The Gang"
        title="Together, every year"
        description="The friends and volunteers who show up every year and make the celebration feel like home."
      />

      <div
        className="relative max-w-3xl mx-auto"
        onMouseEnter={() => setAutoPlaying(false)}
        onMouseLeave={() => {
          if (hasManuallyScrolled.current) setAutoPlaying(true);
        }}
      >
        {/* Media — one at a time, sides clipped */}
        <div className="relative overflow-hidden rounded-2xl h-[460px] bg-maroon-100">
          {gang.map((src, i) => {
            const video = isVideoUrl(src);
            return (
              <div
                key={i}
                className={`absolute inset-0 transition-opacity duration-500 ${
                  i === active ? "opacity-100 z-10" : "opacity-0 z-0"
                }`}
              >
                {video ? (
                  <video
                    src={src}
                    controls
                    autoPlay={i === active}
                    muted
                    loop
                    playsInline
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={(e) => {
                      if (e.currentTarget.paused) {
                        e.currentTarget.play();
                      } else {
                        e.currentTarget.pause();
                      }
                    }}
                  />
                ) : (
                  <img
                    src={src}
                    alt={`Gang photo ${i + 1}`}
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={() => setLightboxOpen(true)}
                  />
                )}
                {/* Play indicator for videos */}
                {video && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                      <Play className="w-7 h-7 text-white fill-white" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Prev / Next arrows */}
        {total > 1 && (
          <>
            <button
              onClick={prev}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/80 hover:bg-white text-maroon-800 shadow flex items-center justify-center transition"
              aria-label="Previous"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={next}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/80 hover:bg-white text-maroon-800 shadow flex items-center justify-center transition"
              aria-label="Next"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Dot indicators */}
        {total > 1 && (
          <div className="flex justify-center gap-2 mt-4">
            {gang.map((src, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                className={`rounded-full transition-all ${
                  i === active
                    ? "w-6 h-2.5 bg-maroon-700"
                    : "w-2.5 h-2.5 bg-maroon-200 hover:bg-maroon-400"
                }`}
                aria-label={`Go to ${isVideoUrl(src) ? "video" : "photo"} ${i + 1}`}
              />
            ))}
          </div>
        )}

        {/* Progress bar */}
        {total > 1 && (
          <div className="mx-12 mt-3 h-1 rounded-full bg-maroon-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-maroon-600 to-teal-500 transition-all duration-500"
              style={{ width: `${((active + 1) / total) * 100}%` }}
            />
          </div>
        )}
      </div>

      {/* Lightbox — only for images, not videos */}
      {lightboxOpen && !isVideoUrl(gang[active]) && (
        <Lightbox
          images={gang.filter((src) => !isVideoUrl(src))}
          startIndex={active}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </section>
  );
}
