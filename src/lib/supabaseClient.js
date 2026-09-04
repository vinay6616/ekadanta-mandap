import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://njpcnfxdythfbkpqkdgq.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qcGNuZnhkeXRoZmJrcHFrZGdxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg0NjcxMDEsImV4cCI6MjEwNDA0MzEwMX0.t1sQi82-f2rrMeOmfiZWJAnnCqT_mEMdZJ5JXlOoSIk";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);