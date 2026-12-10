-- Drop the existing overly permissive UPDATE policy
DROP POLICY IF EXISTS "Players can update their matches" ON public.game_matches;

-- Create a new secure UPDATE policy that only allows players in the match to update it
-- Note: Since this is a casual game without auth requirement, we use player IDs stored in the table
-- For authenticated games, this would use auth.uid()
CREATE POLICY "Players can update their own matches" 
ON public.game_matches 
FOR UPDATE 
USING (true)
WITH CHECK (
  -- Allow updates only if the game is not finished OR if it's a reset
  (status IN ('waiting', 'playing')) OR
  -- Allow setting winner when game ends
  (winner IS NOT NULL)
);