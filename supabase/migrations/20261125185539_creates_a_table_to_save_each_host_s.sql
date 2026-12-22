CREATE TABLE public.avatar_responses (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id),
  event_id uuid,
  question_id text NOT NULL,
  answer text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','complete')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, question_id)
);

ALTER TABLE public.avatar_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own avatar responses" ON public.avatar_responses
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.avatar_responses TO authenticated;
GRANT ALL ON public.avatar_responses TO service_role;