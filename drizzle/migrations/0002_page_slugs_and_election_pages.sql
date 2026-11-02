-- ลิงก์เพจ: สลัก (slug) ของเพจต้องไม่ซ้ำกัน
CREATE UNIQUE INDEX IF NOT EXISTS pages_slug_unique ON public.pages (slug);

-- เพจพรรคหาเสียง (เลือกตั้ง สส./สก.)
CREATE TABLE public.ect_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug text NOT NULL,
  name text NOT NULL,
  candidate_name text NOT NULL,
  position text NOT NULL DEFAULT 'สส.',
  policies_html text NOT NULL DEFAULT ''::text,
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ect_pages_slug_unique ON public.ect_pages (slug);

GRANT SELECT ON public.ect_pages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ect_pages TO authenticated;
GRANT ALL ON public.ect_pages TO service_role;

ALTER TABLE public.ect_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ect pages readable" ON public.ect_pages FOR SELECT TO public USING (true);
CREATE POLICY "ect pages insert own" ON public.ect_pages FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "ect pages update own" ON public.ect_pages FOR UPDATE TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "ect pages delete own" ON public.ect_pages FOR DELETE TO authenticated USING (owner_id = auth.uid());