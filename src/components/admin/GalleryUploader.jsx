import React, { useRef, useState } from "react";
import { Upload, X, Loader2, Film } from "lucide-react";
import { uploadToCloudinary } from "../../utils/cloudinaryUpload.js";

const isVideoUrl = (url) =>
  typeof url === "string" &&
  /\.(mp4|mov|webm|mkv|avi)(?:\?.*)?$/i.test(url);

// value: array of media URLs (images or videos from Cloudinary). onChange(newArray)
export default function GalleryUploader({ value = [], onChange }) {
  const inputRef = useRef(null);
  const [loading, setLoading] = useState(false);

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setLoading(true);
    try {
      const urls = await Promise.all(files.map((f) => uploadToCloudinary(f)));
      onChange([...value, ...urls]);
    } catch (err) {
      console.error(err);
      alert("Some files could not be uploaded to Cloudinary, try again.");
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  const removeAt = (idx) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
        {value.map((src, idx) => (
          <div key={idx} className="relative group">
            {isVideoUrl(src) ? (
              <div className="relative w-full h-16 rounded-md overflow-hidden border border-maroon-200 bg-maroon-100">
                <video src={src} className="w-full h-full object-cover" muted preload="metadata" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <Film className="w-5 h-5 text-white drop-shadow" />
                </div>
              </div>
            ) : (
              <img
                src={src}
                alt=""
                className="w-full h-16 object-cover rounded-md border border-maroon-200"
              />
            )}
            <button
              type="button"
              onClick={() => removeAt(idx)}
              className="absolute -top-2 -right-2 bg-maroon-700 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition"
              title="Remove"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={loading}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-maroon-100 text-maroon-800 text-sm font-medium hover:bg-maroon-200 disabled:opacity-60"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
        {loading ? "Uploading..." : "Add photos / videos"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={handleFiles}
      />
    </div>
  );
}
