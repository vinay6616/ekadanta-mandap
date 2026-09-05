/**
 * Telegram Webhook → Cloudinary → Supabase (site_content)
 * ---------------------------------------------------
 * Vercel Serverless Function (Node.js runtime).
 * Uses ONLY native Node.js built-ins — no external HTTP dependencies.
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

import https from "https";
import { createClient } from "@supabase/supabase-js";

export const config = {
  runtime: "nodejs",
};

// ---------- native https helper ----------

/**
 * Wraps https.request into a promise.
 * @param {string} url - full URL e.g. "https://api.telegram.org/..."
 * @param {{ method?: string, headers?: Record<string,string>, body?: string | Buffer }} options
 * @returns {Promise<{ status: number, headers: Record<string,string>, body: string }>}
 */
function httpsRequest(url, { method = "GET", headers = {}, body = null, timeoutMs = 10000, responseType = "text" } = {}) {
  console.log("[telegram-webhook] httpsRequest ENTERED. url:", url, "method:", method, "timeout:", timeoutMs, "responseType:", responseType);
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
      console.error("[telegram-webhook] httpsRequest TIMEOUT:", url, "after", timeoutMs, "ms");
      try { req.destroy(err); } catch (_) {}
      reject(err);
    }, timeoutMs);

    const req = https.request(reqOptions, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        clearTimeout(timer);
        if (responseType === "buffer") {
          const buf = Buffer.concat(chunks);
          resolve({ status: res.statusCode, headers: res.headers, body: buf });
        } else {
          resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") });
        }
      });
      res.on("error", (err) => {
        clearTimeout(timer);
        console.error("[telegram-webhook] res.on('error'):", err.message);
        reject(err);
      });
    });

    req.on("error", (err) => {
      clearTimeout(timer);
      console.error("[telegram-webhook] req.on('error'):", err.message, "code:", err.code);
      reject(err);
    });

    if (body) {
      reqOptions.headers["Content-Length"] = Buffer.isBuffer(body)
        ? body.length
        : Buffer.byteLength(body);
      req.write(body);
    }

    req.end();
  });
}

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
    await httpsRequest(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: text.slice(0, 4000),
        }),
      }
    );
  } catch (err) {
    console.error("[telegram-webhook] telegramReply failed:", err);
  }
}

async function getTelegramFile(fileId) {
  console.log("[telegram-webhook] getTelegramFile called, fileId:", fileId);
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN missing");

  // Step 1: getFile — get the file path from Telegram
  const getFileUrl = `https://api.telegram.org/bot${token}/getFile?file_id=${fileId}`;
  console.log("[telegram-webhook] STEP 1a: Calling Telegram getFile API, url:", getFileUrl);

  let res1;
  try {
    res1 = await httpsRequest(getFileUrl, { timeoutMs: 10000 });
    console.log("[telegram-webhook] STEP 1a: getFile returned, status:", res1.status);
  } catch (err) {
    console.error("[telegram-webhook] getFile HTTPS error:", err.message, "code:", err.code);
    throw new Error(`Telegram getFile HTTPS failed: ${err.message}`);
  }
  console.log("[telegram-webhook] getFile response status:", res1.status);

  let fileInfo;
  try {
    fileInfo = JSON.parse(res1.body);
  } catch {
    throw new Error(`Telegram getFile non-JSON response: ${res1.body.slice(0, 200)}`);
  }
  console.log("[telegram-webhook] getFile response body:", JSON.stringify(fileInfo).slice(0, 300));

  if (!fileInfo.ok || !fileInfo.result?.file_path) {
    throw new Error(`Telegram getFile failed: ${fileInfo.description || "unknown"}`);
  }
  const filePath = fileInfo.result.file_path;
  console.log("[telegram-webhook] Got file_path:", filePath);

  // Step 2: download — fetch the actual file bytes from Telegram
  const downloadUrl = `https://api.telegram.org/file/bot${token}/${filePath}`;
  console.log("[telegram-webhook] STEP 1b: Downloading file from Telegram, url:", downloadUrl);

  let res2;
  try {
    // Request as Buffer to preserve binary data (not UTF-8 string)
    res2 = await httpsRequest(downloadUrl, { timeoutMs: 15000, responseType: "buffer" });
    console.log("[telegram-webhook] STEP 1b: download returned, status:", res2.status);
  } catch (err) {
    console.error("[telegram-webhook] file download HTTPS error:", err.message, "code:", err.code);
    throw new Error(`Telegram file download HTTPS failed: ${err.message}`);
  }
  console.log("[telegram-webhook] file download status:", res2.status);

  if (res2.status !== 200) {
    throw new Error(`Telegram file download failed: HTTP ${res2.status}`);
  }

  // res2.body is now a Buffer (not a string)
  const fileBuf = res2.body;
  console.log("[telegram-webhook] Downloaded file size:", fileBuf.length, "bytes");
  if (fileBuf.length === 0) {
    throw new Error("Downloaded file is EMPTY (0 bytes) — Telegram may have returned an error page");
  }
  return { arrayBuffer: fileBuf, filePath };
}

async function uploadToCloudinary(arrayBuffer, filePath, resourceType) {
  console.log("[telegram-webhook] uploadToCloudinary, resourceType:", resourceType);

  // === DIAGNOSTIC: dump all relevant env vars ===
  console.log("[telegram-webhook] ENV kd7sdzub:", process.env.kd7sdzub);
  console.log("[telegram-webhook] ENV jbhovxmh:", process.env.jbhovxmh);
  console.log("[telegram-webhook] ENV CLOUDINARY_CLOUD_NAME:", process.env.CLOUDINARY_CLOUD_NAME);
  console.log("[telegram-webhook] ENV CLOUDINARY_UPLOAD_PRESET:", process.env.CLOUDINARY_UPLOAD_PRESET);
  // List all env var names (values redacted) so we can see what's actually in the process env
  console.log(
    "[telegram-webhook] ALL ENV NAMES:",
    Object.keys(process.env).filter((k) => /cloud|tg|preset|kd7|jbho/i.test(k))
  );

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    const missing = [];
    if (!cloudName) missing.push("CLOUDINARY_CLOUD_NAME");
    if (!uploadPreset) missing.push("CLOUDINARY_UPLOAD_PRESET");
    throw new Error(`Cloudinary env vars missing: ${missing.join(", ")}`);
  }

  const ext = (filePath.split(".").pop() || "bin").toLowerCase();
  const mime =
    resourceType === "video"
      ? "video/mp4"
      : ext === "png"
      ? "image/png"
      : ext === "gif"
      ? "image/gif"
      : "image/jpeg";

  // Build multipart/form-data with TWO parts: upload_preset + file.
  // Unsigned uploads MUST include upload_preset; api_key/api_secret/signature must NOT be sent.
  const boundary = `----FormBoundary${Date.now()}${Math.random().toString(36).slice(2)}`;
  const presetPart = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="upload_preset"\r\n\r\n` +
      `${uploadPreset}\r\n`,
    "utf8"
  );
  const fileHeader = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="tg_${Date.now()}.${ext}"\r\n` +
      `Content-Type: ${mime}\r\n\r\n`,
    "utf8"
  );
  const fileFooter = Buffer.from(`\r\n--${boundary}--\r\n`, "utf8");
  const fileBuf = Buffer.isBuffer(arrayBuffer) ? arrayBuffer : Buffer.from(arrayBuffer);
  const bodyBuf = Buffer.concat([presetPart, fileHeader, fileBuf, fileFooter]);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
  console.log("[telegram-webhook] Uploading to Cloudinary:", endpoint);
  console.log(
    "[telegram-webhook] multipart body parts: upload_preset + file, total bytes:",
    bodyBuf.length
  );

  let res;
  try {
    res = await httpsRequest(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
      },
      body: bodyBuf,
      timeoutMs: 20000,
    });
    console.log("[telegram-webhook] STEP 2: Cloudinary upload returned, status:", res.status);
  } catch (err) {
    console.error("[telegram-webhook] Cloudinary HTTPS error:", err.message, "code:", err.code);
    throw new Error(`Cloudinary upload HTTPS failed: ${err.message}`);
  }
  console.log("[telegram-webhook] Cloudinary response status:", res.status);

  let data;
  try {
    data = JSON.parse(res.body);
  } catch {
    throw new Error(`Cloudinary non-JSON response: ${res.body.slice(0, 200)}`);
  }

  if (!data.secure_url) {
    throw new Error(
      `Cloudinary upload failed (${res.status}): ${data.error?.message || JSON.stringify(data).slice(0, 200)}`
    );
  }
  console.log("[telegram-webhook] Cloudinary upload OK, URL:", data.secure_url);
  return data.secure_url;
}

// ---------- Supabase helpers ----------

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) {
    const missing = [];
    if (!url) missing.push("SUPABASE_URL");
    if (!key) missing.push("SUPABASE_SERVICE_KEY");
    throw new Error(`Supabase env vars missing: ${missing.join(", ")}`);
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
    .upsert({ id: 1, data: newData, updated_at: new Date().toISOString() }, { onConflict: "id" });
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
  console.log("[telegram-webhook] parseCaption input:", JSON.stringify(caption));
  if (!caption || typeof caption !== "string") return null;
  const trimmed = caption.trim();
  for (const p of PATTERNS) {
    const m = trimmed.match(p.regex);
    if (m) {
      console.log("[telegram-webhook] parseCaption matched:", p.kind, "arg:", m[1]);
      return { kind: p.kind, arg: m[1] };
    }
  }
  console.log("[telegram-webhook] parseCaption: no match");
  return null;
}

// ---------- apply edit ----------

function applyEdit(content, parsed, url, isVideo) {
  console.log("[telegram-webhook] applyEdit:", parsed.kind, "isVideo:", isVideo);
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
      else idol.images.push(url);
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
        entry = { id: `auc-tg-${Date.now()}`, year, amount: "", wonBy: "", coverImage: "", description: "" };
        content.auctions.unshift(entry);
      }
      entry.coverImage = url;
      return { ok: true, label: `auction ${year} cover` };
    }
    case "member_photo": {
      const name = parsed.arg.trim().toLowerCase();
      const member = content.members.find((m) => (m.name || "").trim().toLowerCase() === name);
      if (!member) return { ok: false, label: `member "${parsed.arg}" not found` };
      member.photo = url;
      return { ok: true, label: `member ${member.name} photo` };
    }
    default:
      return { ok: false, label: "Unknown command" };
  }
}

// ---------- handler ----------

export default async function handler(req, res) {
  console.log("[telegram-webhook] FUNCTION INVOKED. Method:", req.method, "time:", new Date().toISOString());

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const update = req.body || {};
  const message = update.message;

  if (!message) {
    console.log("[telegram-webhook] no message in update");
    return res.status(200).json({ ok: true });
  }

  const chatId = message.chat?.id;
  const caption = (message.caption || "").trim();

  if (!chatId) {
    console.log("[telegram-webhook] no chatId");
    return res.status(200).json({ ok: true });
  }

  // Determine media type & file id
  let resourceType = null;
  let fileId = null;

  if (Array.isArray(message.photo) && message.photo.length) {
    message.photo.sort((a, b) => (b.file_size || 0) - (a.file_size || 0));
    resourceType = "image";
    fileId = message.photo[0].file_id;
  } else if (message.video) {
    resourceType = "video";
    fileId = message.video.file_id;
  }

  console.log("[telegram-webhook] resourceType:", resourceType, "fileId:", fileId, "caption:", JSON.stringify(caption));

  try {
    // --- validation ---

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

    // --- all async work ---

    // Step 1: Download from Telegram
    console.log("[telegram-webhook] STEP 1: Downloading from Telegram");
    const { arrayBuffer, filePath } = await getTelegramFile(fileId);

    // Step 2: Upload to Cloudinary
    console.log("[telegram-webhook] STEP 2: Uploading to Cloudinary");
    const url = await uploadToCloudinary(arrayBuffer, filePath, resourceType);

    // Step 3: Read from Supabase
    console.log("[telegram-webhook] STEP 3: Reading from Supabase");
    const supabase = getSupabase();
    const content = await loadSiteContent(supabase);

    // Step 4: Apply edit locally
    console.log("[telegram-webhook] STEP 4: Applying edit");
    const result = applyEdit(content, parsed, url, resourceType === "video");

    if (!result.ok) {
      await telegramReply(chatId, `❌ ${result.label}`);
      return res.status(200).json({ ok: true });
    }

    // Step 5: Write back to Supabase
    console.log("[telegram-webhook] STEP 5: Writing to Supabase");
    await saveSiteContent(supabase, content);

    console.log("[telegram-webhook] ALL STEPS COMPLETE");
    await telegramReply(chatId, `✅ Added to ${result.label}`);
  } catch (err) {
    console.error("[telegram-webhook] UNHANDLED ERROR:", err.message);
    console.error("[telegram-webhook] Error stack:", err.stack);
    try {
      await telegramReply(chatId, `❌ Upload failed: ${err.message}`);
    } catch (_) {}
  }

  // Send 200 to Telegram only AFTER all async work is done
  console.log("[telegram-webhook] ALL DONE. Sending 200 OK, time:", new Date().toISOString());
  return res.status(200).json({ ok: true });
}
