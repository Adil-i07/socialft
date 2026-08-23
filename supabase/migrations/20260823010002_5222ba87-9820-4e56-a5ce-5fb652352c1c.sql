REVOKE ALL ON FUNCTION public.notify_friend() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_message() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_like() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_comment() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.touch_conversation() FROM PUBLIC, anon, authenticated;