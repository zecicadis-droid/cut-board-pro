-- Zapamceni rezim pocetne stranice (izbor iskustva, ne sigurnosna uloga).
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS user_mode text CHECK (user_mode IN ('pro', 'diy'));
