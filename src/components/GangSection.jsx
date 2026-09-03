import React, { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, Play, Images } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading } from "./Reveal.jsx";
import Lightbox from "./Lightbox.jsx";

/**
 * Shared media carousel — accepts items as { type: "image"|"video", url: string }[].
 * Pauses the current video whenever the user navigates to a different slide.
 *
 * Props:
 *   items         — array of { type, url }
 *   autoDuration  — seconds per slide for images (default 5)
 *   containerClassName
 *   onItemClick   — optional (item, index) => void (fires when user clicks a slide)
 */
function MediaCarousel({
  items,
  autoDuration = 5,
  containerClassName = "",
  onItemClick,
  showThumbnails = true,
}) {
  const [active, setActive] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(true);
  const hasManuallyScrolled = useRef(false);
  const videoRef = useRef(null);
  const total = items.length;

  const isActiveVideo = items[active]?.type === "video";

  // Pause video when navigating to a new slide
  const goTo = useCallback(
    (idx) => {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
      setActive(idx);
      hasManuallyScrolled.current = true;
      setAutoPlaying(false);
    },
    []
  );

  const prev = () => goTo((active - 1 + total) % total);
  const next = () => goTo((active + 1) % total);

  // Auto-advance
  useEffect(() => {
    if (!autoPlaying || total <= 1) return;
    const delay = isActiveVideo ? 8 : autoDuration;
    const interval = setInterval(() => {
      setActive((a) => (a + 1) % total);
    }, delay * 1000);
    return () => clearInterval(interval);
  }, [autoPlaying, active, total, isActiveVideo, autoDuration]);

  // Resume auto-play after inactivity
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
    <div
      className="relative"
      onMouseEnter={() => setAutoPlaying(false)}
      onMouseLeave={() => { if (hasManuallyScrolled.current) setAutoPlaying(true); }}
    >
      {/* Main media display */}
      <div className={`relative overflow-hidden rounded-2xl h-[460px] bg-maroon-100 ${containerClassName}`}>
        {items.map((it, i) => (
          <div
            key={i}
            className={`absolute inset-0 transition-opacity duration-500 ${
              i === active ? "opacity-100 z-10" : "opacity-0 z-0"
            }`}
          >
            {it.type === "video" ? (
              <div className="relative w-full h-full bg-black">
                <video
                  ref={i === active ? videoRef : undefined}
                  src={it.url}
                  controls
                  autoPlay={i === active}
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
            ) : (
              <img
                src={it.url}
                alt=""
                className={`w-full h-full object-cover ${onItemClick ? "cursor-pointer" : ""}`}
                onClick={() => onItemClick?.(it, i)}
              />
            )}
          </div>
        ))}
      </div>

      {/* Navigation arrows */}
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

      {/* Thumbnail strip */}
      {total > 1 && showThumbnails && (
        <div className="flex justify-center gap-2 mt-4">
          {items.map((it, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`rounded-full transition-all overflow-hidden ${
                i === active ? "w-6 h-6 ring-2 ring-maroon-700" : "w-2.5 h-2.5 bg-maroon-200 hover:bg-maroon-400"
              }`}
              aria-label={`Go to item ${i + 1}`}
            >
              {it.type === "video" ? (
                <div className="w-full h-full bg-maroon-800 flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 text-white fill-white" />
                </div>
              ) : (
                <img src={it.url} alt="" className="w-full h-full object-cover rounded-full" />
              )}
            </button>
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
  );
}

export default function GangSection() {
  const { content } = useContent();

  const rawPhotos = content.gang || [];
  const rawVideos = content.gangVideos || [];

  // Filter out any video URLs accidentally stored in gang array
  const isVideoUrl = (url) =>
    /\.(mp4|mov|webm|mkv|avi)(?:\?.*)?$/i.test(url);

  const photos = rawPhotos
    .filter((url) => !isVideoUrl(url))
    .map((url) => ({ type: "image", url }));
  const videos = rawVideos.map((url) => ({ type: "video", url }));

  const [lightbox, setLightbox] = useState(null); // { items, startIndex }

  return (
    <section id="gang" className="max-w-6xl mx-auto px-6 py-20">
      <SectionHeading
        eyebrow="The Gang"
        title="Together, every year"
        description="The friends and volunteers who show up every year and make the celebration feel like home."
      />

      {/* Photo carousel — View Album button opens lightbox */}
      {photos.length > 0 && (
        <>
          <MediaCarousel
            items={photos}
            autoDuration={5}
            showThumbnails={false}
            onItemClick={(_, i) => setLightbox({ items: photos, startIndex: i })}
          />
          <div className="flex justify-center mt-4">
            <button
              onClick={() => setLightbox({ items: photos, startIndex: 0 })}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-maroon-800 hover:bg-maroon-900 text-white text-sm font-semibold rounded-full transition shadow-sm"
            >
              <Images className="w-4 h-4" />
              View Album ({photos.length})
            </button>
          </div>
        </>
      )}

      {/* Video carousel */}
      {videos.length > 0 && (
        <div className="mt-12">
          <h3 className="text-lg font-bold text-maroon-800 mb-4">Videos</h3>
          <MediaCarousel items={videos} autoDuration={8} />
        </div>
      )}

      {/* Lightbox for photo gallery */}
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
