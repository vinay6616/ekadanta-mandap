import React, { useRef, useState } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { uploadToCloudinary } from "../../utils/cloudinaryUpload.js";

// value: array of image URLs (Cloudinary or other). onChange(newArray)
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
      alert("Some images could not be uploaded to Cloudinary, try again.");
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
            <img src={src} alt="" className="w-full h-16 object-cover rounded-md border border-maroon-200" />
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
        {loading ? "Uploading..." : "Add photos"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFiles}
      />
    </div>
  );
}
