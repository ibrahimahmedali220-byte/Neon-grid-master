
-- Allow authenticated users to insert/update/delete puzzles (admin operations)
-- In production, you'd restrict this to admin role only
CREATE POLICY "Admins can insert puzzles" ON public.brain_puzzles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admins can update puzzles" ON public.brain_puzzles FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Admins can delete puzzles" ON public.brain_puzzles FOR DELETE TO authenticated USING (true);
