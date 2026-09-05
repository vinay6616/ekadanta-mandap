/**
 * Telegram Webhook → Cloudinary → Supabase (site_content)
 * -----------------------------------------------
 * Vercel Serverless Function (Node.js runtime).
 *
 * Bot caption commands:
 *   idol <year> cover                          → set coverImage of that year's idol
 *   idol <year> album                          → append to idol.images / idol.videos
 *   nimarjanam <year> cover                    → set coverImage of that year's nimarjanam
 *   nimarjanam <year> album                    → append to nimarjanam.images / videos
 *   gang                                       → append to content.gang
 *   auction <year> cover                       → set coverImage of that year's auction
 *   member <name> photo                        → set photo of matching member
 *
 * Required env vars (set in Vercel dashboard):
 *   TELEGRAM_BOT_TOKEN
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_KEY
 *   CLOUDINARY_CLOUD_NAME
 *   CLOUDINARY_UPLOAD_PRESET
 */

import { createClient } from "@supabase/supabase-js";
import nodeFetch from "node-fetch";

export const config = {
  // Node.js runtime (default for Vercel, but pinned explicitly)
  runtime: "nodejs",
};

// ---------- helpers ----------

const HELP_TEXT =
  "Caption ఇలా రాయండి:\\n" +
  "• idol 2026 cover\\n" +
  "• idol 2026 album\\n" +
  "• nimarjanam 2025 cover\\n" +
  "• nimarjanam 2025 album\\n" +
  "• gang\\n" +
  "• auction 2026 cover\\n" +
  "• member Rakesh photo";

async function telegramReply(chatId, text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error("[telegram-webhook] TELEGRAM_BOT_TOKEN missing");
    return;
  }
  try {
    await nodeFetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: text.slice(0, 4000), // Telegram hard limit
      }),
    });
  } catch (err) {
    console.error("[telegram-webhook] reply failed:", err);
  }
}

function maskToken(token) {
  if (!token || token.length < 10) return "***";
  return token.slice(0, 10) + "***" + token.slice(-4);
}

async function getTelegramFile(fileId) {
  console.log("[telegram-webhook] getTelegramFile called with fileId:", fileId);
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN missing");
  }
  
  // 1) getFile
  const getFileUrl = `https://api.telegram.org/bot${maskToken(token)}/getFile?file_id=${fileId}`;
  console.log("[telegram-webhook] Calling Telegram getFile API...");
  console.log("[telegram-webhook] getFile URL (token masked):", getFileUrl);
  
  let fileInfoRes;
  try {
    fileInfoRes = await nodeFetch(getFileUrl.replace(maskToken(token), token));
  } catch (err) {
    console.error("[telegram-webhook] getFile fetch error:", err.message, err.stack);
    throw new Error(`Telegram getFile fetch failed: ${err.message}`);
  }
  console.log("[telegram-webhook] getFile response status:", fileInfoRes.status);
  
  const fileInfo = await fileInfoRes.json();
  console.log("[telegram-webhook] getFile response body:", JSON.stringify(fileInfo));
  
  if (!fileInfo.ok || !fileInfo.result?.file_path) {
    throw new Error(
      `Telegram getFile failed: ${fileInfo.description || "unknown"}`
    );
  }
  const filePath = fileInfo.result.file_path;
  console.log("[telegram-webhook] Got file path:", filePath);

  // 2) download bytes
  const downloadUrl = `https://api.telegram.org/file/bot${maskToken(token)}/file/${filePath}`;
  console.log("[telegram-webhook] Downloading file from Telegram...");
  console.log("[telegram-webhook] download URL (token masked):", downloadUrl);
  
  let dlRes;
  try {
    dlRes = await nodeFetch(downloadUrl.replace(maskToken(token), token));
  } catch (err) {
    console.error("[telegram-webhook] file download fetch error:", err.message, err.stack);
    throw new Error(`Telegram file download fetch failed: ${err.message}`);
  }
  console.log("[telegram-webhook] File download response status:", dlRes.status);
  if (!dlRes.ok) {
    throw new Error(`Telegram file download failed: ${dlRes.status}`);
  }
  const arrayBuffer = await dlRes.arrayBuffer();
  console.log("[telegram-webhook] Downloaded file, size:", arrayBuffer.byteLength, "bytes");
  return { arrayBuffer, filePath };
}

async function uploadToCloudinary(arrayBuffer, filePath, resourceType) {
  console.log("[telegram-webhook] uploadToCloudinary called, resourceType:", resourceType);
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    const missing = [];
    if (!cloudName) missing.push("CLOUDINARY_CLOUD_NAME");
    if (!uploadPreset) missing.push("CLOUDINARY_UPLOAD_PRESET");
    throw new Error(`Cloudinary env vars missing: ${missing.join(", ")}`);
  }
  console.log("[telegram-webhook] Cloudinary config - cloudName:", cloudName, ", uploadPreset:", uploadPreset);

  const ext = (filePath.split(".").pop() || "bin").toLowerCase();
  const mime = resourceType === "video" ? `video/${ext === "mp4" ? "mp4" : "mp4"}` : `image/${ext}`;
  console.log("[telegram-webhook] File extension:", ext, ", MIME type:", mime);
  
  const blob = new Blob([arrayBuffer], { type: mime });
  const file = new File([blob], `tg_${Date.now()}.${ext}`, { type: mime });

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
  console.log("[telegram-webhook] Uploading to Cloudinary endpoint:", endpoint);
  const res = await nodeFetch(endpoint, { method: "POST", body: formData });
  console.log("[telegram-webhook] Cloudinary upload response status:", res.status);
  
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Cloudinary upload failed (${res.status}): ${t || res.statusText}`);
  }
  const data = await res.json();
  console.log("[telegram-webhook] Cloudinary response body:", JSON.stringify(data).slice(0, 500));
  
  if (!data.secure_url) throw new Error("Cloudinary response missing secure_url");
  console.log("[telegram-webhook] Cloudinary upload successful, URL:", data.secure_url);
  return data.secure_url;
}

// ---------- Supabase merge helpers ----------

function getSupabase() {
  console.log("[telegram-webhook] getSupabase called");
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  console.log("[telegram-webhook] Supabase env vars - URL present:", !!url, ", KEY present:", !!key);
  
  if (!url || !key) {
    const missing = [];
    if (!url) missing.push("SUPABASE_URL");
    if (!key) missing.push("SUPABASE_SERVICE_KEY");
    throw new Error(`Supabase env vars missing: ${missing.join(", ")}`);
  }
  console.log("[telegram-webhook] Creating Supabase client");
  return createClient(url, key, { auth: { persistSession: false } });
}

async function loadSiteContent(supabase) {
  console.log("[telegram-webhook] loadSiteContent called");
  const { data, error } = await supabase
    .from("site_content")
    .select("data")
    .eq("id", 1)
    .maybeSingle();
  if (error) {
    console.error("[telegram-webhook] site_content read failed:", error);
    throw new Error(`site_content read failed: ${error.message}`);
  }
  console.log("[telegram-webhook] site_content read successful, data present:", !!data);
  return data?.data || {};
}

async function saveSiteContent(supabase, newData) {
  console.log("[telegram-webhook] saveSiteContent called, data keys:", Object.keys(newData || {}));
  const { error } = await supabase
    .from("site_content")
    .upsert(
      { id: 1, data: newData, updated_at: new Date().toISOString() },
      { onConflict: "id" }
    );
  if (error) {
    console.error("[telegram-webhook] site_content write failed:", error);
    throw new Error(`site_content write failed: ${error.message}`);
  }
  console.log("[telegram-webhook] site_content write successful");
}

// ---------- caption parsing ----------

const PATTERNS = [
  { regex: /^idol\s+(\d{4})\s+cover$/i, kind: "idol_cover" },
  { regex: /^idol\s+(\d{4})\s+album$/i, kind: "idol_album" },
  { regex: /^nimarjanam\s+(\d{4})\s+cover$/i, kind: "nim_cover" },
  { regex: /^nimarjanam\s+(\d{4})\s+album$/i, kind: "nim_album" },
  { regex: /^gang$/i, kind: "gang" },
  { regex: /^auction\s+(\d{4})\s+cover$/i, kind: "auction_cover" },
  { regex: /^member\s+(.+?)\s+photo$/i, kind: "member_photo" },
];

function parseCaption(caption) {
  console.log("[telegram-webhook] parseCaption called with:", JSON.stringify(caption));
  if (!caption || typeof caption !== "string") {
    console.log("[telegram-webhook] parseCaption: invalid caption, returning null");
    return null;
  }
  const trimmed = caption.trim();
  console.log("[telegram-webhook] parseCaption trimmed:", JSON.stringify(trimmed));
  for (const p of PATTERNS) {
    const m = trimmed.match(p.regex);
    if (m) {
      console.log("[telegram-webhook] parseCaption matched pattern:", p.kind, ", arg:", m[1]);
      return { kind: p.kind, arg: m[1] };
    }
  }
  console.log("[telegram-webhook] parseCaption: no pattern matched, returning null");
  return null;
}

// ---------- apply edit (merge) ----------

function applyEdit(content, parsed, url, isVideo) {
  console.log("[telegram-webhook] applyEdit called, parsed:", JSON.stringify(parsed), ", isVideo:", isVideo, ", url present:", !!url);
  // Ensure required arrays/objects exist
  if (!content.idols) content.idols = [];
  if (!content.nimarjanam) content.nimarjanam = [];
  if (!content.auctions) content.auctions = [];
  if (!content.members) content.members = [];
  if (!content.gang) content.gang = [];
  if (!content.gangVideos) content.gangVideos = [];

  switch (parsed.kind) {
    case "idol_cover": {
      const year = String(parsed.arg);
      console.log("[telegram-webhook] applyEdit idol_cover, year:", year);
      let idol = content.idols.find((i) => String(i.year) === year);
      if (!idol) {
        console.log("[telegram-webhook] applyEdit creating new idol entry for year:", year);
        idol = {
          id: `idol-tg-${Date.now()}`,
          year,
          date: "",
          donor: "",
          status: "past",
          coverImage: "",
          images: [],
          videos: [],
        };
        content.idols.unshift(idol);
      }
      idol.coverImage = url;
      console.log("[telegram-webhook] applyEdit set idol coverImage to:", url);
      return { ok: true, label: `idol ${year} cover` };
    }
    case "idol_album": {
      const year = String(parsed.arg);
      console.log("[telegram-webhook] applyEdit idol_album, year:", year);
      let idol = content.idols.find((i) => String(i.year) === year);
      if (!idol) {
        console.log("[telegram-webhook] applyEdit creating new idol entry for year:", year);
        idol = {
          id: `idol-tg-${Date.now()}`,
          year,
          date: "",
          donor: "",
          status: "past",
          coverImage: "",
          images: [],
          videos: [],
        };
        content.idols.unshift(idol);
      }
      if (!Array.isArray(idol.images)) idol.images = [];
      if (!Array.isArray(idol.videos)) idol.videos = [];
      if (isVideo) idol.videos.push(url);
      else idol.images.push(url);
      console.log("[telegram-webhook] applyEdit added to idol", isVideo ? "videos" : "images", "array");
      return { ok: true, label: `idol ${year} album` };
    }
    case "nim_cover": {
      const year = String(parsed.arg);
      console.log("[telegram-webhook] applyEdit nimarjanam_cover, year:", year);
      let entry = content.nimarjanam.find((i) => String(i.year) === year);
      if (!entry) {
        console.log("[telegram-webhook] applyEdit creating new nimarjanam entry for year:", year);
        entry = {
          id: `nim-tg-${Date.now()}`,
          year,
          note: "",
          coverImage: "",
          images: [],
          videos: [],
        };
        content.nimarjanam.unshift(entry);
      }
      entry.coverImage = url;
      console.log("[telegram-webhook] applyEdit set nimarjanam coverImage to:", url);
      return { ok: true, label: `nimarjanam ${year} cover` };
    }
    case "nim_album": {
      const year = String(parsed.arg);
      console.log("[telegram-webhook] applyEdit nimarjanam_album, year:", year);
      let entry = content.nimarjanam.find((i) => String(i.year) === year);
      if (!entry) {
        console.log("[telegram-webhook] applyEdit creating new nimarjanam entry for year:", year);
        entry = {
          id: `nim-tg-${Date.now()}`,
          year,
          note: "",
          coverImage: "",
          images: [],
          videos: [],
        };
        content.nimarjanam.unshift(entry);
      }
      if (!Array.isArray(entry.images)) entry.images = [];
      if (!Array.isArray(entry.videos)) entry.videos = [];
      if (isVideo) entry.videos.push(url);
      else entry.images.push(url);
      console.log("[telegram-webhook] applyEdit added to nimarjanam", isVideo ? "videos" : "images", "array");
      return { ok: true, label: `nimarjanam ${year} album` };
    }
    case "gang": {
      console.log("[telegram-webhook] applyEdit gang, isVideo:", isVideo);
      if (isVideo) content.gangVideos.push(url);
      else content.gang.push(url);
      console.log("[telegram-webhook] applyEdit added to gang", isVideo ? "videos" : "photos", "array");
      return { ok: true, label: `gang ${isVideo ? "video" : "photo"}` };
    }
    case "auction_cover": {
      const year = String(parsed.arg);
      console.log("[telegram-webhook] applyEdit auction_cover, year:", year);
      let entry = content.auctions.find((i) => String(i.year) === year);
      if (!entry) {
        console.log("[telegram-webhook] applyEdit creating new auction entry for year:", year);
        entry = {
          id: `auc-tg-${Date.now()}`,
          year,
          amount: "",
          wonBy: "",
          coverImage: "",
          description: "",
        };
        content.auctions.unshift(entry);
      }
      entry.coverImage = url;
      console.log("[telegram-webhook] applyEdit set auction coverImage to:", url);
      return { ok: true, label: `auction ${year} cover` };
    }
    case "member_photo": {
      const name = parsed.arg.trim().toLowerCase();
      console.log("[telegram-webhook] applyEdit member_photo, name:", name);
      const member = content.members.find(
        (m) => (m.name || "").trim().toLowerCase() === name
      );
      if (!member) {
        console.log("[telegram-webhook] applyEdit member not found:", name);
        return { ok: false, label: `member "${parsed.arg}" not found` };
      }
      member.photo = url;
      console.log("[telegram-webhook] applyEdit set member photo to:", url);
      return { ok: true, label: `member ${member.name} photo` };
    }
    default:
      console.log("[telegram-webhook] applyEdit unknown command:", parsed.kind);
      return { ok: false, label: "Unknown command" };
  }
}

// ---------- handler ----------

export default async function handler(req, res) {
  console.log("[telegram-webhook] FUNCTION INVOKED. Method:", req.method, "Path:", req.url);

  if (req.method !== "POST") {
    console.log("[telegram-webhook] EARLY-RETURN: Method not allowed:", req.method);
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Telegram requires a quick 200 to acknowledge receipt.
  // We do the heavy work and reply via sendMessage asynchronously.
  res.status(200).json({ ok: true });
  console.log("[telegram-webhook] Sent 200 OK to Telegram");

  const update = req.body || {};
  console.log("[telegram-webhook] Received update body (truncated):", JSON.stringify(update).slice(0, 2000));
  
  const message = update.message;
  console.log("[telegram-webhook] update keys:", Object.keys(update), "hasMessage:", !!message);
  if (!message) {
    console.log("[telegram-webhook] EARLY-RETURN: no message in update body");
    return;
  }

  const chatId = message.chat?.id;
  const caption = (message.caption || "").trim();
  console.log("[telegram-webhook] chatId:", chatId, "caption:", JSON.stringify(caption));

  try {
    if (!chatId) {
      console.log("[telegram-webhook] EARLY-RETURN: no chatId");
      return;
    }

    // Determine media type & file id
    let resourceType = null;
    let fileId = null;
    if (Array.isArray(message.photo) && message.photo.length) {
      // pick highest resolution
      console.log("[telegram-webhook] Found photo array, length:", message.photo.length);
      message.photo.sort((a, b) => (b.file_size || 0) - (a.file_size || 0));
      resourceType = "image";
      fileId = message.photo[0].file_id;
      console.log("[telegram-webhook] Selected photo with file_id:", fileId, "size:", message.photo[0].file_size);
    } else if (message.video) {
      resourceType = "video";
      fileId = message.video.file_id;
      console.log("[telegram-webhook] Found video with file_id:", fileId);
    }

    console.log("[telegram-webhook] resourceType:", resourceType, "fileId:", fileId);

    if (!resourceType || !fileId) {
      console.log("[telegram-webhook] EARLY-RETURN: no photo/video in message");
      await telegramReply(
        chatId,
        "⚠️ Please send a photo or video with a caption.\n\n" + HELP_TEXT
      );
      return;
    }

    if (!caption) {
      console.log("[telegram-webhook] EARLY-RETURN: empty caption");
      await telegramReply(chatId, "⚠️ Caption is required.\n\n" + HELP_TEXT);
      return;
    }

    const parsed = parseCaption(caption);
    console.log("[telegram-webhook] parsed caption:", JSON.stringify(parsed));
    if (!parsed) {
      console.log("[telegram-webhook] EARLY-RETURN: invalid caption format");
      await telegramReply(
        chatId,
        "⚠️ Caption format తప్పుగా ఉంది.\n\n" + HELP_TEXT
      );
      return;
    }

    // 1) Download from Telegram
    console.log("[telegram-webhook] STEP 1: Downloading file from Telegram");
    const { arrayBuffer, filePath } = await getTelegramFile(fileId);

    // 2) Upload to Cloudinary
    console.log("[telegram-webhook] STEP 2: Uploading to Cloudinary");
    const url = await uploadToCloudinary(arrayBuffer, filePath, resourceType);

    // 3) Read latest content from Supabase (MERGE: read-modify-write)
    console.log("[telegram-webhook] STEP 3: Reading from Supabase");
    const supabase = getSupabase();
    const content = await loadSiteContent(supabase);

    // 4) Apply edit locally
    console.log("[telegram-webhook] STEP 4: Applying edit locally");
    const result = applyEdit(content, parsed, url, resourceType === "video");
    if (!result.ok) {
      console.log("[telegram-webhook] STEP 4 FAILED: applyEdit returned not ok:", result.label);
      await telegramReply(chatId, `❌ ${result.label}`);
      return;
    }

    // 5) Write back (only this row was modified)
    console.log("[telegram-webhook] STEP 5: Writing to Supabase");
    await saveSiteContent(supabase, content);

    console.log("[telegram-webhook] STEP 5 COMPLETE: Successfully processed update");
    await telegramReply(chatId, `✅ Added to ${result.label}`);
  } catch (err) {
    console.error("[telegram-webhook] UNHANDLED ERROR:", err);
    console.error("[telegram-webhook] Error stack:", err.stack);
    if (chatId) {
      await telegramReply(
        chatId,
        `❌ Upload failed: ${err.message || "unknown error"}`
      );
    }
  }
}