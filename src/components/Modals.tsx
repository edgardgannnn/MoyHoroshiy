import { Copy, ExternalLink, ImagePlus, Lock, Phone, Star, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { STORIES } from '../data/menu';
import type { FilterCategory, Product, ProductCategory } from '../types';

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

        <h3 className="text-2xl font-black text-gray-900 leading-tight">{product.name}</h3>
        <p className="text-sm text-gray-600 mt-2.5 leading-relaxed">
          {product.desc || 'Готовим на берёзовых углях сразу после подтверждения заказа.'}
        </p>

        <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
          <div>
            {product.oldPrice && (
              <div className="text-xs text-gray-400 line-through font-bold tabular-nums">
                {product.oldPrice} ₽
              </div>
            )}
            <div className="text-2xl font-black text-gray-900 tabular-nums">{product.price} ₽</div>
          </div>
          <button
            type="button"
            onClick={() => {
              onAdd(product.id);
              onClose();
            }}
            className="bg-brand hover:bg-brand-hover text-white font-extrabold px-6 py-3.5 rounded-2xl shadow-fire transition-all flex items-center gap-2"
          >
            <span>
              {qty > 0 ? `В корзине (${qty}) • Добавить ещё` : 'Добавить в корзину'}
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

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerify: (pin: string) => void;
}

export function PinModal({ isOpen, onClose, onVerify }: PinModalProps) {
  const [pin, setPin] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      const timer = setTimeout(() => inputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
    >
      <div className="bg-white rounded-[32px] max-w-sm w-full p-6 shadow-2xl text-center">
        <div className="w-12 h-12 rounded-2xl bg-orange-100 text-brand flex items-center justify-center mx-auto mb-3">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-black text-gray-900">Вход для администратора</h3>
        <p className="text-xs text-gray-500 mt-1 mb-4">
          Введите PIN-код для управления меню (по умолчанию:{' '}
          <strong className="text-gray-800">1234</strong>)
        </p>
        <input
          ref={inputRef}
          type="password"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onVerify(pin);
          }}
          placeholder="••••"
          className="w-full text-center tracking-[0.5em] text-2xl font-black py-3 bg-gray-100 rounded-2xl focus:bg-white focus:ring-2 focus:ring-brand/30 border border-transparent focus:border-brand outline-none mb-4"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-2xl"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={() => onVerify(pin)}
            className="flex-1 py-3 bg-brand hover:bg-brand-hover text-white font-extrabold text-sm rounded-2xl shadow-fire"
          >
            Войти
          </button>
        </div>
      </div>
    </div>
  );
}

interface ChangePinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newPin: string) => void;
}

export function ChangePinModal({ isOpen, onClose, onSave }: ChangePinModalProps) {
  const [newPin, setNewPin] = useState('');

  useEffect(() => {
    if (isOpen) setNewPin('');
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
    >
      <div className="bg-white rounded-[32px] max-w-sm w-full p-6 shadow-2xl text-center">
        <h3 className="text-xl font-black text-gray-900 mb-1">Новый PIN-код</h3>
        <p className="text-xs text-gray-500 mb-4">
          Придумайте 4-значный код для входа в админ-панель
        </p>
        <input
          type="text"
          maxLength={6}
          value={newPin}
          onChange={(e) => setNewPin(e.target.value)}
          placeholder="Новый PIN"
          className="w-full text-center tracking-[0.3em] text-xl font-black py-3 bg-gray-100 rounded-2xl focus:bg-white focus:ring-2 focus:ring-brand/30 border border-transparent focus:border-brand outline-none mb-4"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-2xl"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={() => onSave(newPin)}
            className="flex-1 py-3 bg-brand hover:bg-brand-hover text-white font-extrabold text-sm rounded-2xl"
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
}

interface MenuEditorModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSave: (data: Omit<Product, 'id'>, existingId?: number) => void;
  onNotify: (msg: string) => void;
}

export function MenuEditorModal({
  isOpen,
  editingProduct,
  onClose,
  onSave,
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (fileInputRef.current) fileInputRef.current.value = '';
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
      setCategory('shashlik');
      setWeight('250 г');
      setPrice('');
      setOldPrice('');
      setEmoji('🔥');
      setImage('');
      setBadge('Новинка');
      setDesc('');
    }
  }, [isOpen, editingProduct]);

  if (!isOpen) return null;

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 800;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setImage(compressedDataUrl);
          onNotify('📸 Фото загружено');
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setImage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onNotify('🗑️ Фото блюда удалено');
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const numPrice = Number(price);
    if (!trimmedName || !numPrice || numPrice <= 0) {
      onNotify('Укажите название и корректную цену');
      return;
    }
    const numOldPrice = Number(oldPrice);
    onSave(
      {
        name: trimmedName,
        category,
        weight: weight.trim(),
        price: numPrice,
        oldPrice: numOldPrice > numPrice ? numOldPrice : null,
        emoji: emoji.trim() || '🔥',
        image: image.trim() || null,
        badge: badge.trim() || null,
        desc: desc.trim(),
        popular: 95,
      },
      editingProduct?.id
    );
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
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
                <option value="first_courses">Первые блюда</option>
                <option value="second_courses">Вторые блюда</option>
                <option value="shashlik">Мангал — Шашлык</option>
                <option value="lula">Мангал — Люля-кебаб</option>
                <option value="grill_veg">Мангал — Овощи</option>
                <option value="salads">Салаты</option>
                <option value="sauces">Соусы</option>
                <option value="drinks">Напитки</option>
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
                Фото блюда (файл или URL)
              </label>
              <div className="flex items-center gap-2">
                <label className="flex-1 cursor-pointer bg-orange-50 hover:bg-orange-100 text-brand border border-orange-200 font-bold text-xs px-3 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  <span>Загрузить фото</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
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
          className="w-full mt-5 bg-brand hover:bg-brand-hover text-white font-extrabold py-3.5 rounded-2xl shadow-fire transition-all"
        >
          Сохранить блюдо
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
    label: 'Доставка в организации и приём заказов',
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

        <h3 className="text-2xl font-black text-gray-900 leading-tight">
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
                <div className="text-xs font-bold text-gray-500">{item.label}</div>
                <a
                  href={item.href}
                  className="text-xl sm:text-2xl font-black text-brand-dark hover:text-brand transition-colors inline-block mt-1 tabular-nums"
                >
                  {item.display}
                </a>
                <div className="text-[11px] text-gray-500 mt-0.5">{item.hours}</div>
              </div>

              <div className="flex gap-2">
                <a
                  href={item.href}
                  className="flex-1 py-2.5 px-4 bg-brand hover:bg-brand-hover text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-fire transition-all flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-4 h-4" />
                  <span>Позвонить</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyPhone(item.display)}
                  className="py-2.5 px-3.5 bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 font-bold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-1.5"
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
          className="w-full mt-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-sm rounded-2xl transition-colors"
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
            className="flex-1 py-3 px-4 bg-[#FC3F1D] hover:bg-[#e53718] text-white font-extrabold text-xs sm:text-sm rounded-2xl transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <span>Открыть профиль в Яндекс Картах</span>
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="py-3 px-5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs sm:text-sm rounded-2xl transition-colors"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}

