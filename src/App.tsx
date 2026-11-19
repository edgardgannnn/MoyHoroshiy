/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ExternalLink,
  Flame,
  KeyRound,
  Pencil,
  Phone,
  Plus,
  PlusCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import {
  ChangePinModal,
  ContactsModal,
  MenuEditorModal,
  PinModal,
  ProductModal,
  YandexReviewsModal,
} from './components/Modals';
import {
  CATEGORIES,
  CATEGORY_TITLES,
  DEFAULT_PRODUCTS,
  GIFT_THRESHOLD,
} from './data/menu';
import type { FilterCategory, Product, SortOption } from './types';

const MENU_VERSION = '3';

function loadInitialProducts(): Product[] {
  try {
    const raw = localStorage.getItem('mh_products');
    const version = localStorage.getItem('mh_menu_version');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        if (version !== MENU_VERSION) {
          const existingIds = new Set(parsed.map((p: Product) => p.id));
          const addedDefaults = DEFAULT_PRODUCTS.filter(
            (p) => p.id >= 15 && !existingIds.has(p.id)
          );
          const merged = [...parsed, ...addedDefaults];
          localStorage.setItem('mh_menu_version', MENU_VERSION);
          localStorage.setItem('mh_products', JSON.stringify(merged));
          return merged;
        }
        return parsed;
      }
    }
    localStorage.setItem('mh_menu_version', MENU_VERSION);
  } catch {
    // Fallback to default products if localStorage is unavailable or malformed
  }
  return [...DEFAULT_PRODUCTS];
}

function loadInitialCart(): Record<number, number> {
  try {
    const raw = localStorage.getItem('mh_cart');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Fallback to empty cart
  }
  return {};
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(loadInitialProducts);
  const [cart, setCart] = useState<Record<number, number>>(loadInitialCart);
  const [currentCategory, setCurrentCategory] = useState<FilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyDiscounts, setOnlyDiscounts] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoInput, setPromoInput] = useState('');

  const [cartOpen, setCartOpen] = useState(false);
  const [activeOrderNumber, setActiveOrderNumber] = useState<number | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPin, setAdminPin] = useState<string>(() => {
    try {
      return localStorage.getItem('mh_admin_pin') || '1234';
    } catch {
      return '1234';
    }
  });
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [changePinModalOpen, setChangePinModalOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [contactsModalOpen, setContactsModalOpen] = useState(false);
  const [yandexModalOpen, setYandexModalOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adminBannerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('mh_products', JSON.stringify(products));
    } catch {
      // Ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem('mh_cart', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 2600);
  }, []);

  const selectCategory = useCallback((catId: FilterCategory) => {
    setCurrentCategory(catId);
  }, []);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (currentCategory === 'mangal_all') {
        if (!['shashlik', 'lula', 'grill_veg'].includes(p.category)) return false;
      } else if (currentCategory !== 'all' && p.category !== currentCategory) {
        return false;
      }
      if (onlyDiscounts && !p.oldPrice) return false;
      if (query) {
        const matchName = p.name.toLowerCase().includes(query);
        const matchDesc = (p.desc || '').toLowerCase().includes(query);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });

    if (sortBy === 'cheap') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'expensive') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => (b.popular || 0) - (a.popular || 0));
  }, [products, currentCategory, onlyDiscounts, searchQuery, sortBy]);

  const { totalCount, subtotal, discount, finalTotal, hasGift, cartItems, upsellItems } =
    useMemo(() => {
      let count = 0;
      let sub = 0;
      const items: Array<Product & { qty: number }> = [];

      for (const [idStr, qty] of Object.entries(cart)) {
        const product = products.find((p) => p.id === Number(idStr));
        if (product && qty > 0) {
          count += qty;
          sub += product.price * qty;
          items.push({ ...product, qty });
        }
      }

      const disc = promoApplied ? Math.round(sub * 0.2) : 0;
      const total = Math.max(0, sub - disc);
      const gift = sub >= GIFT_THRESHOLD;
      const upsells = products
        .filter(
          (p) =>
            (p.category === 'sauces' || p.category === 'drinks') && !cart[p.id]
        )
        .slice(0, 4);

      return {
        totalCount: count,
        subtotal: sub,
        discount: disc,
        finalTotal: total,
        hasGift: gift,
        cartItems: items,
        upsellItems: upsells,
      };
    }, [cart, products, promoApplied]);

  const changeQty = useCallback(
    (id: number, delta: number) => {
      setCart((prev) => {
        const nextQty = (prev[id] || 0) + delta;
        if (nextQty <= 0) {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        }
        return { ...prev, [id]: nextQty };
      });
      if (delta > 0) {
        const item = products.find((p) => p.id === id);
        if (item) showToast(`🔥 Добавлено: ${item.name}`);
      }
    },
    [products, showToast]
  );

  const clearCart = useCallback(() => {
    setCart({});
    showToast('Корзина очищена');
  }, [showToast]);

  const applyPromo = useCallback(() => {
    if (promoInput.trim().toUpperCase() === 'MANGAL20') {
      setPromoApplied(true);
      showToast('🎉 Скидка 20% активирована!');
    } else {
      showToast('❌ Неверный промокод. Попробуйте MANGAL20');
    }
  }, [promoInput, showToast]);

  const checkout = useCallback(() => {
    const orderNum = Math.floor(1000 + Math.random() * 9000);
    setActiveOrderNumber(orderNum);
    setCart({});
    setCartOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`🔥 Заказ #${orderNum} передан на мангал!`);
  }, [showToast]);

  const handleEditModeButtonClick = () => {
    if (isAdmin) {
      adminBannerRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      setPinModalOpen(true);
    }
  };

  const handleVerifyPin = (entered: string) => {
    if (entered.trim() === adminPin) {
      setIsAdmin(true);
      setPinModalOpen(false);
      showToast('🔓 Режим администратора активирован');
    } else {
      showToast('❌ Неверный PIN-код');
    }
  };

  const handleLogoutAdmin = () => {
    setIsAdmin(false);
    showToast('Вы вышли из режима администратора');
  };

  const handleSaveNewPin = (nextPin: string) => {
    const trimmed = nextPin.trim();
    if (trimmed.length < 4) {
      showToast('PIN должен содержать минимум 4 символа');
      return;
    }
    setAdminPin(trimmed);
    try {
      localStorage.setItem('mh_admin_pin', trimmed);
    } catch {
      // Ignore storage error
    }
    setChangePinModalOpen(false);
    showToast('✅ Новый PIN-код сохранён');
  };

  const handleOpenEditor = (product: Product | null = null) => {
    setEditingProduct(product);
    setEditorOpen(true);
  };

  const handleSaveProduct = (data: Omit<Product, 'id'>, existingId?: number) => {
    if (existingId) {
      setProducts((prev) =>
        prev.map((p) => (p.id === existingId ? { ...p, ...data } : p))
      );
      showToast('✅ Блюдо обновлено');
    } else {
      setProducts((prev) => {
        const newId = prev.length ? Math.max(...prev.map((p) => p.id)) + 1 : 1;
        return [{ id: newId, ...data }, ...prev];
      });
      showToast('✅ Новое блюдо добавлено в меню');
    }
    setEditorOpen(false);
  };

  const handleDeleteProduct = (id: number) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    showToast('🗑️ Позиция удалена из меню');
  };

  const handleResetDefaultMenu = () => {
    setProducts([...DEFAULT_PRODUCTS]);
    showToast('🔄 Исходное меню восстановлено');
  };

  const isMangalActive = ['mangal_all', 'shashlik', 'lula', 'grill_veg'].includes(
    currentCategory
  );

  const menuSectionRef = useRef<HTMLElement>(null);

  const MENU_SECTIONS: Array<{
    id: FilterCategory;
    title: string;
    icon: string;
    match: (p: Product) => boolean;
  }> = useMemo(
    () => [
      {
        id: 'first_courses',
        title: 'Первые блюда',
        icon: '🍲',
        match: (p) => p.category === 'first_courses',
      },
      {
        id: 'second_courses',
        title: 'Вторые блюда',
        icon: '🍛',
        match: (p) => p.category === 'second_courses',
      },
      {
        id: 'mangal_all',
        title: 'Мангал',
        icon: '🔥',
        match: (p) => ['shashlik', 'lula', 'grill_veg'].includes(p.category),
      },
      {
        id: 'salads',
        title: 'Салаты',
        icon: '🥗',
        match: (p) => p.category === 'salads',
      },
      {
        id: 'sauces',
        title: 'Соусы',
        icon: '🍅',
        match: (p) => p.category === 'sauces',
      },
      {
        id: 'drinks',
        title: 'Напитки',
        icon: '🥤',
        match: (p) => p.category === 'drinks',
      },
    ],
    []
  );

  return (
    <div className="min-h-screen bg-brand-surface text-brand-dark font-sans antialiased">
      {/* ВЕРХНЯЯ ПАНЕЛЬ */}
      <div className="bg-brand-dark text-white text-xs py-2 px-4 hidden sm:block min-h-[32px]">
        <div className="max-w-7xl mx-auto flex items-center justify-between" />
      </div>

      {/* ГЛАВНАЯ ШАПКА (HEADER) */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-gray-200/60 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-3 gap-3 sm:gap-6">
            {/* Логотип */}
            <div className="flex items-center gap-3 sm:gap-5 min-w-0">
              <motion.a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  selectCategory('all');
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
                  className="relative w-10 h-10 bg-gradient-to-br from-[#F97316] to-[#C2410C] rounded-2xl flex items-center justify-center text-white font-black text-xl animate-icon-breathe overflow-visible"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -inset-1.5 rounded-2xl bg-gradient-to-tr from-[#F97316]/55 to-[#FACC15]/45 blur-md animate-ember-glow pointer-events-none"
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
                    className="font-black text-lg sm:text-xl text-brand-dark tracking-tight leading-none inline-flex items-baseline gap-1.5 animate-brand-float"
                  >
                    <motion.span
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 0.08 }}
                    >
                      МОЙ
                    </motion.span>
                    <motion.span
                      initial={{ opacity: 0, x: 6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.45, delay: 0.16 }}
                      className="bg-gradient-to-r from-[#C2410C] via-[#FACC15] to-[#EA580C] bg-clip-text text-transparent animate-brand-shimmer"
                    >
                      ХОРОШИЙ
                    </motion.span>
                  </motion.span>
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.45, delay: 0.25 }}
                    className="text-[10px] font-bold text-gray-400 tracking-wider uppercase mt-0.5 group-hover:text-brand/80 transition-colors"
                  >
                    горячим за 35 минут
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
                  className="w-full pl-11 pr-10 py-2.5 bg-gray-100/90 border border-transparent rounded-2xl text-sm font-medium focus:ring-2 focus:ring-brand/20 focus:border-brand focus:bg-white transition-all outline-none"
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

            {/* Кнопка режима редактирования + Кнопка корзины */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={handleEditModeButtonClick}
                className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm transition-all border border-gray-200/80"
              >
                <ShieldCheck className="w-4 h-4 text-brand" />
                <span className="hidden sm:inline">
                  {isAdmin ? 'Режим ред.' : 'Админ-панель'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="hidden md:flex items-center gap-3 bg-gradient-to-r from-[#EA580C] to-[#C2410C] hover:opacity-95 text-white font-bold px-5 py-2.5 rounded-2xl shadow-fire transition-all active:scale-95"
              >
                <div className="relative">
                  <Flame className="w-5 h-5" />
                  {totalCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-white text-brand text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow tabular-nums">
                      {totalCount}
                    </span>
                  )}
                </div>
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-sm font-extrabold tabular-nums">
                    {totalCount > 0 ? `${finalTotal.toLocaleString('ru-RU')} ₽` : 'Корзина'}
                  </span>
                  <span className="text-[10px] text-white/80 font-medium">
                    {totalCount > 0 ? `${totalCount} поз. • 35 мин` : 'Бесплатно'}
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
                className="w-full pl-10 pr-4 py-2.5 bg-gray-100 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-brand/30 focus:bg-white outline-none transition-all"
              />
            </div>
          </div>
        </div>
      </header>

      {/* ТРЕКЕР АКТИВНОГО ЗАКАЗА */}
      {activeOrderNumber !== null && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-brand-dark text-white rounded-3xl p-4 sm:p-5 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-white/10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-brand flex items-center justify-center text-2xl shrink-0 animate-pulse">
                🔥
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-orange-500/20 text-orange-400 text-xs font-bold px-2.5 py-0.5 rounded-full">
                    На мангале • ~30 мин
                  </span>
                  <span className="text-xs text-gray-400 tabular-nums">
                    Заказ #{activeOrderNumber}
                  </span>
                </div>
                <h4 className="font-bold text-base sm:text-lg mt-1">
                  Шашлычник Рустам уже снял шампуры с углей и пакует в фольгу
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveOrderNumber(null)}
              className="text-xs text-gray-400 hover:text-white underline self-end sm:self-center"
            >
              Скрыть
            </button>
          </div>
        </div>
      )}

      {/* ОСНОВНОЙ КОНТЕНТ */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ГЛАВНЫЕ ПРОМО-БАННЕРЫ */}
        <section className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div className="h-full bg-gradient-to-br from-[#EA580C] via-[#DC2626] to-[#991B1B] text-white p-6 sm:p-8 rounded-[32px] shadow-fire relative overflow-hidden flex flex-col justify-between min-h-[210px] group">
              <div className="z-10 max-w-lg flex flex-col justify-between h-full">
                <div>
                  <div className="inline-flex items-center gap-1.5 bg-white/20 text-xs font-extrabold px-3 py-1 rounded-full backdrop-blur-md">
                    <Flame className="w-3.5 h-3.5 fill-current" />
                    <span>Организуем доставку еды в вашу организацию.</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black mt-3 tracking-tight">
                    Звоните и мы подберем меню именно для вашей организации.
                  </h2>
                </div>
                <div className="text-xs sm:text-sm text-white/90 mt-4 flex items-center gap-2 flex-wrap">
                  <span>Нажмите, чтобы связаться с нами</span>
                  <button
                    type="button"
                    onClick={() => setContactsModalOpen(true)}
                    aria-label="Открыть контактные номера"
                    className="inline-flex items-center justify-center w-8 h-8 bg-white text-brand hover:bg-orange-50 rounded-xl shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="absolute -right-4 -bottom-6 text-[125px] opacity-25 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500 select-none">
                🍢
              </div>
            </div>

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
              className="h-full cursor-pointer bg-gradient-to-br from-[#18181B] via-[#202024] to-[#27272A] border border-white/10 text-white p-6 sm:p-8 rounded-[32px] shadow-soft relative overflow-hidden flex flex-col justify-between min-h-[210px] group"
            >
              <div className="z-10 flex flex-col justify-between h-full">
                <div>
                  <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/10 text-white text-xs font-extrabold px-3 py-1 rounded-full">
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

                  <div className="mt-3.5 flex items-center gap-3.5">
                    <span className="text-4xl sm:text-5xl font-black tracking-tight tabular-nums leading-none bg-gradient-to-b from-white to-amber-100 bg-clip-text text-transparent">
                      5,0
                    </span>
                    <div className="space-y-1">
                      <div className="flex items-center gap-0.5 text-[#FFCC00]" aria-label="Рейтинг 5 из 5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-[#FFCC00] text-[#FFCC00] drop-shadow-[0_1px_6px_rgba(255,204,0,0.45)]"
                          />
                        ))}
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-gray-200 tabular-nums">
                        138 отзывов • 317 оценок
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white/90 group-hover:text-[#FFCC00] transition-colors">
                    <span>Читать отзывы</span>
                    <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
                  </span>
                  <a
                    href="https://yandex.ru/profile/42729933887?lang=ru&utm_source=copy_link&utm_medium=social&utm_campaign=share"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#FC3F1D] text-white text-xs font-bold transition-colors border border-white/10"
                  >
                    <span>На карте</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-gradient-to-tr from-[#FC3F1D]/25 via-[#FFCC00]/20 to-transparent blur-2xl group-hover:scale-110 transition-transform duration-500"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-5 bottom-4 opacity-[0.12] group-hover:opacity-20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 select-none"
              >
                <Star className="w-24 h-24 fill-[#FFCC00] text-[#FFCC00]" />
              </div>
            </div>
          </div>
        </section>

        {/* МЕНЮ КАТЕГОРИЙ */}
        <section className="sticky top-[124px] md:top-[64px] z-30 bg-brand-surface/95 backdrop-blur-xl py-3 -mx-4 px-4 mb-6 border-b border-gray-200/60">
          <div className="flex items-center justify-between gap-4 relative">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1">
              {CATEGORIES.map((cat) => {
                const active =
                  cat.id === 'mangal_all'
                    ? isMangalActive
                    : currentCategory === cat.id;
                const baseClasses =
                  'flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer select-none';
                const stateClasses = active
                  ? 'bg-brand-dark text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-orange-50 hover:text-brand border border-gray-200/70';

                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => selectCategory(cat.id as FilterCategory)}
                    className={`${baseClasses} ${stateClasses}`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ПАНЕЛЬ РЕЖИМА АДМИНИСТРАТОРА */}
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
                <div className="flex items-center gap-2">
                  <span className="font-black text-base">Режим администратора</span>
                  <span className="bg-brand text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                    Активен
                  </span>
                </div>
                <p className="text-xs text-gray-300 mt-0.5">
                  Добавляйте блюда с фото, меняйте цены и состав или удаляйте позиции
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
              <button
                type="button"
                onClick={() => handleOpenEditor(null)}
                className="flex-1 sm:flex-initial bg-brand hover:bg-brand-hover text-white font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-2xl shadow-fire transition-all flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Добавить блюдо</span>
              </button>
              <button
                type="button"
                onClick={() => setChangePinModalOpen(true)}
                title="Сменить PIN-код"
                className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-gray-200 font-bold text-xs sm:text-sm rounded-2xl transition-colors flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-orange-400" />
                <span>PIN</span>
              </button>
              <button
                type="button"
                onClick={handleResetDefaultMenu}
                title="Вернуть исходное меню"
                className="px-3.5 py-2.5 bg-white/10 hover:bg-red-500/20 text-gray-300 hover:text-red-300 font-bold text-xs sm:text-sm rounded-2xl transition-colors"
              >
                Сброс
              </button>
              <button
                type="button"
                onClick={handleLogoutAdmin}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm rounded-2xl transition-colors"
              >
                Выйти
              </button>
            </div>
          </section>
        )}

        {/* СЕТКА ТОВАРОВ */}
        <section ref={menuSectionRef} className="scroll-mt-32">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-baseline gap-3">
              <h2 className="text-2xl sm:text-3xl font-black text-brand-dark tracking-tight">
                {CATEGORY_TITLES[currentCategory] || 'Меню'}
              </h2>
              <span className="text-xs sm:text-sm font-semibold text-gray-400 bg-white px-2.5 py-1 rounded-full border border-gray-100 tabular-nums">
                {filteredProducts.length} поз.
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyDiscounts((prev) => !prev)}
                className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition-all flex items-center gap-1.5 ${
                  onlyDiscounts
                    ? 'bg-brand text-white border-brand'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-brand'
                }`}
              >
                <span className={onlyDiscounts ? 'text-white' : 'text-brand'}>%</span>{' '}
                Скидки
              </button>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="text-xs font-bold px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 outline-none focus:border-brand cursor-pointer"
              >
                <option value="popular">По популярности</option>
                <option value="cheap">Сначала дешевле</option>
                <option value="expensive">Сначала дороже</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-gray-100">
              <div className="text-4xl mb-3">🔍</div>
              <h3 className="text-lg font-black text-gray-900">Ничего не нашлось</h3>
              <p className="text-xs text-gray-500 mt-1 mb-4">
                Попробуйте изменить запрос или сбросить фильтры
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  selectCategory('all');
                  setOnlyDiscounts(false);
                }}
                className="px-5 py-2.5 bg-brand text-white text-xs font-bold rounded-xl"
              >
                Показать всё меню
              </button>
            </div>
          ) : currentCategory === 'all' && searchQuery.trim() === '' ? (
            <div className="space-y-10">
              {MENU_SECTIONS.map((sec) => {
                const sectionItems = filteredProducts.filter(sec.match);
                if (sectionItems.length === 0) return null;
                return (
                  <div key={sec.id}>
                    <div className="flex items-center justify-between gap-3 mb-4 pb-2 border-b border-gray-200/70">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{sec.icon}</span>
                        <h3 className="text-xl sm:text-2xl font-black text-brand-dark tracking-tight">
                          {sec.title}
                        </h3>
                        <span className="text-xs font-semibold text-gray-400 tabular-nums">
                          {sectionItems.length} поз.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectCategory(sec.id)}
                        className="text-xs font-bold text-brand hover:underline whitespace-nowrap shrink-0"
                      >
                        Только этот раздел
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
                      {sectionItems.map((item) => {
                        const qty = cart[item.id] || 0;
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
                                className="cursor-pointer h-32 sm:h-36 rounded-2xl bg-gradient-to-br from-orange-50/80 via-amber-50/50 to-stone-100 flex items-center justify-center relative overflow-hidden mb-3"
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
                                className="cursor-pointer font-extrabold text-sm sm:text-[15px] text-gray-900 leading-snug line-clamp-2 group-hover:text-brand transition-colors"
                              >
                                {item.name}
                              </h3>
                              <p className="text-[11px] text-gray-400 line-clamp-2 mt-1 leading-relaxed">
                                {item.desc || ''}
                              </p>
                            </div>

                            <div className="mt-3.5 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
                              <div>
                                {item.oldPrice && (
                                  <div className="text-[11px] text-gray-400 line-through font-semibold leading-none tabular-nums">
                                    {item.oldPrice} ₽
                                  </div>
                                )}
                                <div className="text-base sm:text-lg font-black text-gray-900 leading-tight tabular-nums">
                                  {item.price} ₽
                                </div>
                              </div>

                              {qty === 0 ? (
                                <button
                                  type="button"
                                  onClick={() => changeQty(item.id, 1)}
                                  className="bg-orange-50 hover:bg-brand text-brand hover:text-white font-extrabold text-xs sm:text-sm px-3.5 py-2 rounded-xl transition-all flex items-center gap-1 active:scale-95"
                                >
                                  <Plus className="w-4 h-4" />
                                  <span>В корзину</span>
                                </button>
                              ) : (
                                <div className="flex items-center gap-2 bg-brand text-white rounded-xl px-2 py-1.5 shadow-sm">
                                  <button
                                    type="button"
                                    onClick={() => changeQty(item.id, -1)}
                                    className="w-6 h-6 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors font-bold"
                                  >
                                    −
                                  </button>
                                  <span className="text-xs sm:text-sm font-black min-w-[16px] text-center tabular-nums">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => changeQty(item.id, 1)}
                                    className="w-6 h-6 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors font-bold"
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
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
              {filteredProducts.map((item) => {
                const qty = cart[item.id] || 0;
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
                        className="cursor-pointer h-32 sm:h-36 rounded-2xl bg-gradient-to-br from-orange-50/80 via-amber-50/50 to-stone-100 flex items-center justify-center relative overflow-hidden mb-3"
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
                        className="cursor-pointer font-extrabold text-sm sm:text-[15px] text-gray-900 leading-snug line-clamp-2 group-hover:text-brand transition-colors"
                      >
                        {item.name}
                      </h3>
                      <p className="text-[11px] text-gray-400 line-clamp-2 mt-1 leading-relaxed">
                        {item.desc || ''}
                      </p>
                    </div>

                    <div className="mt-3.5 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
                      <div>
                        {item.oldPrice && (
                          <div className="text-[11px] text-gray-400 line-through font-semibold leading-none tabular-nums">
                            {item.oldPrice} ₽
                          </div>
                        )}
                        <div className="text-base sm:text-lg font-black text-gray-900 leading-tight tabular-nums">
                          {item.price} ₽
                        </div>
                      </div>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, 1)}
                          className="bg-orange-50 hover:bg-brand text-brand hover:text-white font-extrabold text-xs sm:text-sm px-3.5 py-2 rounded-xl transition-all flex items-center gap-1 active:scale-95"
                        >
                          <Plus className="w-4 h-4" />
                          <span>В корзину</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 bg-brand text-white rounded-xl px-2 py-1.5 shadow-sm">
                          <button
                            type="button"
                            onClick={() => changeQty(item.id, -1)}
                            className="w-6 h-6 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors font-bold"
                          >
                            −
                          </button>
                          <span className="text-xs sm:text-sm font-black min-w-[16px] text-center tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQty(item.id, 1)}
                            className="w-6 h-6 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors font-bold"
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
        </section>
      </main>

      {/* ПЛАВАЮЩАЯ КНОПКА КОРЗИНЫ ДЛЯ МОБИЛЬНЫХ */}
      <div
        className={`fixed bottom-4 left-4 right-4 z-40 md:hidden transition-all duration-300 transform ${
          totalCount > 0 ? 'translate-y-0' : 'translate-y-32'
        }`}
      >
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="w-full bg-gradient-to-r from-[#EA580C] to-[#C2410C] text-white font-bold py-3.5 px-5 rounded-2xl shadow-fire flex items-center justify-between active:scale-95"
        >
          <div className="flex items-center gap-2.5">
            <span className="text-xs bg-white text-brand w-6 h-6 rounded-full font-black flex items-center justify-center tabular-nums">
              {totalCount}
            </span>
            <span className="text-xs text-white/90 font-medium">35 мин</span>
          </div>
          <span className="text-base font-extrabold">Оформить заказ</span>
          <span className="text-base font-black tabular-nums">
            {finalTotal.toLocaleString('ru-RU')} ₽
          </span>
        </button>
      </div>

      {/* БОКОВАЯ КОРЗИНА */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cartItems}
        upsellItems={upsellItems}
        subtotal={subtotal}
        discount={discount}
        finalTotal={finalTotal}
        hasGift={hasGift}
        promoApplied={promoApplied}
        promoInput={promoInput}
        onPromoInputChange={setPromoInput}
        onApplyPromo={applyPromo}
        onChangeQty={changeQty}
        onClearCart={clearCart}
        onCheckout={checkout}
      />

      {/* МОДАЛЬНОЕ ОКНО КАРТОЧКИ БЛЮДА */}
      <ProductModal
        product={selectedProduct}
        qty={selectedProduct ? cart[selectedProduct.id] || 0 : 0}
        onClose={() => setSelectedProduct(null)}
        onAdd={(id) => changeQty(id, 1)}
      />

      {/* МОДАЛЬНОЕ ОКНО ВХОДА В АДМИН-ПАНЕЛЬ (PIN) */}
      <PinModal
        isOpen={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onVerify={handleVerifyPin}
      />

      {/* МОДАЛЬНОЕ ОКНО СМЕНЫ PIN */}
      <ChangePinModal
        isOpen={changePinModalOpen}
        onClose={() => setChangePinModalOpen(false)}
        onSave={handleSaveNewPin}
      />

      {/* МОДАЛЬНОЕ ОКНО ДОБАВЛЕНИЯ / РЕДАКТИРОВАНИЯ БЛЮДА */}
      <MenuEditorModal
        isOpen={editorOpen}
        editingProduct={editingProduct}
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveProduct}
        onNotify={showToast}
      />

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
