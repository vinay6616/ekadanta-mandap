import React, { useRef, useState } from "react";
import { Upload, Loader2, Film } from "lucide-react";
import { uploadToCloudinary } from "../../utils/cloudinaryUpload.js";

const isVideoUrl = (url) =>
  typeof url === "string" &&
  /\.(mp4|mov|webm|mkv|avi)(?:\?.*)?$/i.test(url);

export default function ImageUploader({ value, onChange, label = "Image" }) {
  const inputRef = useRef(null);
  const [loading, setLoading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const url = await uploadToCloudinary(file);
      onChange(url);
    } catch (err) {
      console.error(err);
      alert("Could not upload that file to Cloudinary, try another one.");
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-2">
      {label && <p className="text-sm font-medium text-maroon-700">{label}</p>}
      <div className="flex items-center gap-3">
        {value ? (
          isVideoUrl(value) ? (
            <video
              src={value}
              controls
              className="w-20 h-20 rounded-lg object-cover border border-maroon-200"
            />
          ) : (
            <img
              src={value}
              alt="preview"
              className="w-20 h-20 rounded-lg object-cover border border-maroon-200"
            />
          )
        ) : (
          <div className="w-20 h-20 rounded-lg bg-maroon-50 border border-dashed border-maroon-300 flex flex-col items-center justify-center text-maroon-300 text-xs">
            <Film className="w-4 h-4 mb-0.5" />
            <span>No media</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-maroon-700 text-white text-sm font-medium hover:bg-maroon-800 disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {loading ? "Uploading..." : "Upload"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={handleFile}
        />
      </div>
    </div>
  );
}
