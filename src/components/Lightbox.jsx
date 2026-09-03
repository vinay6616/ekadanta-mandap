import React, { useEffect, useState, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Lightbox — displays a combined photo/video gallery.
 *
 * Props:
 *   items      — array of { type: "image"|"video", url: string }
 *   startIndex — which item to show first (default 0)
 *   onClose    — called when user dismisses
 *   videoRef   — optional ref to the <video> element (for external pause control)
 */
export default function Lightbox({ items, startIndex = 0, onClose, videoRef: externalVideoRef }) {
  const [index, setIndex] = useState(startIndex);
  const internalVideoRef = useRef(null);
  const videoRef = externalVideoRef || internalVideoRef;

  // Sync when startIndex changes (e.g. clicking a different thumbnail)
  useEffect(() => {
    setIndex(startIndex);
  }, [startIndex]);

  // Pause video whenever the index changes (nav or external trigger)
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [index, videoRef]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % items.length);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items.length, onClose]);

  if (!items?.length) return null;

  const current = items[index];
  const isVideo = current?.type === "video";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center"
        onClick={onClose}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-white/80 hover:text-white z-10"
          aria-label="Close"
        >
          <X className="w-8 h-8" />
        </button>

        {/* Prev button */}
        {items.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIndex((i) => (i - 1 + items.length) % items.length);
            }}
            className="absolute left-3 sm:left-6 text-white/80 hover:text-white z-10"
            aria-label="Previous"
          >
            <ChevronLeft className="w-10 h-10" />
          </button>
        )}

        {/* Next button */}
        {items.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIndex((i) => (i + 1) % items.length);
            }}
            className="absolute right-3 sm:right-6 text-white/80 hover:text-white z-10"
            aria-label="Next"
          >
            <ChevronRight className="w-10 h-10" />
          </button>
        )}

        {/* Media */}
        <motion.div
          key={index}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-center max-h-[85vh] max-w-[90vw]"
        >
          {isVideo ? (
            <video
              ref={videoRef}
              src={current.url}
              controls
              autoPlay
              className="max-h-[80vh] max-w-[90vw] rounded-lg shadow-2xl"
            />
          ) : (
            <img
              src={current.url}
              alt=""
              className="max-h-[85vh] max-w-[90vw] rounded-lg shadow-2xl object-contain"
            />
          )}
        </motion.div>

        {/* Counter */}
        {items.length > 1 && (
          <div className="absolute bottom-5 text-white/70 text-sm">
            {index + 1} / {items.length}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
