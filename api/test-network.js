/**
 * Simple network diagnostic endpoint.
 * GET /api/test-network?url=https://api.telegram.org&path=/getMe
 *
 * Tests HTTPS connectivity with a 5s timeout.
 * Open in browser to see results directly.
 */

import https from "https";

export const config = {
  runtime: "nodejs",
};

function httpsRequest(url, { timeoutMs = 5000 } = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const reqOptions = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: "GET",
      headers: {},
    };

    const timer = setTimeout(() => {
      const err = new Error(`TIMEOUT after ${timeoutMs}ms`);
      err.code = "ETIMEOUT";
      try { req.destroy(err); } catch (_) {}
      reject(err);
    }, timeoutMs);

    const req = https.request(reqOptions, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        clearTimeout(timer);
        resolve({
          status: res.statusCode,
          body: chunks.join("").slice(0, 500),
        });
      });
      res.on("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    req.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    req.end();
  });
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const base = req.query?.url || "https://api.telegram.org";
  const path = req.query?.path || "/getMe";
  const testUrl = base + path;

  console.log("[test-network] Testing:", testUrl);

  try {
    const result = await httpsRequest(testUrl, { timeoutMs: 5000 });
    console.log("[test-network] Success:", result.status);
    return res.status(200).json({
      ok: true,
      url: testUrl,
      status: result.status,
      body: result.body,
    });
  } catch (err) {
    console.error("[test-network] Error:", err.message, "| code:", err.code);
    return res.status(200).json({
      ok: false,
      url: testUrl,
      error: err.message,
      code: err.code,
    });
  }
}
