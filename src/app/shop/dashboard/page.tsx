'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { catalogApi, Product } from '@/lib/api/catalog';
import { shopApi } from '@/lib/api/shop';

const ACTIVE_ORDER_STATUSES = new Set([
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OFFERED',
  'ASSIGNED',
  'ACCEPTED',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
]);

export default function ShopDashboardOverview() {
  const { user, isAuthLoaded, isAuthenticated } = useAuth();
  const shopId = isAuthLoaded && isAuthenticated ? user?.shopId : null;

  const [stats, setStats] = useState({
    activeOrders: 0,
    todayRevenue: 0,
    totalProducts: 0,
    lowStockCount: 0,
  });
  const [lowStockItems, setLowStockItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthLoaded) return;
    if (!shopId) {
      setLoading(false);
      return;
    }

    const loadOverview = async () => {
      try {
        setLoading(true);
        setError(null);
        const [productsPage, lowStock, orders] = await Promise.all([
          catalogApi.getShopProducts(shopId, { page: 0, size: 1 }),
          catalogApi.getLowStockProducts(shopId, 11),
          shopApi.getShopOrders(shopId),
        ]);

        const orderList = Array.isArray(orders) ? orders : [];

        const activeOrders = orderList.filter((o) =>
          ACTIVE_ORDER_STATUSES.has(o.status)
        ).length;

        const revenue = orderList
          .filter((o) => o.status !== 'CANCELLED')
          .reduce((sum, o) => sum + Number(o.totalAmount ?? 0), 0);

        setStats({
          activeOrders,
          todayRevenue: revenue,
          totalProducts: productsPage.totalElements ?? 0,
          lowStockCount: lowStock.length,
        });
        setLowStockItems(lowStock.slice(0, 5));
      } catch (err) {
        console.error('Failed to load shop overview', err);
        setError('Unable to load live shop metrics right now.');
      } finally {
        setLoading(false);
      }
    };

    loadOverview();
  }, [isAuthLoaded, shopId]);

  if (!isAuthLoaded) {
    return (
      <div className="rounded-xl border bg-white p-6 text-sm text-slate-500">
        Loading shop overview...
      </div>
    );
  }

  if (!shopId) {
    return (
      <div className="rounded-xl border bg-white p-6">
        <p className="text-sm text-slate-600">
          No shop linked to your account yet.{' '}
          <Link href="/shop/create" className="font-medium text-emerald-600 underline">
            Create your shop
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Shop Overview</h1>
        <div className="flex gap-2">
          <Link
            href="/shop/dashboard/products"
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + Add Product
          </Link>
          <Link
            href="/shop/dashboard/orders"
            className="rounded-md border bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Live Order Board
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active Orders" value={loading ? '...' : stats.activeOrders} />
        <StatCard
          label="Gross Order Value"
          value={loading ? '...' : `₹${stats.todayRevenue.toFixed(2)}`}
        />
        <StatCard label="Total Products" value={loading ? '...' : stats.totalProducts} />
        <StatCard
          label="Low Stock Alerts"
          value={loading ? '...' : stats.lowStockCount}
          warning={stats.lowStockCount > 0}
        />
      </div>

      {lowStockItems.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-amber-900">
              Low Stock Items (10 or fewer left)
            </h2>
            <Link
              href="/shop/dashboard/inventory"
              className="text-xs font-medium text-amber-900 underline"
            >
              Manage Inventory
            </Link>
          </div>
          <ul className="divide-y divide-amber-200 text-sm">
            {lowStockItems.map((item) => (
              <li key={item.id} className="flex justify-between py-2">
                <span className="font-medium text-slate-800">{item.name}</span>
                <span className="font-mono text-amber-800">
                  {item.stockQuantity} left
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  warning = false,
}: {
  label: string;
  value: string | number;
  warning?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-5 shadow-sm ${
        warning ? 'border-amber-300 bg-amber-50' : 'bg-white'
      }`}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
