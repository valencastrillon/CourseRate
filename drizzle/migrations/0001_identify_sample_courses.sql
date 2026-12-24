ALTER TABLE public.courses ADD COLUMN is_example boolean NOT NULL DEFAULT false;
ALTER TABLE public.courses ADD COLUMN example_rating numeric CHECK (example_rating BETWEEN 1 AND 5);
ALTER TABLE public.course_comments ADD COLUMN is_example boolean NOT NULL DEFAULT false;