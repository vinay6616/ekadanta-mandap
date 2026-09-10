import { serve } from "https://deno.land/std@0.190.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" }
const MAX_MESSAGE_LENGTH = 2000

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders })
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: jsonHeaders,
    })
  }

  try {
    const body = await req.json()
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } },
    )

    if (body.action === "submit") {
      const email = typeof body.email === "string" ? body.email.trim() : ""
      const message = typeof body.message === "string" ? body.message.trim() : ""
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

      if (!validEmail || !message || message.length > MAX_MESSAGE_LENGTH) {
        return new Response(JSON.stringify({ error: "Invalid email or message" }), {
          status: 400,
          headers: jsonHeaders,
        })
      }

      const { error } = await supabase.from("messages").insert({ email, message })
      if (error) {
        console.error("[messages] Failed to save submission", { error: error.message })
        return new Response(JSON.stringify({ error: "Unable to save message" }), {
          status: 500,
          headers: jsonHeaders,
        })
      }

      console.info("[messages] Submission saved")
      return new Response(JSON.stringify({ success: true }), { headers: jsonHeaders })
    }

    if (body.action === "list") {
      if (body.adminPassword !== "Vinnu7780") {
        console.warn("[messages] Rejected unauthorized list request")
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: jsonHeaders,
        })
      }

      const { data, error } = await supabase
        .from("messages")
        .select("id, email, message, created_at")
        .order("created_at", { ascending: false })

      if (error) {
        console.error("[messages] Failed to load submissions", { error: error.message })
        return new Response(JSON.stringify({ error: "Unable to load messages" }), {
          status: 500,
          headers: jsonHeaders,
        })
      }

      console.info("[messages] Submissions loaded", { count: data.length })
      return new Response(JSON.stringify({ messages: data }), { headers: jsonHeaders })
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: jsonHeaders,
    })
  } catch (error) {
    console.error("[messages] Request failed", {
      error: error instanceof Error ? error.message : String(error),
    })
    return new Response(JSON.stringify({ error: "Invalid request" }), {
      status: 400,
      headers: jsonHeaders,
    })
  }
})
