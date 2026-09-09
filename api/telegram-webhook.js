/**
 * Telegram bot webhook → Cloudinary → Supabase (site_content.data)
 *
 * Deploy as a Vercel Serverless Function (Node.js runtime).
 * Receives POST requests from Telegram's API whenever your bot gets a message
 * with a photo or video. Reads the caption, uploads the file to Cloudinary,
 * merges the resulting URL into the site_content row, and replies to the user.
 *
 * Caption commands supported:
 *   idol <year> cover          → set coverImage of that year's idol
 *   idol <year> album         → append photo/video to that year's images/videos array
 *   nimarjanam <year> cover  → set coverImage of that year's nimarjanam entry
 *   nimarjanam <year> album  → append to that year's images/videos array
 *   gang                      → append to content.gang (photo) or gangVideos (video)
 *   auction <year> cover     → set coverImage of that year's auction entry
 *   member <name> photo      → set photo of the member with matching name
 *
 * Required environment variables (set in Vercel → Settings → Environment Variables):
 *   TELEGRAM_BOT_TOKEN       – obtain from @BotFather
 *   SUPABASE_URL             – your Supabase project URL
 *   SUPABASE_SERVICE_KEY     – service_role key (NOT the anon key)
 *   CLOUDINARY_CLOUD_NAME    – your Cloudinary cloud name
 *   CLOUDINARY_UPLOAD_PRESET – unsigned upload preset for that cloud
 */

import https from "https";
import { createClient } from "@supabase/supabase-js";

export const config = { runtime: "nodejs" };

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Thin promise-wrapped wrapper around Node's native https module.
 */
function httpsRequest(url, {
  method = "GET",
  headers = {},
  body = null,
  timeoutMs = 15000,
  responseType = "text",
} = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const reqOptions = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method,
      headers: { "Content-Type": "application/json", ...headers },
    };

    const timer = setTimeout(() => {
      const err = new Error(`TIMEOUT after ${timeoutMs}ms calling ${url}`);
      err.code = "ETIMEOUT";
      try { req.destroy(err); } catch (_) {}
      reject(err);
    }, timeoutMs);

    const req = https.request(reqOptions, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        clearTimeout(timer);
        const buf = Buffer.concat(chunks);
        resolve({
          status: res.statusCode,
          body: responseType === "buffer" ? buf : buf.toString("utf8"),
        });
      });
      res.on("error", (err) => { clearTimeout(timer); reject(err); });
    });
    req.on("error", (err) => { clearTimeout(timer); reject(err); });

    if (body) {
      const bodyBuf = Buffer.isBuffer(body) ? body : Buffer.from(body);
      reqOptions.headers["Content-Length"] = bodyBuf.length;
      req.write(bodyBuf);
    }
    req.end();
  });
}

/** Reply to a Telegram user via the bot's sendMessage API. */
async function telegramReply(chatId, text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  await httpsRequest(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: String(text).slice(0, 4000) }),
    }
  );
}

/** Send a message to the owner with inline Approve/Deny buttons for a user. */
async function telegramNotifyOwner(ownerId, userId, userName) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");

  const text =
    `🔔 Access request: ${userName} (id: ${userId})\n` +
    ` Tap a button below to approve or deny access.`;

  const keyboard = {
    inline_keyboard: [
      [
        { text: "✅ Approve", callback_data: `approve_${userId}` },
        { text: "❌ Deny", callback_data: `deny_${userId}` },
      ],
    ],
  };

  await httpsRequest(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: ownerId,
        text: String(text).slice(0, 4000),
        reply_markup: JSON.stringify(keyboard),
      }),
    }
  );
}

/** Download a file from Telegram: getFile path → download bytes. */
async function downloadFromTelegram(fileId) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");

  // Step 1: getFile → get the server-side file path
  let res;
  try {
    res = await httpsRequest(
      `https://api.telegram.org/bot${token}/getFile?file_id=${fileId}`,
      { timeoutMs: 10000 }
    );
  } catch (err) {
    throw new Error(`Telegram getFile request failed: ${err.message}`);
  }

  let fileInfo;
  try {
    fileInfo = JSON.parse(res.body);
  } catch {
    throw new Error(`Telegram getFile returned non-JSON: ${res.body.slice(0, 200)}`);
  }
  if (!fileInfo.ok || !fileInfo.result?.file_path) {
    throw new Error(`Telegram getFile failed: ${fileInfo.description ?? "unknown error"}`);
  }
  const filePath = fileInfo.result.file_path;

  // Step 2: download the actual bytes
  let downloadRes;
  try {
    downloadRes = await httpsRequest(
      `https://api.telegram.org/file/bot${token}/${filePath}`,
      { timeoutMs: 20000, responseType: "buffer" }
    );
  } catch (err) {
    throw new Error(`Telegram file download failed: ${err.message}`);
  }
  if (downloadRes.status !== 200 || downloadRes.body.length === 0) {
    throw new Error(`Telegram returned HTTP ${downloadRes.status} or empty body`);
  }
  return { buffer: downloadRes.body, filePath };
}

/** Upload bytes to Cloudinary using the unsigned upload preset. */
async function uploadToCloudinary(buffer, filePath, resourceType) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error(
      `Cloudinary env vars missing — cloudName="${cloudName}", uploadPreset="${uploadPreset}"`
    );
  }

  const ext = (filePath.split(".").pop() || "bin").toLowerCase();
  const mime =
    resourceType === "video" ? "video/mp4"
    : ext === "png"         ? "image/png"
    : ext === "gif"         ? "image/gif"
    : ext === "webp"       ? "image/webp"
    : "image/jpeg";

  const boundary = `----FormBoundary${Date.now()}${Math.random().toString(36).slice(2)}`;

  const parts = [
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="upload_preset"\r\n\r\n${uploadPreset}\r\n`),
    Buffer.from(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="tg_${Date.now()}.${ext}"\r\n` +
      `Content-Type: ${mime}\r\n\r\n`
    ),
    Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer),
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ];
  const body = Buffer.concat(parts);

  let res;
  try {
    res = await httpsRequest(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      {
        method: "POST",
        headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
        body,
        timeoutMs: 25000,
      }
    );
  } catch (err) {
    throw new Error(`Cloudinary upload request failed: ${err.message}`);
  }

  let data;
  try {
    data = JSON.parse(res.body);
  } catch {
    throw new Error(`Cloudinary returned non-JSON: ${res.body.slice(0, 200)}`);
  }
  if (!data.secure_url) {
    throw new Error(
      `Cloudinary upload failed (${res.status}): ${data.error?.message ?? res.body.slice(0, 200)}`
    );
  }
  return data.secure_url;
}

// ─── Supabase helpers ──────────────────────────────────────────────────────

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL or SUPABASE_SERVICE_KEY is not set");

  // The service_role JWT contains a `ref` field that identifies the Supabase
  // project it was issued for. If the key in the env var was copied from a
  // different project than SUPABASE_URL points to, Supabase returns a generic
  // "Invalid API key" error that's hard to debug. Detect the mismatch up front
  // and surface a clear message instead.
  try {
    const payload = JSON.parse(
      Buffer.from(key.split(".")[1], "base64url").toString("utf8")
    );
    const keyRef = payload.ref;
    const urlRef = new URL(url).hostname.split(".")[0];
    if (keyRef && urlRef && keyRef !== urlRef) {
      throw new Error(
        `SUPABASE_SERVICE_KEY project mismatch — key is for project "${keyRef}" ` +
        `but SUPABASE_URL points to "${urlRef}". Copy the service_role key from ` +
        `the same Supabase project as SUPABASE_URL.`
      );
    }
  } catch (e) {
    if (e.message.includes("project mismatch")) throw e;
    // If the key isn't a parseable JWT, let Supabase return its own error.
  }

  return createClient(url, key, { auth: { persistSession: false } });
}

/**
 * Fetch the current site_content row.
 * Returns the full `data` JSON object (the second argument to applyEdit).
 */
async function fetchSiteContent() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("site_content")
    .select("data")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(`Supabase read failed: ${error.message}`);
  return data?.data ?? {};
}

/**
 * Write the full `data` object back to site_content.
 * Always overwrites the entire `data` column — applyEdit produces the
 * complete next state before this is called.
 *
 * After the write we re-read the row and confirm the new `updated_at`
 * actually landed. This catches the silent-mismatch case where the
 * service_role key in the env var belongs to a *different* Supabase
 * project than SUPABASE_URL — the upsert succeeds on that other project
 * but the live site never sees the change.
 */
async function saveSiteContent(data) {
  const supabase = getSupabase();
  const newTs = new Date().toISOString();
  const { error } = await supabase
    .from("site_content")
    .upsert(
      { id: 1, data, updated_at: newTs },
      { onConflict: "id" }
    );
  if (error) throw new Error(`Supabase write failed: ${error.message}`);

  // Verify the write actually persisted in THIS project.
  const { data: row, error: readErr } = await supabase
    .from("site_content")
    .select("updated_at, data")
    .eq("id", 1)
    .maybeSingle();
  if (readErr) throw new Error(`Supabase read-back failed: ${readErr.message}`);
  if (!row || !row.data) {
    throw new Error(
      "site_content row not found after write — check SUPABASE_URL points to the correct project"
    );
  }
  if (row.updated_at !== newTs) {
    throw new Error(
      `Write did not persist in the target project — row updated_at is still ` +
      `"${row.updated_at}" but we wrote "${newTs}". This almost always means ` +
      `SUPABASE_SERVICE_KEY belongs to a different Supabase project than SUPABASE_URL.`
    );
  }
}

// ─── Caption parser ────────────────────────────────────────────────────────

const HELP_TEXT =
  "Caption ఇలా రాయండి:\n" +
  "• idol 2026 cover\n" +
  "• idol 2026 album\n" +
  "• nimarjanam 2025 cover\n" +
  "• nimarjanam 2025 album\n" +
  "• gang\n" +
  "• auction 2025 cover\n" +
  "• member Rakesh photo\n" +
  "• /allow <user_id>  (owner only - approve user)\n" +
  "• /deny <user_id>  (owner only - deny user)";

const PATTERNS = [
  { regex: /^idol\s+(\d{4})\s+cover$/i,  kind: "idol_cover"  },
  { regex: /^idol\s+(\d{4})\s+album$/i,  kind: "idol_album"  },
  { regex: /^nimarjanam\s+(\d{4})\s+cover$/i, kind: "nim_cover" },
  { regex: /^nimarjanam\s+(\d{4})\s+album$/i, kind: "nim_album" },
  { regex: /^gang$/i,                    kind: "gang"        },
  { regex: /^auction\s+(\d{4})\s+cover$/i, kind: "auction_cover" },
  { regex: /^member\s+(.+?)\s+photo$/i,  kind: "member_photo" },
];

function parseCaption(caption) {
  if (!caption || typeof caption !== "string") return null;
  const trimmed = caption.trim();
  for (const p of PATTERNS) {
    const m = trimmed.match(p.regex);
    if (m) return { kind: p.kind, arg: m[1]?.trim() };
  }
  return null;
}

// ─── Edit applier ──────────────────────────────────────────────────────────

/**
 * Apply a completed upload URL to the site_content data object.
 * The `url` argument is the final Cloudinary secure URL.
 * The `isVideo` flag is true for video uploads, false for photos.
 *
 * Returns a short human-readable label for the success reply, e.g.
 * "idol 2025 cover" or "gang photo".
 */
function applyEdit(data, kind, arg, url, isVideo) {
  // Ensure all arrays exist so push() never throws
  if (!Array.isArray(data.gang))         data.gang         = [];
  if (!Array.isArray(data.gangVideos))   data.gangVideos   = [];
  if (!Array.isArray(data.idols))        data.idols        = [];
  if (!Array.isArray(data.nimarjanam))    data.nimarjanam   = [];
  if (!Array.isArray(data.auctions))     data.auctions     = [];
  if (!Array.isArray(data.members))      data.members      = [];

  const ts = String(Date.now());

  switch (kind) {

    case "idol_cover": {
      const year = arg;
      let idol = data.idols.find((i) => String(i.year) === year);
      if (!idol) {
        idol = { id: `idol-tg-${ts}`, year, date: "", donor: "", status: "past",
                  coverImage: "", images: [], videos: [] };
        data.idols.unshift(idol);
      }
      idol.coverImage = url;
      return `idol ${year} cover`;
    }

    case "idol_album": {
      const year = arg;
      let idol = data.idols.find((i) => String(i.year) === year);
      if (!idol) {
        idol = { id: `idol-tg-${ts}`, year, date: "", donor: "", status: "past",
                  coverImage: "", images: [], videos: [] };
        data.idols.unshift(idol);
      }
      if (!Array.isArray(idol.images)) idol.images = [];
      if (!Array.isArray(idol.videos)) idol.videos = [];
      if (isVideo) idol.videos.push(url);
      else         idol.images.push(url);
      return `idol ${year} album`;
    }

    case "nim_cover": {
      const year = arg;
      let entry = data.nimarjanam.find((n) => String(n.year) === year);
      if (!entry) {
        entry = { id: `nim-tg-${ts}`, year, note: "", coverImage: "", images: [], videos: [] };
        data.nimarjanam.unshift(entry);
      }
      entry.coverImage = url;
      return `nimarjanam ${year} cover`;
    }

    case "nim_album": {
      const year = arg;
      let entry = data.nimarjanam.find((n) => String(n.year) === year);
      if (!entry) {
        entry = { id: `nim-tg-${ts}`, year, note: "", coverImage: "", images: [], videos: [] };
        data.nimarjanam.unshift(entry);
      }
      if (!Array.isArray(entry.images)) entry.images = [];
      if (!Array.isArray(entry.videos)) entry.videos = [];
      if (isVideo) entry.videos.push(url);
      else         entry.images.push(url);
      return `nimarjanam ${year} album`;
    }

    case "gang": {
      if (isVideo) data.gangVideos.push(url);
      else         data.gang.push(url);
      return `gang ${isVideo ? "video" : "photo"}`;
    }

    case "auction_cover": {
      const year = arg;
      let entry = data.auctions.find((a) => String(a.year) === year);
      if (!entry) {
        entry = { id: `auc-tg-${ts}`, year, amount: "", wonBy: "",
                  coverImage: "", description: "" };
        data.auctions.unshift(entry);
      }
      entry.coverImage = url;
      return `auction ${year} cover`;
    }

    case "member_photo": {
      const name = arg.toLowerCase();
      const member = data.members.find(
        (m) => (m.name || "").trim().toLowerCase() === name
      );
      if (!member) {
        // Return null to signal "not found" — caller handles the error reply
        return null;
      }
      member.photo = url;
      return `member ${member.name} photo`;
    }

    default:
      throw new Error(`Unknown command kind: ${kind}`);
  }
}

// ─── Handler ──────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  // CORS pre-flight (not strictly required for Telegram webhooks but handy
  // during local testing with curl/browser).
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const update = req.body ?? {};
  const message = update.message ?? update.edited_message ?? {};
  const callbackQuery = update.callback_query ?? null;

  // ── Handle inline keyboard callbacks (Approve/Deny buttons) ────────────
  if (callbackQuery) {
    const callbackChatId = String(callbackQuery.message?.chat?.id ?? "");
    const callbackFromId = String(callbackQuery.from?.id ?? "");
    const ownerId = "2045019978";

    // Only the owner can act on these buttons
    if (callbackFromId !== ownerId) {
      await httpsRequest(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/answerCallbackQuery`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            callback_query_id: callbackQuery.id,
            text: "Only the bot owner can approve or deny access.",
          }),
        }
      );
      return res.status(200).json({ ok: true });
    }

    const data = callbackQuery.data ?? "";
    const match = data.match(/^(approve|deny)_(\d+)$/);
    if (!match) {
      await httpsRequest(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/answerCallbackQuery`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ callback_query_id: callbackQuery.id }),
        }
      );
      return res.status(200).json({ ok: true });
    }

    const action = match[1];
        const userIdToChange = match[2];
        const content = await fetchSiteContent();
        const approvedUserIds = content.approveduserids || [];
        const deniedUserIds = content.denieduserids || [];
    
        if (!Array.isArray(approvedUserIds)) content.approveduserids = [];
        if (!Array.isArray(deniedUserIds)) content.denieduserids = [];
    
        if (action === "approve") {
          const deniedIndex = deniedUserIds.indexOf(userIdToChange);
          if (deniedIndex > -1) deniedUserIds.splice(deniedIndex, 1);
          if (!approvedUserIds.includes(userIdToChange)) approvedUserIds.push(userIdToChange);
          await saveSiteContent(content);
          await httpsRequest(
            `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/answerCallbackQuery`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                callback_query_id: callbackQuery.id,
                text: `✅ User ${userIdToChange} approved.`,
              }),
            }
          );
          await telegramReply(ownerId, `✅ User ${userIdToChange} has been approved and can now use the bot.`);
        } else {
          const approvedIndex = approvedUserIds.indexOf(userIdToChange);
          if (approvedIndex > -1) approvedUserIds.splice(approvedIndex, 1);
          if (!deniedUserIds.includes(userIdToChange)) deniedUserIds.push(userIdToChange);
          await saveSiteContent(content);
          await httpsRequest(
            `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/answerCallbackQuery`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                callback_query_id: callbackQuery.id,
                text: `❌ User ${userIdToChange} denied.`,
              }),
            }
          );
          await telegramReply(ownerId, `❌ User ${userIdToChange} has been denied access.`);
        }
    
        return res.status(200).json({ ok: true });
      }

  if (!message?.chat?.id) {
    // No chat ID means this isn't a personal DM we can reply to — just ack it.
    return res.status(200).json({ ok: true });
  }

  const chatId = String(message.chat.id);
    const ownerId = "2045019978";
    const isOwner = chatId === ownerId;
    const userName = message.from?.first_name || message.from?.username || `User_${chatId}`;
    const caption = (message.caption ?? "").trim();
    const text = (message.text ?? "").trim();
  
    // Handle /start command - always respond with welcome
        if (text === "/start" || text.startsWith("/start ")) {
          // Check if user is approved/owner
          const content = await fetchSiteContent();
          const approvedUserIds = content.approveduserids || [];
          const deniedUserIds = content.denieduserids || [];
  
      if (isOwner || approvedUserIds.includes(chatId)) {
            await telegramReply(chatId,
              "✅ Welcome! You have access to the bot.\\n\\n" + HELP_TEXT
            );
          } else if (deniedUserIds.includes(chatId)) {
            await telegramReply(chatId, "❌ Access denied. Contact the owner for more information.");
          } else {
            // Unknown user - notify owner
            const pendingRequests = content.pendingaccessrequests || [];
            const alreadyPending = pendingRequests.some((r) => r.userId === chatId);
            if (!alreadyPending) {
              if (!Array.isArray(pendingRequests)) content.pendingaccessrequests = [];
              content.pendingaccessrequests.push({
                userId: chatId,
                userName: userName,
                timestamp: new Date().toISOString()
              });
              await saveSiteContent(content);
            }
            await telegramReply(chatId, "❌ Access denied. Contact the owner for access.");
            await telegramNotifyOwner(ownerId, chatId, userName);
          }
          return res.status(200).json({ ok: true });
        }

  // ── Owner commands: /allow and /deny ──────────────────────────────────
  if (isOwner) {
    // Handle /allow command
    if (caption.startsWith('/allow ')) {
      const parts = caption.split(' ');
      if (parts.length < 2) {
        await telegramReply(chatId, "❌ Usage: /allow <user_id>");
        return res.status(200).json({ ok: true });
      }
      const userIdToAllow = parts[1];
      if (!/^[0-9]+$/.test(userIdToAllow)) {
        await telegramReply(chatId, "❌ Invalid user ID. User ID must be numeric.");
        return res.status(200).json({ ok: true });
      }

      // Initialize arrays if needed
            if (!Array.isArray(approvedUserIds)) content.approveduserids = [];
            if (!Array.isArray(deniedUserIds)) content.denieduserids = [];
      
            // Check if already approved
            if (approvedUserIds.includes(userIdToAllow)) {
              await telegramReply(chatId, `✅ User ${userIdToAllow} is already approved.`);
              return res.status(200).json({ ok: true });
            }
      
            // Remove from denied if present
            const deniedIndex = deniedUserIds.indexOf(userIdToAllow);
            if (deniedIndex > -1) {
              deniedUserIds.splice(deniedIndex, 1);
            }
      
            // Add to approved
            approvedUserIds.push(userIdToAllow);
            await saveSiteContent(content);
            await telegramReply(chatId, `✅ User ${userIdToAllow} has been approved and can now use the bot.`);
            return res.status(200).json({ ok: true });
          }
      
          // Handle /deny command
          if (caption.startsWith('/deny ')) {
            const parts = caption.split(' ');
            if (parts.length < 2) {
              await telegramReply(chatId, "❌ Usage: /deny <user_id>");
              return res.status(200).json({ ok: true });
            }
            const userIdToDeny = parts[1];
            if (!/^[0-9]+$/.test(userIdToDeny)) {
              await telegramReply(chatId, "❌ Invalid user ID. User ID must be numeric.");
              return res.status(200).json({ ok: true });
            }
      
            // Initialize arrays if needed
            if (!Array.isArray(approvedUserIds)) content.approveduserids = [];
            if (!Array.isArray(deniedUserIds)) content.denieduserids = [];
      
            // Check if already denied
            if (deniedUserIds.includes(userIdToDeny)) {
              await telegramReply(chatId, `✅ User ${userIdToDeny} is already denied.`);
              return res.status(200).json({ ok: true });
            }
      
            // Remove from approved if present
            const approvedIndex = approvedUserIds.indexOf(userIdToDeny);
            if (approvedIndex > -1) {
              approvedUserIds.splice(approvedIndex, 1);
            }
      
            // Add to denied
            deniedUserIds.push(userIdToDeny);
            await saveSiteContent(content);
            await telegramReply(chatId, `✅ User ${userIdToDeny} has been denied access.`);
            return res.status(200).json({ ok: true });
          }
  }

  // ── User authorization check ──────────────────────────────────────────
  const isApproved = approvedUserIds.includes(chatId);
  const isDenied = deniedUserIds.includes(chatId);

  // Owner always has access
  if (isOwner) {
    // Owner has full access - proceed to normal processing
  } else if (isApproved) {
    // Approved user has access - proceed to normal processing
  } else if (isDenied) {
    // Denied user is blocked
    await telegramReply(chatId, "❌ Access denied. Contact the owner for more information.");
    return res.status(200).json({ ok: true });
  } else {
    // Unknown user - block and notify owner
        // Check if already pending
        const alreadyPending = pendingRequests.some((r) => r.userId === chatId);
        if (!alreadyPending) {
          // Add to pending requests
          if (!Array.isArray(pendingRequests)) content.pendingaccessrequests = [];
          content.pendingaccessrequests.push({
            userId: chatId,
            userName: userName,
            timestamp: new Date().toISOString()
          });
          await saveSiteContent(content);
        }
    
        // Reply to the user
        await telegramReply(chatId, "❌ Access denied. Contact the owner for access.");
    
        // Notify the owner with inline Approve/Deny buttons
        await telegramNotifyOwner(ownerId, chatId, userName);
        return res.status(200).json({ ok: true });
  }

  // ── Determine media type and file ID ──────────────────────────────────────
  let resourceType = null; // "image" | "video"
  let fileId = null;

  if (Array.isArray(message.photo) && message.photo.length > 0) {
    // Use the largest photo (Telegram sorts by size)
    message.photo.sort((a, b) => (b.file_size ?? 0) - (a.file_size ?? 0));
    resourceType = "image";
    fileId = message.photo[0].file_id;
  } else if (message.video) {
    resourceType = "video";
    fileId = message.video.file_id;
  }

  // ── Validation ───────────────────────────────────────────────────────────
  if (!resourceType || !fileId) {
    await telegramReply(chatId,
      "⚠️ Please send a photo or video with a caption.\n\n" + HELP_TEXT
    );
    return res.status(200).json({ ok: true });
  }

  if (!caption) {
    await telegramReply(chatId,
      "⚠️ Caption is required.\n\n" + HELP_TEXT
    );
    return res.status(200).json({ ok: true });
  }

  const parsed = parseCaption(caption);
  if (!parsed) {
    await telegramReply(chatId,
      "⚠️ Caption format తప్పుగా ఉంది.\n\n" + HELP_TEXT
    );
    return res.status(200).json({ ok: true });
  }

  // ── Happy path: upload → merge → save ───────────────────────────────────
  try {
    // Step 1: Download from Telegram
    const { buffer, filePath } = await downloadFromTelegram(fileId);

    // Step 2: Upload to Cloudinary
    const url = await uploadToCloudinary(buffer, filePath, resourceType);

    // Step 3: Read the current site_content row
    const content = await fetchSiteContent();

    // Step 4: Apply the edit locally
    const label = applyEdit(content, parsed.kind, parsed.arg, url, resourceType === "video");

    // Special case: member not found — reply in Telugu, skip the DB write
    if (label === null) {
      await telegramReply(chatId, "❌ member కనిపించలేదు");
      return res.status(200).json({ ok: true });
    }

    // Step 5: Write the merged content back to Supabase
    await saveSiteContent(content);

    await telegramReply(chatId, `✅ Added to ${label}`);
  } catch (err) {
    console.error("[telegram-webhook] Error:", err.message);
    try {
      await telegramReply(chatId, `❌ Upload failed: ${err.message}`);
    } catch (_) {}
  }

  // Always return 200 to Telegram so it doesn't keep retrying
  return res.status(200).json({ ok: true });
}
