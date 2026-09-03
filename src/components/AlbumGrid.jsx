import React, { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronLeft, ChevronRight, ChevronLeftCircle, Play, ImageIcon } from "lucide-react";

/**
 * AlbumGrid — two-step album viewer.
 *
 * Step 1: Thumbnail grid (photos + videos in upload order).
 *         Videos render only a poster/preview — NO autoplay.
 * Step 2: Lightbox focused on the clicked item, with prev/next/back-to-grid.
 *
 * Props:
 *   items      — array of { type: "image"|"video", url: string }
 *   title      — heading shown in the grid header
 *   onClose    — called when the user dismisses the entire modal
 *   initialIndex — which item to focus first (default 0)
 */
export default function AlbumGrid({ items, title = "Album", onClose, initialIndex = 0 }) {
  // 0 = grid view, otherwise the active item index (lightbox view)
  const [activeIndex, setActiveIndex] = useState(0);
  const videoRef = useRef(null);
  const total = items?.length || 0;

  // Pause any playing video whenever we leave the lightbox or switch items
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [activeIndex]);

  // Esc closes the entire modal; arrow keys navigate in lightbox mode
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (activeIndex > 0) {
        if (e.key === "ArrowRight") {
          setActiveIndex((i) => (i + 1) % total || 0);
        }
        if (e.key === "ArrowLeft") {
          setActiveIndex((i) => (i - 1 + total) % total || 0);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, total, onClose]);

  if (!total) return null;

  const current = items[activeIndex - 1]; // -1 → grid; index 0+ → that item
  const isVideo = current?.type === "video";
  const isGrid = activeIndex === 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        onClick={onClose}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/80 hover:text-white z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
          aria-label="Close album"
        >
          <X className="w-6 h-6" />
        </button>

        {isGrid ? (
          <motion.div
            key="grid"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl bg-gradient-to-b from-maroon-900 to-maroon-800 p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">{title}</h2>
                <p className="text-sm text-maroon-200 mt-1">
                  {total} item{total !== 1 ? "s" : ""} · tap to view
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {items.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveIndex(idx + 1)} // +1 because 0 = grid
                  className="group relative aspect-square rounded-lg overflow-hidden border-2 border-transparent hover:border-saffron-400 transition shadow-md"
                  aria-label={`Open ${item.type} ${idx + 1}`}
                >
                  {item.type === "video" ? (
                    <>
                      {/* Video element WITHOUT autoplay — just a preview frame */}
                      <video
                        src={item.url}
                        className="w-full h-full object-cover"
                        muted
                        preload="metadata"
                        playsInline
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/20 transition">
                        <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
                          <Play className="w-5 h-5 text-maroon-800 fill-maroon-800 ml-0.5" />
                        </div>
                      </div>
                    </>
                  ) : (
                    <img
                      src={item.url}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  )}

                  {/* Item number badge */}
                  <span className="absolute top-1.5 left-1.5 bg-black/60 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded">
                    {idx + 1}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="lightbox"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center justify-center w-full max-w-6xl"
          >
            {/* Media display */}
            <div className="relative w-full max-h-[80vh] flex items-center justify-center">
              {isVideo ? (
                <video
                  ref={videoRef}
                  src={current.url}
                  controls
                  autoPlay
                  className="max-h-[80vh] max-w-full rounded-lg shadow-2xl"
                />
              ) : (
                <motion.img
                  key={current.url}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  src={current.url}
                  alt=""
                  className="max-h-[80vh] max-w-full rounded-lg shadow-2xl object-contain"
                />
              )}
            </div>

            {/* Controls row */}
            <div className="flex items-center justify-between gap-4 mt-4 w-full px-2 sm:px-6">
              <button
                onClick={() => setActiveIndex(0)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
                aria-label="Back to album grid"
              >
                <ChevronLeftCircle className="w-4 h-4" />
                Back to album grid
              </button>

              <span className="text-white/70 text-sm">
                {activeIndex} / {total}
              </span>

              <div className="flex gap-2">
                <button
                  onClick={() => setActiveIndex((i) => (i - 2 + total) % total + 1)}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setActiveIndex((i) => (i % total) + 1)}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
                  aria-label="Next"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
