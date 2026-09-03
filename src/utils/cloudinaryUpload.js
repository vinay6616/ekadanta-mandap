/**
 * Upload an image or video file to Cloudinary using an unsigned upload preset.
 * Returns the secure URL of the uploaded file.
 *
 * Configure via Vite env vars (optional):
 *   VITE_CLOUDINARY_CLOUD_NAME    (default: "kd7sdzub")
 *   VITE_CLOUDINARY_UPLOAD_PRESET (default: "jbhovxmh")
 */
const CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "kd7sdzub";
const UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "jbhovxmh";

async function cloudinaryUpload(file, resourceType) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`,
    { method: "POST", body: formData }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Cloudinary upload failed (${res.status}): ${text || res.statusText}`
    );
  }

  const data = await res.json();
  if (!data.secure_url) {
    throw new Error("Cloudinary response missing secure_url");
  }
  return data.secure_url;
}

export async function uploadToCloudinary(file) {
  return cloudinaryUpload(file, "image");
}

export async function uploadVideoToCloudinary(file) {
  return cloudinaryUpload(file, "video");
}
