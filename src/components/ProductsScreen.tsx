import React, { useState, useMemo } from 'react';
import { useSales } from '../context/SalesContext';
import { ProductItem } from '../types';
import { Package, Upload, Search, Edit3, Check, X, Shield } from 'lucide-react';

export const ProductsScreen: React.FC = () => {
  const { currentUser, productsList, importProductsFromExcel, updateProduct, isDarkMode, setUserMessage } = useSales();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('الكل');

  // Inline editing state for Admin
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [editProductCode, setEditProductCode] = useState('');
  const [editProductName, setEditProductName] = useState('');
  const [editCartonQuantity, setEditCartonQuantity] = useState<string | number>('');
  const [editPieceWeightKg, setEditPieceWeightKg] = useState<string | number>('');

  const isAdmin = currentUser?.isAdmin || currentUser?.name === 'الأدمن';

  const categoriesList = useMemo(() => {
    const cats = new Set<string>();
    productsList.forEach(p => {
      if (p.categoryName) cats.add(p.categoryName);
    });
    return ['الكل', ...Array.from(cats)];
  }, [productsList]);

  const filteredProducts = useMemo(() => {
    return productsList.filter(p => {
      const matchSearch = 
        p.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.productCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.categoryName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchCat = selectedCategoryFilter === 'الكل' || p.categoryName === selectedCategoryFilter;
      return matchSearch && matchCat;
    });
  }, [productsList, searchTerm, selectedCategoryFilter]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    importProductsFromExcel(file);
    e.target.value = '';
  };

  const startEditing = (p: ProductItem) => {
    if (!isAdmin) return;
    setEditingId(p.id);
    setEditCategoryName(p.categoryName);
    setEditProductCode(p.productCode);
    setEditProductName(p.productName);
    setEditCartonQuantity(p.cartonQuantity);
    setEditPieceWeightKg(p.pieceWeightKg);
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const saveEditing = (id: string) => {
    updateProduct(id, {
      categoryName: editCategoryName.trim() || 'عام',
      productCode: editProductCode.trim() || 'PRD-000',
      productName: editProductName.trim() || 'منتج جديد',
      cartonQuantity: Number(editCartonQuantity) || 12,
      pieceWeightKg: Number(editPieceWeightKg) || 0.2,
    });
    setEditingId(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 space-y-6 animate-in fade-in duration-300">
      {/* Header & Description */}
      <div className={`p-5 rounded-2xl border shadow-lg flex flex-col md:flex-row items-center justify-between gap-4 ${
        isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-emerald-200 text-slate-900'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-600/20 flex items-center justify-center border border-emerald-500/30">
            <Package className="w-7 h-7 text-emerald-500 dark:text-emerald-400" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight">قائمة المنتجات والأصناف</h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              استعراض تفاصيل المنتجات، كود المنتج، عدد الكارتون، ووزن القطعة الواحدة. {isAdmin && '(يمكن للأدمن التعديل المباشر للأصناف)'}
            </p>
          </div>
        </div>

        {/* Admin Excel Upload Button (Visible ONLY to Admin) */}
        {isAdmin && (
          <div className="flex items-center gap-2">
            <label className="cursor-pointer px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 shadow-lg transition-all active:scale-95">
              <Upload className="w-4 h-4" />
              <span>رفع ملف إكسل للمنتجات</span>
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        )}
      </div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث باسم المنتج أو الكود..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pr-10 pl-4 py-2.5 rounded-xl border text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
            }`}
          />
        </div>

        {categoriesList.length > 2 && (
          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <span className="text-xs font-bold shrink-0">الصنف:</span>
            {categoriesList.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                  selectedCategoryFilter === cat
                    ? 'bg-emerald-600 text-white shadow-md'
                    : isDarkMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Products Table */}
      <div className={`rounded-2xl border shadow-xl overflow-hidden ${
        isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className={`border-b text-xs sm:text-sm font-black ${
                isDarkMode ? 'bg-slate-800/80 border-slate-700 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}>
                <th className="py-3.5 px-4">#</th>
                <th className="py-3.5 px-4 text-center">صنف المنتج</th>
                <th className="py-3.5 px-4 text-center">كود المنتج</th>
                <th className="py-3.5 px-4">اسم المنتج</th>
                <th className="py-3.5 px-4 text-center">عدد في الكارتون</th>
                <th className="py-3.5 px-4 text-center">وزن القطعة الواحدة</th>
                {isAdmin && <th className="py-3.5 px-4 text-center">إجراءات</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm font-medium">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Package className="w-10 h-10 text-slate-500 opacity-40" />
                      <p className="font-bold text-sm">لا توجد منتجات مسجلة حالياً.</p>
                      {isAdmin && (
                        <p className="text-xs text-slate-500">
                          قم برفع ملف إكسل أو تعديل المنتجات يدوياً.
                        </p>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod, idx) => {
                  const isEditing = editingId === prod.id;
                  return (
                    <tr
                      key={prod.id || idx}
                      className={`transition-colors ${
                        isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-slate-400">{idx + 1}</td>
                      
                      {/* Category Name */}
                      <td className="py-3 px-4 text-center">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editCategoryName}
                            onChange={(e) => setEditCategoryName(e.target.value)}
                            className="w-28 px-2 py-1 text-xs rounded border border-emerald-500 bg-slate-800 text-white font-bold text-center"
                          />
                        ) : (
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isDarkMode ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60' : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          }`}>
                            {prod.categoryName}
                          </span>
                        )}
                      </td>

                      {/* Product Code */}
                      <td className="py-3 px-4 text-center font-mono text-xs font-bold text-cyan-600 dark:text-cyan-400">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editProductCode}
                            onChange={(e) => setEditProductCode(e.target.value)}
                            className="w-24 px-2 py-1 text-xs rounded border border-emerald-500 bg-slate-800 text-white font-mono text-center"
                          />
                        ) : (
                          prod.productCode
                        )}
                      </td>

                      {/* Product Name */}
                      <td className="py-3 px-4 font-bold">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editProductName}
                            onChange={(e) => setEditProductName(e.target.value)}
                            className="w-full min-w-[140px] px-2 py-1 text-xs rounded border border-emerald-500 bg-slate-800 text-white font-bold"
                          />
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            {prod.productName}
                          </div>
                        )}
                      </td>

                      {/* Carton Quantity */}
                      <td className="py-3 px-4 text-center font-extrabold text-amber-500 dark:text-amber-400">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editCartonQuantity}
                            onChange={(e) => setEditCartonQuantity(e.target.value)}
                            className="w-20 px-2 py-1 text-xs rounded border border-emerald-500 bg-slate-800 text-white font-extrabold text-center"
                          />
                        ) : (
                          prod.cartonQuantity
                        )}
                      </td>

                      {/* Piece Weight */}
                      <td className="py-3 px-4 text-center font-extrabold text-emerald-600 dark:text-emerald-400">
                        {isEditing ? (
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              step="0.01"
                              value={editPieceWeightKg}
                              onChange={(e) => setEditPieceWeightKg(e.target.value)}
                              className="w-20 px-2 py-1 text-xs rounded border border-emerald-500 bg-slate-800 text-white font-extrabold text-center"
                            />
                            <span className="text-xs">كجم</span>
                          </div>
                        ) : (
                          `${prod.pieceWeightKg} كجم`
                        )}
                      </td>

                      {/* Actions for Admin */}
                      {isAdmin && (
                        <td className="py-3 px-4 text-center">
                          {isEditing ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => saveEditing(prod.id)}
                                title="حفظ"
                                className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow transition-all"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={cancelEditing}
                                title="إلغاء"
                                className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg shadow transition-all"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => startEditing(prod)}
                              title="تعديل تفاصيل المنتج"
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 mx-auto transition-all ${
                                isDarkMode
                                  ? 'bg-slate-800 hover:bg-emerald-950 text-emerald-400 border border-slate-700'
                                  : 'bg-slate-100 hover:bg-emerald-50 text-emerald-700 border border-slate-300'
                              }`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>تعديل</span>
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer Summary */}
        <div className={`p-4 border-t flex items-center justify-between text-xs font-bold ${
          isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
        }`}>
          <span>إجمالي المنتجات المعروضة: <strong className="text-emerald-500">{filteredProducts.length}</strong> منتج</span>
          {isAdmin && (
            <span className="text-amber-500 dark:text-amber-400">✨ يمكنك تعديل أي منتج بالضغط على زر "تعديل" بجانب الصف</span>
          )}
        </div>
      </div>
    </div>
  );
};
