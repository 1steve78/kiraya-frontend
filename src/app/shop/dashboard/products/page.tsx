'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import {
  catalogApi,
  Category,
  Product,
} from '@/lib/api/catalog';

export default function ShopProductsPage() {
  const { user, isAuthLoaded, isAuthenticated } = useAuth();
  const shopId = isAuthLoaded && isAuthenticated ? user?.shopId : null;

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create / Edit Form State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  const loadData = useCallback(async () => {
    if (!shopId) return;
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        catalogApi.getShopProducts(shopId, {
          search: search.trim() || undefined,
          categoryId: selectedCategory ? Number(selectedCategory) : undefined,
          page,
          size: 10,
        }),
        catalogApi.getCategories(shopId),
      ]);
      setProducts(prodRes.content ?? []);
      setTotalPages(prodRes.totalPages ?? 0);
      setCategories(catRes);
      if (catRes.length > 0 && !categoryId && !editingId) {
        setCategoryId(String(catRes[0].id));
      }
    } catch (err) {
      console.error('Failed to load products', err);
      setFeedback({ type: 'error', message: 'Failed to load products.' });
    } finally {
      setLoading(false);
    }
  }, [shopId, search, selectedCategory, page, categoryId, editingId]);

  useEffect(() => {
    if (!isAuthLoaded) return;
    if (!shopId) {
      setLoading(false);
      return;
    }
    loadData();
  }, [isAuthLoaded, shopId, loadData]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setStockQuantity('');
    setCategoryId(categories[0] ? String(categories[0].id) : '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || !name.trim()) return;
    if (!categoryId) {
      setFeedback({ type: 'error', message: 'Please select a category first.' });
      return;
    }
    try {
      setSaving(true);
      setFeedback(null);
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        price: Number(price),
        stockQuantity: Number(stockQuantity),
        categoryId: Number(categoryId),
      };
      if (editingId) {
        await catalogApi.updateProduct(editingId, payload);
        setFeedback({ type: 'success', message: `Product "${payload.name}" updated.` });
      } else {
        await catalogApi.createProduct(shopId, payload);
        setFeedback({ type: 'success', message: `Product "${payload.name}" created.` });
      }
      resetForm();
      await loadData();
    } catch (err) {
      console.error('Failed to save product', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save product.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description ?? '');
    setPrice(String(p.price));
    setStockQuantity(String(p.stockQuantity));
    setCategoryId(p.categoryId ? String(p.categoryId) : '');
  };

  const handleDelete = async (productId: number) => {
    if (!confirm('Delete this product?')) return;
    try {
      setFeedback(null);
      await catalogApi.deleteProduct(productId);
      setFeedback({ type: 'success', message: `Product #${productId} deleted.` });
      await loadData();
    } catch (err) {
      console.error('Failed to delete product', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete product.',
      });
    }
  };

  if (!isAuthLoaded) {
    return (
      <div className="rounded-xl border bg-white p-6 text-sm text-slate-500">
        Loading products...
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Products</h1>
        <Link
          href="/shop/dashboard/categories"
          className="text-sm font-medium text-emerald-700 hover:underline"
        >
          Manage Categories →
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

      {!loading && categories.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Create at least one category before adding products.{' '}
          <Link href="/shop/dashboard/categories" className="font-semibold underline">
            Go to Categories
          </Link>
        </div>
      )}

      {/* Create / Edit Product Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border bg-white p-5 shadow-sm space-y-4"
      >
        <h2 className="text-sm font-semibold text-slate-900">
          {editingId ? `Edit Product #${editingId}` : 'Add New Product'}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            placeholder="Product name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-md border px-3 py-2 text-sm text-slate-900"
            required
          />
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder="Price (₹)"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="rounded-md border px-3 py-2 text-sm text-slate-900"
            required
          />
          <input
            type="number"
            min="0"
            placeholder="Initial stock"
            value={stockQuantity}
            onChange={(e) => setStockQuantity(e.target.value)}
            className="rounded-md border px-3 py-2 text-sm text-slate-900"
            required
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-md border px-3 py-2 text-sm text-slate-900"
            required
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-md border px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving || categories.length === 0}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => {
            setPage(0);
            setSearch(e.target.value);
          }}
          className="flex-1 rounded-md border bg-white px-3 py-2 text-sm text-slate-900"
        />
        <select
          value={selectedCategory}
          onChange={(e) => {
            setPage(0);
            setSelectedCategory(e.target.value);
          }}
          className="rounded-md border bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Product Table */}
      <div className="rounded-xl border bg-white shadow-sm overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading products...</p>
        ) : products.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No products found.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <div>{p.name}</div>
                    {p.description && (
                      <div className="text-xs font-normal text-slate-500">
                        {p.description}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {p.categoryName || (p.categoryId ? categoryMap.get(p.categoryId) : undefined) || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono">₹{Number(p.price).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        p.stockQuantity <= 10
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {p.stockQuantity} in stock
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => handleEdit(p)}
                      className="rounded border px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="rounded border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="rounded border bg-white px-3 py-1 text-sm disabled:opacity-50 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-sm text-slate-600">
            Page {page + 1} of {totalPages}
          </span>
          <button
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded border bg-white px-3 py-1 text-sm disabled:opacity-50 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
