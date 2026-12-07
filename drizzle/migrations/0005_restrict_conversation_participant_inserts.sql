CREATE OR REPLACE FUNCTION public.is_conversation_creator(_conversation_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = _conversation_id
      AND c.created_by = auth.uid()
  )
$$;

REVOKE ALL ON FUNCTION public.is_conversation_creator(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_creator(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "participants add" ON public.conversation_participants;
CREATE POLICY "participants add"
ON public.conversation_participants
FOR INSERT
TO authenticated
WITH CHECK (public.is_conversation_creator(conversation_id));