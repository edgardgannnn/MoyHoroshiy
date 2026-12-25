import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

const __dirname = process.cwd();

const PORT = Number(process.env.PORT || 3000);
const STORAGE_BUCKET = 'menu-images';

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const ADMIN_EMAILS = (process.env.ADMIN_EMAIL || '')
  .split(',')
  .map((item) => item.trim().toLowerCase())
  .filter(Boolean);

const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const publicSupabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const serviceSupabase =
  isSupabaseConfigured && SUPABASE_SERVICE_ROLE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

function createUserSupabase(accessToken: string): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

async function revokeAccessToken(accessToken: string): Promise<void> {
  if (!accessToken || !isSupabaseConfigured) return;
  if (serviceSupabase) {
    await serviceSupabase.auth.admin.signOut(accessToken, 'local');
    return;
  }
  const baseUrl = SUPABASE_URL.replace(/\/+$/, '');
  const response = await fetch(`${baseUrl}/auth/v1/logout?scope=local`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok && response.status !== 204 && response.status !== 401) {
    console.error('Supabase token revoke returned status:', response.status);
  }
}

interface CategoryRow {
  id: number;
  slug: string;
  name: string;
  icon: string;
  sort_order: number;
  is_visible: boolean;
}

interface ProductRow {
  id: number;
  name: string;
  category: string;
  price: number;
  old_price: number | null;
  weight: string | null;
  emoji: string | null;
  image_url: string | null;
  badge: string | null;
  popular: number | null;
  description: string | null;
  is_available?: boolean;
}

interface AuthenticatedRequest extends Request {
  adminUser?: User;
  userSupabase?: SupabaseClient;
  accessToken?: string;
}

const DEFAULT_FALLBACK_CATEGORIES = [
  { dbId: 1, id: 'first_courses', name: 'Первые блюда', icon: '🍲', sortOrder: 1, isVisible: true },
  { dbId: 2, id: 'second_courses', name: 'Вторые блюда', icon: '🍛', sortOrder: 2, isVisible: true },
  { dbId: 3, id: 'mangal_all', name: 'Мангал', icon: '🔥', sortOrder: 3, isVisible: true },
  { dbId: 4, id: 'salads', name: 'Салаты', icon: '🥗', sortOrder: 4, isVisible: true },
  { dbId: 7, id: 'bakery', name: 'Выпечка', icon: '🥐', sortOrder: 5, isVisible: true },
  { dbId: 5, id: 'sauces', name: 'Соусы', icon: '🍅', sortOrder: 6, isVisible: true },
  { dbId: 6, id: 'drinks', name: 'Напитки', icon: '🥤', sortOrder: 7, isVisible: true },
];

const DEFAULT_FALLBACK_PRODUCTS = [
  { id: 1, name: 'Шашлык из свиной шейки', category: 'shashlik', price: 590, oldPrice: 690, weight: '250 г', emoji: '🥩', image: null, badge: 'Хит продаж', popular: 100, desc: 'Отборная фермерская свиная шейка, маринованная в луковом соке с чёрным перцем и кориандром. Жарим на берёзовых углях до золотистой корочки.' },
  { id: 2, name: 'Шашлык из куриного бедра', category: 'shashlik', price: 460, oldPrice: null, weight: '250 г', emoji: '🍗', image: null, badge: 'Сочный', popular: 92, desc: 'Нежное филе куриного бедра без кости в фирменном маринаде с паприкой, чесноком и пряными травами.' },
  { id: 3, name: 'Каре ягнёнка на углях', category: 'shashlik', price: 980, oldPrice: 1150, weight: '250 г', emoji: '🍖', image: null, badge: 'Выбор шефа', popular: 88, desc: 'Молодой дагестанский ягнёнок на косточке с розмарином, тимьяном и морской солью.' },
  { id: 4, name: 'Люля-кебаб из баранины', category: 'lula', price: 540, oldPrice: null, weight: '220 г', emoji: '🍢', image: null, badge: 'На углях', popular: 95, desc: 'Рубленая мякоть баранины с курдюком, кинзой, зирой и репчатым луком. Подаётся с зеленью.' },
  { id: 5, name: 'Люля-кебаб куриный с сыром', category: 'lula', price: 490, oldPrice: 560, weight: '220 г', emoji: '🧀', image: null, badge: '-12%', popular: 89, desc: 'Нежный рубленый кебаб из куриного филе с тягучим сыром сулугуни внутри.' },
  { id: 6, name: 'Овощи на мангале Ассорти', category: 'grill_veg', price: 390, oldPrice: null, weight: '300 г', emoji: '🫑', image: null, badge: 'С дымком', popular: 84, desc: 'Баклажаны, цукини, сладкий болгарский перец и спелые томаты, запечённые на открытом огне с чесночным маслом.' },
  { id: 7, name: 'Шампиньоны на углях', category: 'grill_veg', price: 340, oldPrice: null, weight: '200 г', emoji: '🍄', image: null, badge: null, popular: 80, desc: 'Крупные шляпки шампиньонов, маринованные в сметанно-чесночном соусе с укропом.' },
  { id: 8, name: 'Салат Цезарь с курицей гриль', category: 'salads', price: 470, oldPrice: 540, weight: '240 г', emoji: '🥗', image: null, badge: 'Свежий', popular: 91, desc: 'Хрустящий салат айсберг, куриное филе с мангала, томаты черри, пармезан, пшеничные гренки и фирменный соус.' },
  { id: 9, name: 'Грузинский салат с грецким орехом', category: 'salads', price: 420, oldPrice: null, weight: '230 г', emoji: '🥒', image: null, badge: 'К мясу', popular: 87, desc: 'Спелые бакинские томаты, хрустящие огурцы, красный лук, кинза, базилик и заправка из толчёного грецкого ореха.' },
  { id: 10, name: 'Тёплый салат с баклажанами', category: 'salads', price: 490, oldPrice: null, weight: '250 г', emoji: '🍆', image: null, badge: 'Хит', popular: 93, desc: 'Хрустящие баклажаны, розовые томаты, творожный сыр, кинза и кисло-сладкий соус чили.' },
  { id: 11, name: 'Фирменный соус Сацебели', category: 'sauces', price: 110, oldPrice: null, weight: '60 г', emoji: '🍅', image: null, badge: null, popular: 97, desc: 'Домашний томатный соус с кинзой, чесноком, хмели-сунели и лёгкой остринкой.' },
  { id: 12, name: 'Белый чесночный соус с зеленью', category: 'sauces', price: 110, oldPrice: null, weight: '60 г', emoji: '🧄', image: null, badge: null, popular: 90, desc: 'Нежный соус на основе мацони и сметаны со свежим укропом и чесноком.' },
  { id: 13, name: 'Тонкий армянский лаваш', category: 'sauces', price: 90, oldPrice: null, weight: '120 г', emoji: '🫓', image: null, badge: null, popular: 86, desc: 'Свежий мягкий лаваш из тандыра — идеально, чтобы завернуть горячий шашлык.' },
  { id: 14, name: 'Домашний морс из клюквы и брусники', category: 'drinks', price: 190, oldPrice: null, weight: '0.5 л', emoji: '🥤', image: null, badge: 'Освежает', popular: 85, desc: 'Варим сами из северных ягод с минимальным добавлением сахара.' },
  { id: 15, name: 'Сербская плескавица', category: 'shashlik', price: 560, oldPrice: null, weight: '260 г', emoji: '🍖', image: null, badge: 'На углях', popular: 91, desc: 'Сочная рубленая котлета из отборной свинины и говядины с паприкой, луком и сыром, обжаренная на берёзовых углях.' },
  { id: 16, name: 'Куриный кебаб', category: 'lula', price: 450, oldPrice: null, weight: '220 г', emoji: '🍢', image: null, badge: 'Нежный', popular: 90, desc: 'Ароматный рубленый кебаб из куриного филе бедра и грудки со свежей зеленью, чесноком и пряными специями.' },
  { id: 17, name: 'Кебаб св/гов', category: 'lula', price: 530, oldPrice: null, weight: '220 г', emoji: '🍢', image: null, badge: 'Хит мангала', popular: 94, desc: 'Классический люля-кебаб из рубленой свинины и мраморной говядины с репчатым луком, кинзой и чёрным перцем.' },
  { id: 18, name: 'Куриный шашлык', category: 'shashlik', price: 440, oldPrice: null, weight: '250 г', emoji: '🍗', image: null, badge: null, popular: 89, desc: 'Сочные кусочки куриного филе, замаринованные в специях и травах, обжаренные на открытом огне до румяной корочки.' },
  { id: 19, name: 'Бифштекс', category: 'shashlik', price: 640, oldPrice: null, weight: '250 г', emoji: '🥩', image: null, badge: 'Выбор шефа', popular: 92, desc: 'Рубленый бифштекс из отборной говядины с дымком мангала, подаётся сочным с пряным маслом и зеленью.' },
  { id: 20, name: 'Борщ домашний с говядиной', category: 'first_courses', price: 390, oldPrice: null, weight: '350 мл', emoji: '🍲', image: null, badge: 'Горячий', popular: 93, desc: 'Наваристый борщ на говяжьем бульоне со свежей зеленью, чесночными пампушками и сметаной.' },
  { id: 21, name: 'Суп Харчо по-грузински', category: 'first_courses', price: 420, oldPrice: null, weight: '350 мл', emoji: '🥣', image: null, badge: 'С остринкой', popular: 91, desc: 'Ароматный острый суп с говядиной, рисом, грецким орехом, ткемали, кинзой и хмели-сунели.' },
  { id: 22, name: 'Солянка мясная сборная', category: 'first_courses', price: 430, oldPrice: 490, weight: '350 мл', emoji: '🍲', image: null, badge: 'Хит', popular: 89, desc: 'Густая солянка с копчёностями, отварной говядиной, маслинами, каперсами, лимоном и сметаной.' },
  { id: 23, name: 'Плов узбекский с бараниной', category: 'second_courses', price: 540, oldPrice: null, weight: '320 г', emoji: '🍛', image: null, badge: 'Из казана', popular: 96, desc: 'Рассыпчатый плов из риса лазер с нежной бараниной, жёлтой морковью, нутом, барбарисом и зирой.' },
  { id: 24, name: 'Долма в виноградных листьях', category: 'second_courses', price: 490, oldPrice: null, weight: '260 г', emoji: '🫔', image: null, badge: 'По-домашнему', popular: 90, desc: 'Молодые виноградные листья с сочной начинкой из говядины, свинины и пряных трав. Подаётся с мацони.' },
  { id: 25, name: 'Жаркое по-домашнему с телятиной', category: 'second_courses', price: 560, oldPrice: 630, weight: '300 г', emoji: '🥘', image: null, badge: 'Сытно', popular: 88, desc: 'Томлёная телятина с молодым картофелем, шампиньонами, болгарским перцем и зеленью.' },
];

function mapCategoryRow(row: CategoryRow) {
  return {
    dbId: row.id,
    id: row.slug,
    name: row.name,
    icon: row.icon || '🍽️',
    sortOrder: row.sort_order ?? 0,
    isVisible: row.is_visible !== false,
  };
}

function mapProductRow(row: ProductRow) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    oldPrice: row.old_price,
    weight: row.weight || '',
    emoji: row.emoji || '🔥',
    image: row.image_url || null,
    badge: row.badge || null,
    popular: row.popular ?? 90,
    desc: row.description || '',
    isAvailable: row.is_available !== false,
  };
}

function slugifyCategory(input: string): string {
  const cyrillicMap: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z',
    и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch',
    ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  };
  const transliterated = input
    .toLowerCase()
    .split('')
    .map((ch) => (ch in cyrillicMap ? cyrillicMap[ch] : ch))
    .join('')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return transliterated || `cat_${Date.now()}`;
}

function sanitizeImageUrl(raw: unknown): { value: string | null; valid: boolean } {
  if (raw === null || raw === undefined) return { value: null, valid: true };
  if (typeof raw !== 'string') return { value: null, valid: false };
  const trimmed = raw.trim();
  if (!trimmed) return { value: null, valid: true };
  if (trimmed.length > 2048) return { value: null, valid: false };
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { value: trimmed, valid: true };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { value: null, valid: false };
    }
    return { value: parsed.toString(), valid: true };
  } catch {
    return { value: null, valid: false };
  }
}

function hasValidImageMagicBytes(buffer: Buffer, mimetype: string): boolean {
  if (!buffer || buffer.length < 12) return false;
  switch (mimetype) {
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case 'image/gif': {
      const header = buffer.subarray(0, 6).toString('ascii');
      return header === 'GIF87a' || header === 'GIF89a';
    }
    case 'image/webp':
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    default:
      return false;
  }
}

function extractStoragePathFromPublicUrl(url: string | null | undefined): string | null {
  if (!url || !SUPABASE_URL) return null;
  try {
    const parsedUrl = new URL(url);
    const parsedSupabase = new URL(SUPABASE_URL);
    if (parsedUrl.origin !== parsedSupabase.origin) return null;
    const prefix = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
    if (!parsedUrl.pathname.startsWith(prefix)) return null;
    const decoded = decodeURIComponent(parsedUrl.pathname.slice(prefix.length));
    if (!decoded || decoded.includes('..') || decoded.startsWith('/')) return null;
    return decoded;
  } catch {
    return null;
  }
}

function isProductInVisibleCategories(
  productCategory: string,
  visibleSlugs: Set<string>
): boolean {
  if (visibleSlugs.has(productCategory)) return true;
  if (
    visibleSlugs.has('mangal_all') &&
    ['shashlik', 'lula', 'grill_veg'].includes(productCategory)
  ) {
    return true;
  }
  return false;
}

async function validateProductCategory(
  client: SupabaseClient,
  category: string
): Promise<boolean> {
  const { data, error } = await client.from('categories').select('slug');
  if (error || !data) return false;
  const slugs = new Set(data.map((row) => row.slug));
  if (slugs.has(category)) return true;
  if (
    slugs.has('mangal_all') &&
    ['shashlik', 'lula', 'grill_veg'].includes(category)
  ) {
    return true;
  }
  return false;
}

async function verifyOwnerPermission(
  user: User,
  userClient: SupabaseClient
): Promise<boolean> {
  const userEmail = (user.email || '').trim().toLowerCase();
  const isEmailConfirmed = Boolean(
    user.email_confirmed_at ||
      (user as { confirmed_at?: string | null }).confirmed_at
  );

  if (user.app_metadata && user.app_metadata.role === 'admin') {
    return true;
  }

  if (serviceSupabase) {
    // 1. После привязки доступ определяется строго по user_id
    const { data: boundRow, error: boundError } = await serviceSupabase
      .from('admin_users')
      .select('id, user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (boundError) {
      console.error('Admin lookup by user_id error:', boundError);
      return false;
    }

    if (boundRow) {
      return true;
    }

    // 2. Первичное назначение администратора: требуем подтверждённый email и совпадение с ADMIN_EMAIL
    if (!userEmail || !isEmailConfirmed || ADMIN_EMAILS.length === 0) {
      return false;
    }
    if (!ADMIN_EMAILS.includes(userEmail)) {
      return false;
    }

    const escapedEmail = userEmail.replace(/[\\%_]/g, '\\$&');
    const { data: emailRow, error: emailError } = await serviceSupabase
      .from('admin_users')
      .select('id, user_id')
      .ilike('email', escapedEmail)
      .maybeSingle();

    if (emailError) {
      console.error('Admin lookup by email error:', emailError);
      return false;
    }

    if (emailRow) {
      // Если запись уже привязана к другому user_id, доступ запрещён
      if (emailRow.user_id && emailRow.user_id !== user.id) {
        return false;
      }
      const { error: bindError } = await serviceSupabase
        .from('admin_users')
        .update({ user_id: user.id, email: userEmail })
        .eq('id', emailRow.id)
        .is('user_id', null);

      if (bindError) {
        console.error('Admin user_id binding error:', bindError);
        return false;
      }
      return true;
    }

    const { error: insertError } = await serviceSupabase
      .from('admin_users')
      .insert({ user_id: user.id, email: userEmail });

    if (insertError) {
      console.error('Admin insert error:', insertError);
      return false;
    }
    return true;
  }

  // Fallback при отсутствии SUPABASE_SERVICE_ROLE_KEY: проверяем через userClient (с RLS)
  const { data: boundSelfRow } = await userClient
    .from('admin_users')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (boundSelfRow) {
    return true;
  }

  if (userEmail && isEmailConfirmed && ADMIN_EMAILS.includes(userEmail)) {
    const escapedEmail = userEmail.replace(/[\\%_]/g, '\\$&');
    const { data: unboundSelfRow } = await userClient
      .from('admin_users')
      .select('id')
      .is('user_id', null)
      .ilike('email', escapedEmail)
      .maybeSingle();

    return Boolean(unboundSelfRow);
  }

  return false;
}

async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!isSupabaseConfigured || !publicSupabase) {
    res.status(503).json({
      error: 'Supabase не настроен на сервере. Добавьте SUPABASE_URL и SUPABASE_ANON_KEY.',
    });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Требуется авторизация владельца' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Отсутствует токен доступа' });
    return;
  }

  try {
    const { data, error } = await publicSupabase.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: 'Сессия недействительна или истекла' });
      return;
    }

    const userClient = createUserSupabase(token);
    const isOwner = await verifyOwnerPermission(data.user, userClient);
    if (!isOwner) {
      res.status(403).json({ error: 'Доступ запрещён: недостаточно прав владельца' });
      return;
    }

    req.adminUser = data.user;
    req.userSupabase = userClient;
    req.accessToken = token;
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    res.status(401).json({ error: 'Ошибка проверки авторизации' });
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Разрешены только изображения JPG, PNG, WEBP или GIF'));
    }
  },
});

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 10;
const MAX_REFRESH_ATTEMPTS = 30;
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

function checkRateLimit(key: string, maxAttempts: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateLimitBuckets.size > 5000) {
    for (const [k, v] of rateLimitBuckets.entries()) {
      if (v.resetAt <= now) rateLimitBuckets.delete(k);
    }
  }
  const existing = rateLimitBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxAttempts) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  // Allow the GitHub Pages storefront to read the live Netlify API.
  // Same-origin Netlify requests are unaffected; other origins receive no CORS permission.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin === 'https://edgardgannnn.github.io') {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/public-config', (_req, res) => {
    res.json({
      configured: isSupabaseConfigured,
      supabaseUrl: SUPABASE_URL,
      supabaseAnonKey: SUPABASE_ANON_KEY,
    });
  });

  app.get('/api/menu', async (_req, res) => {
    // Menu data changes frequently; never let browsers or CDNs serve an old menu.
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0, s-maxage=0',
      Pragma: 'no-cache',
      Expires: '0',
      'Surrogate-Control': 'no-store',
    });
    if (!isSupabaseConfigured || !publicSupabase) {
      res.json({
        configured: false,
        categories: DEFAULT_FALLBACK_CATEGORIES,
        products: DEFAULT_FALLBACK_PRODUCTS,
      });
      return;
    }

    try {
      const [catResult, prodResult] = await Promise.all([
        publicSupabase
          .from('categories')
          .select('id, slug, name, icon, sort_order, is_visible')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true }),
        publicSupabase
          .from('products')
          .select(
            'id, name, category, price, old_price, weight, emoji, image_url, badge, popular, description, is_available'
          )
          .eq('is_available', true)
          .order('popular', { ascending: false })
          .order('id', { ascending: false }),
      ]);

      if (catResult.error || prodResult.error) {
        console.error('Supabase menu fetch error:', catResult.error || prodResult.error);
        res.status(500).json({
          error: 'Не удалось загрузить меню из базы данных',
        });
        return;
      }

      const visibleCategories = (catResult.data || []).map(mapCategoryRow);
      const visibleSlugs = new Set(visibleCategories.map((c) => c.id));
      const visibleProducts = (prodResult.data || [])
        .filter((row) => isProductInVisibleCategories(row.category, visibleSlugs))
        .map(mapProductRow);

      res.json({
        configured: true,
        categories: visibleCategories,
        products: visibleProducts,
      });
    } catch (err) {
      console.error('Menu API error:', err);
      res.status(500).json({ error: 'Ошибка сервера при загрузке меню' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    if (!isSupabaseConfigured || !publicSupabase) {
      res.status(503).json({
        error: 'Supabase не настроен. Укажите SUPABASE_URL и SUPABASE_ANON_KEY.',
      });
      return;
    }

    const { email, password } = (req.body || {}) as {
      email?: unknown;
      password?: unknown;
    };

    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Введите корректный email и пароль' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password || trimmedEmail.length > 254 || password.length > 256) {
      res.status(400).json({ error: 'Введите email и пароль' });
      return;
    }

    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`login:${ip}`, MAX_LOGIN_ATTEMPTS, LOGIN_WINDOW_MS);
    const acctLimit = checkRateLimit(
      `login:${ip}:${trimmedEmail}`,
      MAX_LOGIN_ATTEMPTS,
      LOGIN_WINDOW_MS
    );
    if (!ipLimit.allowed || !acctLimit.allowed) {
      const retry = Math.max(ipLimit.retryAfterSec, acctLimit.retryAfterSec);
      res.setHeader('Retry-After', String(retry));
      res.status(429).json({
        error: 'Слишком много попыток входа. Повторите позже.',
      });
      return;
    }

    try {
      const { data, error } = await publicSupabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !data.session || !data.user) {
        console.error('Supabase sign-in failed:', {
          status: error?.status || null,
          code: error?.code || null,
        });
        res.status(401).json({ error: 'Неверный email или пароль' });
        return;
      }

      const userClient = createUserSupabase(data.session.access_token);
      const isOwner = await verifyOwnerPermission(data.user, userClient);
      if (!isOwner) {
        await revokeAccessToken(data.session.access_token).catch((err) => {
          console.error('Non-owner login revoke warning:', err);
        });
        res.status(403).json({
          error: 'У этого аккаунта нет прав владельца сайта',
        });
        return;
      }

      rateLimitBuckets.delete(`login:${ip}:${trimmedEmail}`);

      res.json({
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: data.session.expires_at,
        user: {
          id: data.user.id,
          email: data.user.email || trimmedEmail,
        },
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Ошибка сервера при входе' });
    }
  });

  app.post('/api/auth/refresh', async (req, res) => {
    if (!isSupabaseConfigured || !publicSupabase) {
      res.status(503).json({ error: 'Supabase не настроен' });
      return;
    }

    const ip = getClientIp(req);
    const limit = checkRateLimit(`refresh:${ip}`, MAX_REFRESH_ATTEMPTS, LOGIN_WINDOW_MS);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({ error: 'Слишком много запросов обновления сессии' });
      return;
    }

    const { refreshToken } = (req.body || {}) as { refreshToken?: unknown };
    if (typeof refreshToken !== 'string' || !refreshToken.trim() || refreshToken.length > 4096) {
      res.status(400).json({ error: 'Отсутствует корректный refreshToken' });
      return;
    }

    try {
      const { data, error } = await publicSupabase.auth.refreshSession({
        refresh_token: refreshToken,
      });

      if (error || !data.session || !data.user) {
        res.status(401).json({ error: 'Сессия истекла, войдите заново' });
        return;
      }

      const userClient = createUserSupabase(data.session.access_token);
      const isOwner = await verifyOwnerPermission(data.user, userClient);
      if (!isOwner) {
        await revokeAccessToken(data.session.access_token).catch((err) => {
          console.error('Non-owner refresh revoke warning:', err);
        });
        res.status(403).json({ error: 'Нет прав владельца' });
        return;
      }

      res.json({
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: data.session.expires_at,
        user: {
          id: data.user.id,
          email: data.user.email || '',
        },
      });
    } catch (err) {
      console.error('Refresh error:', err);
      res.status(401).json({ error: 'Не удалось обновить сессию' });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    if (!isSupabaseConfigured || !publicSupabase) {
      res.json({ ok: true });
      return;
    }
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length).trim()
        : '';
    if (token) {
      try {
        await revokeAccessToken(token);
      } catch (err) {
        console.error('Logout revoke warning:', err);
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({
      authorized: true,
      user: {
        id: req.adminUser?.id || '',
        email: req.adminUser?.email || '',
      },
    });
  });

  app.get('/api/admin/menu', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const client = req.userSupabase!;
      const [catResult, prodResult] = await Promise.all([
        client
          .from('categories')
          .select('id, slug, name, icon, sort_order, is_visible')
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true }),
        client
          .from('products')
          .select(
            'id, name, category, price, old_price, weight, emoji, image_url, badge, popular, description, is_available'
          )
          .order('popular', { ascending: false })
          .order('id', { ascending: false }),
      ]);

      if (catResult.error || prodResult.error) {
        res.status(500).json({ error: 'Не удалось загрузить данные админ-панели' });
        return;
      }

      res.json({
        categories: (catResult.data || []).map(mapCategoryRow),
        products: (prodResult.data || []).map(mapProductRow),
      });
    } catch (err) {
      console.error('Admin menu error:', err);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  });

  app.post('/api/admin/upload', requireAdmin, (req: AuthenticatedRequest, res) => {
    upload.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        res.status(400).json({
          error: uploadErr instanceof Error ? uploadErr.message : 'Ошибка загрузки файла',
        });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: 'Файл изображения не выбран' });
        return;
      }

      if (!hasValidImageMagicBytes(req.file.buffer, req.file.mimetype)) {
        res.status(400).json({ error: 'Файл не является корректным изображением JPG, PNG, WEBP или GIF' });
        return;
      }

      try {
        const extMap: Record<string, string> = {
          'image/jpeg': 'jpg',
          'image/png': 'png',
          'image/webp': 'webp',
          'image/gif': 'gif',
        };
        const ext = extMap[req.file.mimetype] || 'jpg';
        const objectPath = `dishes/${Date.now()}-${crypto.randomUUID()}.${ext}`;

        const client = req.userSupabase!;
        const { error } = await client.storage
          .from(STORAGE_BUCKET)
          .upload(objectPath, req.file.buffer, {
            contentType: req.file.mimetype,
            cacheControl: '3600',
            upsert: false,
          });

        if (error) {
          console.error('Supabase Storage upload error:', error);
          res.status(403).json({
            error: 'Ошибка загрузки фотографии в хранилище',
          });
          return;
        }

        const { data: urlData } = client.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath);
        res.json({
          url: urlData.publicUrl,
          path: objectPath,
        });
      } catch (err) {
        console.error('Upload handler error:', err);
        res.status(500).json({ error: 'Не удалось загрузить фотографию' });
      }
    });
  });

  app.post('/api/admin/products', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const body = (req.body || {}) as {
      name?: string;
      category?: string;
      price?: number;
      oldPrice?: number | null;
      weight?: string;
      emoji?: string;
      image?: string | null;
      badge?: string | null;
      desc?: string;
      popular?: number;
    };

    const name = String(body.name || '').trim().slice(0, 160);
    const category = String(body.category || '').trim().slice(0, 80);
    const price = Math.round(Number(body.price));
    const oldPriceRaw = body.oldPrice ? Math.round(Number(body.oldPrice)) : null;
    const oldPrice =
      oldPriceRaw && oldPriceRaw > price && oldPriceRaw <= 1000000 ? oldPriceRaw : null;
    const imageCheck = sanitizeImageUrl(body.image);
    const popularNum = Number(body.popular);
    const popular = Number.isFinite(popularNum)
      ? Math.max(0, Math.min(1000, Math.round(popularNum)))
      : 95;

    if (!name || !category || !Number.isFinite(price) || price <= 0 || price > 1000000) {
      res.status(400).json({ error: 'Укажите корректное название, категорию и цену блюда' });
      return;
    }

    if (!imageCheck.valid) {
      res.status(400).json({ error: 'Некорректная ссылка на изображение (разрешены http/https)' });
      return;
    }

    try {
      const client = req.userSupabase!;
      const validCategory = await validateProductCategory(client, category);
      if (!validCategory) {
        res.status(400).json({ error: 'Указана несуществующая категория меню' });
        return;
      }

      const { data, error } = await client
        .from('products')
        .insert({
          name,
          category,
          price,
          old_price: oldPrice,
          weight: String(body.weight || '').trim().slice(0, 60),
          emoji: String(body.emoji || '').trim().slice(0, 16) || '🔥',
          image_url: imageCheck.value,
          badge: body.badge ? String(body.badge).trim().slice(0, 40) : null,
          description: String(body.desc || '').trim().slice(0, 1500),
          popular,
        })
        .select(
          'id, name, category, price, old_price, weight, emoji, image_url, badge, popular, description, is_available'
        )
        .single();

      if (error || !data) {
        console.error('Insert product error:', error);
        res.status(403).json({
          error: 'Не удалось создать блюдо',
        });
        return;
      }

      res.status(201).json({ product: mapProductRow(data) });
    } catch (err) {
      console.error('Create product error:', err);
      res.status(500).json({ error: 'Ошибка сервера при создании блюда' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ error: 'Некорректный ID блюда' });
      return;
    }

    const body = (req.body || {}) as {
      name?: string;
      category?: string;
      price?: number;
      oldPrice?: number | null;
      weight?: string;
      emoji?: string;
      image?: string | null;
      badge?: string | null;
      desc?: string;
      popular?: number;
    };

    const name = String(body.name || '').trim().slice(0, 160);
    const category = String(body.category || '').trim().slice(0, 80);
    const price = Math.round(Number(body.price));
    const oldPriceRaw = body.oldPrice ? Math.round(Number(body.oldPrice)) : null;
    const oldPrice =
      oldPriceRaw && oldPriceRaw > price && oldPriceRaw <= 1000000 ? oldPriceRaw : null;
    const imageCheck = sanitizeImageUrl(body.image);
    const popularNum = Number(body.popular);
    const popular = Number.isFinite(popularNum)
      ? Math.max(0, Math.min(1000, Math.round(popularNum)))
      : 95;

    if (!name || !category || !Number.isFinite(price) || price <= 0 || price > 1000000) {
      res.status(400).json({ error: 'Укажите корректное название, категорию и цену блюда' });
      return;
    }

    if (!imageCheck.valid) {
      res.status(400).json({ error: 'Некорректная ссылка на изображение (разрешены http/https)' });
      return;
    }

    try {
      const client = req.userSupabase!;
      const validCategory = await validateProductCategory(client, category);
      if (!validCategory) {
        res.status(400).json({ error: 'Указана несуществующая категория меню' });
        return;
      }

      const { data: existing } = await client
        .from('products')
        .select('image_url')
        .eq('id', productId)
        .maybeSingle();

      const nextImageUrl = imageCheck.value;

      const { data, error } = await client
        .from('products')
        .update({
          name,
          category,
          price,
          old_price: oldPrice,
          weight: String(body.weight || '').trim().slice(0, 60),
          emoji: String(body.emoji || '').trim().slice(0, 16) || '🔥',
          image_url: nextImageUrl,
          badge: body.badge ? String(body.badge).trim().slice(0, 40) : null,
          description: String(body.desc || '').trim().slice(0, 1500),
          popular,
        })
        .eq('id', productId)
        .select(
          'id, name, category, price, old_price, weight, emoji, image_url, badge, popular, description, is_available'
        )
        .single();

      if (error || !data) {
        console.error('Update product error:', error);
        res.status(403).json({
          error: 'Не удалось обновить блюдо',
        });
        return;
      }

      if (existing?.image_url && existing.image_url !== nextImageUrl) {
        const oldStoragePath = extractStoragePathFromPublicUrl(existing.image_url);
        if (oldStoragePath) {
          await client.storage.from(STORAGE_BUCKET).remove([oldStoragePath]);
        }
      }

      res.json({ product: mapProductRow(data) });
    } catch (err) {
      console.error('Update product handler error:', err);
      res.status(500).json({ error: 'Ошибка сервера при обновлении блюда' });
    }
  });

  app.patch(
    '/api/admin/products/:id/availability',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const productId = Number(req.params.id);
      if (!Number.isInteger(productId) || productId <= 0) {
        res.status(400).json({ error: 'Некорректный ID блюда' });
        return;
      }

      const { isAvailable } = (req.body || {}) as { isAvailable?: unknown };
      if (typeof isAvailable !== 'boolean') {
        res.status(400).json({ error: 'Передайте корректное значение доступности (isAvailable)' });
        return;
      }

      try {
        const client = req.userSupabase!;
        const { data, error } = await client
          .from('products')
          .update({ is_available: isAvailable })
          .eq('id', productId)
          .select(
            'id, name, category, price, old_price, weight, emoji, image_url, badge, popular, description, is_available'
          )
          .maybeSingle();

        if (error) {
          console.error('Toggle product availability error:', error);
          res.status(403).json({
            error: 'Не удалось изменить доступность блюда',
          });
          return;
        }

        if (!data) {
          res.status(404).json({ error: 'Блюдо не найдено' });
          return;
        }

        res.json({ product: mapProductRow(data) });
      } catch (err) {
        console.error('Toggle product availability handler error:', err);
        res.status(500).json({ error: 'Ошибка сервера при изменении доступности блюда' });
      }
    }
  );

  app.delete('/api/admin/products/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ error: 'Некорректный ID блюда' });
      return;
    }

    try {
      const client = req.userSupabase!;
      const { data: existing } = await client
        .from('products')
        .select('image_url')
        .eq('id', productId)
        .maybeSingle();

      const { error } = await client.from('products').delete().eq('id', productId);
      if (error) {
        console.error('Delete product error:', error);
        res.status(403).json({ error: 'Не удалось удалить блюдо' });
        return;
      }

      if (existing?.image_url) {
        const storagePath = extractStoragePathFromPublicUrl(existing.image_url);
        if (storagePath) {
          await client.storage.from(STORAGE_BUCKET).remove([storagePath]);
        }
      }

      res.json({ deletedId: productId });
    } catch (err) {
      console.error('Delete product handler error:', err);
      res.status(500).json({ error: 'Ошибка сервера при удалении блюда' });
    }
  });

  app.post('/api/admin/categories', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const body = (req.body || {}) as {
      name?: string;
      icon?: string;
      slug?: string;
      sortOrder?: number;
      isVisible?: boolean;
    };

    const name = String(body.name || '').trim().slice(0, 80);
    if (!name) {
      res.status(400).json({ error: 'Укажите название категории' });
      return;
    }

    try {
      const client = req.userSupabase!;
      const baseSlug = body.slug
        ? slugifyCategory(String(body.slug).slice(0, 80))
        : slugifyCategory(name);

      const { data: existingSlugs } = await client
        .from('categories')
        .select('slug, sort_order');

      const usedSlugs = new Set((existingSlugs || []).map((c) => c.slug));
      let finalSlug = baseSlug;
      let counter = 2;
      while (usedSlugs.has(finalSlug) || finalSlug === 'all') {
        finalSlug = `${baseSlug}_${counter}`;
        counter += 1;
      }

      const maxOrder = (existingSlugs || []).reduce(
        (max, c) => Math.max(max, Number(c.sort_order) || 0),
        0
      );
      const sortNum = Number(body.sortOrder);
      const safeSortOrder =
        body.sortOrder !== undefined && Number.isFinite(sortNum)
          ? Math.max(0, Math.min(10000, Math.round(sortNum)))
          : maxOrder + 1;

      const { data, error } = await client
        .from('categories')
        .insert({
          slug: finalSlug,
          name,
          icon: String(body.icon || '').trim().slice(0, 16) || '🍽️',
          sort_order: safeSortOrder,
          is_visible: body.isVisible !== false,
        })
        .select('id, slug, name, icon, sort_order, is_visible')
        .single();

      if (error || !data) {
        console.error('Insert category error:', error);
        res.status(403).json({ error: 'Не удалось создать категорию' });
        return;
      }

      res.status(201).json({ category: mapCategoryRow(data) });
    } catch (err) {
      console.error('Create category error:', err);
      res.status(500).json({ error: 'Ошибка сервера при создании категории' });
    }
  });

  app.put('/api/admin/categories/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const categoryDbId = Number(req.params.id);
    if (!Number.isInteger(categoryDbId) || categoryDbId <= 0) {
      res.status(400).json({ error: 'Некорректный ID категории' });
      return;
    }

    const body = (req.body || {}) as {
      name?: string;
      icon?: string;
      sortOrder?: number;
      isVisible?: boolean;
    };

    const name = String(body.name || '').trim().slice(0, 80);
    if (!name) {
      res.status(400).json({ error: 'Название категории не может быть пустым' });
      return;
    }

    try {
      const client = req.userSupabase!;
      const updatePayload: Record<string, unknown> = {
        name,
        icon: String(body.icon || '').trim().slice(0, 16) || '🍽️',
      };
      if (body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))) {
        updatePayload.sort_order = Math.max(0, Math.min(10000, Math.round(Number(body.sortOrder))));
      }
      if (body.isVisible !== undefined) {
        updatePayload.is_visible = Boolean(body.isVisible);
      }

      const { data, error } = await client
        .from('categories')
        .update(updatePayload)
        .eq('id', categoryDbId)
        .select('id, slug, name, icon, sort_order, is_visible')
        .single();

      if (error || !data) {
        console.error('Update category error:', error);
        res.status(403).json({ error: 'Не удалось обновить категорию' });
        return;
      }

      res.json({ category: mapCategoryRow(data) });
    } catch (err) {
      console.error('Update category handler error:', err);
      res.status(500).json({ error: 'Ошибка сервера при обновлении категории' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const categoryDbId = Number(req.params.id);
    if (!Number.isInteger(categoryDbId) || categoryDbId <= 0) {
      res.status(400).json({ error: 'Некорректный ID категории' });
      return;
    }

    try {
      const client = req.userSupabase!;
      const { data: catRow, error: catLookupError } = await client
        .from('categories')
        .select('id, slug, name')
        .eq('id', categoryDbId)
        .maybeSingle();

      if (catLookupError || !catRow) {
        res.status(404).json({ error: 'Категория не найдена' });
        return;
      }

      const matchedCategories =
        catRow.slug === 'mangal_all'
          ? ['mangal_all', 'shashlik', 'lula', 'grill_veg']
          : [catRow.slug];

      const { count } = await client
        .from('products')
        .select('id', { count: 'exact', head: true })
        .in('category', matchedCategories);

      if (count && count > 0) {
        res.status(400).json({
          error: `В категории «${catRow.name}» есть блюда (${count} шт.). Сначала перенесите или удалите их.`,
        });
        return;
      }

      const { error } = await client.from('categories').delete().eq('id', categoryDbId);
      if (error) {
        console.error('Delete category error:', error);
        res.status(403).json({ error: 'Не удалось удалить категорию' });
        return;
      }

      res.json({ deletedId: categoryDbId });
    } catch (err) {
      console.error('Delete category handler error:', err);
      res.status(500).json({ error: 'Ошибка сервера при удалении категории' });
    }
  });

  // Unknown /api/* routes must return JSON 404 without reflecting request input.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API-маршрут не найден' });
  });

  if (process.env.NETLIFY) {
    // Netlify serves the frontend from the published dist directory.
    // This function only handles /api requests.
  } else if (process.env.NODE_ENV !== 'production') {
    // Keep Vite out of the Netlify Function bundle; load it only at runtime in local development.
    const vitePackage = 'vite';
    const { createServer: createViteServer } = await import(vitePackage);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Catch malformed JSON bodies and unexpected errors without exposing stack traces.
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.parse.failed'
    ) {
      res.status(400).json({ error: 'Некорректный формат JSON в запросе' });
      return;
    }
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  });

  return app;
}

if (!process.env.NETLIFY) {
  createApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server listening on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
