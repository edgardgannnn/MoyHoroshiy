import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  EyeOff,
  FolderKanban,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  PlusCircle,
  Power,
  PowerOff,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AdminUser, CategoryItem, Product } from '../types';

interface AdminLoginViewProps {
  supabaseConfigured: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onBackToStore: () => void;
}

export function AdminLoginView({
  supabaseConfigured,
  onLogin,
  onBackToStore,
}: AdminLoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Введите email и пароль владельца');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось войти');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-surface flex items-center justify-center p-4">
      <div className="bg-white rounded-[32px] max-w-md w-full p-6 sm:p-8 shadow-2xl border border-gray-100">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-brand mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Вернуться в меню</span>
        </button>

        <div className="w-12 h-12 rounded-2xl bg-orange-100 text-brand flex items-center justify-center mb-4">
          <ShieldCheck className="w-6 h-6" />
        </div>

        <h1 className="text-2xl font-black text-brand-dark tracking-tight">
          Вход для владельца
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1.5 mb-6">
          Авторизуйтесь через учётную запись Supabase, чтобы управлять блюдами, фотографиями и категориями меню.
        </p>

        {!supabaseConfigured && (
          <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
            <div className="font-extrabold">Требуется подключение Supabase</div>
            <p>
              Укажите переменные окружения <code>SUPABASE_URL</code>, <code>SUPABASE_ANON_KEY</code>,{' '}
              <code>SUPABASE_SERVICE_ROLE_KEY</code> и <code>ADMIN_EMAIL</code> в настройках секретов.
            </p>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-bold text-gray-500 block mb-1">
              Email владельца
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@example.com"
              className="w-full px-4 py-3 bg-gray-100 rounded-2xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-brand/30 border border-transparent focus:border-brand transition-all"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-gray-500 block mb-1">
              Пароль
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-gray-100 rounded-2xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-brand/30 border border-transparent focus:border-brand transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !supabaseConfigured}
            className="w-full mt-2 py-3 bg-gradient-to-r from-[#EF5217] to-[#E84E0F] hover:from-[#E84E0F] hover:to-[#C03B08] disabled:opacity-50 text-white font-semibold text-sm rounded-full shadow-sm transition-all flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Проверка доступа...' : 'Войти в админ-панель'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

interface CategoryManagerContentProps {
  categories: CategoryItem[];
  products: Product[];
  onCreateCategory: (data: { name: string; icon: string; isVisible: boolean }) => Promise<void>;
  onUpdateCategory: (
    dbId: number,
    data: { name: string; icon: string; sortOrder: number; isVisible: boolean }
  ) => Promise<void>;
  onDeleteCategory: (dbId: number) => Promise<void>;
  onNotify: (msg: string) => void;
}

const PRESET_ICONS = ['🍽️', '🍲', '🍛', '🔥', '🥗', '🍅', '🥤', '🥩', '🍢', '🍰', '🥟', '🧀'];

export function CategoryManagerContent({
  categories,
  products,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onNotify,
}: CategoryManagerContentProps) {
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('🍽️');
  const [creating, setCreating] = useState(false);

  const [editingDbId, setEditingDbId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('🍽️');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const getProductCount = (slug: string) => {
    if (slug === 'mangal_all') {
      return products.filter((p) =>
        ['mangal_all', 'shashlik', 'lula', 'grill_veg'].includes(p.category)
      ).length;
    }
    return products.filter((p) => p.category === slug).length;
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      onNotify('Укажите название категории');
      return;
    }
    setCreating(true);
    try {
      await onCreateCategory({
        name: newName.trim(),
        icon: newIcon.trim() || '🍽️',
        isVisible: true,
      });
      setNewName('');
      setNewIcon('🍽️');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (cat: CategoryItem) => {
    if (!cat.dbId) return;
    setEditingDbId(cat.dbId);
    setEditName(cat.name);
    setEditIcon(cat.icon);
  };

  const handleSaveEdit = async (cat: CategoryItem) => {
    if (!cat.dbId || !editName.trim()) return;
    setBusyId(cat.dbId);
    try {
      await onUpdateCategory(cat.dbId, {
        name: editName.trim(),
        icon: editIcon.trim() || '🍽️',
        sortOrder: cat.sortOrder ?? 0,
        isVisible: cat.isVisible !== false,
      });
      setEditingDbId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVisible = async (cat: CategoryItem) => {
    if (!cat.dbId) return;
    setBusyId(cat.dbId);
    try {
      await onUpdateCategory(cat.dbId, {
        name: cat.name,
        icon: cat.icon,
        sortOrder: cat.sortOrder ?? 0,
        isVisible: cat.isVisible === false,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const current = categories[index];
    const neighbor = categories[targetIdx];
    if (!current.dbId || !neighbor.dbId) return;

    const currentOrder = current.sortOrder ?? index + 1;
    const neighborOrder = neighbor.sortOrder ?? targetIdx + 1;
    const nextCurrentOrder = currentOrder === neighborOrder ? targetIdx + 1 : neighborOrder;
    const nextNeighborOrder = currentOrder === neighborOrder ? index + 1 : currentOrder;

    setBusyId(current.dbId);
    try {
      await Promise.all([
        onUpdateCategory(current.dbId, {
          name: current.name,
          icon: current.icon,
          sortOrder: nextCurrentOrder,
          isVisible: current.isVisible !== false,
        }),
        onUpdateCategory(neighbor.dbId, {
          name: neighbor.name,
          icon: neighbor.icon,
          sortOrder: nextNeighborOrder,
          isVisible: neighbor.isVisible !== false,
        }),
      ]);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (dbId: number) => {
    setBusyId(dbId);
    try {
      await onDeleteCategory(dbId);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="bg-orange-50/70 border border-orange-100 rounded-2xl p-4 space-y-3"
      >
        <div className="text-xs font-extrabold uppercase tracking-wider text-brand">
          Новая категория меню
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newIcon}
            onChange={(e) => setNewIcon(e.target.value)}
            maxLength={4}
            aria-label="Иконка категории"
            className="w-16 text-center text-xl px-2 py-2.5 bg-white border border-gray-200 rounded-xl outline-none focus:border-brand"
          />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Название категории (например: Выпечка)"
            className="flex-1 px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-semibold outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-fire flex items-center justify-center gap-1.5 shrink-0"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Добавить</span>
          </button>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-gray-500 mr-1">Быстрый выбор:</span>
          {PRESET_ICONS.map((ic) => (
            <button
              key={ic}
              type="button"
              onClick={() => setNewIcon(ic)}
              className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition-colors ${
                newIcon === ic
                  ? 'bg-brand text-white'
                  : 'bg-white hover:bg-orange-100 border border-gray-200'
              }`}
            >
              {ic}
            </button>
          ))}
        </div>
      </form>

      <div className="space-y-2.5">
        {categories.map((cat, idx) => {
          const dbId = cat.dbId ?? idx + 1;
          const isEditing = editingDbId === cat.dbId;
          const isBusy = busyId === cat.dbId;
          const count = getProductCount(cat.id);

          return (
            <div
              key={cat.id}
              className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                cat.isVisible === false
                  ? 'bg-gray-50 border-gray-200 opacity-75'
                  : 'bg-white border-gray-200/80'
              }`}
            >
              {isEditing ? (
                <div className="flex-1 flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    value={editIcon}
                    onChange={(e) => setEditIcon(e.target.value)}
                    maxLength={4}
                    className="w-12 text-center text-lg py-1.5 bg-gray-100 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
                  />
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 min-w-[160px] px-3 py-1.5 bg-gray-100 rounded-xl text-sm font-bold outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSaveEdit(cat)}
                    className="px-3 py-1.5 bg-brand text-white text-xs font-extrabold rounded-xl"
                  >
                    Сохранить
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingDbId(null)}
                    className="px-3 py-1.5 bg-gray-100 text-gray-700 text-xs font-bold rounded-xl"
                  >
                    Отмена
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl shrink-0">{cat.icon}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-gray-900 truncate">
                        {cat.name}
                      </span>
                      <span className="text-[11px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full tabular-nums">
                        {count} блюд
                      </span>
                      {cat.isVisible === false && (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                          Скрыта
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {!isEditing && (
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    disabled={idx === 0 || isBusy}
                    onClick={() => handleMove(idx, -1)}
                    title="Выше"
                    className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 disabled:opacity-40 flex items-center justify-center text-gray-700"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === categories.length - 1 || isBusy}
                    onClick={() => handleMove(idx, 1)}
                    title="Ниже"
                    className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 disabled:opacity-40 flex items-center justify-center text-gray-700"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleVisible(cat)}
                    title={cat.isVisible === false ? 'Показать на сайте' : 'Скрыть с сайта'}
                    className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700"
                  >
                    {cat.isVisible === false ? (
                      <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => startEdit(cat)}
                    title="Переименовать"
                    className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-orange-100 hover:text-brand flex items-center justify-center text-gray-700"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {confirmDeleteId === dbId ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(dbId)}
                        className="px-2.5 py-1.5 rounded-xl bg-red-600 text-white text-xs font-extrabold"
                      >
                        Удалить
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold"
                      >
                        Нет
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(dbId)}
                      title="Удалить категорию"
                      className="w-8 h-8 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface CategoryManagerModalProps {
  isOpen: boolean;
  categories: CategoryItem[];
  products: Product[];
  onClose: () => void;
  onCreateCategory: (data: { name: string; icon: string; isVisible: boolean }) => Promise<void>;
  onUpdateCategory: (
    dbId: number,
    data: { name: string; icon: string; sortOrder: number; isVisible: boolean }
  ) => Promise<void>;
  onDeleteCategory: (dbId: number) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function CategoryManagerModal({
  isOpen,
  categories,
  products,
  onClose,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onNotify,
}: CategoryManagerModalProps) {
  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
    >
      <div className="bg-white rounded-[32px] max-w-2xl w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-orange-100 text-brand flex items-center justify-center">
              <FolderKanban className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-900">Категории меню</h3>
              <p className="text-xs text-gray-500">
                Создавайте, переименовывайте, скрывайте и меняйте порядок разделов
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <CategoryManagerContent
          categories={categories}
          products={products}
          onCreateCategory={onCreateCategory}
          onUpdateCategory={onUpdateCategory}
          onDeleteCategory={onDeleteCategory}
          onNotify={onNotify}
        />
      </div>
    </div>
  );
}

interface AdminDashboardViewProps {
  adminUser: AdminUser;
  products: Product[];
  categories: CategoryItem[];
  onOpenStorefrontWithAdmin: () => void;
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onToggleAvailability: (id: number, isAvailable: boolean) => Promise<void>;
  onDeleteProduct: (id: number) => Promise<void>;
  onCreateCategory: (data: { name: string; icon: string; isVisible: boolean }) => Promise<void>;
  onUpdateCategory: (
    dbId: number,
    data: { name: string; icon: string; sortOrder: number; isVisible: boolean }
  ) => Promise<void>;
  onDeleteCategory: (dbId: number) => Promise<void>;
  onLogout: () => void;
  onNotify: (msg: string) => void;
}

export function AdminDashboardView({
  adminUser,
  products,
  categories,
  onOpenStorefrontWithAdmin,
  onAddProduct,
  onEditProduct,
  onToggleAvailability,
  onDeleteProduct,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onLogout,
  onNotify,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'categories'>('products');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'unavailable'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeactivateProduct, setConfirmDeactivateProduct] = useState<Product | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const categoryNameMap = useMemo(() => {
    const map: Record<string, string> = {
      shashlik: 'Мангал — Шашлык',
      lula: 'Мангал — Люля-кебаб',
      grill_veg: 'Мангал — Овощи',
    };
    for (const c of categories) {
      map[c.id] = c.name;
    }
    return map;
  }, [categories]);

  const availabilityCounts = useMemo(() => {
    let active = 0;
    let unavailable = 0;
    for (const p of products) {
      if (p.isAvailable === false) unavailable += 1;
      else active += 1;
    }
    return { active, unavailable };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const isAvail = p.isAvailable !== false;
      if (filterStatus === 'active' && !isAvail) return false;
      if (filterStatus === 'unavailable' && isAvail) return false;
      if (filterCat !== 'all') {
        if (filterCat === 'mangal_all') {
          if (!['mangal_all', 'shashlik', 'lula', 'grill_veg'].includes(p.category)) {
            return false;
          }
        } else if (p.category !== filterCat) {
          return false;
        }
      }
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          (p.desc || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, search, filterCat, filterStatus]);

  const handleConfirmDeleteProduct = async (id: number) => {
    setDeletingId(id);
    try {
      await onDeleteProduct(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleAvailabilityClick = async (product: Product) => {
    if (product.isAvailable !== false) {
      setConfirmDeleteId(null);
      setConfirmDeactivateProduct(product);
      return;
    }
    setTogglingId(product.id);
    try {
      await onToggleAvailability(product.id, true);
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!confirmDeactivateProduct) return;
    const targetId = confirmDeactivateProduct.id;
    setTogglingId(targetId);
    try {
      await onToggleAvailability(targetId, false);
      setConfirmDeactivateProduct(null);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-brand-surface text-brand-dark">
      <header className="bg-brand-dark text-white border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand flex items-center justify-center text-white shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-black leading-tight">
                Панель владельца · МОЙ ХОРОШИЙ
              </h1>
              <p className="text-xs text-gray-400">{adminUser.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onOpenStorefrontWithAdmin}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Store className="w-4 h-4" />
              <span>Открыть сайт</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Выйти</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex bg-white p-1 rounded-2xl border border-gray-200 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all ${
                activeTab === 'products'
                  ? 'bg-brand-dark text-white shadow-sm'
                  : 'text-gray-600 hover:text-brand-dark'
              }`}
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>Блюда ({products.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all ${
                activeTab === 'categories'
                  ? 'bg-brand-dark text-white shadow-sm'
                  : 'text-gray-600 hover:text-brand-dark'
              }`}
            >
              <FolderKanban className="w-4 h-4" />
              <span>Категории ({categories.length})</span>
            </button>
          </div>

          {activeTab === 'products' && (
            <button
              type="button"
              onClick={onAddProduct}
              className="bg-brand hover:bg-brand-hover text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-2xl shadow-fire flex items-center gap-2 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Добавить блюдо</span>
            </button>
          )}
        </div>

        {activeTab === 'products' ? (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-3.5 border border-gray-200/70 space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Поиск блюда по названию или описанию..."
                    className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-xl text-sm font-medium outline-none focus:bg-white focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <select
                  value={filterCat}
                  onChange={(e) => setFilterCat(e.target.value)}
                  className="px-3.5 py-2 bg-gray-100 rounded-xl text-xs sm:text-sm font-bold text-gray-700 outline-none focus:bg-white focus:ring-2 focus:ring-brand/20"
                >
                  <option value="all">Все категории</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterStatus('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors tabular-nums ${
                    filterStatus === 'all'
                      ? 'bg-brand-dark text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Все ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('active')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 tabular-nums ${
                    filterStatus === 'active'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      filterStatus === 'active' ? 'bg-white' : 'bg-emerald-500'
                    }`}
                  />
                  <span>Активно ({availabilityCounts.active})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('unavailable')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 tabular-nums ${
                    filterStatus === 'unavailable'
                      ? 'bg-red-600 text-white'
                      : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      filterStatus === 'unavailable' ? 'bg-white' : 'bg-red-500'
                    }`}
                  />
                  <span>Нет в наличии ({availabilityCounts.unavailable})</span>
                </button>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-gray-200/70">
                <div className="text-4xl mb-2">🍽️</div>
                <p className="font-bold text-gray-700">Блюда не найдены</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredProducts.map((item) => {
                  const isAvail = item.isAvailable !== false;
                  const isToggling = togglingId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl p-3.5 border flex flex-col gap-3 shadow-xs transition-colors ${
                        isAvail
                          ? 'bg-white border-gray-200/70'
                          : 'bg-gray-50/90 border-red-200/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-16 h-16 rounded-xl bg-orange-50 flex items-center justify-center shrink-0 overflow-hidden text-2xl transition-opacity ${
                              isAvail ? '' : 'opacity-60 grayscale'
                            }`}
                          >
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              item.emoji || '🔥'
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[11px] font-bold text-brand truncate">
                                {categoryNameMap[item.category] || item.category}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${
                                  isAvail
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-red-50 text-red-700 border-red-200'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isAvail ? 'bg-emerald-500' : 'bg-red-500'
                                  }`}
                                />
                                {isAvail ? 'Активно' : 'Нет в наличии'}
                              </span>
                            </div>
                            <h3
                              className={`font-extrabold text-sm truncate mt-0.5 ${
                                isAvail ? 'text-gray-900' : 'text-gray-500'
                              }`}
                            >
                              {item.name}
                            </h3>
                            <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                              <span
                                className={`font-black text-sm ${
                                  isAvail ? 'text-gray-900' : 'text-gray-500'
                                }`}
                              >
                                {item.price} ₽
                              </span>
                              {item.oldPrice && (
                                <span className="text-xs text-gray-400 line-through">
                                  {item.oldPrice} ₽
                                </span>
                              )}
                              {item.weight && (
                                <span className="text-[11px] text-gray-400">· {item.weight}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditProduct(item)}
                            title="Редактировать"
                            className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-orange-100 hover:text-brand flex items-center justify-center text-gray-700 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          {confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => handleConfirmDeleteProduct(item.id)}
                                className="px-2.5 py-1.5 rounded-xl bg-red-600 text-white text-xs font-extrabold"
                              >
                                {deletingId === item.id ? '...' : 'Удалить'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold"
                              >
                                Нет
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              title="Удалить"
                              className="w-9 h-9 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-gray-500">
                          {isAvail
                            ? 'Отображается в меню для клиентов'
                            : 'Скрыто из меню и недоступно для заказа'}
                        </span>
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => handleToggleAvailabilityClick(item)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors flex items-center gap-1.5 shrink-0 disabled:opacity-60 ${
                            isAvail
                              ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200/80'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {isToggling ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isAvail ? (
                            <PowerOff className="w-3.5 h-3.5" />
                          ) : (
                            <Power className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isToggling
                              ? 'Сохранение...'
                              : isAvail
                                ? 'Деактивировать'
                                : 'Активировать'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/70">
            <CategoryManagerContent
              categories={categories}
              products={products}
              onCreateCategory={onCreateCategory}
              onUpdateCategory={onUpdateCategory}
              onDeleteCategory={onDeleteCategory}
              onNotify={onNotify}
            />
          </div>
        )}
      </main>

      {confirmDeactivateProduct && (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && togglingId === null) {
              setConfirmDeactivateProduct(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <div className="bg-white rounded-[28px] max-w-sm w-full p-6 shadow-2xl border border-gray-100">
            <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
              <PowerOff className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-black text-gray-900 leading-snug">
              Деактивировать блюдо?
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
              Блюдо <span className="font-bold text-gray-900">«{confirmDeactivateProduct.name}»</span>{' '}
              временно скроется из клиентского меню и станет недоступно для заказа. Все данные и фото
              сохранятся — его можно будет активировать в любой момент.
            </p>
            <div className="flex items-center gap-2.5 mt-5">
              <button
                type="button"
                disabled={togglingId === confirmDeactivateProduct.id}
                onClick={() => setConfirmDeactivateProduct(null)}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs sm:text-sm font-bold rounded-xl transition-colors"
              >
                Отмена
              </button>
              <button
                type="button"
                disabled={togglingId === confirmDeactivateProduct.id}
                onClick={handleConfirmDeactivate}
                className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold rounded-xl transition-colors flex items-center justify-center gap-1.5"
              >
                {togglingId === confirmDeactivateProduct.id && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>Да, отключить</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
