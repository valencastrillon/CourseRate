CREATE TABLE public.courses (
 id text PRIMARY KEY,
 title text NOT NULL,
 platform text NOT NULL,
 instructor text NOT NULL DEFAULT '',
 category text NOT NULL,
 rating integer CHECK (rating BETWEEN 1 AND 5),
 status text NOT NULL DEFAULT 'Completado',
 pros text NOT NULL DEFAULT '',
 cons text NOT NULL DEFAULT '',
 verdict text NOT NULL DEFAULT '',
 url text NOT NULL DEFAULT '',
 duration text NOT NULL DEFAULT '',
 level text NOT NULL DEFAULT 'Principiante',
 price text NOT NULL DEFAULT 'De pago',
 practical boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.courses TO anon, authenticated;
GRANT ALL ON public.courses TO service_role;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY courses_public_read ON public.courses FOR SELECT TO anon, authenticated USING (true);
CREATE TABLE public.course_comments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
 author text NOT NULL CHECK (char_length(author) BETWEEN 1 AND 80),
 comment text NOT NULL CHECK (char_length(comment) BETWEEN 3 AND 2000),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX course_comments_course_created_idx ON public.course_comments(course_id, created_at DESC, id);
GRANT SELECT ON public.course_comments TO anon, authenticated;
GRANT ALL ON public.course_comments TO service_role;
ALTER TABLE public.course_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY comments_public_read ON public.course_comments FOR SELECT TO anon, authenticated USING (true);
CREATE TABLE public.sign_in_attempts (key text PRIMARY KEY, attempts integer NOT NULL, window_start timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.sign_in_attempts TO service_role;
REVOKE ALL ON public.sign_in_attempts FROM anon, authenticated;
ALTER TABLE public.sign_in_attempts ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.take_sign_in_attempt(_key text, _limit integer, _window interval) RETURNS boolean LANGUAGE sql SET search_path = '' AS $$
 INSERT INTO public.sign_in_attempts AS a (key, attempts) VALUES (_key, 1)
 ON CONFLICT (key) DO UPDATE SET attempts = CASE WHEN a.window_start < now() - _window THEN 1 ELSE a.attempts + 1 END, window_start = CASE WHEN a.window_start < now() - _window THEN now() ELSE a.window_start END
 RETURNING a.attempts <= _limit;
$$;
REVOKE EXECUTE ON FUNCTION public.take_sign_in_attempt(text, integer, interval) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.take_sign_in_attempt(text, integer, interval) TO service_role;