-- Public, aggregate-only homepage metrics. No user identifiers or private rows are returned.
create or replace function public.clinova_public_content_metrics()
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public
as $function$
  select jsonb_build_object(
    'published_lessons',
      (select count(*)::integer from public.clinova_learning_lessons where status = 'published'),
    'published_products',
      (select count(*)::integer from public.clinova_products where status = 'published')
  );
$function$;

revoke all on function public.clinova_public_content_metrics() from public;
grant execute on function public.clinova_public_content_metrics() to anon, authenticated;
