-- Apply after database_setup.sql. Align the initial schema with the app.

ALTER TABLE public.profiles ALTER COLUMN user_type SET DEFAULT 'user';
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_user_type_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_type_check
  CHECK (user_type IN ('user', 'admin', 'instructor'));

-- Public signup metadata must never grant an administrative role.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, user_type)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'name', ''), NEW.email),
    NEW.email,
    'user'
  );
  RETURN NEW;
END;
$$;

-- Reading profiles from its own policy causes infinite RLS recursion.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND user_type = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

ALTER POLICY "Admins can view all profiles"
  ON public.profiles TO authenticated USING (public.is_admin());

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS contact_email text,
  ADD COLUMN IF NOT EXISTS app_url text;

INSERT INTO public.platform_settings (default_currency)
SELECT 'USD'
WHERE NOT EXISTS (SELECT 1 FROM public.platform_settings);

CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  email_notifications boolean NOT NULL DEFAULT true,
  currency text NOT NULL DEFAULT 'USD',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage their own settings" ON public.user_settings;
CREATE POLICY "Users manage their own settings"
  ON public.user_settings FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_settings TO authenticated;
GRANT ALL ON public.user_settings TO service_role;

-- Payment handlers and dashboard queries use the newer multi-currency names.
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS original_amount numeric(10, 2),
  ADD COLUMN IF NOT EXISTS original_currency text,
  ADD COLUMN IF NOT EXISTS payment_amount numeric(10, 2),
  ADD COLUMN IF NOT EXISTS payment_currency text;

UPDATE public.payments
SET payment_amount = COALESCE(payment_amount, amount),
    payment_currency = COALESCE(payment_currency, currency),
    original_amount = COALESCE(original_amount, amount),
    original_currency = COALESCE(original_currency, currency);

-- Current payment handlers do not populate the legacy amount fields.
ALTER TABLE public.payments
  ALTER COLUMN amount_usd DROP NOT NULL,
  ALTER COLUMN amount DROP NOT NULL,
  ALTER COLUMN currency DROP NOT NULL;

NOTIFY pgrst, 'reload schema';
