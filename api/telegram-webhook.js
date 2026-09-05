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

export const config = {
  // Node.js runtime (default for Vercel, but pinned explicitly)
  runtime: "nodejs",
};

// ---------- helpers ----------

const HELP_TEXT =
  "Caption ఇలా రాయండి:\n" +
  "• idol 2026 cover\n" +
  "• idol 2026 album\n" +
  "• nimarjanam 2025 cover\n" +
  "• nimarjanam 2025 album\n" +
  "• gang\n" +
  "• auction 2026 cover\n" +
  "• member Rakesh photo";

async function telegramReply(chatId, text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error("[telegram-webhook] TELEGRAM_BOT_TOKEN missing");
    return;
  }
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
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

async function getTelegramFile(fileId) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  // 1) getFile
  const fileInfoRes = await fetch(
    `https://api.telegram.org/bot${token}/getFile?file_id=${fileId}`
  );
  const fileInfo = await fileInfoRes.json();
  if (!fileInfo.ok || !fileInfo.result?.file_path) {
    throw new Error(
      `Telegram getFile failed: ${fileInfo.description || "unknown"}`
    );
  }
  const filePath = fileInfo.result.file_path;

  // 2) download bytes
  const dlRes = await fetch(
    `https://api.telegram.org/file/bot${token}/${filePath}`
  );
  if (!dlRes.ok) {
    throw new Error(`Telegram file download failed: ${dlRes.status}`);
  }
  const arrayBuffer = await dlRes.arrayBuffer();
  return { arrayBuffer, filePath };
}

async function uploadToCloudinary(arrayBuffer, filePath, resourceType) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error("Cloudinary env vars missing");
  }

  const ext = (filePath.split(".").pop() || "bin").toLowerCase();
  const mime = resourceType === "video" ? `video/${ext === "mp4" ? "mp4" : "mp4"}` : `image/${ext}`;
  const blob = new Blob([arrayBuffer], { type: mime });
  const file = new File([blob], `tg_${Date.now()}.${ext}`, { type: mime });

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
  const res = await fetch(endpoint, { method: "POST", body: formData });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Cloudinary upload failed (${res.status}): ${t || res.statusText}`);
  }
  const data = await res.json();
  if (!data.secure_url) throw new Error("Cloudinary response missing secure_url");
  return data.secure_url;
}

// ---------- Supabase merge helpers ----------

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) {
    throw new Error("Supabase env vars missing (SUPABASE_URL / SUPABASE_SERVICE_KEY)");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

async function loadSiteContent(supabase) {
  const { data, error } = await supabase
    .from("site_content")
    .select("data")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(`site_content read failed: ${error.message}`);
  return data?.data || {};
}

async function saveSiteContent(supabase, newData) {
  const { error } = await supabase
    .from("site_content")
    .upsert(
      { id: 1, data: newData, updated_at: new Date().toISOString() },
      { onConflict: "id" }
    );
  if (error) throw new Error(`site_content write failed: ${error.message}`);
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
  if (!caption || typeof caption !== "string") return null;
  const trimmed = caption.trim();
  for (const p of PATTERNS) {
    const m = trimmed.match(p.regex);
    if (m) return { kind: p.kind, arg: m[1] };
  }
  return null;
}

// ---------- apply edit (merge) ----------

function applyEdit(content, parsed, url, isVideo) {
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
      let idol = content.idols.find((i) => String(i.year) === year);
      if (!idol) {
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
      return { ok: true, label: `idol ${year} cover` };
    }
    case "idol_album": {
      const year = String(parsed.arg);
      let idol = content.idols.find((i) => String(i.year) === year);
      if (!idol) {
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
      return { ok: true, label: `idol ${year} album` };
    }
    case "nim_cover": {
      const year = String(parsed.arg);
      let entry = content.nimarjanam.find((i) => String(i.year) === year);
      if (!entry) {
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
      return { ok: true, label: `nimarjanam ${year} cover` };
    }
    case "nim_album": {
      const year = String(parsed.arg);
      let entry = content.nimarjanam.find((i) => String(i.year) === year);
      if (!entry) {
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
      return { ok: true, label: `nimarjanam ${year} album` };
    }
    case "gang": {
      if (isVideo) content.gangVideos.push(url);
      else content.gang.push(url);
      return { ok: true, label: `gang ${isVideo ? "video" : "photo"}` };
    }
    case "auction_cover": {
      const year = String(parsed.arg);
      let entry = content.auctions.find((i) => String(i.year) === year);
      if (!entry) {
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
      return { ok: true, label: `auction ${year} cover` };
    }
    case "member_photo": {
      const name = parsed.arg.trim().toLowerCase();
      const member = content.members.find(
        (m) => (m.name || "").trim().toLowerCase() === name
      );
      if (!member) {
        return { ok: false, label: `member "${parsed.arg}" not found` };
      }
      member.photo = url;
      return { ok: true, label: `member ${member.name} photo` };
    }
    default:
      return { ok: false, label: "Unknown command" };
  }
}

// ---------- handler ----------

export default async function handler(req, res) {
  console.log("[telegram-webhook] FUNCTION INVOKED. Method:", req.method, "Path:", req.url);

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Telegram requires a quick 200 to acknowledge receipt.
  // We do the heavy work and reply via sendMessage asynchronously.
  res.status(200).json({ ok: true });
  
    // DEBUG: log the full incoming body (safe – no secrets)
    console.log("[telegram-webhook] Received body:", JSON.stringify(req.body).slice(0, 2000));
  
    const update = req.body || {};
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
        message.photo.sort((a, b) => (b.file_size || 0) - (a.file_size || 0));
        resourceType = "image";
        fileId = message.photo[0].file_id;
      } else if (message.video) {
        resourceType = "video";
        fileId = message.video.file_id;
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
      await telegramReply(
        chatId,
        "⚠️ Caption format తప్పుగా ఉంది.\n\n" + HELP_TEXT
      );
      return;
    }

    // 1) Download from Telegram
    const { arrayBuffer, filePath } = await getTelegramFile(fileId);

    // 2) Upload to Cloudinary
    const url = await uploadToCloudinary(arrayBuffer, filePath, resourceType);

    // 3) Read latest content from Supabase (MERGE: read-modify-write)
    const supabase = getSupabase();
    const content = await loadSiteContent(supabase);

    // 4) Apply edit locally
    const result = applyEdit(content, parsed, url, resourceType === "video");
    if (!result.ok) {
      await telegramReply(chatId, `❌ ${result.label}`);
      return;
    }

    // 5) Write back (only this row was modified)
    await saveSiteContent(supabase, content);

    await telegramReply(chatId, `✅ Added to ${result.label}`);
  } catch (err) {
    console.error("[telegram-webhook] error:", err);
    if (chatId) {
      await telegramReply(
        chatId,
        `❌ Upload failed: ${err.message || "unknown error"}`
      );
    }
  }
}
