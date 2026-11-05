CREATE TABLE public.calendarft_notes (
  id text PRIMARY KEY,
  day_key text NOT NULL,
  entry_type text NOT NULL DEFAULT 'quote',
  content text NOT NULL,
  byline text NOT NULL DEFAULT '',
  url text NOT NULL DEFAULT '',
  legacy_ts bigint NOT NULL DEFAULT 0,
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.calendarft_notes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calendarft_notes TO authenticated;
GRANT ALL ON public.calendarft_notes TO service_role;
ALTER TABLE public.calendarft_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "CalendarFT entries are readable by everyone"
  ON public.calendarft_notes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Signed-in users can create their own CalendarFT entries"
  ON public.calendarft_notes FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = owner_id);
CREATE POLICY "Users can update their own CalendarFT entries"
  ON public.calendarft_notes FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can delete their own CalendarFT entries"
  ON public.calendarft_notes FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX calendarft_notes_day_key_idx ON public.calendarft_notes (day_key);