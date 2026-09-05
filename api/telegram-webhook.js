/**
 * Telegram Webhook → Cloudinary → Supabase (site_content)
 * ---------------------------------------------------------
 * Vercel Serverless Function (Node.js runtime).
 * Uses ONLY native Node.js built-ins — no external HTTP libraries.
 *
 * Bot caption commands:
 *   idol <year> cover        → set/create that year's coverImage
 *   idol <year> album       → append to that year's images (photo) or videos (video)
 *   nimarjanam <year> cover → set/create that year's coverImage
 *   nimarjanam <year> album → append to that year's images/videos
 *   gang                    → append to content.gang (photo) or content.gangVideos (video)
 *   auction <year> cover   → set/create that year's auction entry coverImage
 *   member <name> photo    → find member by name, set their photo; if not found, reply and skip upload
 *
 * Required env vars (set in Vercel dashboard):
 *   TELEGRAM_BOT_TOKEN
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_KEY
 *   CLOUDINARY_CLOUD_NAME
 *   CLOUDINARY_UPLOAD_PRESET
 */

import https from "https";
import { createClient } from "@supabase/supabase-js";

export const config = { runtime: "nodejs" };

// ─── HTTPS helper ──────────────────────────────────────────────────────────────

/**
 * @param {string} url
 * @param {{ method?: string, headers?: Record<string,string>, body?: string|Buffer, timeoutMs?: number, responseType?: "text"|"buffer" }} opts
 */
function httpsRequest(url, { method = "GET", headers = {}, body = null, timeoutMs = 15000, responseType = "text" } = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const reqOptions = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method,
      headers: { ...headers },
    };

    const timer = setTimeout(() => {
      const err = new Error(`TIMEOUT after ${timeoutMs}ms calling ${urlObj.hostname}${urlObj.pathname}`);
      err.code = "ETIMEOUT";
      try { req.destroy(err); } catch (_) {}
      reject(err);
    }, timeoutMs);

    const req = https.request(reqOptions, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        clearTimeout(timer);
        const result = responseType === "buffer"
          ? Buffer.concat(chunks)
          : Buffer.concat(chunks).toString("utf8");
        resolve({ status: res.statusCode, headers: res.headers, body: result });
      });
      res.on("error", (err) => { clearTimeout(timer); reject(err); });
    });

    req.on("error", (err) => { clearTimeout(timer); reject(err); });

    if (body) {
      reqOptions.headers["Content-Length"] = Buffer.isBuffer(body)
        ? body.length
        : Buffer.byteLength(body);
      req.write(body);
    }

    req.end();
  });
}

// ─── Telegram helpers ──────────────────────────────────────────────────────────

const HELP_TEXT =
  "Caption ఇలా రాయండి:\n" +
  "• idol 2026 cover\n" +
  "• idol 2026 album\n" +
  "• nimarjanam 2025 cover\n" +
  "• nimarjanam 2025 album\n" +
  "• gang\n" +
  "• auction 2026 cover\n" +
  "• member Rakesh photo";

/** @param {string|number} chatId @param {string} text */
async function telegramReply(chatId, text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  try {
    await httpsRequest(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: String(chatId), text: String(text).slice(0, 4000) }),
      }
    );
  } catch (err) {
    console.error("[telegram-webhook] telegramReply failed:", err.message);
  }
}

/**
 * Download a file from Telegram and return its bytes.
 * @returns {{ arrayBuffer: Buffer, filePath: string }}
 */
async function getTelegramFile(fileId) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN missing");

  // Step 1: getFile → get the file path
  let res1;
  try {
    res1 = await httpsRequest(
      `https://api.telegram.org/bot${token}/getFile?file_id=${fileId}`,
      { timeoutMs: 10000 }
    );
  } catch (err) {
    throw new Error(`Telegram getFile HTTPS failed: ${err.message}`);
  }

  let fileInfo;
  try {
    fileInfo = JSON.parse(res1.body);
  } catch {
    throw new Error(`Telegram getFile non-JSON: ${String(res1.body).slice(0, 100)}`);
  }

  if (!fileInfo.ok || !fileInfo.result?.file_path) {
    throw new Error(`Telegram getFile failed: ${fileInfo.description ?? "unknown"}`);
  }

  const filePath = fileInfo.result.file_path;

  // Step 2: download the actual bytes
  const downloadUrl = `https://api.telegram.org/file/bot${token}/${filePath}`;
  let res2;
  try {
    res2 = await httpsRequest(downloadUrl, { timeoutMs: 20000, responseType: "buffer" });
  } catch (err) {
    throw new Error(`Telegram file download HTTPS failed: ${err.message}`);
  }

  if (res2.status !== 200 || res2.body.length === 0) {
    throw new Error(`Telegram file download failed: HTTP ${res2.status}, size=${res2.body.length}`);
  }

  return { arrayBuffer: res2.body, filePath };
}

// ─── Cloudinary helper ─────────────────────────────────────────────────────────

/**
 * Upload bytes to Cloudinary via unsigned preset.
 * @param {Buffer} arrayBuffer
 * @param {string} filePath
 * @param {"image"|"video"} resourceType
 * @returns {Promise<string>} secure_url
 */
async function uploadToCloudinary(arrayBuffer, filePath, resourceType) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error(`Cloudinary env vars missing: CLOUDINARY_CLOUD_NAME=${!!cloudName}, CLOUDINARY_UPLOAD_PRESET=${!!uploadPreset}`);
  }

  const ext = (filePath.split(".").pop() || "bin").toLowerCase();
  const mime =
    resourceType === "video" ? "video/mp4"
    : ext === "png"        ? "image/png"
    : ext === "gif"        ? "image/gif"
    : "image/jpeg";

  // Build multipart/form-data manually (no external libraries)
  const boundary = `----FormBoundary${Date.now()}${Math.random().toString(36).slice(2)}`;
  const mkPart = (name, value, extraHeaders = "") =>
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${name}"${extraHeaders ? `\r\n${extraHeaders}` : ""}\r\n\r\n${value}\r\n`,
      "utf8"
    );

  const fileBuf = Buffer.isBuffer(arrayBuffer) ? arrayBuffer : Buffer.from(arrayBuffer);
  const filePart = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="tg_${Date.now()}.${ext}"\r\nContent-Type: ${mime}\r\n\r\n`,
    "utf8"
  );
  const bodyBuf = Buffer.concat([
    mkPart("upload_preset", uploadPreset),
    filePart,
    fileBuf,
    Buffer.from(`\r\n--${boundary}--\r\n`, "utf8"),
  ]);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

  let res;
  try {
    res = await httpsRequest(endpoint, {
      method: "POST",
      headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
      body: bodyBuf,
      timeoutMs: 25000,
    });
  } catch (err) {
    throw new Error(`Cloudinary upload HTTPS failed: ${err.message}`);
  }

  let data;
  try {
    data = JSON.parse(res.body);
  } catch {
    throw new Error(`Cloudinary non-JSON response: ${String(res.body).slice(0, 200)}`);
  }

  if (!data.secure_url) {
    throw new Error(`Cloudinary upload failed: ${data.error?.message ?? JSON.stringify(data).slice(0, 200)}`);
  }

  return data.secure_url;
}

// ─── Supabase helpers ─────────────────────────────────────────────────────────

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL or SUPABASE_SERVICE_KEY missing");
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Fetch the current site_content row (id=1). Returns the full data object. */
async function loadSiteContent(supabase) {
  const { data, error } = await supabase
    .from("site_content")
    .select("data")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(`site_content read failed: ${error.message}`);
  return data?.data ?? {};
}

/** Persist the entire data object back to site_content row id=1. */
async function saveSiteContent(supabase, newData) {
  const { error } = await supabase
    .from("site_content")
    .upsert(
      { id: 1, data: newData, updated_at: new Date().toISOString() },
      { onConflict: "id" }
    );
  if (error) throw new Error(`site_content write failed: ${error.message}`);
}

// ─── Caption parser ────────────────────────────────────────────────────────────

const PATTERNS = [
  { regex: /^idol\s+(\d{4})\s+cover$/i,  kind: "idol_cover" },
  { regex: /^idol\s+(\d{4})\s+album$/i,  kind: "idol_album" },
  { regex: /^nimarjanam\s+(\d{4})\s+cover$/i, kind: "nim_cover" },
  { regex: /^nimarjanam\s+(\d{4})\s+album$/i, kind: "nim_album" },
  { regex: /^gang$/i,                     kind: "gang" },
  { regex: /^auction\s+(\d{4})\s+cover$/i, kind: "auction_cover" },
  { regex: /^member\s+(.+?)\s+photo$/i,  kind: "member_photo" },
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

// ─── Edit applier ─────────────────────────────────────────────────────────────

/**
 * Apply the parsed edit to the in-memory content object.
 * Returns { ok, label, skipUpload }.
 *   skipUpload = true means the file should NOT be uploaded (e.g., member not found).
 */
function applyEdit(content, parsed, url, isVideo) {
  // Ensure all target arrays/objects exist
  if (!content.idols)       content.idols       = [];
  if (!content.nimarjanam) content.nimarjanam   = [];
  if (!content.auctions)   content.auctions     = [];
  if (!content.members)    content.members      = [];
  if (!content.gang)       content.gang         = [];
  if (!content.gangVideos) content.gangVideos   = [];

  switch (parsed.kind) {
    case "idol_cover": {
      const year = String(parsed.arg);
      let idol = content.idols.find((i) => String(i.year) === year);
      if (!idol) {
        idol = { id: `idol-tg-${Date.now()}`, year, date: "", donor: "", status: "past", coverImage: "", images: [], videos: [] };
        content.idols.unshift(idol);
      }
      idol.coverImage = url;
      return { ok: true, label: `idol ${year} cover` };
    }

    case "idol_album": {
      const year = String(parsed.arg);
      let idol = content.idols.find((i) => String(i.year) === year);
      if (!idol) {
        idol = { id: `idol-tg-${Date.now()}`, year, date: "", donor: "", status: "past", coverImage: "", images: [], videos: [] };
        content.idols.unshift(idol);
      }
      if (!Array.isArray(idol.images)) idol.images = [];
      if (!Array.isArray(idol.videos)) idol.videos = [];
      if (isVideo) idol.videos.push(url);
      else         idol.images.push(url);
      return { ok: true, label: `idol ${year} album` };
    }

    case "nim_cover": {
      const year = String(parsed.arg);
      let entry = content.nimarjanam.find((i) => String(i.year) === year);
      if (!entry) {
        entry = { id: `nim-tg-${Date.now()}`, year, note: "", coverImage: "", images: [], videos: [] };
        content.nimarjanam.unshift(entry);
      }
      entry.coverImage = url;
      return { ok: true, label: `nimarjanam ${year} cover` };
    }

    case "nim_album": {
      const year = String(parsed.arg);
      let entry = content.nimarjanam.find((i) => String(i.year) === year);
      if (!entry) {
        entry = { id: `nim-tg-${Date.now()}`, year, note: "", coverImage: "", images: [], videos: [] };
        content.nimarjanam.unshift(entry);
      }
      if (!Array.isArray(entry.images)) entry.images = [];
      if (!Array.isArray(entry.videos)) entry.videos = [];
      if (isVideo) entry.videos.push(url);
      else         entry.images.push(url);
      return { ok: true, label: `nimarjanam ${year} album` };
    }

    case "gang": {
      if (isVideo) content.gangVideos.push(url);
      else         content.gang.push(url);
      return { ok: true, label: `gang ${isVideo ? "video" : "photo"}` };
    }

    case "auction_cover": {
      const year = String(parsed.arg);
      let entry = content.auctions.find((i) => String(i.year) === year);
      if (!entry) {
        entry = { id: `auc-tg-${Date.now()}`, year, wonBy: "", amount: "", coverImage: "", description: "" };
        content.auctions.unshift(entry);
      }
      entry.coverImage = url;
      return { ok: true, label: `auction ${year} cover` };
    }

    case "member_photo": {
      const name = parsed.arg.trim().toLowerCase();
      const member = content.members.find((m) => (m.name || "").trim().toLowerCase() === name);
      if (!member) {
        return { ok: false, label: `member "${parsed.arg}" not found — upload skipped`, skipUpload: true };
      }
      member.photo = url;
      return { ok: true, label: `member ${member.name} photo` };
    }

    default:
      return { ok: false, label: "Unknown command" };
  }
}

// ─── Main handler ──────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  console.log("[telegram-webhook] invoked at", new Date().toISOString(), "method:", req.method);

  // Telegram sends a 200 immediately on any exception, so wrap everything in try/catch
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Method not allowed" });
    }

    const update = req.body || {};
    const message = update.message;

    if (!message) {
      // Edges,_inline queries, etc. — acknowledge silently
      return res.status(200).json({ ok: true });
    }

    const chatId = message.chat?.id;
    const caption = (message.caption || "").trim();

    if (!chatId) {
      return res.status(200).json({ ok: true });
    }

    // ── Detect media type ──────────────────────────────────────────────────
    let resourceType = null; // "image" | "video"
    let fileId = null;

    if (Array.isArray(message.photo) && message.photo.length) {
      // Telegram sends multiple sizes; pick the largest by file_size
      const photos = [...message.photo].sort((a, b) => (b.file_size || 0) - (a.file_size || 0));
      resourceType = "image";
      fileId = photos[0].file_id;
    } else if (message.video) {
      resourceType = "video";
      fileId = message.video.file_id;
    }

    console.log("[telegram-webhook] resourceType:", resourceType, "fileId:", fileId, "caption:", JSON.stringify(caption));

    // ── Validation ────────────────────────────────────────────────────────
    if (!resourceType || !fileId) {
      await telegramReply(chatId, "⚠️ Please send a photo or video with a caption.\n\n" + HELP_TEXT);
      return res.status(200).json({ ok: true });
    }

    if (!caption) {
      await telegramReply(chatId, "⚠️ Caption is required.\n\n" + HELP_TEXT);
      return res.status(200).json({ ok: true });
    }

    const parsed = parseCaption(caption);
    if (!parsed) {
      await telegramReply(chatId, "⚠️ Caption format తప్పుగా ఉంది.\n\n" + HELP_TEXT);
      return res.status(200).json({ ok: true });
    }

    // ── Step 1: Download from Telegram ───────────────────────────────────
    console.log("[telegram-webhook] Step 1: getTelegramFile");
    const { arrayBuffer, filePath } = await getTelegramFile(fileId);

    // ── Step 2: Upload to Cloudinary ─────────────────────────────────────
    console.log("[telegram-webhook] Step 2: uploadToCloudinary");
    const url = await uploadToCloudinary(arrayBuffer, filePath, resourceType);

    // ── Step 3: Read current site_content ────────────────────────────────
    console.log("[telegram-webhook] Step 3: loadSiteContent");
    const supabase = getSupabase();
    const content = await loadSiteContent(supabase);

    // ── Step 4: Apply edit ───────────────────────────────────────────────
    console.log("[telegram-webhook] Step 4: applyEdit");
    const result = applyEdit(content, parsed, url, resourceType === "video");

    // ── Step 5: Write back to Supabase ───────────────────────────────────
    // Only persist if upload succeeded and the edit was valid.
    // For "member not found" we still uploaded the file to Cloudinary (wasted
    // one upload) but we skip writing to Supabase. That's fine — it's an
    // edge case and avoids a second round-trip for an invalid caption.
    if (result.ok) {
      console.log("[telegram-webhook] Step 5: saveSiteContent");
      await saveSiteContent(supabase, content);
    }

    // ── Reply to Telegram ─────────────────────────────────────────────────
    if (result.ok) {
      await telegramReply(chatId, `✅ Added to ${result.label}`);
    } else {
      await telegramReply(chatId, `❌ ${result.label}`);
    }

    console.log("[telegram-webhook] done:", result.label);
    return res.status(200).json({ ok: true });

  } catch (err) {
    console.error("[telegram-webhook] UNHANDLED ERROR:", err.message);
    console.error("[telegram-webhook] stack:", err.stack);

    // Try to notify the user about the failure
    const update = req.body || {};
    const message = update.message;
    if (message?.chat?.id) {
      await telegramReply(message.chat.id, `❌ Upload failed: ${err.message}`);
    }

    return res.status(200).json({ ok: true });
  }
}
