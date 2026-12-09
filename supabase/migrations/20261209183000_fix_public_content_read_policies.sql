-- Fix public-read RLS policies that invoked admin-only SECURITY DEFINER helpers.
-- Public visitors should only evaluate simple published/active predicates.
-- Admin access to drafts/inactive rows remains in authenticated-only policies.

begin;

drop policy if exists "Public read active Clinova announcements" on public.clinova_announcements;
create policy "Public read active Clinova announcements"
  on public.clinova_announcements
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Admin read all Clinova announcements" on public.clinova_announcements;
create policy "Admin read all Clinova announcements"
  on public.clinova_announcements
  for select
  to authenticated
  using (public.clinova_current_role() = 'admin');

drop policy if exists "clinova_audio_tracks_public_read" on public.clinova_audio_tracks;
create policy "clinova_audio_tracks_public_read"
  on public.clinova_audio_tracks
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "clinova_product_reviews_read" on public.clinova_product_reviews;
create policy "clinova_product_reviews_read"
  on public.clinova_product_reviews
  for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "clinova_product_reviews_admin_select" on public.clinova_product_reviews;
create policy "clinova_product_reviews_admin_select"
  on public.clinova_product_reviews
  for select
  to authenticated
  using (public.clinova_content_is_admin());

drop policy if exists "clinova_social_posts_read" on public.clinova_social_posts;
create policy "clinova_social_posts_read"
  on public.clinova_social_posts
  for select
  to anon, authenticated
  using (status = 'published');

commit;
