import { serve } from "https://deno.land/std@0.190.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { adminPassword, entries } = await req.json()
    if (adminPassword !== 'Vinnu7780') {
      return new Response('Unauthorized', { status: 401, headers: corsHeaders })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') || 'https://iqdpudqmbtgxsfgaxbip.supabase.co',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || 'sb_service_role_key_placeholder'
    )

    // Upsert each entry
    const errors = []
    for (const [key, value] of Object.entries(entries)) {
      const { error } = await supabase
        .from('site_settings')
        .upsert({ key, value }, { onConflict: 'key' })
      if (error) {
        errors.push({ key, error: error.message })
      }
    }

    if (errors.length > 0) {
      console.error('[save-settings] DB errors:', errors)
      return new Response(JSON.stringify({ error: 'Some entries failed', details: errors }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    return new Response(JSON.stringify({ success: true, saved: Object.keys(entries).length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})