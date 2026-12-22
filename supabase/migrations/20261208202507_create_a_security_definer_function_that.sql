CREATE OR REPLACE FUNCTION public.grant_demo_admin()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid;
BEGIN
  SELECT id INTO _uid FROM auth.users WHERE email = 'demo@tremblybald.preview';
  IF _uid IS NULL THEN
    RETURN;
  END IF;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (_uid, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;

GRANT EXECUTE ON FUNCTION public.grant_demo_admin() TO anon;
GRANT EXECUTE ON FUNCTION public.grant_demo_admin() TO authenticated;