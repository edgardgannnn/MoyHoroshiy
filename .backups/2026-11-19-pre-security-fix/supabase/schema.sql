-- ============================================================================
-- Supabase Schema, Row Level Security (RLS), Storage & Initial Seed
-- Проект: "Мой хороший — Доставка шашлыка"
-- Выполните этот скрипт целиком в Supabase -> SQL Editor -> New query
-- ============================================================================

-- 1. Таблица владельцев / администраторов сайта
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text unique not null,
  created_at timestamptz not null default now()
);

-- 2. Таблица категорий меню
create table if not exists public.categories (
  id serial primary key,
  slug text unique not null,
  name text not null,
  icon text not null default '🍽️',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Таблица блюд меню
create table if not exists public.products (
  id serial primary key,
  name text not null,
  category text not null,
  price integer not null check (price > 0),
  old_price integer check (old_price is null or old_price > 0),
  weight text not null default '',
  emoji text not null default '🔥',
  image_url text,
  badge text,
  popular integer not null default 90,
  description text not null default '',
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Таблица заказов
create table if not exists public.orders (
  id serial primary key,
  order_number integer not null,
  items jsonb not null,
  subtotal integer not null,
  discount integer not null default 0,
  final_total integer not null,
  promo_code text,
  has_gift boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Функция проверки прав владельца для RLS-политик
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (
    auth.uid() is not null
    and (
      (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
      or exists (
        select 1
        from public.admin_users a
        where a.user_id = auth.uid()
           or lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );
$$;

-- 6. Автообновление updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 7. Включаем Row Level Security (RLS) на всех таблицах
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

-- Политики для admin_users: читать может только сам авторизованный владелец
drop policy if exists "Admin users can view own record" on public.admin_users;
create policy "Admin users can view own record"
  on public.admin_users
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or public.is_admin()
  );

-- Политики для categories: все видят категории, изменять может только владелец
drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admins can insert categories" on public.categories;
create policy "Only admins can insert categories"
  on public.categories
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Only admins can update categories" on public.categories;
create policy "Only admins can update categories"
  on public.categories
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins can delete categories" on public.categories;
create policy "Only admins can delete categories"
  on public.categories
  for delete
  to authenticated
  using (public.is_admin());

-- Политики для products: все видят меню, изменять может только владелец
drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admins can insert products" on public.products;
create policy "Only admins can insert products"
  on public.products
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Only admins can update products" on public.products;
create policy "Only admins can update products"
  on public.products
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins can delete products" on public.products;
create policy "Only admins can delete products"
  on public.products
  for delete
  to authenticated
  using (public.is_admin());

-- Политики для orders: посетители могут оформлять заказы, читать может только владелец
drop policy if exists "Public can create orders" on public.orders;
create policy "Public can create orders"
  on public.orders
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Only admins can read orders" on public.orders;
create policy "Only admins can read orders"
  on public.orders
  for select
  to authenticated
  using (public.is_admin());

-- 8. Storage bucket для фотографий блюд ("menu-images")
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'menu-images',
  'menu-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- RLS-политики для Storage
drop policy if exists "Public can view menu images" on storage.objects;
create policy "Public can view menu images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'menu-images');

drop policy if exists "Only admins can upload menu images" on storage.objects;
create policy "Only admins can upload menu images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "Only admins can update menu images" on storage.objects;
create policy "Only admins can update menu images"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'menu-images' and public.is_admin())
  with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "Only admins can delete menu images" on storage.objects;
create policy "Only admins can delete menu images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'menu-images' and public.is_admin());

-- 9. Включаем Realtime для автоматического обновления меню у всех посетителей
do $$
begin
  alter publication supabase_realtime add table public.categories;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.products;
exception
  when duplicate_object then null;
end $$;

-- 10. Начальное наполнение категорий (если таблица пуста)
insert into public.categories (slug, name, icon, sort_order, is_visible)
values
  ('first_courses', 'Первые блюда', '🍲', 1, true),
  ('second_courses', 'Вторые блюда', '🍛', 2, true),
  ('mangal_all', 'Мангал', '🔥', 3, true),
  ('salads', 'Салаты', '🥗', 4, true),
  ('sauces', 'Соусы', '🍅', 5, true),
  ('drinks', 'Напитки', '🥤', 6, true)
on conflict (slug) do nothing;

-- 11. Начальное наполнение блюд (если таблица пуста)
insert into public.products (id, name, category, price, old_price, weight, emoji, badge, popular, description)
values
  (1, 'Шашлык из свиной шейки', 'shashlik', 590, 690, '250 г', '🥩', 'Хит продаж', 100, 'Отборная фермерская свиная шейка, маринованная в луковом соке с чёрным перцем и кориандром. Жарим на берёзовых углях до золотистой корочки.'),
  (2, 'Шашлык из куриного бедра', 'shashlik', 460, null, '250 г', '🍗', 'Сочный', 92, 'Нежное филе куриного бедра без кости в фирменном маринаде с паприкой, чесноком и пряными травами.'),
  (3, 'Каре ягнёнка на углях', 'shashlik', 980, 1150, '250 г', '🍖', 'Выбор шефа', 88, 'Молодой дагестанский ягнёнок на косточке с розмарином, тимьяном и морской солью.'),
  (4, 'Люля-кебаб из баранины', 'lula', 540, null, '220 г', '🍢', 'На углях', 95, 'Рубленая мякоть баранины с курдюком, кинзой, зирой и репчатым луком. Подаётся с зеленью.'),
  (5, 'Люля-кебаб куриный с сыром', 'lula', 490, 560, '220 г', '🧀', '-12%', 89, 'Нежный рубленый кебаб из куриного филе с тягучим сыром сулугуни внутри.'),
  (6, 'Овощи на мангале Ассорти', 'grill_veg', 390, null, '300 г', '🫑', 'С дымком', 84, 'Баклажаны, цукини, сладкий болгарский перец и спелые томаты, запечённые на открытом огне с чесночным маслом.'),
  (7, 'Шампиньоны на углях', 'grill_veg', 340, null, '200 г', '🍄', null, 80, 'Крупные шляпки шампиньонов, маринованные в сметанно-чесночном соусе с укропом.'),
  (8, 'Салат Цезарь с курицей гриль', 'salads', 470, 540, '240 г', '🥗', 'Свежий', 91, 'Хрустящий салат айсберг, куриное филе с мангала, томаты черри, пармезан, пшеничные гренки и фирменный соус.'),
  (9, 'Грузинский салат с грецким орехом', 'salads', 420, null, '230 г', '🥒', 'К мясу', 87, 'Спелые бакинские томаты, хрустящие огурцы, красный лук, кинза, базилик и заправка из толчёного грецкого ореха.'),
  (10, 'Тёплый салат с баклажанами', 'salads', 490, null, '250 г', '🍆', 'Хит', 93, 'Хрустящие баклажаны, розовые томаты, творожный сыр, кинза и кисло-сладкий соус чили.'),
  (11, 'Фирменный соус Сацебели', 'sauces', 110, null, '60 г', '🍅', null, 97, 'Домашний томатный соус с кинзой, чесноком, хмели-сунели и лёгкой остринкой.'),
  (12, 'Белый чесночный соус с зеленью', 'sauces', 110, null, '60 г', '🧄', null, 90, 'Нежный соус на основе мацони и сметаны со свежим укропом и чесноком.'),
  (13, 'Тонкий армянский лаваш', 'sauces', 90, null, '120 г', '🫓', null, 86, 'Свежий мягкий лаваш из тандыра — идеально, чтобы завернуть горячий шашлык.'),
  (14, 'Домашний морс из клюквы и брусники', 'drinks', 190, null, '0.5 л', '🥤', 'Освежает', 85, 'Варим сами из северных ягод с минимальным добавлением сахара.'),
  (15, 'Сербская плескавица', 'shashlik', 560, null, '260 г', '🍖', 'На углях', 91, 'Сочная рубленая котлета из отборной свинины и говядины с паприкой, луком и сыром, обжаренная на берёзовых углях.'),
  (16, 'Куриный кебаб', 'lula', 450, null, '220 г', '🍢', 'Нежный', 90, 'Ароматный рубленый кебаб из куриного филе бедра и грудки со свежей зеленью, чесноком и пряными специями.'),
  (17, 'Кебаб св/гов', 'lula', 530, null, '220 г', '🍢', 'Хит мангала', 94, 'Классический люля-кебаб из рубленой свинины и мраморной говядины с репчатым луком, кинзой и чёрным перцем.'),
  (18, 'Куриный шашлык', 'shashlik', 440, null, '250 г', '🍗', null, 89, 'Сочные кусочки куриного филе, замаринованные в специях и травах, обжаренные на открытом огне до румяной корочки.'),
  (19, 'Бифштекс', 'shashlik', 640, null, '250 г', '🥩', 'Выбор шефа', 92, 'Рубленый бифштекс из отборной говядины с дымком мангала, подаётся сочным с пряным маслом и зеленью.'),
  (20, 'Борщ домашний с говядиной', 'first_courses', 390, null, '350 мл', '🍲', 'Горячий', 93, 'Наваристый борщ на говяжьем бульоне со свежей зеленью, чесночными пампушками и сметаной.'),
  (21, 'Суп Харчо по-грузински', 'first_courses', 420, null, '350 мл', '🥣', 'С остринкой', 91, 'Ароматный острый суп с говядиной, рисом, грецким орехом, ткемали, кинзой и хмели-сунели.'),
  (22, 'Солянка мясная сборная', 'first_courses', 430, 490, '350 мл', '🍲', 'Хит', 89, 'Густая солянка с копчёностями, отварной говядиной, маслинами, каперсами, лимоном и сметаной.'),
  (23, 'Плов узбекский с бараниной', 'second_courses', 540, null, '320 г', '🍛', 'Из казана', 96, 'Рассыпчатый плов из риса лазер с нежной бараниной, жёлтой морковью, нутом, барбарисом и зирой.'),
  (24, 'Долма в виноградных листьях', 'second_courses', 490, null, '260 г', '🫔', 'По-домашнему', 90, 'Молодые виноградные листья с сочной начинкой из говядины, свинины и пряных трав. Подаётся с мацони.'),
  (25, 'Жаркое по-домашнему с телятиной', 'second_courses', 560, 630, '300 г', '🥘', 'Сытно', 88, 'Томлёная телятина с молодым картофелем, шампиньонами, болгарским перцем и зеленью.')
on conflict (id) do nothing;

-- Синхронизируем sequence для products и categories
select setval(pg_get_serial_sequence('public.products', 'id'), coalesce((select max(id) from public.products), 1), true);
select setval(pg_get_serial_sequence('public.categories', 'id'), coalesce((select max(id) from public.categories), 1), true);

-- ============================================================================
-- ВАЖНО! После создания аккаунта владельца в Authentication -> Users
-- замените email ниже на ваш email владельца и выполните запрос:
--
-- insert into public.admin_users (email)
-- values ('owner@example.com')
-- on conflict (email) do nothing;
-- ============================================================================
