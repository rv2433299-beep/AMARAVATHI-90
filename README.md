# AMARAVATHI Textiles - Vercel + Supabase Real-Time

## 1 Supabase
1. supabase.com lo project create cheyyandi
2. SQL Editor lo supabase/schema.sql motham paste chesi Run cheyyandi
3. Authentication > Users lo admin/supervisor users create cheyyandi
4. Table Editor lo departments, profiles, workers data add/import cheyyandi (6000 workers CSV import)
5. Project Settings > API nunchi URL + anon key copy cheyyandi

## 2 GitHub
Ee folder ni GitHub repo ki upload cheyyandi. .env.local upload cheyyakandi.

## 3 Vercel
1. vercel.com > Add New > Project > GitHub repo Import
2. Environment Variables add cheyyandi:
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
3. Deploy click cheyyandi
4. Mee link vastundi: your-project.vercel.app

Real-time: Supabase Realtime attendance table meeda enable chesam, supervisor mark cheyyagane admin dashboard update avuthundi.
Excel: Daily / Monthly buttons CSV Excel format lo download chesthayi.
