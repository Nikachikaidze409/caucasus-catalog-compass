CREATE TABLE public.admin_invitations (email text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), accepted_at timestamptz);
GRANT ALL ON public.admin_invitations TO service_role;
ALTER TABLE public.admin_invitations ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_invitations(email) VALUES ('mariam@caucasustrading.com');
CREATE FUNCTION public.grant_invited_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND EXISTS (SELECT 1 FROM public.admin_invitations WHERE email = lower(NEW.email) AND accepted_at IS NULL) THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT (user_id, role) DO NOTHING;
    UPDATE public.admin_invitations SET accepted_at = now() WHERE email = lower(NEW.email);
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.grant_invited_admin() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER invited_admin_confirmed AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.grant_invited_admin();