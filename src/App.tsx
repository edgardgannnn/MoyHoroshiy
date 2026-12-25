/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Calculator,
  Coffee,
  Croissant,
  Droplet,
  ExternalLink,
  Flame,
  FolderKanban,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  PlusCircle,
  Salad,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Soup,
  Star,
  Trash2,
  Utensils,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import heroLunchBannerImg from './assets/images/hero_lunch_pleskavica_1798122777288.jpg';
import heroMapPreviewImg from './assets/images/hero_map_preview_1797958980770.jpg';
import {
  AdminDashboardView,
  AdminLoginView,
  CategoryManagerModal,
} from './components/AdminPanel';
import { CostEstimateDrawer } from './components/CostEstimateDrawer';
import {
  ContactsModal,
  MenuEditorModal,
  ProductModal,
  YandexReviewsModal,
} from './components/Modals';
import {
  CATEGORIES as DEFAULT_CATEGORIES,
  CATEGORY_TITLES,
  DEFAULT_PRODUCTS,
} from './data/menu';
import {
  type AuthSession,
  getBrowserSupabase,
  getPublicConfig,
  loadSavedSession,
  saveSession,
} from './lib/supabase';
import type { CategoryItem, FilterCategory, Product, SortOption } from './types';
import { apiUrl } from './lib/api';

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/admin' ||
    window.location.pathname.startsWith('/admin/') ||
    window.location.hash === '#/admin'
  );
}

function loadSessionEstimate(): Record<number, number> {
  try {
    const raw = window.sessionStorage.getItem('mh_cost_estimate');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const clean: Record<number, number> = {};
        for (const [key, val] of Object.entries(parsed)) {
          const id = Number(key);
          const qty = Math.floor(Number(val));
          if (Number.isInteger(id) && id > 0 && Number.isFinite(qty) && qty > 0) {
            clean[id] = qty;
          }
        }
        return clean;
      }
    }
  } catch {
    // Fallback to empty selection
  }
  return {};
}

const DEFAULT_STORE_CATEGORIES: CategoryItem[] = DEFAULT_CATEGORIES.filter(
  (c) => c.id !== 'all'
).map((c, idx) => ({
  id: c.id,
  name: c.name,
  icon: c.icon,
  sortOrder: idx + 1,
  isVisible: true,
}));

function renderCategoryIcon(catId: string, className = 'w-4 h-4 shrink-0') {
  switch (catId) {
    case 'first_courses':
      return <Soup className={className} strokeWidth={1.9} />;
    case 'second_courses':
      return <UtensilsCrossed className={className} strokeWidth={1.9} />;
    case 'mangal_all':
    case 'shashlik':
    case 'lula':
    case 'grill_veg':
      return <Flame className={className} strokeWidth={1.9} />;
    case 'salads':
      return <Salad className={className} strokeWidth={1.9} />;
    case 'bakery':
      return <Croissant className={className} strokeWidth={1.9} />;
    case 'sauces':
      return <Droplet className={className} strokeWidth={1.9} />;
    case 'drinks':
      return <Coffee className={className} strokeWidth={1.9} />;
    default:
      return <Utensils className={className} strokeWidth={1.9} />;
  }
}

export default function App() {
  const [routeMode, setRouteMode] = useState<'storefront' | 'admin'>(() =>
    isAdminLocation() ? 'admin' : 'storefront'
  );
  const [supabaseConfigured, setSupabaseConfigured] = useState(true);
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => loadSavedSession());
  const [authChecking, setAuthChecking] = useState<boolean>(() => Boolean(loadSavedSession()));

  const [products, setProducts] = useState<Product[]>([]);
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [adminCategories, setAdminCategories] = useState<CategoryItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState(false);

  const [estimateMap, setEstimateMap] = useState<Record<number, number>>(loadSessionEstimate);
  const [persons, setPersons] = useState<number>(1);
  const [currentCategory, setCurrentCategory] = useState<FilterCategory>(
    DEFAULT_STORE_CATEGORIES[0]?.id || 'first_courses'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  const [estimateOpen, setEstimateOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);
  const [contactsModalOpen, setContactsModalOpen] = useState(false);
  const [yandexModalOpen, setYandexModalOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adminBannerRef = useRef<HTMLElement>(null);
  const menuSectionRef = useRef<HTMLElement>(null);
  const productsRef = useRef<Product[]>([]);

  const isAdmin = Boolean(authSession?.accessToken && authSession?.user?.email);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 2800);
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem('mh_cost_estimate', JSON.stringify(estimateMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [estimateMap]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      setRouteMode(isAdminLocation() ? 'admin' : 'storefront');
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigateTo = useCallback((target: 'storefront' | 'admin') => {
    setRouteMode(target);
    const nextPath = target === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history.pushState({}, '', nextPath);
    }
  }, []);

  const fetchPublicMenu = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/menu'), { cache: 'no-store' });
      if (!res.ok) {
        setMenuError((prev) => prev || productsRef.current.length === 0);
        return;
      }
      const data = (await res.json()) as {
        configured?: boolean;
        categories?: CategoryItem[];
        products?: Product[];
      };
      if (typeof data.configured === 'boolean') {
        setSupabaseConfigured(data.configured);
      }

      const nextCategories = Array.isArray(data.categories)
        ? data.categories.filter((c) => c.id !== 'all')
        : [];
      const nextProducts = Array.isArray(data.products)
        ? data.products.filter((p) => p.isAvailable !== false)
        : [];

      if (data.configured === false) {
        const fallbackCats =
          nextCategories.length > 0 ? nextCategories : DEFAULT_STORE_CATEGORIES;
        const fallbackProds = nextProducts.length > 0 ? nextProducts : DEFAULT_PRODUCTS;
        setCategories(fallbackCats);
        setProducts(fallbackProds);
        productsRef.current = fallbackProds;
        setCurrentCategory((prev) =>
          fallbackCats.some((c) => c.id === prev) ? prev : fallbackCats[0]?.id || prev
        );
      } else {
        setCategories(nextCategories);
        setProducts(nextProducts);
        productsRef.current = nextProducts;
        if (nextCategories.length > 0) {
          setCurrentCategory((prev) => {
            const exists = nextCategories.some((c) => c.id === prev);
            const isMangalSub =
              ['shashlik', 'lula', 'grill_veg'].includes(prev) &&
              nextCategories.some((c) => c.id === 'mangal_all');
            return exists || isMangalSub ? prev : nextCategories[0].id;
          });
        }
      }
      setMenuError(false);
    } catch {
      if (productsRef.current.length === 0) {
        setMenuError(true);
      }
    } finally {
      setMenuLoading(false);
    }
  }, []);

  const refreshAuthSession = useCallback(async (current: AuthSession): Promise<AuthSession | null> => {
    if (!current.refreshToken) return null;
    try {
      const res = await fetch(apiUrl('/api/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!res.ok) return null;
      const next = (await res.json()) as AuthSession;
      saveSession(next);
      setAuthSession(next);
      return next;
    } catch {
      return null;
    }
  }, []);

  const adminFetch = useCallback(
    async (url: string, init: RequestInit = {}): Promise<Response> => {
      if (!authSession) {
        throw new Error('Сессия не найдена. Авторизуйтесь заново.');
      }

      const headers = new Headers(init.headers);
      headers.set('Authorization', `Bearer ${authSession.accessToken}`);
      let res = await fetch(apiUrl(url), { ...init, headers });

      if (res.status === 401 && authSession.refreshToken) {
        const refreshed = await refreshAuthSession(authSession);
        if (refreshed) {
          headers.set('Authorization', `Bearer ${refreshed.accessToken}`);
          res = await fetch(apiUrl(url), { ...init, headers });
        } else {
          saveSession(null);
          setAuthSession(null);
        }
      }

      return res;
    },
    [authSession, refreshAuthSession]
  );

  const fetchAdminMenu = useCallback(async () => {
    if (!authSession) return;
    try {
      const res = await adminFetch('/api/admin/menu', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        categories?: CategoryItem[];
        products?: Product[];
      };
      if (Array.isArray(data.categories)) {
        setAdminCategories(data.categories);
      }
      if (Array.isArray(data.products)) {
        setAdminProducts(data.products);
      }
    } catch {
      // Ignore error
    }
  }, [adminFetch, authSession]);

  useEffect(() => {
    let active = true;

    getPublicConfig()
      .then((cfg) => {
        if (active) setSupabaseConfigured(cfg.configured);
      })
      .catch(() => {
        // Ignore
      });

    fetchPublicMenu();

    return () => {
      active = false;
    };
  }, [fetchPublicMenu]);

  useEffect(() => {
    let active = true;
    const saved = loadSavedSession();
    if (!saved) {
      setAuthChecking(false);
      return;
    }

    fetch(apiUrl('/api/admin/me'), {
      headers: { Authorization: `Bearer ${saved.accessToken}` },
    })
      .then(async (res) => {
        if (res.ok) return saved;
        if (res.status === 401) {
          return await refreshAuthSession(saved);
        }
        return null;
      })
      .then((validSession) => {
        if (!active) return;
        if (validSession) {
          setAuthSession(validSession);
        } else {
          saveSession(null);
          setAuthSession(null);
        }
      })
      .catch(() => {
        // Keep current state
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
    };
  }, [refreshAuthSession]);

  useEffect(() => {
    if (isAdmin) {
      fetchAdminMenu();
    }
  }, [isAdmin, fetchAdminMenu]);

  useEffect(() => {
    let cancelled = false;
    let cleanupChannel: (() => void) | undefined;

    getBrowserSupabase().then((client) => {
      if (cancelled || !client) return;

      const channel = client
        .channel('public-menu-sync')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'products' },
          () => {
            fetchPublicMenu();
            if (isAdmin) fetchAdminMenu();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'categories' },
          () => {
            fetchPublicMenu();
            if (isAdmin) fetchAdminMenu();
          }
        )
        .subscribe();

      cleanupChannel = () => {
        client.removeChannel(channel);
      };
    });

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchPublicMenu();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      cancelled = true;
      if (cleanupChannel) cleanupChannel();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchPublicMenu, fetchAdminMenu, isAdmin]);

  const handleLoginOwner = async (email: string, password: string) => {
    const res = await fetch(apiUrl('/api/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json()) as Partial<AuthSession> & { error?: string };
    if (!res.ok || !data.accessToken || !data.user) {
      throw new Error(data.error || 'Неверный логин или пароль');
    }

    const session: AuthSession = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken || '',
      expiresAt: data.expiresAt,
      user: data.user,
    };
    saveSession(session);
    setAuthSession(session);
    showToast('🔓 Вы вошли как владелец');
  };

  const handleLogoutAdmin = () => {
    const token = authSession?.accessToken;
    if (token) {
      fetch(apiUrl('/api/auth/logout'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {
        // Ignore network errors while clearing local session
      });
    }
    saveSession(null);
    setAuthSession(null);
    setAdminProducts([]);
    setEditorOpen(false);
    setCategoryManagerOpen(false);
    navigateTo('storefront');
    showToast('Вы вышли из панели владельца');
  };

  const handleUploadPhoto = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await adminFetch('/api/admin/upload', {
      method: 'POST',
      body: formData,
    });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      throw new Error(data.error || 'Ошибка загрузки фотографии');
    }
    return data.url;
  };

  const handleOpenEditor = (product: Product | null = null) => {
    setEditingProduct(product);
    setEditorOpen(true);
  };

  const handleSaveProduct = async (data: Omit<Product, 'id'>, existingId?: number) => {
    const url = existingId ? `/api/admin/products/${existingId}` : '/api/admin/products';
    const method = existingId ? 'PUT' : 'POST';

    const res = await adminFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = (await res.json()) as { product?: Product; error?: string };
    if (!res.ok || !body.product) {
      const msg = body.error || 'Не удалось сохранить блюдо';
      showToast(`❌ ${msg}`);
      throw new Error(msg);
    }

    await Promise.all([fetchPublicMenu(), fetchAdminMenu()]);
    setEditorOpen(false);
    showToast(existingId ? '✅ Блюдо обновлено' : '✅ Новое блюдо добавлено в меню');
  };

  const handleToggleProductAvailability = async (id: number, isAvailable: boolean) => {
    const res = await adminFetch(`/api/admin/products/${id}/availability`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isAvailable }),
    });
    const body = (await res.json()) as { product?: Product; error?: string };
    if (!res.ok || !body.product) {
      const msg = body.error || 'Не удалось изменить доступность блюда';
      showToast(`❌ ${msg}`);
      throw new Error(msg);
    }

    const updatedProduct = body.product;
    setAdminProducts((prev) =>
      prev.map((item) => (item.id === id ? updatedProduct : item))
    );
    if (!isAvailable) {
      setProducts((prev) => {
        const next = prev.filter((item) => item.id !== id);
        productsRef.current = next;
        return next;
      });
      setEstimateMap((prev) => {
        if (!(id in prev)) return prev;
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      setSelectedProduct((prev) => (prev?.id === id ? null : prev));
    }

    await Promise.all([fetchPublicMenu(), fetchAdminMenu()]);
    showToast(
      isAvailable
        ? `🟢 Блюдо «${updatedProduct.name}» снова активно в меню`
        : `🔴 Блюдо «${updatedProduct.name}» временно отключено`
    );
  };

  const handleDeleteProduct = async (id: number) => {
    const res = await adminFetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(`❌ ${body.error || 'Не удалось удалить блюдо'}`);
      return;
    }

    setEstimateMap((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    await Promise.all([fetchPublicMenu(), fetchAdminMenu()]);
    showToast('🗑️ Блюдо удалено из меню');
  };

  const handleCreateCategory = async (data: {
    name: string;
    icon: string;
    isVisible: boolean;
  }) => {
    const res = await adminFetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = (await res.json()) as { category?: CategoryItem; error?: string };
    if (!res.ok || !body.category) {
      const msg = body.error || 'Не удалось создать категорию';
      showToast(`❌ ${msg}`);
      throw new Error(msg);
    }
    await Promise.all([fetchPublicMenu(), fetchAdminMenu()]);
    showToast('✅ Категория добавлена');
  };

  const handleUpdateCategory = async (
    dbId: number,
    data: { name: string; icon: string; sortOrder: number; isVisible: boolean }
  ) => {
    const res = await adminFetch(`/api/admin/categories/${dbId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = (await res.json()) as { category?: CategoryItem; error?: string };
    if (!res.ok || !body.category) {
      const msg = body.error || 'Не удалось обновить категорию';
      showToast(`❌ ${msg}`);
      throw new Error(msg);
    }
    await Promise.all([fetchPublicMenu(), fetchAdminMenu()]);
    showToast('✅ Категория обновлена');
  };

  const handleDeleteCategory = async (dbId: number) => {
    const res = await adminFetch(`/api/admin/categories/${dbId}`, {
      method: 'DELETE',
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(`❌ ${body.error || 'Не удалось удалить категорию'}`);
      return;
    }
    if (adminCategories.some((c) => c.dbId === dbId && c.id === currentCategory)) {
      const nextCat = categories.find((c) => c.dbId !== dbId)?.id;
      if (nextCat) setCurrentCategory(nextCat);
    }
    await Promise.all([fetchPublicMenu(), fetchAdminMenu()]);
    showToast('🗑️ Категория удалена');
  };

  const selectCategory = useCallback((catId: FilterCategory) => {
    setCurrentCategory(catId);
  }, []);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (p.isAvailable === false) return false;
      if (query) {
        const matchName = p.name.toLowerCase().includes(query);
        const matchDesc = (p.desc || '').toLowerCase().includes(query);
        return matchName || matchDesc;
      }
      if (currentCategory === 'mangal_all') {
        return ['mangal_all', 'shashlik', 'lula', 'grill_veg'].includes(p.category);
      }
      return p.category === currentCategory;
    });

    if (sortBy === 'cheap') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'expensive') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => (b.popular || 0) - (a.popular || 0));
  }, [products, currentCategory, searchQuery, sortBy]);

  const { totalPortions, distinctCount, finalTotal, estimateItems, upsellItems } =
    useMemo(() => {
      let portions = 0;
      let total = 0;
      const items: Array<Product & { qty: number }> = [];

      for (const [idStr, qty] of Object.entries(estimateMap)) {
        const product = products.find((p) => p.id === Number(idStr) && p.isAvailable !== false);
        if (product && qty > 0) {
          portions += qty;
          total += product.price * qty;
          items.push({ ...product, qty });
        }
      }

      const upsells = products
        .filter(
          (p) =>
            p.isAvailable !== false &&
            (p.category === 'sauces' || p.category === 'drinks') &&
            !estimateMap[p.id]
        )
        .slice(0, 4);

      return {
        totalPortions: portions,
        distinctCount: items.length,
        finalTotal: total,
        estimateItems: items,
        upsellItems: upsells,
      };
    }, [estimateMap, products]);

  // Автоочистка устаревшей корзины и закрытие окна, если блюдо отключили
  useEffect(() => {
    if (menuLoading || menuError) return;
    const availableIds = new Set(
      products.filter((p) => p.isAvailable !== false).map((p) => p.id)
    );

    const removedIds = Object.keys(estimateMap)
      .map(Number)
      .filter((id) => !availableIds.has(id));
    if (removedIds.length > 0) {
      setEstimateMap((prev) => {
        const copy = { ...prev };
        for (const id of removedIds) {
          delete copy[id];
        }
        return copy;
      });
      showToast('⚠️ Некоторые блюда из расчёта временно недоступны и были убраны');
    }

    if (selectedProduct && !availableIds.has(selectedProduct.id)) {
      const unavailableName = selectedProduct.name;
      setSelectedProduct(null);
      showToast(`⚠️ Блюдо «${unavailableName}» временно недоступно для заказа`);
    }
  }, [estimateMap, menuError, menuLoading, products, selectedProduct, showToast]);

  const changeQty = useCallback(
    (id: number, delta: number) => {
      if (delta > 0) {
        const item = products.find((p) => p.id === id && p.isAvailable !== false);
        if (!item) {
          setEstimateMap((prev) => {
            if (!(id in prev)) return prev;
            const copy = { ...prev };
            delete copy[id];
            return copy;
          });
          showToast('⚠️ Это блюдо сейчас недоступно для заказа');
          return;
        }
        setEstimateMap((prev) => ({ ...prev, [id]: (prev[id] || 0) + delta }));
        showToast(`🧮 Добавлено в расчёт: ${item.name}`);
        return;
      }
      setEstimateMap((prev) => {
        const nextQty = (prev[id] || 0) + delta;
        if (nextQty <= 0) {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        }
        return { ...prev, [id]: nextQty };
      });
    },
    [products, showToast]
  );

  const clearEstimate = useCallback(() => {
    setEstimateMap({});
    showToast('Расчёт стоимости очищен');
  }, [showToast]);

  const handleCopyEstimate = useCallback(async () => {
    if (estimateItems.length === 0) return;

    // Свежая проверка доступности блюд перед формированием расчёта
    let activeItems = estimateItems;
    try {
      const res = await fetch(apiUrl('/api/menu'), { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          configured?: boolean;
          categories?: CategoryItem[];
          products?: Product[];
        };
        if (Array.isArray(data.products)) {
          const freshProducts = data.products.filter((p) => p.isAvailable !== false);
          const freshMap = new Map(freshProducts.map((p) => [p.id, p]));
          setProducts(freshProducts);
          productsRef.current = freshProducts;
          if (Array.isArray(data.categories)) {
            setCategories(data.categories.filter((c) => c.id !== 'all'));
          }

          const unavailableNames: string[] = [];
          const validNext: Array<Product & { qty: number }> = [];
          for (const item of estimateItems) {
            const freshItem = freshMap.get(item.id);
            if (!freshItem) {
              unavailableNames.push(item.name);
            } else {
              validNext.push({ ...freshItem, qty: item.qty });
            }
          }

          if (unavailableNames.length > 0) {
            setEstimateMap((prev) => {
              const copy = { ...prev };
              for (const item of estimateItems) {
                if (!freshMap.has(item.id)) delete copy[item.id];
              }
              return copy;
            });
            showToast(
              `⚠️ Убраны недоступные блюда: ${unavailableNames.join(', ')}. Проверьте расчёт.`
            );
            return;
          }
          activeItems = validNext;
        }
      }
    } catch {
      // Если сеть недоступна, используем уже проверенный локальный список
    }

    if (activeItems.length === 0) return;
    const activeTotal = activeItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const activePortions = activeItems.reduce((sum, item) => sum + item.qty, 0);

    const lines = [
      'Расчёт стоимости меню «Мой хороший»:',
      '',
      ...activeItems.map(
        (item, idx) =>
          `${idx + 1}. ${item.name} — ${item.qty} шт. × ${item.price.toLocaleString('ru-RU')} ₽ = ${(item.price * item.qty).toLocaleString('ru-RU')} ₽`
      ),
      '',
      `Всего позиций: ${activeItems.length} (${activePortions} порц.)`,
      `Итоговая стоимость: ${activeTotal.toLocaleString('ru-RU')} ₽`,
    ];

    if (persons > 1) {
      lines.push(
        `Количество человек: ${persons} (≈ ${Math.round(activeTotal / persons).toLocaleString('ru-RU')} ₽ / чел.)`
      );
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('📋 Расчёт стоимости скопирован');
    } catch {
      showToast(`Итого по расчёту: ${activeTotal.toLocaleString('ru-RU')} ₽`);
    }
  }, [estimateItems, persons, showToast]);

  useEffect(() => {
    if (categories.length === 0) return;
    const visibleIds = new Set(categories.map((c) => c.id));
    const isValid =
      visibleIds.has(currentCategory) ||
      (visibleIds.has('mangal_all') &&
        ['shashlik', 'lula', 'grill_veg'].includes(currentCategory));
    if (!isValid) {
      setCurrentCategory(categories[0].id);
    }
  }, [categories, currentCategory]);

  const isMangalActive = ['mangal_all', 'shashlik', 'lula', 'grill_veg'].includes(
    currentCategory
  );

  const categoryBarItems: CategoryItem[] = useMemo(() => categories, [categories]);

  const dynamicCategoryTitles: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = { ...CATEGORY_TITLES };
    for (const c of categories) {
      map[c.id] = c.name;
    }
    return map;
  }, [categories]);

  if (routeMode === 'admin') {
    if (authChecking) {
      return (
        <div className="min-h-screen bg-brand-surface flex items-center justify-center p-6">
          <div className="text-sm font-bold text-gray-500">Проверка авторизации...</div>
        </div>
      );
    }

    if (!isAdmin || !authSession) {
      return (
        <>
          <AdminLoginView
            supabaseConfigured={supabaseConfigured}
            onLogin={handleLoginOwner}
            onBackToStore={() => navigateTo('storefront')}
          />
          <div
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-brand-dark text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-2xl shadow-2xl border border-white/10 transition-all duration-300 pointer-events-none flex items-center gap-2 ${
              toastVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <span>{toastMessage}</span>
          </div>
        </>
      );
    }

    return (
      <>
        <AdminDashboardView
          adminUser={authSession.user}
          products={adminProducts}
          categories={adminCategories}
          onOpenStorefrontWithAdmin={() => navigateTo('storefront')}
          onAddProduct={() => handleOpenEditor(null)}
          onEditProduct={(p) => handleOpenEditor(p)}
          onToggleAvailability={handleToggleProductAvailability}
          onDeleteProduct={handleDeleteProduct}
          onCreateCategory={handleCreateCategory}
          onUpdateCategory={handleUpdateCategory}
          onDeleteCategory={handleDeleteCategory}
          onLogout={handleLogoutAdmin}
          onNotify={showToast}
        />

        <MenuEditorModal
          isOpen={editorOpen}
          editingProduct={editingProduct}
          categories={adminCategories}
          onClose={() => setEditorOpen(false)}
          onSave={handleSaveProduct}
          onUploadPhoto={handleUploadPhoto}
          onNotify={showToast}
        />

        <div
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-brand-dark text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-2xl shadow-2xl border border-white/10 transition-all duration-300 pointer-events-none flex items-center gap-2 ${
            toastVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <span>{toastMessage}</span>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-brand-surface text-brand-dark font-sans antialiased">
      {/* ВЕРХНЯЯ ПАНЕЛЬ */}
      <div className="bg-[#19212E] text-white text-xs py-2 px-4 hidden sm:block min-h-[32px]">
        <div className="max-w-7xl mx-auto flex items-center justify-between" />
      </div>

      {/* ГЛАВНАЯ ШАПКА (HEADER) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-[#EDEAE4] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-3 gap-3 sm:gap-6">
            {/* Логотип */}
            <div className="flex items-center gap-3 sm:gap-5 min-w-0">
              <motion.a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  setSearchQuery('');
                  if (categories[0]) selectCategory(categories[0].id);
                }}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-2.5 group shrink-0"
              >
                <motion.div
                  whileHover={{ scale: 1.12, rotate: -5 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                  className="relative w-10 h-10 bg-gradient-to-br from-[#F26613] to-[#E84E0F] rounded-2xl flex items-center justify-center text-white font-bold text-xl animate-icon-breathe overflow-visible"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -inset-1.5 rounded-2xl bg-gradient-to-tr from-[#F26613]/45 to-[#E84E0F]/35 blur-md animate-ember-glow pointer-events-none"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 left-2.5 w-1.5 h-1.5 rounded-full bg-amber-200 animate-spark-rise pointer-events-none"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 w-1 h-1 rounded-full bg-yellow-100 animate-spark-rise [animation-delay:0.85s] pointer-events-none"
                  />
                  <span className="relative z-10 inline-block animate-flame-dance select-none">
                    🔥
                  </span>
                </motion.div>

                <div className="flex flex-col">
                  <motion.span
                    whileHover={{ x: 2 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 22 }}
                    className="font-extrabold text-lg sm:text-xl text-brand-dark tracking-tight leading-none inline-flex items-baseline gap-1.5 animate-brand-float"
                  >
                    <motion.span
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 0.08 }}
                    >
                      Мой
                    </motion.span>
                    <motion.span
                      initial={{ opacity: 0, x: 6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.45, delay: 0.16 }}
                      className="bg-gradient-to-r from-[#C03B08] via-[#F26613] to-[#E84E0F] bg-clip-text text-transparent animate-brand-shimmer"
                    >
                      Хороший
                    </motion.span>
                  </motion.span>
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.45, delay: 0.25 }}
                    className="text-[10px] font-semibold text-gray-400 tracking-wider uppercase mt-0.5 group-hover:text-brand/80 transition-colors"
                  >
                    Готовим с душой!!!
                  </motion.span>
                </div>
              </motion.a>
            </div>

            {/* Поиск (Десктоп) */}
            <div className="flex-1 max-w-lg hidden md:block">
              <div className="relative group">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand transition-colors" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Найти шашлык из шейки, люля, цезарь, соус..."
                  className="w-full pl-11 pr-10 py-2.5 bg-[#F4F3F0] border border-transparent rounded-full text-sm font-medium focus:ring-2 focus:ring-brand/20 focus:border-brand focus:bg-white transition-all outline-none"
                />
                {searchQuery.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Очистить поиск"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Кнопка раздела «Расчёт стоимости» */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEstimateOpen(true)}
                className="hidden md:flex items-center gap-2.5 bg-gradient-to-r from-[#EF5217] to-[#E84E0F] hover:from-[#E84E0F] hover:to-[#C03B08] text-white font-semibold px-4 py-2 rounded-[18px] shadow-sm transition-all active:scale-95"
              >
                <div className="relative">
                  <Calculator className="w-[18px] h-[18px]" />
                  {totalPortions > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-white text-brand text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center shadow-xs tabular-nums">
                      {totalPortions}
                    </span>
                  )}
                </div>
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-[13px] font-bold tabular-nums">
                    {totalPortions > 0
                      ? `${finalTotal.toLocaleString('ru-RU')} ₽`
                      : 'Расчёт стоимости'}
                  </span>
                  <span className="text-[10px] text-white/90 font-medium">
                    {totalPortions > 0 ? `${distinctCount} поз. в расчёте` : 'Выберите блюда'}
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Мобильная строка поиска */}
          <div className="pb-3 md:hidden">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск шашлыка, люля и салатов..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#F4F3F0] rounded-full text-sm font-medium focus:ring-2 focus:ring-brand/30 focus:bg-white outline-none transition-all"
              />
            </div>
          </div>
        </div>
      </header>

      {/* ОСНОВНОЙ КОНТЕНТ */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ГЛАВНЫЕ ПРОМО-БАННЕРЫ */}
        <section className="mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-[1.7fr_1fr] gap-4 items-stretch">
            {/* Левый большой баннер */}
            <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#EF5217] via-[#E14A0E] to-[#C03B08] min-h-[270px] lg:min-h-[304px] shadow-fire group">
              <img
                src={heroLunchBannerImg}
                alt="Горячие обеды с доставкой в офис и на дом"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-right transition-transform duration-700 group-hover:scale-[1.03] select-none pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#EF5217] via-[#E14A0E]/92 via-[46%] sm:via-[42%] to-[#C03B08]/15"
              />
              <div className="relative z-10 h-full flex flex-col justify-center p-6 sm:p-8 lg:p-10 max-w-[440px]">
                <h2 className="text-[26px] sm:text-[32px] lg:text-[36px] font-extrabold text-[#19212E] leading-[1.12] tracking-tight text-balance">
                  Горячие обеды с доставкой в офис и на дом
                </h2>
                <p className="mt-3 text-sm sm:text-[15px] font-medium text-[#19212E]">
                  Мы находимся по адресу: Сокурский тракт 22А
                </p>
                <div className="mt-6 flex items-center gap-3">
                  <a
                    href="https://t.me/+79276295560"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Написать в Telegram +7 927 629 55 60"
                    title="Telegram: +7 927 629 55 60"
                    className="w-10 h-10 rounded-full bg-[#19212E] hover:bg-[#253042] text-white flex items-center justify-center shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <Send className="w-4.5 h-4.5 -translate-x-[1px] translate-y-[0.5px]" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined' && navigator.clipboard) {
                        navigator.clipboard
                          .writeText(window.location.href)
                          .then(() => showToast('Ссылка на сайт скопирована'))
                          .catch(() => setContactsModalOpen(true));
                      } else {
                        setContactsModalOpen(true);
                      }
                    }}
                    aria-label="Поделиться ссылкой на сайт"
                    title="Поделиться ссылкой на сайт"
                    className="w-10 h-10 rounded-full bg-[#19212E] hover:bg-[#253042] text-white flex items-center justify-center shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <Share2 className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Правая колонка: два маленьких баннера с сохранённым заполнением */}
            <div className="flex flex-col gap-4">
              {/* Верхний правый баннер: Яндекс Карты */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setYandexModalOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setYandexModalOpen(true);
                  }
                }}
                aria-label="Открыть рейтинг и отзывы на Яндекс Картах"
                className="flex-1 min-h-[144px] cursor-pointer relative overflow-hidden rounded-[24px] bg-[#241C17] border border-white/10 text-white p-5 flex flex-col justify-between shadow-soft group"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-[64%] overflow-hidden"
                >
                  <img
                    src={heroMapPreviewImg}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[70%_50%] transition-transform duration-500 group-hover:scale-105 select-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#241C17] via-[#241C17]/75 via-[30%] to-transparent" />
                </div>

                <div className="relative z-10 flex flex-col justify-between h-full">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-white/95">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-3.5 h-3.5 shrink-0"
                        aria-hidden="true"
                      >
                        <path
                          d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
                          fill="#FC3F1D"
                        />
                        <circle cx="12" cy="9" r="3" fill="#FFFFFF" />
                      </svg>
                      <span>Яндекс Карты · Домашняя Кухня</span>
                    </div>

                    <div className="mt-2 flex items-center gap-3">
                      <span className="text-3xl sm:text-[34px] font-extrabold tracking-tight tabular-nums leading-none text-white">
                        5,0
                      </span>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-0.5 text-[#F59E0B]" aria-label="Рейтинг 5 из 5">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]"
                            />
                          ))}
                        </div>
                        <p className="text-[11px] sm:text-xs font-medium text-[#E0DAD3] tabular-nums drop-shadow-sm">
                          138 отзывов • 317 оценок
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-white/95 group-hover:text-[#F59E0B] transition-colors">
                      <span>Читать отзывы</span>
                      <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
                    </span>
                    <a
                      href="https://yandex.ru/profile/42729933887?lang=ru&utm_source=copy_link&utm_medium=social&utm_campaign=share"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#241C17]/85 hover:bg-[#E84E0F] backdrop-blur-sm text-white text-[11px] font-medium transition-colors border border-white/20 whitespace-nowrap shrink-0"
                    >
                      <span>На карте</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Нижний правый баннер: доставка в организации */}
              <div className="flex-1 min-h-[144px] relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#30241D] via-[#251C16] to-[#1D1611] border border-white/10 text-white p-5 flex flex-col justify-between shadow-soft group">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -bottom-10 w-36 h-36 rounded-full bg-[#E84E0F]/20 blur-2xl group-hover:scale-110 transition-transform duration-500"
                />
                <div className="pointer-events-none absolute right-3 bottom-1 text-[68px] opacity-[0.14] group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500 select-none leading-none">
                  🍢
                </div>

                <div className="relative z-10 flex flex-col justify-between h-full">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[#F5A078]">
                      <Flame className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>Организуем доставку еды в вашу организацию.</span>
                    </div>
                    <h2 className="text-[15px] sm:text-base font-bold mt-2 tracking-tight leading-snug text-white max-w-[300px]">
                      Звоните и мы подберем меню именно для вашей организации.
                    </h2>
                  </div>

                  <div className="text-[11px] sm:text-xs font-medium text-[#DED8D1] mt-3 flex items-center gap-2.5">
                    <span>Нажмите, чтобы связаться с нами</span>
                    <button
                      type="button"
                      onClick={() => setContactsModalOpen(true)}
                      aria-label="Открыть контактные номера"
                      className="inline-flex items-center justify-center w-7 h-7 bg-[#E84E0F] text-white hover:bg-[#D1430A] rounded-full shadow-xs transition-transform hover:scale-105 active:scale-95 cursor-pointer shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* МЕНЮ КАТЕГОРИЙ */}
        <section id="catalog-menu" className="sticky top-[124px] md:top-[64px] z-30 scroll-mt-24 bg-brand-surface/95 backdrop-blur-xl py-3 -mx-4 px-4 mb-5">
          <div className="flex items-center justify-start gap-4 relative">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1">
              {menuLoading ? (
                <>
                  {['w-32', 'w-32', 'w-24', 'w-24', 'w-24', 'w-28'].map((widthClass, idx) => (
                    <div
                      key={idx}
                      aria-hidden="true"
                      className={`h-[38px] ${widthClass} rounded-full skeleton-shimmer shrink-0`}
                    />
                  ))}
                </>
              ) : (
                categoryBarItems.map((cat) => {
                  const active =
                    searchQuery.trim() === '' &&
                    (cat.id === 'mangal_all'
                      ? isMangalActive
                      : currentCategory === cat.id);
                  const baseClasses =
                    'flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer select-none shadow-[0_2px_8px_rgba(20,20,20,0.04)]';
                  const stateClasses = active
                    ? 'bg-[#141414] text-white border border-[#141414]'
                    : 'bg-white text-[#262421] hover:bg-[#FFF4EC] hover:border-[#E84E0F]/40 border border-[#EAE6DF]';

                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => {
                        setSearchQuery('');
                        selectCategory(cat.id as FilterCategory);
                      }}
                      className={`${baseClasses} ${stateClasses}`}
                    >
                      <span className={active ? 'text-white' : 'text-[#E84E0F]'}>
                        {renderCategoryIcon(cat.id, 'w-4 h-4 shrink-0')}
                      </span>
                      <span>{cat.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* ПАНЕЛЬ РЕЖИМА АДМИНИСТРАТОРА (ВИДНА ТОЛЬКО АВТОРИЗОВАННОМУ ВЛАДЕЛЬЦУ) */}
        {isAdmin && (
          <section
            ref={adminBannerRef}
            className="mb-6 bg-brand-dark text-white rounded-3xl p-4 sm:p-5 shadow-xl border border-orange-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-brand/20 border border-brand/40 text-brand flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-black text-base">Режим владельца</span>
                  <span className="bg-brand text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                    Активен
                  </span>
                </div>
                <p className="text-xs text-gray-300 mt-0.5">
                  {authSession?.user?.email} · изменения сразу сохраняются в облаке и обновляются у всех
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
              <button
                type="button"
                onClick={() => handleOpenEditor(null)}
                className="flex-1 sm:flex-initial bg-brand hover:bg-brand-hover text-white font-semibold text-xs sm:text-sm px-4 py-2 rounded-full shadow-xs transition-all flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Добавить блюдо</span>
              </button>
              <button
                type="button"
                onClick={() => setCategoryManagerOpen(true)}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm rounded-full transition-colors flex items-center gap-1.5"
              >
                <FolderKanban className="w-4 h-4 text-orange-400" />
                <span>Категории</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-gray-200 font-semibold text-xs sm:text-sm rounded-full transition-colors"
              >
                Панель
              </button>
              <button
                type="button"
                onClick={handleLogoutAdmin}
                className="px-4 py-2 bg-white/10 hover:bg-red-500/20 text-white font-semibold text-xs sm:text-sm rounded-full transition-colors flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span>Выйти</span>
              </button>
            </div>
          </section>
        )}

        {/* СЕТКА ТОВАРОВ */}
        <section ref={menuSectionRef} className="scroll-mt-32">
          {menuLoading ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5" aria-hidden="true">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full skeleton-shimmer shrink-0" />
                  <div className="h-7 w-40 rounded-full skeleton-shimmer" />
                  <div className="h-5 w-14 rounded-full skeleton-shimmer" />
                </div>
                <div className="h-8 w-36 rounded-full skeleton-shimmer" />
              </div>

              <div
                aria-busy="true"
                aria-label="Загрузка меню"
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5"
              >
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-[26px] p-3 sm:p-4 shadow-card border border-gray-100/80 flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-32 sm:h-36 rounded-2xl skeleton-shimmer mb-3" />
                      <div className="h-4 w-3/4 rounded-full skeleton-shimmer mb-2" />
                      <div className="h-2.5 w-full rounded-full skeleton-shimmer mb-1.5" />
                      <div className="h-2.5 w-2/3 rounded-full skeleton-shimmer" />
                    </div>
                    <div className="mt-3.5 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
                      <div className="h-5 w-14 rounded-full skeleton-shimmer" />
                      <div className="h-7 w-20 rounded-full skeleton-shimmer" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : menuError && products.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-gray-100">
              <div className="text-4xl mb-3">⚠️</div>
              <h3 className="text-lg font-bold text-gray-900">Не удалось загрузить меню</h3>
              <p className="text-xs text-gray-500 mt-1 mb-4">
                Проверьте подключение к интернету и попробуйте снова
              </p>
              <button
                type="button"
                onClick={() => {
                  setMenuError(false);
                  setMenuLoading(true);
                  fetchPublicMenu();
                }}
                className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-full transition-colors"
              >
                Повторить
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2.5">
                  {searchQuery.trim() === '' && (
                    <span className="w-8 h-8 rounded-full bg-[#FFF4EC] text-[#E84E0F] flex items-center justify-center shrink-0">
                      {renderCategoryIcon(currentCategory, 'w-4 h-4')}
                    </span>
                  )}
                  <h2 className="text-xl sm:text-2xl font-extrabold text-brand-dark tracking-tight">
                    {searchQuery.trim() !== ''
                      ? `Поиск: «${searchQuery.trim()}»`
                      : dynamicCategoryTitles[currentCategory] || 'Меню'}
                  </h2>
                  <span className="text-[11px] sm:text-xs font-semibold text-[#66625C] bg-[#EFECE6] px-2.5 py-0.5 rounded-full tabular-nums">
                    {filteredProducts.length} поз.
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="text-xs font-semibold px-3.5 py-2 rounded-full border border-[#E8E4DC] bg-white text-[#2B2926] outline-none focus:border-[#E84E0F] cursor-pointer"
                  >
                    <option value="popular">По популярности</option>
                    <option value="cheap">Сначала дешевле</option>
                    <option value="expensive">Сначала дороже</option>
                  </select>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                searchQuery.trim() !== '' ? (
                  <div className="bg-white rounded-3xl p-10 text-center border border-gray-100">
                    <div className="text-4xl mb-3">🔍</div>
                    <h3 className="text-lg font-bold text-gray-900">Ничего не нашлось</h3>
                    <p className="text-xs text-gray-500 mt-1 mb-4">
                      Попробуйте изменить запрос или сбросить фильтры
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        if (categories[0]) selectCategory(categories[0].id);
                      }}
                      className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-full transition-colors"
                    >
                      Сбросить поиск
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl p-10 text-center border border-gray-100">
                    <div className="text-4xl mb-3">🍽️</div>
                    <h3 className="text-lg font-bold text-gray-900">
                      В этой категории сейчас нет доступных блюд
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      Блюда временно скрыты — выберите другой раздел меню
                    </p>
                  </div>
                )
              ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
              {filteredProducts.map((item) => {
                const qty = estimateMap[item.id] || 0;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-[26px] p-3 sm:p-4 shadow-card hover:shadow-soft border border-gray-100/80 flex flex-col justify-between transition-all group relative"
                  >
                    {isAdmin && (
                      <div className="absolute top-2.5 right-2.5 z-20 flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditor(item)}
                          title="Редактировать"
                          className="w-8 h-8 rounded-xl bg-brand-dark/90 text-white hover:bg-brand flex items-center justify-center shadow"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(item.id)}
                          title="Удалить"
                          className="w-8 h-8 rounded-xl bg-red-600/90 text-white hover:bg-red-700 flex items-center justify-center shadow"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div>
                      <div
                        onClick={() => setSelectedProduct(item)}
                        className={`cursor-pointer h-32 sm:h-36 rounded-2xl flex items-center justify-center relative overflow-hidden mb-3 ${
                          item.category === 'first_courses'
                            ? 'bg-[#FCF1C4]'
                            : item.category === 'second_courses'
                              ? 'bg-[#DCF5E2]'
                              : item.category === 'salads'
                                ? 'bg-[#E9F5E1]'
                                : item.category === 'bakery'
                                  ? 'bg-[#FDF0E1]'
                                  : item.category === 'sauces' || item.category === 'drinks'
                                    ? 'bg-[#FFF4EC]'
                                    : 'bg-[#EDE7DC]'
                        }`}
                      >
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <span className="text-5xl sm:text-6xl group-hover:scale-110 transition-transform duration-300 select-none">
                            {item.emoji || '🔥'}
                          </span>
                        )}
                        {item.badge && (
                          <span className="absolute top-2 left-2 bg-brand text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-sm">
                            {item.badge}
                          </span>
                        )}
                        {item.weight && (
                          <span className="absolute bottom-2 right-2 bg-white/90 backdrop-blur-xs text-gray-600 text-[10px] font-bold px-2 py-0.5 rounded-lg">
                            {item.weight}
                          </span>
                        )}
                      </div>

                      <h3
                        onClick={() => setSelectedProduct(item)}
                        className="cursor-pointer font-bold text-[13px] sm:text-sm text-gray-900 leading-snug line-clamp-2 group-hover:text-brand transition-colors"
                      >
                        {item.name}
                      </h3>
                      <p className="text-[11px] text-gray-500 font-normal line-clamp-2 mt-1 leading-relaxed">
                        {item.desc || ''}
                      </p>
                    </div>

                    <div className="mt-3.5 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
                      <div>
                        {item.oldPrice && (
                          <div className="text-[11px] text-gray-400 line-through font-medium leading-none tabular-nums">
                            {item.oldPrice} ₽
                          </div>
                        )}
                        <div className="text-[15px] sm:text-base font-extrabold text-gray-900 leading-tight tabular-nums">
                          {item.price} ₽
                        </div>
                      </div>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, 1)}
                          className="bg-[#FFF4EC] hover:bg-[#E84E0F] text-[#E84E0F] hover:text-white font-semibold text-[11px] sm:text-xs px-3 py-1.5 rounded-full transition-all flex items-center gap-1 active:scale-95 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>В расчёт</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 bg-brand text-white rounded-full px-1.5 py-1 shadow-xs">
                          <button
                            type="button"
                            onClick={() => changeQty(item.id, -1)}
                            className="w-6 h-6 flex items-center justify-center hover:bg-white/20 rounded-full transition-colors font-semibold"
                          >
                            −
                          </button>
                          <span className="text-xs font-bold min-w-[16px] text-center tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQty(item.id, 1)}
                            className="w-6 h-6 flex items-center justify-center hover:bg-white/20 rounded-full transition-colors font-semibold"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
              )}
            </>
          )}
        </section>
      </main>

      {/* НИЖНЯЯ НАВИГАЦИЯ (ФУТЕР) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pb-24 md:pb-8">
        <footer className="bg-[#19212E] text-white rounded-[24px] px-6 sm:px-8 lg:px-10 py-10 shadow-soft">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
            {/* Бренд */}
            <div>
              <div className="inline-flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF6124] to-[#E84E0F] flex items-center justify-center shadow-sm shrink-0">
                  <Flame className="w-5 h-5 text-white fill-white" />
                </span>
                <span className="text-xl font-extrabold tracking-tight">
                  <span className="text-white">Мой </span>
                  <span className="text-[#FF5A1F]">Хороший</span>
                </span>
              </div>
              <p className="mt-4 text-sm text-[#98A4B3] leading-relaxed max-w-xs">
                Сервис быстрой доставки вкусной и горячей еды в ваши организации. Радуем гостей с 2014 года.
              </p>
            </div>

            {/* Контакты */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
                Контакты
              </h3>
              <ul className="space-y-3 text-sm text-[#B8C2CF]">
                <li className="flex items-center gap-2.5 tabular-nums">
                  <Phone className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                  <span>+7 (927) 629-55-60</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                  <span>edgardgannnn@yandex.ru</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                  <span>Саратов, ул. Сокурский тракт, 22А</span>
                </li>
              </ul>
            </div>

            {/* График работы */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
                График работы
              </h3>
              <div className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2.5 text-sm items-baseline">
                <span className="text-[#98A4B3] whitespace-nowrap">Пн — Пт:</span>
                <span className="font-semibold text-white tabular-nums whitespace-nowrap">8:00 – 18:00</span>
                <span className="text-[#98A4B3] whitespace-nowrap">Сб — Вс:</span>
                <span className="font-semibold text-white whitespace-nowrap">Выходной</span>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* ПЛАВАЮЩАЯ КНОПКА РАСЧЁТА СТОИМОСТИ ДЛЯ МОБИЛЬНЫХ */}
      <div
        className={`fixed bottom-4 left-4 right-4 z-40 md:hidden transition-all duration-300 transform ${
          totalPortions > 0 ? 'translate-y-0' : 'translate-y-32'
        }`}
      >
        <button
          type="button"
          onClick={() => setEstimateOpen(true)}
          className="w-full bg-gradient-to-r from-[#EF5217] to-[#E84E0F] text-white font-semibold py-3 px-5 rounded-full shadow-sm flex items-center justify-between active:scale-95"
        >
          <div className="flex items-center gap-2.5">
            <span className="text-xs bg-white text-[#E84E0F] w-6 h-6 rounded-full font-extrabold flex items-center justify-center tabular-nums">
              {totalPortions}
            </span>
            <span className="text-xs text-white/90 font-medium">{distinctCount} поз.</span>
          </div>
          <span className="text-sm font-bold">Расчёт стоимости</span>
          <span className="text-sm font-extrabold tabular-nums">
            {finalTotal.toLocaleString('ru-RU')} ₽
          </span>
        </button>
      </div>

      {/* РАЗДЕЛ «РАСЧЁТ СТОИМОСТИ» */}
      <CostEstimateDrawer
        isOpen={estimateOpen}
        onClose={() => setEstimateOpen(false)}
        items={estimateItems}
        upsellItems={upsellItems}
        distinctCount={distinctCount}
        totalPortions={totalPortions}
        finalTotal={finalTotal}
        persons={persons}
        onPersonsChange={setPersons}
        onChangeQty={changeQty}
        onClear={clearEstimate}
        onCopyEstimate={handleCopyEstimate}
        onOpenContacts={() => setContactsModalOpen(true)}
      />

      {/* МОДАЛЬНОЕ ОКНО КАРТОЧКИ БЛЮДА */}
      <ProductModal
        product={selectedProduct}
        qty={selectedProduct ? estimateMap[selectedProduct.id] || 0 : 0}
        onClose={() => setSelectedProduct(null)}
        onAdd={(id) => changeQty(id, 1)}
      />

      {/* МОДАЛЬНОЕ ОКНО ДОБАВЛЕНИЯ / РЕДАКТИРОВАНИЯ БЛЮДА (ТОЛЬКО ДЛЯ ВЛАДЕЛЬЦА) */}
      {isAdmin && (
        <>
          <MenuEditorModal
            isOpen={editorOpen}
            editingProduct={editingProduct}
            categories={adminCategories}
            onClose={() => setEditorOpen(false)}
            onSave={handleSaveProduct}
            onUploadPhoto={handleUploadPhoto}
            onNotify={showToast}
          />
          <CategoryManagerModal
            isOpen={categoryManagerOpen}
            categories={adminCategories}
            products={adminProducts.length > 0 ? adminProducts : products}
            onClose={() => setCategoryManagerOpen(false)}
            onCreateCategory={handleCreateCategory}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={handleDeleteCategory}
            onNotify={showToast}
          />
        </>
      )}

      {/* МОДАЛЬНОЕ ОКНО КОНТАКТНЫХ НОМЕРОВ */}
      <ContactsModal
        isOpen={contactsModalOpen}
        onClose={() => setContactsModalOpen(false)}
        onNotify={showToast}
      />

      {/* МОДАЛЬНОЕ ОКНО ОТЗЫВОВ ЯНДЕКС КАРТ */}
      <YandexReviewsModal
        isOpen={yandexModalOpen}
        onClose={() => setYandexModalOpen(false)}
      />

      {/* ВСПЛЫВАЮЩЕЕ УВЕДОМЛЕНИЕ (TOAST) */}
      <div
        className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-brand-dark text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-2xl shadow-2xl border border-white/10 transition-all duration-300 pointer-events-none flex items-center gap-2 ${
          toastVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
        }`}
      >
        <span>{toastMessage}</span>
      </div>
    </div>
  );
}
