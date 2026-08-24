import React, { useState, useMemo, useEffect } from 'react';
import { useSales, DEFAULT_CATEGORIES_LIST } from '../context/SalesContext';
import { GridRow, SalesEntry } from '../types';
import { Star, Save, Plus, Trash2, Check, AlertCircle, Pencil, X } from 'lucide-react';
import { DelegateLoginModal } from './DelegateLoginModal';
import { parseArabicDigits, parseArabicNumber } from '../utils/numberUtils';

import { PRODUCT_SUGGESTIONS_LIST as PRODUCT_SUGGESTIONS } from '../data/productSuggestions';
import { getProductWeight } from '../data/productWeights';

export const EntryScreen: React.FC = () => {
  const {
    currentUser,
    selectedDelegate,
    delegateAccounts = [],
    delegateTargets = [],
    savedEntries = [],
    saveSalesEntries,
    deleteSalesEntry,
    updateSalesEntry,
  } = useSales();

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [globalProductSearch, setGlobalProductSearch] = useState('');
  const [favoriteProducts, setFavoriteProducts] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('delegate_favorite_products');
      return saved ? JSON.parse(saved) : ['قشطه وردية 100 غرام', 'جبن شخاطه 90 غرام', 'حليب بطل 200 مل ساده', 'لبنة تركي 180 غرام'];
    } catch {
      return ['قشطه وردية 100 غرام', 'جبن شخاطه 90 غرام', 'حليب بطل 200 مل ساده', 'لبنة تركي 180 غرام'];
    }
  });

  const toggleFavorite = (prodName: string) => {
    const updated = favoriteProducts.includes(prodName)
      ? favoriteProducts.filter(p => p !== prodName)
      : [...favoriteProducts, prodName];
    setFavoriteProducts(updated);
    try {
      localStorage.setItem('delegate_favorite_products', JSON.stringify(updated));
    } catch {}
  };

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);
  const [activeAutocompleteRowId, setActiveAutocompleteRowId] = useState<string | null>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const form = e.currentTarget.form || e.currentTarget.closest('table');
      if (!form) return;
      const focusableElements = Array.from(
        form.querySelectorAll('input, select')
      ) as HTMLElement[];
      const index = focusableElements.indexOf(e.currentTarget);
      if (index > -1 && index + 1 < focusableElements.length) {
        focusableElements[index + 1].focus();
      }
    }
  };

  // Edit Saved Entry State
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<{
    productName: string;
    categoryName: string;
    quantity: string;
    pieceWeightKg: string;
  }>({
    productName: '',
    categoryName: '',
    quantity: '0',
    pieceWeightKg: '0',
  });

  const handleStartEdit = (entry: SalesEntry) => {
    setEditingEntryId(entry.id);
    const grams = entry.pieceWeightKg ? Math.round(entry.pieceWeightKg * 1000) : 0;
    setEditFormData({
      productName: entry.productName,
      categoryName: entry.categoryName,
      quantity: String(entry.quantity),
      pieceWeightKg: String(grams),
    });
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSaveEdit = (id: string) => {
    const qStr = parseArabicDigits(editFormData.quantity.trim());
    const wGramsStr = parseArabicDigits(editFormData.pieceWeightKg.trim());
    const name = editFormData.productName.trim();

    if (!name) {
      setErrorMessage('يرجى كتابة اسم المنتج المراد تعديله');
      return;
    }

    const q = parseInt(qStr, 10);
    const wGrams = parseFloat(wGramsStr);

    if (isNaN(q) || q <= 0) {
      setErrorMessage('يرجى إدخال عدد قطع صحيح أكبر من صفر');
      return;
    }
    if (isNaN(wGrams) || wGrams <= 0) {
      setErrorMessage('يرجى إدخال وزن قطعة صحيح بالغرام أكبر من صفر (مثال: 250)');
      return;
    }

    const pieceWeightKg = wGrams / 1000;
    const totalW = (q * wGrams) / 1000;

    updateSalesEntry(id, {
      productName: name,
      categoryName: editFormData.categoryName,
      quantity: q,
      pieceWeightKg: pieceWeightKg,
      totalWeightKg: totalW,
    });

    setEditingEntryId(null);
    setSuccessMessage('تم تعديل المنتج بنجاح ✅');
    setErrorMessage(null);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleCancelEdit = () => {
    setEditingEntryId(null);
  };

  const defaultCategory = DEFAULT_CATEGORIES_LIST[0] || 'قشطة';

  // Active delegate details
  const activeDelegateName = currentUser?.isAdmin ? selectedDelegate : currentUser?.name;
  
  // حماية آمنة للبحث
  const safeDelegateAccounts = Array.isArray(delegateAccounts) ? delegateAccounts : [];
  const safeDelegateTargets = Array.isArray(delegateTargets) ? delegateTargets : [];
  const safeSavedEntries = Array.isArray(savedEntries) ? savedEntries : [];
  const activeAccountObj = safeDelegateAccounts.find((a) => a.delegateName === activeDelegateName);

  // Active delegate targets
  const delCategoryTargets = safeDelegateTargets.filter((t) => t.delegateName === activeDelegateName);
  const dailyTargetKg = delCategoryTargets.reduce((sum, t) => sum + t.dailyTargetWeightKg, 0) || 800;

  // Saved metrics for active delegate
  const totalSavedWeight = safeSavedEntries.reduce((sum, e) => sum + e.totalWeightKg, 0);
  const totalSavedQuantity = safeSavedEntries.reduce((sum, e) => sum + e.quantity, 0);

  const dailyPct = dailyTargetKg > 0 ? (totalSavedWeight / dailyTargetKg) * 100 : 0;

  // Initialize default 3 rows with unique keys
  const [gridRows, setGridRows] = useState<GridRow[]>(() =>
    Array.from({ length: 3 }, (_, i) => ({
      id: `row_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`,
      category: defaultCategory,
      pieceWeight: '',
      quantity: '',
      productName: '',
    }))
  );

  const currentGridTotalKg = useMemo(() => {
    return gridRows.reduce((sum, row) => {
      const q = parseInt(parseArabicDigits(row.quantity.trim()), 10) || 0;
      const g = parseFloat(parseArabicDigits(row.pieceWeight.trim())) || 0;
      return sum + (q * g) / 1000;
    }, 0);
  }, [gridRows]);

  const handleRowChange = (id: string, field: keyof GridRow, value: string) => {
    const normalizedValue =
      field === 'pieceWeight' || field === 'quantity' ? parseArabicDigits(value) : value;

    setGridRows((prev) => {
      const rowIndex = prev.findIndex((r) => r.id === id);
      const updated = prev.map((row) => (row.id === id ? { ...row, [field]: normalizedValue } : row));

      if (rowIndex >= prev.length - 2 && normalizedValue.trim().length > 0) {
        const isLastRowFilled = updated[updated.length - 1].productName.trim() !== '' ||
                                updated[updated.length - 1].quantity.trim() !== '' ||
                                updated[updated.length - 1].pieceWeight.trim() !== '';
        
        if (rowIndex === prev.length - 1 || (rowIndex === prev.length - 2 && isLastRowFilled)) {
          updated.push({
            id: `row_${Date.now()}_${updated.length}_${Math.random().toString(36).substring(2, 6)}`,
            category: defaultCategory,
            pieceWeight: '',
            quantity: '',
            productName: '',
          });
        }
      }

      return updated;
    });
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleAddMoreRows = () => {
    setGridRows((prev) => [
      ...prev,
      ...Array.from({ length: 3 }, (_, i) => ({
        id: `row_${Date.now()}_${prev.length + i}_${Math.random().toString(36).substring(2, 6)}`,
        category: defaultCategory,
        pieceWeight: '',
        quantity: '',
        productName: '',
      })),
    ]);
  };

  const handleClearGrid = () => {
    setGridRows(
      Array.from({ length: 3 }, (_, i) => ({
        id: `row_clear_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`,
        category: defaultCategory,
        pieceWeight: '',
        quantity: '',
        productName: '',
      }))
    );
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSaveGrid = () => {
    const itemsToSave: {
      productName: string;
      categoryName: string;
      quantity: number;
      pieceWeightKg: number;
      totalWeightKg: number;
      delegateName: string;
      dateString: string;
    }[] = [];

    let invalidFound = false;

    for (let i = 0; i < gridRows.length; i++) {
      const row = gridRows[i];
      const name = row.productName.trim();
      const qStr = parseArabicDigits(row.quantity.trim());
      const wStr = parseArabicDigits(row.pieceWeight.trim());

      if (name.length > 0 || qStr.length > 0 || wStr.length > 0) {
        const q = parseInt(qStr, 10);
        const wGrams = parseFloat(wStr);
        const cat = row.category || defaultCategory;

        if (!name) {
          setErrorMessage(`يرجى كتابة اسم المنتج في الصف رقم ${i + 1}`);
          invalidFound = true;
          break;
        }
        if (isNaN(q) || q <= 0) {
          setErrorMessage(`يرجى كتابة عدد قطع صحيح في الصف رقم ${i + 1}`);
          invalidFound = true;
          break;
        }
        if (isNaN(wGrams) || wGrams <= 0) {
          setErrorMessage(`يرجى كتابة وزن قطعة صحيح بالغرام في الصف رقم ${i + 1} (مثال: 250)`);
          invalidFound = true;
          break;
        }

        const pieceWeightKg = wGrams / 1000;
        const totalW = (q * wGrams) / 1000;
        itemsToSave.push({
          productName: name,
          categoryName: cat,
          quantity: q,
          pieceWeightKg: pieceWeightKg,
          totalWeightKg: totalW,
          delegateName: activeDelegateName || 'عام',
          dateString: new Date().toISOString().split('T')[0],
        });
      }
    }

    if (invalidFound) return;

    if (itemsToSave.length === 0) {
      setErrorMessage('يرجى إدخال بيانات منتج واحد على الأقل قبل الحفظ');
      return;
    }

    saveSalesEntries(itemsToSave);

    setGridRows(
      Array.from({ length: 3 }, (_, i) => ({
        id: `row_saved_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`,
        category: defaultCategory,
        pieceWeight: '',
        quantity: '',
        productName: '',
      }))
    );

    setSuccessMessage(`تم حفظ الإدخال بنجاح (${itemsToSave.length} منتجات)`);
    setErrorMessage(null);
  };

  return (
    <div className="p-3 sm:p-4 max-w-5xl mx-auto space-y-4 dir-rtl text-slate-900">
      <DelegateLoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />

      {/* Target Progress Banner */}


      {/* Total Saved Weight Summary Card */}
      <div className="bg-white border-2 border-emerald-600 rounded-xl p-4 shadow-md text-center space-y-2">
        <h2 className="font-extrabold text-slate-900 text-base">
          مجموع وزن إدخالات ({activeDelegateName})
        </h2>
        <div className="text-3xl font-black text-slate-900">
          {totalSavedWeight.toFixed(2)} كجم
        </div>
        <div className="flex justify-center gap-3 pt-1">
          <span className="px-3 py-1 bg-emerald-100 border border-emerald-400 text-slate-900 font-bold text-xs rounded-full">
            إجمالي القطع: {totalSavedQuantity} قطعة
          </span>
          <span className="px-3 py-1 bg-emerald-100 border border-emerald-400 text-slate-900 font-bold text-xs rounded-full">
            عدد السجلات: {safeSavedEntries.length} منتج
          </span>
        </div>
      </div>

      {/* Messages */}
      {errorMessage && (
        <div className="p-3 bg-red-900 text-white font-bold text-xs rounded-xl border border-red-500 text-center flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-300" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-3 bg-emerald-900 text-white font-bold text-xs rounded-xl border border-emerald-400 text-center flex items-center justify-center gap-2">
          <Check className="w-4 h-4 text-emerald-300" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Smart Search & Favorites Bar */}
      <div className="bg-white border-2 border-slate-900 rounded-xl p-3 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 flex items-center gap-1.5">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>المنتجات المفضلة والأكثر طلباً (اضغط للإضافة السريعة):</span>
          </h3>
          <span className="text-[11px] text-slate-500">اختر أو ابحث للوصول السريع</span>
        </div>

        {/* Favorites Chips */}
        <div className="flex flex-wrap gap-1.5">
          {favoriteProducts.map((favName) => {
            const sug = PRODUCT_SUGGESTIONS.find(s => s.name === favName) || { name: favName, category: defaultCategory };
            return (
              <button
                key={favName}
                onClick={() => {
                  setGridRows(prev => {
                    const emptyIdx = prev.findIndex(r => !r.productName.trim());
                    if (emptyIdx > -1) {
                      return prev.map((r, idx) => idx === emptyIdx ? { ...r, productName: sug.name, category: sug.category } : r);
                    } else {
                      return [...prev, {
                        id: `row_fav_${Date.now()}_${Math.random().toString(36).substring(2,6)}`,
                        category: sug.category || defaultCategory,
                        pieceWeight: '',
                        quantity: '',
                        productName: sug.name
                      }];
                    }
                  });
                  setSuccessMessage(`تمت إضافة "${favName}" إلى جدول الإدخال ⭐`);
                }}
                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-slate-900 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shadow-xs"
              >
                <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                <span>{favName}</span>
              </button>
            );
          })}
        </div>

        {/* Smart Search Filter */}
        <div className="relative pt-1">
          <input
            type="text"
            placeholder="🔍 بحث ذكي عن اسم المادة أو الفئة أو الوزن لتصفية المقترحات فوراً..."
            value={globalProductSearch}
            onChange={(e) => setGlobalProductSearch(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-bold text-xs focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
          {globalProductSearch.trim() !== '' && (
            <div className="absolute top-full right-0 left-0 z-50 bg-white border border-slate-300 shadow-2xl rounded-xl mt-1 max-h-48 overflow-y-auto text-right">
              {PRODUCT_SUGGESTIONS
                .filter(item => item.name.toLowerCase().includes(globalProductSearch.toLowerCase()) || item.category.toLowerCase().includes(globalProductSearch.toLowerCase()))
                .slice(0, 10)
                .map((matched, idx) => (
                  <div
                    key={`search_res_${idx}`}
                    onClick={() => {
                      setGridRows(prev => {
                        const emptyIdx = prev.findIndex(r => !r.productName.trim());
                        if (emptyIdx > -1) {
                          return prev.map((r, i) => i === emptyIdx ? { ...r, productName: matched.name, category: matched.category } : r);
                        } else {
                          return [...prev, {
                            id: `row_srch_${Date.now()}_${Math.random().toString(36).substring(2,6)}`,
                            category: matched.category || defaultCategory,
                            pieceWeight: '',
                            quantity: '',
                            productName: matched.name
                          }];
                        }
                      });
                      setGlobalProductSearch('');
                      setSuccessMessage(`تم اختيار "${matched.name}" بنجاح ✅`);
                    }}
                    className="px-3 py-2 hover:bg-emerald-100 cursor-pointer text-xs font-bold text-slate-900 border-b border-slate-100 flex items-center justify-between"
                  >
                    <span>{matched.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-800">
                        {matched.category}
                      </span>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          toggleFavorite(matched.name);
                        }}
                        className="text-amber-500 hover:text-amber-600 p-1"
                        title="إضافة/إزالة من المفضلة"
                      >
                        <Star className={`w-3.5 h-3.5 ${favoriteProducts.includes(matched.name) ? 'fill-amber-500' : ''}`} />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>



      {/* EXACT GRID TABLE matching requested style */}
      <div className="border-2 border-slate-900 rounded-xl overflow-hidden shadow-xl bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#7EFF74] text-black font-extrabold text-xs sm:text-sm border-b-2 border-slate-900">
                <th className="py-2.5 px-2 border-l border-slate-900 w-[30%]">اسم المنتج</th>
                <th className="py-2.5 px-2 border-l border-slate-900 w-[20%]">الصنف</th>
                <th className="py-2.5 px-2 border-l border-slate-900 w-[18%]">عدد القطع</th>
                <th className="py-2.5 px-2 border-l border-slate-900 w-[16%]">وزن القطعة (غرام)</th>
                <th className="py-2.5 px-2 w-[16%]">الوزن (كجم)</th>
              </tr>
            </thead>
            <tbody>
              {gridRows.map((row, idx) => {
                const qVal = parseInt(parseArabicDigits(row.quantity.trim()), 10) || 0;
                const gVal = parseFloat(parseArabicDigits(row.pieceWeight.trim())) || 0;
                const rowKgVal = (qVal * gVal) / 1000;

                return (
                  <tr
                    key={row.id}
                    className={`border-b border-slate-800 ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'
                    }`}
                  >
                    <td className="p-0 border-l border-slate-800 relative">
                      <input
                        type="text"
                        placeholder="اسم المنتج (اكتب للاقتراح)"
                        value={row.productName}
                        onChange={(e) => {
                          handleRowChange(row.id, 'productName', e.target.value);
                          setActiveAutocompleteRowId(row.id);
                        }}
                        onFocus={() => setActiveAutocompleteRowId(row.id)}
                        onBlur={() => setTimeout(() => setActiveAutocompleteRowId(null), 250)}
                        onKeyDown={handleKeyDown}
                        className="w-full h-10 px-2 bg-transparent text-slate-900 font-bold text-sm text-right focus:bg-emerald-50 focus:outline-none border-none"
                      />
                      {activeAutocompleteRowId === row.id && (
                        <div className="absolute top-full right-0 z-50 w-72 bg-white border border-slate-300 shadow-2xl rounded-xl mt-1 max-h-56 overflow-y-auto text-right">
                          {PRODUCT_SUGGESTIONS
                            .filter((item) =>
                              row.productName.trim() === '' || item.name.toLowerCase().includes(row.productName.toLowerCase())
                            )
                            .slice(0, 15)
                            .map((matchedItem, mIdx) => (
                              <div
                                key={`sug_${mIdx}`}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setGridRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id
                                        ? {
                                            ...r,
                                            productName: matchedItem.name,
                                            category: matchedItem.category || r.category,
                                          }
                                        : r
                                    )
                                  );
                                  setActiveAutocompleteRowId(null);
                                }}
                                className="px-3 py-2.5 hover:bg-emerald-100 cursor-pointer text-xs font-bold text-slate-900 border-b border-slate-100 flex items-center justify-between"
                              >
                                <span>{matchedItem.name}</span>
                                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-800">
                                  {matchedItem.category}
                                </span>
                              </div>
                            ))}
                        </div>
                      )}
                    </td>

                    <td className="p-0 border-l border-slate-800">
                      <select
                        value={row.category}
                        onChange={(e) => handleRowChange(row.id, 'category', e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="w-full h-10 px-1 bg-transparent text-slate-900 font-bold text-xs focus:bg-emerald-50 focus:outline-none border-none text-center cursor-pointer"
                      >
                        {DEFAULT_CATEGORIES_LIST.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="p-0 border-l border-slate-800">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={row.quantity}
                        onChange={(e) => handleRowChange(row.id, 'quantity', e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="w-full h-10 px-2 bg-transparent text-slate-900 font-bold text-sm text-center focus:bg-emerald-50 focus:outline-none border-none"
                      />
                    </td>

                    <td className="p-0 border-l border-slate-800">
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="غرام (مثال 250)"
                        value={row.pieceWeight}
                        onChange={(e) => handleRowChange(row.id, 'pieceWeight', e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="w-full h-10 px-2 bg-transparent text-slate-900 font-bold text-sm text-center focus:bg-emerald-50 focus:outline-none border-none"
                      />
                    </td>

                    <td className="py-2 px-1 text-center font-black text-xs text-emerald-900 bg-emerald-100/60">
                      {rowKgVal > 0 ? `${rowKgVal.toFixed(2)} كجم` : '0 كجم'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <button
          onClick={handleSaveGrid}
          className="w-full bg-[#7EFF74] hover:bg-[#6be662] text-black font-black text-lg py-3 flex items-center justify-center gap-2 border-t-2 border-slate-900 transition-colors shadow-inner cursor-pointer"
        >
          <Save className="w-5 h-5 text-black" />
          <span>حفظ الادخال</span>
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          onClick={handleAddMoreRows}
          className="px-4 py-2 border border-slate-600 bg-slate-800 text-slate-200 hover:text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة صفوف إضافية</span>
        </button>

        <button
          onClick={handleClearGrid}
          className="px-4 py-2 border border-red-500/40 bg-red-950/40 text-red-300 hover:bg-red-900/60 rounded-xl text-xs font-bold transition-colors cursor-pointer"
        >
          مسح الجدول
        </button>
      </div>

      {/* Saved Sales List Table */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
            سجل المبيعات المحفوظة اليوم ({safeSavedEntries.length})
          </h3>
          {safeSavedEntries.length > 0 && (
            <span className="text-xs font-bold text-emerald-700">
              الإجمالي: {totalSavedWeight.toFixed(2)} كجم
            </span>
          )}
        </div>

        {safeSavedEntries.length === 0 ? (
          <div className="p-4 bg-slate-100 border border-slate-300 rounded-xl text-center text-xs text-slate-600 font-bold">
            لا توجد مبيعات محفوظة اليوم بعد. أدخل المنتجات في الجدول أعلاه واضغط 'حفظ الادخال'.
          </div>
        ) : (
          <div className="space-y-2">
            {safeSavedEntries.map((entry, index) => {
              const isEditing = editingEntryId === entry.id;

              if (isEditing) {
                const currentQty = parseArabicNumber(editFormData.quantity) || 0;
                const currentGrams = parseArabicNumber(editFormData.pieceWeightKg) || 0;
                const calcTotalWeight = ((currentQty * currentGrams) / 1000).toFixed(2);

                return (
                  <div
                    key={`edit_${entry.id || 'item'}_${index}`}
                    className="p-3 bg-amber-50 border-2 border-amber-500 rounded-xl shadow-md space-y-3 text-slate-900 text-xs"
                  >
                    <div className="font-extrabold text-amber-800 text-xs flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Pencil className="w-4 h-4 text-amber-600" />
                        <span>تعديل المبيعات المحفوظة</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="p-1 rounded bg-amber-200/60 hover:bg-amber-300 text-slate-800 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">اسم المنتج</label>
                        <input
                          type="text"
                          value={editFormData.productName}
                          onChange={(e) =>
                            setEditFormData({ ...editFormData, productName: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">الصنف</label>
                        <select
                          value={editFormData.categoryName}
                          onChange={(e) =>
                            setEditFormData({ ...editFormData, categoryName: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 bg-white"
                        >
                          {DEFAULT_CATEGORIES_LIST.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">عدد القطع</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editFormData.quantity}
                          onChange={(e) =>
                            setEditFormData({
                              ...editFormData,
                              quantity: parseArabicDigits(e.target.value),
                            })
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 bg-white text-center"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">وزن القطعة (غرام)</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editFormData.pieceWeightKg}
                          onChange={(e) =>
                            setEditFormData({
                              ...editFormData,
                              pieceWeightKg: parseArabicDigits(e.target.value),
                            })
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 bg-white text-center"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-amber-300/50">
                      <div className="text-xs font-black text-amber-900">
                        الوزن الإجمالي المعدل: {calcTotalWeight} كجم
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(entry.id)}
                          className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-black text-xs flex items-center gap-1.5 shadow cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>حفظ التعديل</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg font-bold text-xs cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              const pieceGramsVal = Math.round((entry.pieceWeightKg || 0) * 1000);

              return (
                <div
                  key={`saved_${entry.id || 'item'}_${index}`}
                  className="p-3 bg-white border border-slate-300 rounded-xl shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-slate-900 text-xs hover:border-emerald-400 transition-all"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-black text-[10px] border border-emerald-300">
                        المندوب: {entry.delegateName || 'غير محدد'}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-slate-900">{entry.productName}</div>
                    <div className="text-slate-600 font-semibold">الصنف: {entry.categoryName}</div>
                  </div>

                  <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="text-center font-bold px-2.5 py-1 bg-slate-100 rounded-lg text-slate-800">
                      {entry.quantity} قطعة
                    </div>

                    <div className="text-center font-bold px-2.5 py-1 bg-slate-100 rounded-lg text-slate-800">
                      {pieceGramsVal} غرام
                    </div>

                    <div className="text-center font-black text-emerald-800 text-sm px-2.5 py-1 bg-emerald-50 rounded-lg border border-emerald-200">
                      {entry.totalWeightKg.toFixed(2)} كجم
                    </div>

                    <div className="flex items-center gap-1 border-r pr-2 border-slate-200">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(entry)}
                        className="p-1.5 text-amber-700 hover:text-amber-900 hover:bg-amber-100 rounded-lg transition-colors flex items-center gap-1 font-bold text-xs cursor-pointer"
                        title="تعديل هذا الإدخال"
                      >
                        <Pencil className="w-4 h-4 text-amber-600" />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteSalesEntry(entry.id)}
                        className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1 font-bold text-xs cursor-pointer"
                        title="حذف السجل"
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};