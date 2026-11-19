import { Flame, Trash2, X } from 'lucide-react';
import { GIFT_THRESHOLD } from '../data/menu';
import type { Product } from '../types';

interface CartItem extends Product {
  qty: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  upsellItems: Product[];
  subtotal: number;
  discount: number;
  finalTotal: number;
  hasGift: boolean;
  promoApplied: boolean;
  promoInput: string;
  onPromoInputChange: (val: string) => void;
  onApplyPromo: () => void;
  onChangeQty: (id: number, delta: number) => void;
  onClearCart: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  upsellItems,
  subtotal,
  discount,
  finalTotal,
  hasGift,
  promoApplied,
  promoInput,
  onPromoInputChange,
  onApplyPromo,
  onChangeQty,
  onClearCart,
  onCheckout,
}: CartDrawerProps) {
  const pct = Math.min(100, Math.round((subtotal / GIFT_THRESHOLD) * 100));
  const leftForGift = GIFT_THRESHOLD - subtotal;

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden ${isOpen ? '' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div
          className={`w-screen max-w-md bg-white shadow-2xl flex flex-col transform transition-transform duration-300 pointer-events-auto ${
            isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-white">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-gray-900">Ваш заказ</h2>
                <span className="text-xs bg-orange-50 text-brand font-extrabold px-2.5 py-0.5 rounded-full">
                  35 мин
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {cartItems.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  title="Очистить корзину"
                  className="p-2 text-gray-400 hover:text-brand rounded-full hover:bg-gray-100 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть корзину"
                className="p-2 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="px-5 py-3 bg-gradient-to-r from-orange-50 to-amber-50 border-b border-orange-100">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-gray-800">
                {hasGift
                  ? '🎉 Подарок открыт: лаваш, лук и сацебели!'
                  : `Ещё ${leftForGift.toLocaleString('ru-RU')} ₽ до набора к шашлыку 🫓`}
              </span>
              <span className="text-brand tabular-nums">
                {Math.min(subtotal, GIFT_THRESHOLD).toLocaleString('ru-RU')} / 1 500 ₽
              </span>
            </div>
            <div className="w-full h-2 bg-orange-200/60 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-brand to-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="space-y-3">
              {cartItems.length === 0 ? (
                <div className="text-center py-10">
                  <div className="text-5xl mb-3">🍢</div>
                  <h4 className="font-black text-gray-900">На мангале пока пусто</h4>
                  <p className="text-xs text-gray-400 mt-1">
                    Выберите сочный шашлык или свежий салат из меню
                  </p>
                </div>
              ) : (
                cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 bg-gray-50 p-3 rounded-2xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-2xl shrink-0 shadow-xs overflow-hidden">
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
                        <div className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                          {item.name}
                        </div>
                        <div className="text-xs font-extrabold text-brand mt-0.5 tabular-nums">
                          {(item.price * item.qty).toLocaleString('ru-RU')} ₽
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-2 py-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onChangeQty(item.id, -1)}
                        className="w-6 h-6 flex items-center justify-center text-gray-600 hover:text-brand font-bold"
                      >
                        −
                      </button>
                      <span className="text-xs font-black min-w-[14px] text-center tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeQty(item.id, 1)}
                        className="w-6 h-6 flex items-center justify-center text-gray-600 hover:text-brand font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {upsellItems.length > 0 && (
              <div className="pt-4 border-t border-gray-100">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 mb-3">
                  Не забудьте к шашлыку
                </h4>
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {upsellItems.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onChangeQty(item.id, 1)}
                      className="flex items-center gap-2.5 bg-gray-50 hover:bg-orange-50 border border-gray-200/80 hover:border-brand/40 p-2.5 rounded-2xl shrink-0 text-left transition-all"
                    >
                      <span className="text-2xl">{item.emoji || '🍅'}</span>
                      <div>
                        <div className="text-xs font-bold text-gray-900 max-w-[115px] truncate">
                          {item.name}
                        </div>
                        <div className="text-xs font-extrabold text-brand tabular-nums">
                          + {item.price} ₽
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-5 border-t border-gray-100 bg-gray-50/80 space-y-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => onPromoInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onApplyPromo();
                }}
                placeholder="Промокод MANGAL20"
                className="flex-1 px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold uppercase focus:ring-2 focus:ring-brand/30 focus:border-brand outline-none"
              />
              <button
                type="button"
                onClick={onApplyPromo}
                className="px-4 py-2.5 bg-brand-dark hover:bg-black text-white text-xs font-bold rounded-xl transition-colors"
              >
                Применить
              </button>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500 text-xs">
                <span>Блюда</span>
                <span className="font-semibold text-gray-800 tabular-nums">
                  {subtotal.toLocaleString('ru-RU')} ₽
                </span>
              </div>
              {promoApplied && discount > 0 && (
                <div className="flex justify-between text-green-600 font-bold text-xs">
                  <span>Скидка по промокоду (-20%)</span>
                  <span className="tabular-nums">-{discount.toLocaleString('ru-RU')} ₽</span>
                </div>
              )}
              {hasGift && (
                <div className="flex justify-between text-brand font-bold text-xs">
                  <span>🎁 Лаваш, лук и соус Сацебели</span>
                  <span>0 ₽</span>
                </div>
              )}
              <div className="flex justify-between text-gray-500 text-xs">
                <span>Доставка в термосумке</span>
                <span className="text-green-600 font-bold">Бесплатно</span>
              </div>
              <div className="flex justify-between text-lg font-black text-gray-900 pt-2.5 border-t border-gray-200/80">
                <span>Итого к оплате</span>
                <span className="tabular-nums">{finalTotal.toLocaleString('ru-RU')} ₽</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              disabled={cartItems.length === 0}
              className="w-full bg-gradient-to-r from-[#EA580C] to-[#C2410C] hover:opacity-95 disabled:from-gray-300 disabled:to-gray-300 disabled:shadow-none text-white font-extrabold py-4 rounded-2xl shadow-fire transition-all flex items-center justify-center gap-2 active:scale-95"
            >
              <span>Отправить на мангал</span>
              <Flame className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
