import { Calculator, Copy, Phone, Trash2, Users, X } from 'lucide-react';
import type { Product } from '../types';

export interface EstimateItem extends Product {
  qty: number;
}

interface CostEstimateDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: EstimateItem[];
  upsellItems: Product[];
  distinctCount: number;
  totalPortions: number;
  finalTotal: number;
  persons: number;
  onPersonsChange: (nextPersons: number) => void;
  onChangeQty: (id: number, delta: number) => void;
  onClear: () => void;
  onCopyEstimate: () => void;
  onOpenContacts: () => void;
}

export function CostEstimateDrawer({
  isOpen,
  onClose,
  items,
  upsellItems,
  distinctCount,
  totalPortions,
  finalTotal,
  persons,
  onPersonsChange,
  onChangeQty,
  onClear,
  onCopyEstimate,
  onOpenContacts,
}: CostEstimateDrawerProps) {
  const safePersons = Math.max(1, persons);
  const perPersonTotal = safePersons > 0 ? Math.round(finalTotal / safePersons) : finalTotal;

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
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-extrabold text-gray-900">Расчёт стоимости</h2>
              {totalPortions > 0 && (
                <span className="text-xs bg-[#FFF4EC] text-[#E84E0F] font-semibold px-2.5 py-0.5 rounded-full tabular-nums">
                  {totalPortions} порц.
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={onClear}
                  title="Очистить расчёт"
                  className="p-2 text-gray-400 hover:text-brand rounded-full hover:bg-gray-100 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть расчёт стоимости"
                className="p-2 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="px-5 py-3 bg-[#FFF4EC] border-b border-[#FFE2CE] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
              <Users className="w-4 h-4 text-brand shrink-0" />
              <span>Количество человек</span>
            </div>
            <div className="flex items-center gap-2 bg-white border border-orange-200/80 rounded-full px-2 py-1 shadow-xs">
              <button
                type="button"
                onClick={() => onPersonsChange(Math.max(1, safePersons - 1))}
                aria-label="Уменьшить количество человек"
                className="w-6 h-6 flex items-center justify-center text-gray-600 hover:text-brand rounded-full font-semibold"
              >
                −
              </button>
              <span className="text-xs font-bold min-w-[20px] text-center tabular-nums text-gray-900">
                {safePersons}
              </span>
              <button
                type="button"
                onClick={() => onPersonsChange(Math.min(999, safePersons + 1))}
                aria-label="Увеличить количество человек"
                className="w-6 h-6 flex items-center justify-center text-gray-600 hover:text-brand rounded-full font-semibold"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="space-y-3">
              {items.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-orange-50 text-brand flex items-center justify-center">
                    <Calculator className="w-7 h-7" />
                  </div>
                  <h4 className="font-black text-gray-900">Список для расчёта пока пуст</h4>
                  <p className="text-xs text-gray-400 mt-1.5 max-w-[260px] mx-auto leading-relaxed">
                    Выбирайте блюда в меню, чтобы рассчитать итоговую стоимость и бюджет на человека
                  </p>
                </div>
              ) : (
                items.map((item) => (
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
                        <div className="text-[11px] text-gray-400 font-medium tabular-nums mt-0.5">
                          {item.price.toLocaleString('ru-RU')} ₽ × {item.qty}
                          {item.weight ? ` · ${item.weight}` : ''}
                        </div>
                        <div className="text-xs font-extrabold text-brand mt-0.5 tabular-nums">
                          {(item.price * item.qty).toLocaleString('ru-RU')} ₽
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-2 py-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onChangeQty(item.id, -1)}
                        className="w-6 h-6 flex items-center justify-center text-gray-600 hover:text-brand rounded-full font-semibold"
                      >
                        −
                      </button>
                      <span className="text-xs font-bold min-w-[14px] text-center tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeQty(item.id, 1)}
                        className="w-6 h-6 flex items-center justify-center text-gray-600 hover:text-brand rounded-full font-semibold"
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
                  Добавить к расчёту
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
                          + {item.price.toLocaleString('ru-RU')} ₽
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="px-5 pt-5 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] border-t border-gray-100 bg-gray-50/80 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500 text-xs">
                <span>Выбрано блюд</span>
                <span className="font-semibold text-gray-800 tabular-nums">
                  {distinctCount} поз. ({totalPortions} порц.)
                </span>
              </div>
              {safePersons > 1 && items.length > 0 && (
                <div className="flex justify-between text-gray-600 text-xs">
                  <span>На 1 человека ({safePersons} чел.)</span>
                  <span className="font-bold text-gray-900 tabular-nums">
                    ≈ {perPersonTotal.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
              )}
              <div className="flex justify-between text-lg font-extrabold text-gray-900 pt-2.5 border-t border-gray-200/80">
                <span>Итоговая стоимость</span>
                <span className="tabular-nums">{finalTotal.toLocaleString('ru-RU')} ₽</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onCopyEstimate}
                disabled={items.length === 0}
                className="w-full bg-white hover:bg-gray-100 disabled:bg-gray-100 disabled:text-gray-300 border border-gray-200 text-gray-800 font-semibold py-3 px-4 rounded-full transition-all flex items-center justify-center gap-2 text-xs sm:text-[13px]"
              >
                <Copy className="w-4 h-4" />
                <span>Скопировать расчёт</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenContacts();
                }}
                className="w-full bg-gradient-to-r from-[#EF5217] to-[#E84E0F] hover:from-[#E84E0F] hover:to-[#C03B08] text-white font-semibold py-3 px-4 rounded-full shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95 text-xs sm:text-[13px]"
              >
                <Phone className="w-4 h-4" />
                <span>Связаться с нами</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
