-- Keeps the policy name so supabase/rollout/finalize-contact-cutover.sql still removes it later.
-- The live contact form inserts directly until that cutover, so this stays open to visitors.
ALTER POLICY "Anyone can insert messages" ON public.messages
TO anon, authenticated
WITH CHECK (
  is_read IS FALSE
  AND enquiry_status = 'new'
  AND created_at = now()
  AND name ~ '\S' AND length(name) <= 100 AND name !~ '[\r\n]'
  AND length(email) <= 254 AND email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  AND subject ~ '\S' AND length(subject) <= 150 AND subject !~ '[\r\n]'
  AND message ~ '\S' AND length(message) <= 5000
  AND (phone IS NULL OR phone ~ '^[0-9]{10}$')
);