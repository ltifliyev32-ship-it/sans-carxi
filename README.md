# Şans Çarxı

Next.js + Supabase ilə hazırlanmış canlı iştirakçı və admin paneli.

## 1. Supabase

1. Supabase layihəsində **SQL Editor** açın.
2. `supabase/schema.sql` faylının məzmununu bütöv şəkildə icra edin.
3. **Authentication → Users** bölməsində admin istifadəçisini yaradın.
4. Həmin istifadəçinin UID-sini götürüb SQL Editor-də işlədin:

```sql
insert into public.admins(user_id)
values ('YOUR_AUTH_USER_UUID')
on conflict do nothing;
```

Əgər cədvəlləri və funksiyaları əvvəlki addımlarda yaratmısınızsa, SQL Editor-də mövcud siyasətləri yoxlayın; eyni adlı policy varsa, təkrar yaradılmadan əvvəl uyğun `drop policy if exists` əlavə edilməlidir.

## 2. Vercel mühit dəyişənləri

Vercel-də **Settings → Environment Variables** bölməsində əlavə edin:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase publishable key

Service role / secret key-i brauzerə və ya GitHub-a yerləşdirməyin.

## 3. Deploy

GitHub repozitoriyasını Vercel-ə import edin. Framework **Next.js** seçilsin. Environment variables əlavə edildikdən sonra Deploy edin.

## Funksiyalar

- İctimai səhifədə iştirakçılar, boş yerlər və qalib tarixçəsi.
- Realtime yenilənmə.
- Admin girişi, iştirakçı əlavə/silmə və limit təyin etmə.
- Qalibin serverdə Supabase RPC funksiyası ilə seçilməsi.
- RLS ilə admin əməliyyatlarının qorunması.

Admin UID-si `public.admins` cədvəlinə əlavə olunmalıdır. Layihə yalnız Supabase publishable key ilə işləyir; təhlükəli əməliyyatlar Postgres funksiyalarında yoxlanılır.
