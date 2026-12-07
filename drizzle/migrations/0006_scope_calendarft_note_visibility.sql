DROP POLICY IF EXISTS "CalendarFT entries are readable by everyone" ON public.calendarft_notes;
CREATE POLICY "CalendarFT shared and own entries readable"
ON public.calendarft_notes
FOR SELECT
TO anon, authenticated
USING (
  owner_id IS NULL
  OR owner_id = (select auth.uid())
);
CREATE INDEX IF NOT EXISTS calendarft_notes_owner_id_idx
ON public.calendarft_notes (owner_id);