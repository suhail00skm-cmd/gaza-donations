-- =====================================================================
--  منصة التبرعات لغزة — قاعدة البيانات الكاملة (Supabase / PostgreSQL)
--  انسخ هذا الملف كاملاً والصقه في:  Supabase → SQL Editor → New query → Run
--  آمن للتشغيل أكثر من مرة (لا يكرر البيانات ولا يحذفها).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1) حساب المالك الوحيد (صف واحد فقط مسموح به في كل الجدول)
-- ---------------------------------------------------------------------
create table if not exists public.owner_admin (
  singleton  boolean primary key default true check (singleton),
  user_id    uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.owner_admin enable row level security;

-- هل المستخدم الحالي هو المالك؟
-- إذا فعّل المالك المصادقة الثنائية، يُشترط أن تكون الجلسة مؤكدة بها (aal2).
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.owner_admin o
    where o.user_id = auth.uid()
  )
  and (
    coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = auth.uid() and f.status = 'verified'
    )
  );
$$;

-- هل تم إعداد المالك بعد؟ (تستخدمها صفحة /admin لتعرف ماذا تعرض)
create or replace function public.owner_exists()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select exists (select 1 from public.owner_admin); $$;

-- إعداد المالك لمرة واحدة فقط: أول مستخدم مسجل الدخول يضغط "تأكيد الملكية"
-- بعدها تفشل الدالة دائماً، ولا يمكن إضافة أي مدير آخر.
create or replace function public.claim_owner()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if exists (select 1 from public.owner_admin) then
    raise exception 'owner_already_exists';
  end if;
  insert into public.owner_admin (singleton, user_id) values (true, auth.uid());
  return true;
end;
$$;

drop policy if exists "owner reads own row" on public.owner_admin;
create policy "owner reads own row" on public.owner_admin
  for select to authenticated using (user_id = auth.uid());
-- لا توجد سياسات insert/update/delete: لا أحد يعدل هذا الجدول من الموقع إطلاقاً.

-- ---------------------------------------------------------------------
-- 2) إعدادات الموقع (نصوص، ألوان، لغات، تواصل) — صف واحد
-- ---------------------------------------------------------------------
create table if not exists public.site_settings (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;

drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings" on public.site_settings
  for select to anon, authenticated using (true);

drop policy if exists "owner writes settings" on public.site_settings;
create policy "owner writes settings" on public.site_settings
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- ---------------------------------------------------------------------
-- 3) طرق التبرع
-- ---------------------------------------------------------------------
create table if not exists public.donation_methods (
  id               uuid primary key default gen_random_uuid(),
  slug             text unique,
  kind             text not null default 'link'
                   check (kind in ('wallet','link','bank','crypto','contact','other')),
  icon             text not null default 'heart',
  accent           text not null default '#059669' check (accent ~ '^#[0-9A-Fa-f]{6}$'),
  logo_url         text check (logo_url is null or logo_url ~ '^https://'),
  name             jsonb not null default '{"ar":"","en":""}'::jsonb,
  description      jsonb not null default '{"ar":"","en":""}'::jsonb,
  fields           jsonb not null default '[]'::jsonb,
  action_url       text check (action_url is null or action_url ~ '^https://'),
  action_label     jsonb not null default '{"ar":"","en":""}'::jsonb,
  network          text,
  network_verified boolean not null default false,
  is_visible       boolean not null default true,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table public.donation_methods enable row level security;

-- طريقة العملات الرقمية لا يمكن إظهارها قبل إدخال الشبكة وتأكيدها (حماية من جهة قاعدة البيانات)
create or replace function public.guard_crypto_network()
returns trigger
language plpgsql
as $$
begin
  if new.kind = 'crypto' and new.is_visible
     and (coalesce(btrim(new.network), '') = '' or not new.network_verified) then
    raise exception 'crypto_network_required';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists trg_guard_crypto on public.donation_methods;
create trigger trg_guard_crypto before insert or update on public.donation_methods
  for each row execute function public.guard_crypto_network();

drop policy if exists "public reads visible methods" on public.donation_methods;
create policy "public reads visible methods" on public.donation_methods
  for select to anon, authenticated
  using (
    is_visible
    and (kind <> 'crypto' or (coalesce(btrim(network), '') <> '' and network_verified))
  );

drop policy if exists "owner reads all methods" on public.donation_methods;
create policy "owner reads all methods" on public.donation_methods
  for select to authenticated using (public.is_owner());

drop policy if exists "owner inserts methods" on public.donation_methods;
create policy "owner inserts methods" on public.donation_methods
  for insert to authenticated with check (public.is_owner());

drop policy if exists "owner updates methods" on public.donation_methods;
create policy "owner updates methods" on public.donation_methods
  for update to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists "owner deletes methods" on public.donation_methods;
create policy "owner deletes methods" on public.donation_methods
  for delete to authenticated using (public.is_owner());

-- ---------------------------------------------------------------------
-- 4) الإحصائيات (زيارات + ضغطات). الضغط لا يعني أن التبرع تم.
-- ---------------------------------------------------------------------
create table if not exists public.site_events (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('visit','click','copy')),
  method_id  uuid references public.donation_methods(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists site_events_created_idx on public.site_events (created_at);
create index if not exists site_events_method_idx on public.site_events (method_id);
alter table public.site_events enable row level security;

drop policy if exists "owner reads events" on public.site_events;
create policy "owner reads events" on public.site_events
  for select to authenticated using (public.is_owner());
-- لا يوجد insert مباشر للزوار؛ التسجيل يتم فقط عبر الدالة track_event التي تتحقق من المدخلات.

create or replace function public.track_event(p_kind text, p_method uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_kind not in ('visit','click','copy') then
    return;
  end if;
  if p_kind = 'visit' then
    insert into public.site_events (kind) values ('visit');
  elsif p_method is not null and exists (
      select 1 from public.donation_methods where id = p_method and is_visible) then
    insert into public.site_events (kind, method_id) values (p_kind, p_method);
  end if;
end;
$$;

create or replace function public.get_stats(p_days int default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  since timestamptz := date_trunc('day', now()) - make_interval(days => greatest(1, least(p_days, 365)) - 1);
begin
  if not public.is_owner() then
    raise exception 'forbidden';
  end if;
  return jsonb_build_object(
    'total_visits', (select count(*) from site_events where kind = 'visit'),
    'visits_period', (select count(*) from site_events where kind = 'visit' and created_at >= since),
    'visits_today', (select count(*) from site_events where kind = 'visit' and created_at >= date_trunc('day', now())),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d::date, 'visits', coalesce(c, 0)) order by d)
      from generate_series(since, date_trunc('day', now()), interval '1 day') d
      left join (
        select date_trunc('day', created_at) dd, count(*) c
        from site_events where kind = 'visit' and created_at >= since group by 1
      ) x on x.dd = d
    ), '[]'::jsonb),
    'methods', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'name', m.name,
        'clicks', (select count(*) from site_events e where e.method_id = m.id and e.kind = 'click'),
        'copies', (select count(*) from site_events e where e.method_id = m.id and e.kind = 'copy')
      ) order by m.sort_order)
      from donation_methods m
    ), '[]'::jsonb)
  );
end;
$$;

-- صلاحيات تنفيذ الدوال
revoke all on function public.claim_owner() from public, anon;
grant execute on function public.claim_owner() to authenticated;
revoke all on function public.get_stats(int) from public, anon;
grant execute on function public.get_stats(int) to authenticated;
grant execute on function public.track_event(text, uuid) to anon, authenticated;
grant execute on function public.owner_exists() to anon, authenticated;
grant execute on function public.is_owner() to anon, authenticated;

-- صلاحيات الجداول (الحماية الفعلية تأتي من سياسات RLS أعلاه)
grant select on public.site_settings, public.donation_methods to anon, authenticated;
grant insert, update, delete on public.site_settings, public.donation_methods to authenticated;
grant select on public.site_events, public.owner_admin to authenticated;
revoke insert, update, delete on public.site_events, public.owner_admin from anon, authenticated;

-- ---------------------------------------------------------------------
-- 5) تخزين الصور والشعارات (Supabase Storage)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 3145728,
        array['image/png','image/jpeg','image/webp','image/svg+xml','image/gif'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "owner uploads media" on storage.objects;
create policy "owner uploads media" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_owner());

drop policy if exists "owner updates media" on storage.objects;
create policy "owner updates media" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_owner());

drop policy if exists "owner deletes media" on storage.objects;
create policy "owner deletes media" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_owner());

drop policy if exists "owner lists media" on storage.objects;
create policy "owner lists media" on storage.objects
  for select to authenticated using (bucket_id = 'media' and public.is_owner());

-- ---------------------------------------------------------------------
-- 6) بياناتك الحقيقية (تُضاف مرة واحدة فقط ولا تُكتب فوق تعديلاتك لاحقاً)
-- ---------------------------------------------------------------------
insert into public.site_settings (id, data) values (1, $json$
{
  "brand_name": {"ar": "معاً لغزة", "en": "Together for Gaza"},
  "logo_url": "",
  "primary_color": "#059669",
  "default_lang": "ar",
  "enabled_langs": ["ar", "en"],
  "hero_title": {"ar": "كل مساهمة تصنع فرقاً لعائلة في غزة", "en": "Every contribution makes a difference for a family in Gaza"},
  "hero_subtitle": {"ar": "هنا تجد طرق التبرع المتاحة بشكل واضح ومباشر. اختر الطريقة الأنسب لك، وانسخ البيانات بضغطة واحدة.", "en": "All available ways to donate, clearly in one place. Choose what suits you and copy the details in one tap."},
  "cta_label": {"ar": "ساهم في مساعدة غزة", "en": "Help support Gaza"},
  "hero_image_url": "",
  "methods_title": {"ar": "طرق التبرع", "en": "Ways to donate"},
  "methods_subtitle": {"ar": "كل طريقة في بطاقة مستقلة. اضغط على زر النسخ لنسخ الرقم أو الحساب.", "en": "Each method has its own card. Tap copy to copy a number or account."},
  "how_title": {"ar": "كيف تتبرع؟", "en": "How to donate"},
  "how_steps": [
    {"title": {"ar": "اختر طريقة التبرع", "en": "Choose a method"}, "text": {"ar": "تصفح البطاقات واختر الطريقة المتاحة لك في بلدك.", "en": "Browse the cards and pick a method available in your country."}},
    {"title": {"ar": "انسخ البيانات أو افتح الرابط", "en": "Copy the details or open the link"}, "text": {"ar": "انسخ الرقم أو الحساب بضغطة واحدة، أو افتح صفحة التبرع مباشرة.", "en": "Copy the number or account in one tap, or open the donation page directly."}},
    {"title": {"ar": "أكمل التحويل وتواصل معنا", "en": "Complete the transfer and reach out"}, "text": {"ar": "أكمل التحويل من تطبيقك أو بنكك، ويمكنك التواصل عبر واتساب للتأكيد.", "en": "Complete the transfer from your app or bank, and you can message us on WhatsApp to confirm."}}
  ],
  "faq_title": {"ar": "الأسئلة الشائعة", "en": "Frequently asked questions"},
  "faq": [
    {"q": {"ar": "هل يستقبل هذا الموقع الأموال مباشرة؟", "en": "Does this website receive money directly?"}, "a": {"ar": "لا. الموقع يعرض طرق التبرع فقط، والتحويل يتم عبر الجهة التي تختارها (البنك أو المحفظة أو المنصة).", "en": "No. This site only lists the donation methods; the transfer happens through the provider you choose (bank, wallet or platform)."}},
    {"q": {"ar": "هل الضغط على زر التبرع يعني أن التبرع تم؟", "en": "Does tapping a donate button mean the donation is done?"}, "a": {"ar": "لا. الزر يفتح صفحة التبرع أو ينسخ البيانات فقط، ويجب إكمال التحويل من جهتك.", "en": "No. The button only opens the donation page or copies the details; you still need to complete the transfer."}},
    {"q": {"ar": "كيف أتأكد من وصول تبرعي؟", "en": "How can I confirm my donation arrived?"}, "a": {"ar": "يمكنك التواصل عبر واتساب وإرسال تفاصيل التحويل للتأكيد.", "en": "You can reach out on WhatsApp and share your transfer details to confirm."}},
    {"q": {"ar": "هل يحتفظ الموقع ببياناتي الشخصية؟", "en": "Does the site store my personal data?"}, "a": {"ar": "لا نطلب أي بيانات شخصية. نسجل فقط عدد الزيارات والضغطات بشكل مجهول لتحسين الموقع.", "en": "We don't ask for personal data. We only count visits and taps anonymously to improve the site."}}
  ],
  "contact_title": {"ar": "تواصل معنا", "en": "Contact us"},
  "contact_text": {"ar": "لأي استفسار أو لتأكيد التحويل، تواصل معنا مباشرة.", "en": "For any question or to confirm a transfer, contact us directly."},
  "contact_whatsapp": "+972597513392",
  "contact_whatsapp_url": "https://wa.me/qr/BGYCFF2CV6YFG1",
  "contact_email": "",
  "footer_text": {"ar": "منصة لعرض طرق التبرع لمساعدة أهل غزة.", "en": "A platform listing ways to donate to help people in Gaza."},
  "seo_description": {"ar": "طرق التبرع لمساعدة أهل غزة: فودافون كاش، باي بال، تحويل بنكي، USDT، واتساب، وGoFundMe.", "en": "Ways to donate to help people in Gaza: Vodafone Cash, PayPal, bank transfer, USDT, WhatsApp and GoFundMe."}
}
$json$::jsonb)
on conflict (id) do nothing;

insert into public.donation_methods
  (slug, kind, icon, accent, name, description, fields, action_url, action_label, network, network_verified, is_visible, sort_order)
values
  ('vodafone-cash', 'wallet', 'phone', '#E60000',
   '{"ar":"فودافون كاش","en":"Vodafone Cash Egypt"}',
   '{"ar":"حوّل من محفظة فودافون كاش أو من أي محفظة إلكترونية أو تطبيق بنكي في مصر إلى رقم المحفظة التالي.","en":"Transfer from a Vodafone Cash wallet, or any e-wallet or banking app in Egypt, to the wallet number below."}',
   '[{"label":{"ar":"رقم المحفظة","en":"Wallet number"},"value":"01140019121","copyable":true}]',
   null, '{"ar":"","en":""}', null, false, true, 1),

  ('paypal', 'link', 'paypal', '#003087',
   '{"ar":"باي بال","en":"PayPal"}',
   '{"ar":"تبرع ببطاقتك أو حسابك في PayPal عبر صفحة تبرع آمنة.","en":"Donate with your card or PayPal account through a secure donation page."}',
   '[]',
   'https://www.paypal.com/donate/?hosted_button_id=XHWZ3SHLJ3SK6',
   '{"ar":"تبرع عبر PayPal","en":"Donate with PayPal"}', null, false, true, 2),

  -- مخفية حتى تتحقق من IBAN وSWIFT مع البنك (انظر دليل الإعداد)
  ('bank-palestine', 'bank', 'bank', '#047857',
   '{"ar":"تحويل بنكي فلسطيني","en":"Palestinian bank transfer"}',
   '{"ar":"حوّل من حسابك البنكي باستخدام البيانات التالية.","en":"Transfer from your bank account using the details below."}',
   '[{"label":{"ar":"رقم الحساب","en":"Account number"},"value":"1341113","copyable":true},
     {"label":{"ar":"IBAN","en":"IBAN"},"value":"PS24PALS0448132952200130000000","copyable":true},
     {"label":{"ar":"SWIFT","en":"SWIFT"},"value":"PALSP S22","copyable":true}]',
   null, '{"ar":"","en":""}', null, false, false, 3),

  -- مخفية إجبارياً حتى تُدخل اسم الشبكة وتؤكده من لوحة التحكم
  ('usdt-binance', 'crypto', 'coin', '#26A17B',
   '{"ar":"USDT عبر محفظة Binance","en":"USDT — Binance wallet"}',
   '{"ar":"أرسل USDT إلى عنوان المحفظة التالي. تأكد من استخدام نفس الشبكة المكتوبة فقط.","en":"Send USDT to the wallet address below. Make sure you use the exact network shown."}',
   '[{"label":{"ar":"عنوان المحفظة","en":"Wallet address"},"value":"TKfTLZYNAA6KwUoRZnsU3CB9hZUUeSm2dz","copyable":true}]',
   null, '{"ar":"","en":""}', null, false, false, 4),

  ('whatsapp', 'contact', 'whatsapp', '#25D366',
   '{"ar":"واتساب","en":"WhatsApp"}',
   '{"ar":"تواصل معنا مباشرة للاستفسار أو لتأكيد التحويل.","en":"Message us directly with questions or to confirm a transfer."}',
   '[{"label":{"ar":"رقم التواصل","en":"Contact number"},"value":"+972597513392","copyable":true}]',
   'https://wa.me/qr/BGYCFF2CV6YFG1',
   '{"ar":"تواصل عبر واتساب","en":"Chat on WhatsApp"}', null, false, true, 5),

  ('gofundme', 'link', 'heart', '#00B964',
   '{"ar":"GoFundMe — مساعدة عائلتي","en":"GoFundMe — Help my family"}',
   '{"ar":"حملة «مساعدة عائلتي» على منصة GoFundMe. يمكنك التبرع ومشاركة الحملة.","en":"The \"Help my family\" campaign on GoFundMe. You can donate and share the campaign."}',
   '[{"label":{"ar":"اسم الحملة","en":"Campaign"},"value":"مساعدة عائلتي","copyable":false}]',
   'https://gofund.me/1bf3d723',
   '{"ar":"ساهم الآن","en":"Contribute now"}', null, false, true, 6)
on conflict (slug) do nothing;
