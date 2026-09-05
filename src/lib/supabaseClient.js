import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://iqdpudqmbtgxsfgaxbip.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_e292zIZPzlHtJrJbZ-GKCA_tNVqkOPb";

// Note: the publishable key is safe for the browser. Writes to site_content
// work because RLS allows public write on this single-row config table.
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false },
  realtime: { params: { eventsPerSecond: 10 } },
});
