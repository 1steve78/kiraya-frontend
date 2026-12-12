'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { catalogApi, Category } from '@/lib/api/catalog';

export default function ShopCategoriesPage() {
  const { user, isAuthLoaded, isAuthenticated } = useAuth();
  const shopId = isAuthLoaded && isAuthenticated ? user?.shopId : null;

  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadCategories = useCallback(async () => {
    if (!shopId) return;
    try {
      setLoading(true);
      const data = await catalogApi.getCategories(shopId);
      setCategories(data);
    } catch (err) {
      console.error('Failed to fetch categories', err);
      setFeedback({ type: 'error', message: 'Failed to load categories.' });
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
    loadCategories();
  }, [isAuthLoaded, shopId, loadCategories]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || !name.trim()) return;
    try {
      setSubmitting(true);
      setFeedback(null);
      if (editingId) {
        await catalogApi.updateCategory(editingId, {
          name: name.trim(),
          description: description.trim() || undefined,
        });
        setFeedback({ type: 'success', message: `Category #${editingId} updated.` });
      } else {
        await catalogApi.createCategory(shopId, {
          name: name.trim(),
          description: description.trim() || undefined,
        });
        setFeedback({ type: 'success', message: `Category "${name.trim()}" created.` });
      }
      resetForm();
      await loadCategories();
    } catch (err) {
      console.error('Failed to save category', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save category.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description ?? '');
  };

  const handleDelete = async (categoryId: number) => {
    if (!confirm('Delete this category? Products in this category may also be affected.')) return;
    try {
      setFeedback(null);
      await catalogApi.deleteCategory(categoryId);
      setFeedback({ type: 'success', message: `Category #${categoryId} deleted.` });
      await loadCategories();
    } catch (err) {
      console.error('Failed to delete category', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete category.',
      });
    }
  };

  if (!isAuthLoaded) {
    return (
      <div className="rounded-xl border bg-white p-6 text-sm text-slate-500">
        Loading categories...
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
        <h1 className="text-2xl font-bold text-slate-900">Categories</h1>
        <Link
          href="/shop/dashboard/products"
          className="text-sm font-medium text-emerald-700 hover:underline"
        >
          Manage Products →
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

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border bg-white p-5 shadow-sm flex flex-col gap-3 lg:flex-row lg:items-center"
      >
        <input
          type="text"
          placeholder="Category name (e.g., Dairy & Eggs)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-w-0 flex-1 rounded-md border px-3 py-2 text-sm text-slate-900"
          required
        />
        <input
          type="text"
          placeholder="Short description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="min-w-0 flex-1 rounded-md border px-3 py-2 text-sm text-slate-900"
        />
        <div className="flex shrink-0 gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Add Category'}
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

      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading categories...</p>
        ) : categories.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No categories yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">#{cat.id}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {cat.name}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {cat.description || '—'}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => handleEdit(cat)}
                      className="rounded border px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(cat.id)}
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
    </div>
  );
}
