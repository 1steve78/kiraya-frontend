'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, AlertTriangle, ArrowUpDown, Store, Check } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { catalogApi, Category, Product } from '@/lib/api/catalog';

export default function InventoryPage() {
  const { user, isAuthLoaded, isAuthenticated } = useAuth();
  const shopId = isAuthLoaded && isAuthenticated ? user?.shopId : null;

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [draftStock, setDraftStock] = useState<Record<number, string>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  const loadInventory = useCallback(async () => {
    if (!shopId) return;
    try {
      setLoading(true);
      const [prodPage, catList] = await Promise.all([
        catalogApi.getShopProducts(shopId, { page: 0, size: 100 }),
        catalogApi.getCategories(shopId),
      ]);
      const items = prodPage.content ?? [];
      setProducts(items);
      setCategories(catList);
      const initialDrafts: Record<number, string> = {};
      for (const item of items) {
        initialDrafts[item.id] = String(item.stockQuantity);
      }
      setDraftStock(initialDrafts);
    } catch (err) {
      console.error('Failed to load inventory', err);
      setFeedback({ type: 'error', message: 'Failed to load inventory.' });
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    if (!isAuthLoaded) return;
    if (!shopId) {
      setLoading(false);
      return;
    }
    loadInventory();
  }, [isAuthLoaded, shopId, loadInventory]);

  const handleSaveStock = async (product: Product) => {
    const raw = draftStock[product.id];
    const newQty = Number(raw);
    if (raw === '' || Number.isNaN(newQty) || newQty < 0 || !Number.isInteger(newQty)) {
      setFeedback({ type: 'error', message: 'Stock quantity must be a whole number >= 0.' });
      return;
    }
    if (!product.categoryId) {
      setFeedback({ type: 'error', message: `Product "${product.name}" is missing a category.` });
      return;
    }

    try {
      setSavingId(product.id);
      setFeedback(null);
      const updated = await catalogApi.updateProduct(product.id, {
        name: product.name,
        description: product.description ?? '',
        price: product.price,
        stockQuantity: newQty,
        categoryId: product.categoryId,
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? updated : p))
      );
      setDraftStock((prev) => ({
        ...prev,
        [product.id]: String(updated.stockQuantity),
      }));
      setFeedback({
        type: 'success',
        message: `Updated "${product.name}" stock to ${updated.stockQuantity}.`,
      });
    } catch (err) {
      console.error('Failed to update stock', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update stock.',
      });
    } finally {
      setSavingId(null);
    }
  };

  const inStockCount = products.filter((p) => p.stockQuantity > 10).length;
  const lowStockCount = products.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= 10).length;
  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  if (!isAuthLoaded) {
    return (
      <div className="rounded-xl border bg-white p-6 text-sm text-slate-500">
        Loading inventory...
      </div>
    );
  }

  if (!shopId) {
    return (
      <div className="rounded-xl border bg-white p-6 text-sm text-slate-600">
        No shop linked to your account yet.{' '}
        <Link href="/shop/create" className="font-medium text-emerald-600 underline">
          Create your shop
        </Link>
        .
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Inventory Management</h2>
          <p className="text-sm text-slate-500">Track stock levels and manage low inventory alerts.</p>
        </div>
        <Link
          href="/shop/dashboard/products"
          className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Manage Products
        </Link>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">In Stock (&gt;10)</p>
            <h4 className="text-lg font-bold text-slate-900">
              {loading ? '...' : `${inStockCount} Items`}
            </h4>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Low Stock (1-10)</p>
            <h4 className="text-lg font-bold text-slate-900">
              {loading ? '...' : `${lowStockCount} Items`}
            </h4>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
            <ArrowUpDown className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Out of Stock</p>
            <h4 className="text-lg font-bold text-slate-900">
              {loading ? '...' : `${outOfStockCount} Items`}
            </h4>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200/80">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search inventory..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#006e2f]/20 focus:border-[#006e2f] transition-all"
            />
          </div>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading inventory...</p>
        ) : filteredProducts.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-slate-100">
              <Store className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">No inventory data</h3>
            <p className="text-slate-500 text-sm mb-4">
              {products.length === 0
                ? 'Add products to your catalog to start tracking inventory.'
                : 'No products match your search.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-3">Product</th>
                  <th className="hidden xl:table-cell px-3 py-3">Category</th>
                  <th className="px-3 py-3">Price</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Stock</th>
                  <th className="px-3 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredProducts.map((product) => {
                  const isLow = product.stockQuantity <= 10;
                  const isOut = product.stockQuantity === 0;
                  const rowHighlight = isOut
                    ? 'bg-rose-50/70'
                    : isLow
                      ? 'bg-amber-50/70'
                      : 'hover:bg-slate-50';
                  const categoryLabel = product.categoryId
                    ? categoryMap.get(product.categoryId) || '—'
                    : '—';

                  return (
                    <tr key={product.id} className={rowHighlight}>
                      <td className="px-3 py-3 font-medium text-slate-900">
                        <div>{product.name}</div>
                        <div className="xl:hidden text-xs font-normal text-slate-500">
                          {categoryLabel}
                        </div>
                      </td>
                      <td className="hidden xl:table-cell px-3 py-3 text-slate-500">
                        {categoryLabel}
                      </td>
                      <td className="px-3 py-3 font-mono whitespace-nowrap">
                        ₹{Number(product.price).toFixed(2)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            isOut
                              ? 'bg-rose-100 text-rose-800'
                              : isLow
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Stock for ${product.name}`}
                          value={draftStock[product.id] ?? String(product.stockQuantity)}
                          onChange={(e) =>
                            setDraftStock((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          className="w-16 rounded-md border bg-white px-2 py-1.5 text-sm font-mono text-slate-900"
                        />
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleSaveStock(product)}
                          disabled={savingId === product.id}
                          className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {savingId === product.id ? 'Saving...' : 'Save Stock'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
