-- Berikan privilege tabel ke role anon & authenticated (keamanan baris tetap dijaga oleh RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_saves TO authenticated;

GRANT SELECT ON public.global_event_config TO anon, authenticated;
GRANT INSERT, UPDATE ON public.global_event_config TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.fish TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.market_listings TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
