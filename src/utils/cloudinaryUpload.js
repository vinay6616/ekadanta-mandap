/**
 * Upload an image file to Cloudinary using an unsigned upload preset.
 * Returns the secure URL of the uploaded image.
 *
 * Configure via Vite env vars (optional) or override in code:
 *   VITE_CLOUDINARY_CLOUD_NAME   (default: "kd7sdzub")
 *   VITE_CLOUDINARY_UPLOAD_PRESET (default: "jbhovxmh")
 */
const CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "kd7sdzub";
const UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "jbhovxmh";

export async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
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
