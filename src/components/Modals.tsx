import { Copy, ExternalLink, ImagePlus, Loader2, Phone, Star, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { STORIES } from '../data/menu';
import type { CategoryItem, FilterCategory, Product, ProductCategory } from '../types';

interface ProductModalProps {
  product: Product | null;
  qty: number;
  onClose: () => void;
  onAdd: (id: number) => void;
}

export function ProductModal({ product, qty, onClose, onAdd }: ProductModalProps) {
  if (!product) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
    >
      <div className="bg-white rounded-[32px] max-w-md w-full p-6 shadow-2xl relative overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute top-4 right-4 w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-52 object-cover rounded-2xl mb-4"
          />
        ) : (
          <div className="h-44 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-100 flex items-center justify-center text-7xl mb-4">
            {product.emoji || '🔥'}
          </div>
        )}

        <div className="flex items-center gap-2 mb-1.5">
          {product.badge && (
            <span className="bg-orange-100 text-brand text-xs font-extrabold px-2.5 py-0.5 rounded-full">
              {product.badge}
            </span>
          )}
          {product.weight && (
            <span className="text-xs font-bold text-gray-400">{product.weight}</span>
          )}
        </div>

        <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight">{product.name}</h3>
        <p className="text-sm text-gray-600 mt-2.5 leading-relaxed">
          {product.desc || 'Готовим на берёзовых углях из отборных свежих продуктов.'}
        </p>

        <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
          <div>
            {product.oldPrice && (
              <div className="text-xs text-gray-400 line-through font-medium tabular-nums">
                {product.oldPrice} ₽
              </div>
            )}
            <div className="text-xl sm:text-2xl font-extrabold text-gray-900 tabular-nums">{product.price} ₽</div>
          </div>
          <button
            type="button"
            onClick={() => {
              onAdd(product.id);
              onClose();
            }}
            className="bg-[#FFF4EC] hover:bg-[#E84E0F] text-[#E84E0F] hover:text-white font-semibold text-xs sm:text-sm px-5 py-3 rounded-full transition-all flex items-center gap-2 active:scale-95"
          >
            <span>
              {qty > 0 ? `В расчёте (${qty}) • Добавить ещё` : 'Добавить в расчёт'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface StoryModalProps {
  storyIdx: number | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelectCategory: (cat: FilterCategory) => void;
}

export function StoryModal({
  storyIdx,
  onClose,
  onPrev,
  onNext,
  onSelectCategory,
}: StoryModalProps) {
  if (storyIdx === null) return null;
  const story = STORIES[storyIdx];
  if (!story) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
    >
      <div className="bg-brand-dark text-white rounded-[32px] max-w-sm w-full p-6 shadow-2xl relative border border-white/10 overflow-hidden">
        <div className="flex gap-1.5 mb-5">
          {STORIES.map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full ${
                i <= storyIdx ? 'bg-brand' : 'bg-white/20'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть историю"
          className="absolute top-6 right-5 w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="py-4 text-center">
          <div className="text-6xl mb-4">{story.emoji}</div>
          <h3 className="text-2xl font-black mb-2">{story.title}</h3>
          <p className="text-sm text-gray-300 leading-relaxed mb-6">{story.text}</p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory(story.cat);
              onClose();
            }}
            className="w-full py-3.5 bg-white text-brand-dark font-extrabold rounded-2xl text-sm hover:bg-orange-50 transition-colors"
          >
            {story.cta}
          </button>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            type="button"
            onClick={onPrev}
            className="flex-1 py-3 bg-white/10 hover:bg-white/20 rounded-2xl text-xs font-bold"
          >
            Назад
          </button>
          <button
            type="button"
            onClick={onNext}
            className="flex-1 py-3 bg-brand hover:bg-brand-hover rounded-2xl text-xs font-extrabold"
          >
            Дальше
          </button>
        </div>
      </div>
    </div>
  );
}

interface MenuEditorModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  categories: CategoryItem[];
  onClose: () => void;
  onSave: (data: Omit<Product, 'id'>, existingId?: number) => Promise<void> | void;
  onUploadPhoto: (file: File) => Promise<string>;
  onNotify: (msg: string) => void;
}

export function MenuEditorModal({
  isOpen,
  editingProduct,
  categories,
  onClose,
  onSave,
  onUploadPhoto,
  onNotify,
}: MenuEditorModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('shashlik');
  const [weight, setWeight] = useState('250 г');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [emoji, setEmoji] = useState('🔥');
  const [image, setImage] = useState('');
  const [badge, setBadge] = useState('');
  const [desc, setDesc] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categoryOptions = useMemo(() => {
    const options: Array<{ value: string; label: string }> = [];
    for (const cat of categories) {
      if (cat.id === 'mangal_all') {
        options.push({ value: 'shashlik', label: `${cat.name} — Шашлык` });
        options.push({ value: 'lula', label: `${cat.name} — Люля-кебаб` });
        options.push({ value: 'grill_veg', label: `${cat.name} — Овощи` });
        options.push({ value: 'mangal_all', label: `${cat.name} — Общее` });
      } else {
        options.push({ value: cat.id, label: cat.name });
      }
    }
    if (options.length === 0) {
      options.push({ value: 'shashlik', label: 'Мангал — Шашлык' });
    }
    return options;
  }, [categories]);

  useEffect(() => {
    if (!isOpen) return;
    if (fileInputRef.current) fileInputRef.current.value = '';
    setUploadingPhoto(false);
    setSaving(false);
    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setWeight(editingProduct.weight || '');
      setPrice(String(editingProduct.price));
      setOldPrice(editingProduct.oldPrice ? String(editingProduct.oldPrice) : '');
      setEmoji(editingProduct.emoji || '🔥');
      setImage(editingProduct.image || '');
      setBadge(editingProduct.badge || '');
      setDesc(editingProduct.desc || '');
    } else {
      setName('');
      setCategory(categoryOptions[0]?.value || 'shashlik');
      setWeight('250 г');
      setPrice('');
      setOldPrice('');
      setEmoji('🔥');
      setImage('');
      setBadge('Новинка');
      setDesc('');
    }
  }, [isOpen, editingProduct, categoryOptions]);

  if (!isOpen) return null;

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      onNotify('Разрешены только фото JPG, PNG, WEBP или GIF');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onNotify('Максимальный размер фото — 5 МБ');
      return;
    }

    setUploadingPhoto(true);
    try {
      const publicUrl = await onUploadPhoto(file);
      setImage(publicUrl);
      onNotify('📸 Фото загружено в облачное хранилище');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Не удалось загрузить фото');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = () => {
    setImage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onNotify('🗑️ Фото убрано из карточки блюда');
  };

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    const numPrice = Math.round(Number(price));
    if (!trimmedName || !numPrice || numPrice <= 0) {
      onNotify('Укажите название и корректную цену');
      return;
    }
    if (uploadingPhoto || saving) return;

    const trimmedImage = image.trim();
    if (trimmedImage) {
      const isRelative = trimmedImage.startsWith('/') && !trimmedImage.startsWith('//');
      if (!isRelative) {
        try {
          const parsed = new URL(trimmedImage);
          if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            onNotify('Ссылка на фото должна начинаться с https:// или http://');
            return;
          }
        } catch {
          onNotify('Укажите корректную ссылку на фото (https:// или http://)');
          return;
        }
      }
    }

    const numOldPrice = Math.round(Number(oldPrice));
    setSaving(true);
    try {
      await onSave(
        {
          name: trimmedName,
          category,
          weight: weight.trim(),
          price: numPrice,
          oldPrice: numOldPrice > numPrice ? numOldPrice : null,
          emoji: emoji.trim() || '🔥',
          image: trimmedImage || null,
          badge: badge.trim() || null,
          desc: desc.trim(),
          popular: editingProduct?.popular ?? 95,
        },
        editingProduct?.id
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving && !uploadingPhoto) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
    >
      <div className="bg-white rounded-[32px] max-w-md w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-black text-gray-900">
            {editingProduct ? 'Редактировать блюдо' : 'Новое блюдо'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Закрыть"
            className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-gray-500 block mb-1">
              Название блюда *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Шашлык из свиной шейки"
              className="w-full px-3.5 py-2.5 bg-gray-100 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Категория</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3.5 py-2.5 bg-gray-100 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                {!categoryOptions.some((opt) => opt.value === category) && (
                  <option value={category}>{category}</option>
                )}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Вес / объём</label>
              <input
                type="text"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="250 г"
                className="w-full px-3.5 py-2.5 bg-gray-100 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Цена (₽) *</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="590"
                className="w-full px-3.5 py-2.5 bg-gray-100 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">
                Старая цена (необяз.)
              </label>
              <input
                type="number"
                value={oldPrice}
                onChange={(e) => setOldPrice(e.target.value)}
                placeholder="690"
                className="w-full px-3.5 py-2.5 bg-gray-100 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1">Эмодзи</label>
              <input
                type="text"
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-100 rounded-xl text-center text-lg outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
              />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-bold text-gray-500 block mb-1">
                Фото блюда (с компьютера или URL)
              </label>
              <div className="flex items-center gap-2">
                <label
                  className={`flex-1 cursor-pointer bg-orange-50 hover:bg-orange-100 text-brand border border-orange-200 font-bold text-xs px-3 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
                    uploadingPhoto ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {uploadingPhoto ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                  <span>{uploadingPhoto ? 'Загрузка...' : 'Загрузить фото'}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleImageUpload}
                    disabled={uploadingPhoto}
                    className="hidden"
                  />
                </label>
                {image && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    title="Удалить фото"
                    className="px-3 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs rounded-xl transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <input
              type="text"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="Или вставьте ссылку на фото https://..."
              className="w-full px-3.5 py-2 bg-gray-100 rounded-xl text-xs font-medium outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
            />
          </div>

          {image.trim() && (
            <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 h-36">
              <img
                src={image}
                alt="Превью"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="absolute top-2 right-2 bg-black/70 hover:bg-red-600 text-white text-xs font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Удалить фото</span>
              </button>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-gray-500 block mb-1">
              Бейдж (необязательно)
            </label>
            <input
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="Хит продаж / На углях"
              className="w-full px-3.5 py-2.5 bg-gray-100 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-gray-500 block mb-1">
              Состав и описание
            </label>
            <textarea
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Сочная фермерская шейка, маринованная в специях..."
              className="w-full px-3.5 py-2.5 bg-gray-100 rounded-xl text-sm font-medium outline-none focus:bg-white focus:ring-2 focus:ring-brand/30"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={uploadingPhoto || saving}
          className="w-full mt-5 bg-brand hover:bg-brand-hover disabled:opacity-60 text-white font-extrabold py-3.5 rounded-2xl shadow-fire transition-all flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{saving ? 'Сохранение...' : 'Сохранить блюдо'}</span>
        </button>
      </div>
    </div>
  );
}

interface ContactsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const CONTACT_PHONES = [
  {
    label: 'Доставка в организации и подбор меню',
    display: '+7 (927) 629-55-60',
    href: 'tel:+79276295560',
    hours: 'Ежедневно · обговорим меню, объём и время доставки',
  },
];

export function ContactsModal({ isOpen, onClose, onNotify }: ContactsModalProps) {
  if (!isOpen) return null;

  const handleCopyPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      onNotify(`📞 Номер ${phone} скопирован`);
    } catch {
      onNotify(`📞 Наш номер: ${phone}`);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
    >
      <div className="bg-white rounded-[32px] max-w-md w-full p-6 shadow-2xl relative overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute top-4 right-4 w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-orange-100 text-brand flex items-center justify-center mb-4">
          <Phone className="w-6 h-6" />
        </div>

        <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight">
          Контактные номера
        </h3>
        <p className="text-xs sm:text-sm text-gray-500 mt-1.5 mb-5">
          Организуем доставку горячих блюд в вашу организацию. Свяжитесь с нами удобным способом:
        </p>

        <div className="space-y-3">
          {CONTACT_PHONES.map((item) => (
            <div
              key={item.display}
              className="p-4 rounded-2xl bg-orange-50/70 border border-orange-100 space-y-3"
            >
              <div>
                <div className="text-xs font-semibold text-gray-500">{item.label}</div>
                <a
                  href={item.href}
                  className="text-xl sm:text-2xl font-extrabold text-brand-dark hover:text-brand transition-colors inline-block mt-1 tabular-nums"
                >
                  {item.display}
                </a>
                <div className="text-[11px] text-gray-500 mt-0.5">{item.hours}</div>
              </div>

              <div className="flex gap-2">
                <a
                  href={item.href}
                  className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#EF5217] to-[#E84E0F] hover:from-[#E84E0F] hover:to-[#C03B08] text-white font-semibold text-xs sm:text-sm rounded-full shadow-sm transition-all flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-4 h-4" />
                  <span>Позвонить</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyPhone(item.display)}
                  className="py-2.5 px-4 bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 font-semibold text-xs sm:text-sm rounded-full transition-colors flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-4 h-4 text-brand" />
                  <span>Скопировать</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-sm rounded-full transition-colors"
        >
          Закрыть
        </button>
      </div>
    </div>
  );
}

const YANDEX_PROFILE_URL =
  'https://yandex.ru/profile/42729933887?lang=ru&utm_source=copy_link&utm_medium=social&utm_campaign=share';
const YANDEX_WIDGET_URL = 'https://yandex.ru/maps-reviews-widget/42729933887?comments';

interface YandexReviewsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function YandexReviewsModal({ isOpen, onClose }: YandexReviewsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      <div className="bg-white rounded-[32px] max-w-2xl w-full p-5 sm:p-6 shadow-2xl relative overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute top-4 right-4 w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-wrap items-center gap-3 pr-10 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-[#FC3F1D]/10 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="w-6 h-6"
              aria-hidden="true"
            >
              <path
                d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
                fill="#FC3F1D"
              />
              <circle cx="12" cy="9" r="3" fill="#FFFFFF" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg sm:text-xl font-black text-brand-dark">
                Отзывы на Яндекс Картах
              </h3>
              <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-black px-2.5 py-0.5 rounded-full tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                5,0
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Домашняя Кухня · 138 отзывов · 317 оценок
            </p>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden border border-gray-200 bg-[#f3f1ed]">
          <iframe
            src={YANDEX_WIDGET_URL}
            title="Отзывы на Яндекс Картах — Домашняя Кухня"
            className="w-full h-[420px] sm:h-[460px] border-0"
            loading="lazy"
          />
        </div>

        <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <a
            href={YANDEX_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2.5 px-4 bg-[#FC3F1D] hover:bg-[#e53718] text-white font-semibold text-xs sm:text-sm rounded-full transition-colors flex items-center justify-center gap-2 shadow-xs"
          >
            <span>Открыть профиль в Яндекс Картах</span>
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-xs sm:text-sm rounded-full transition-colors"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}

