DROP POLICY IF EXISTS comments_public_read ON public.course_comments;
REVOKE ALL ON public.course_comments FROM anon, authenticated;