-- Create site_content table for storing the entire site content
-- This table has a single row (id = 1) to hold all site content as JSON

CREATE TABLE public.site_content (
  id bigint PRIMARY KEY DEFAULT 1,
  data jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

-- Policy: Allow anyone to read the content (SELECT)
CREATE POLICY "public_read_site_content" ON public.site_content
  FOR SELECT TO public
  USING (true);

-- Policy: Allow authenticated users to update content (UPDATE)
-- This is checked client-side via admin password validation
CREATE POLICY "authenticated_write_site_content" ON public.site_content
  FOR UPDATE TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Policy: Allow authenticated users to insert (INSERT) - though we only expect one row
CREATE POLICY "authenticated_insert_site_content" ON public.site_content
  FOR INSERT TO authenticated
  WITH CHECK (auth.role() = 'authenticated');

-- Grant permissions
GRANT SELECT ON TABLE public.site_content TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.site_content TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.site_content TO service_role;

-- Create a trigger to update the updated_at timestamp on row update
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_site_content_updated_at
  BEFORE UPDATE ON public.site_content
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();