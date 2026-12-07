const SUPABASE_URL = 'https://wbtwgojhgdayrifiwfxn.supabase.co';

const SUPABASE_KEY = 'sb_publishable_27MkfTAFhUb8Uckfnxm3eg_XVgDgb58';

window.OlympiaSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);