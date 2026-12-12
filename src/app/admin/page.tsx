'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  adminApi,
  AdminMetrics,
  AdminShop,
  ShopStatus,
  UserStatus,
} from '@/lib/api/admin';

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [pendingShops, setPendingShops] = useState<AdminShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Quick moderation form state
  const [modShopId, setModShopId] = useState('');
  const [modShopStatus, setModShopStatus] = useState<ShopStatus>('SUSPENDED');
  const [targetUserId, setTargetUserId] = useState('');
  const [targetUserStatus, setTargetUserStatus] = useState<UserStatus>('ACTIVE');
  const [cancelOrderId, setCancelOrderId] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [metricsData, shopsData] = await Promise.all([
        adminApi.getMetrics(),
        adminApi.getPendingShops(),
      ]);
      setMetrics(metricsData);
      setPendingShops(shopsData);
    } catch (err) {
      console.error('Failed to load admin data', err);
      notify('Failed to load admin dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleShopDecision = async (
    shopId: number,
    status: 'APPROVED' | 'REJECTED'
  ) => {
    try {
      setActionLoadingId(shopId);
      await adminApi.updateShopStatus(shopId, status);
      notify(`Shop #${shopId} marked as ${status}.`);
      await loadData();
    } catch (err) {
      console.error(err);
      notify(`Failed to update shop #${shopId}.`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleShopStatusOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modShopId) return;
    try {
      await adminApi.updateShopStatus(Number(modShopId), modShopStatus);
      notify(`Shop #${modShopId} status updated to ${modShopStatus}.`);
      setModShopId('');
      await loadData();
    } catch (err) {
      console.error(err);
      notify('Failed to update shop status.');
    }
  };

  const handleUserStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId) return;
    try {
      await adminApi.updateUserStatus(Number(targetUserId), targetUserStatus);
      notify(`User #${targetUserId} marked as ${targetUserStatus}.`);
      setTargetUserId('');
    } catch (err) {
      console.error(err);
      notify('Failed to update user status.');
    }
  };

  const handleOrderCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelOrderId) return;
    try {
      await adminApi.cancelOrder(Number(cancelOrderId));
      notify(`Order #${cancelOrderId} cancelled.`);
      setCancelOrderId('');
      setCancelReason('');
      await loadData();
    } catch (err) {
      console.error(err);
      notify('Failed to cancel order.');
    }
  };

  return (
    <div className="space-y-8">
      {toast && (
        <div className="rounded-lg border border-slate-300 bg-slate-900 px-4 py-3 text-sm text-white shadow">
          {toast}
        </div>
      )}

      {/* Metrics Summary */}
      <section>
        <h1 className="text-2xl font-bold text-slate-900 mb-4">
          Platform Overview
        </h1>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <MetricCard label="Total Users" value={metrics?.totalUsers ?? '—'} />
          <MetricCard label="Total Shops" value={metrics?.totalShops ?? '—'} />
          <MetricCard
            label="Pending Approvals"
            value={metrics?.pendingShopApprovals ?? pendingShops.length}
            highlight
          />
          <MetricCard label="Active Orders" value={metrics?.activeOrders ?? '—'} />
          <MetricCard
            label="Available Partners"
            value={metrics?.availableDeliveryPartners ?? '—'}
          />
        </div>
      </section>

      {/* Pending Shop Approvals */}
      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Pending Shop Approvals
            </h2>
            <p className="text-sm text-slate-500">
              Shops stay hidden from customers until approved.
            </p>
          </div>
          <button
            onClick={loadData}
            className="rounded-md border px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 py-6">Loading pending shops...</p>
        ) : pendingShops.length === 0 ? (
          <p className="text-sm text-slate-500 py-6">
            No shops awaiting approval.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Shop Name</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Address</th>
                  <th className="px-4 py-3">Coordinates</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {pendingShops.map((shop) => (
                  <tr key={shop.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">#{shop.id}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {shop.name}
                      {shop.description && (
                        <p className="text-xs text-slate-500 font-normal">
                          {shop.description}
                        </p>
                      )}
                      {shop.phone && (
                        <p className="text-xs text-slate-500 font-normal">
                          {shop.phone}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {shop.ownerName || shop.ownerEmail ? (
                        <div>
                          <p className="font-medium text-slate-800">
                            {shop.ownerName ?? 'Owner'}
                          </p>
                          {shop.ownerEmail && (
                            <p className="text-xs text-slate-500">{shop.ownerEmail}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {shop.ownerId ? `User #${shop.ownerId}` : '—'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{shop.address}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {shop.latitude != null && shop.longitude != null
                        ? `${shop.latitude.toFixed(4)}, ${shop.longitude.toFixed(4)}`
                        : 'Missing'}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        disabled={actionLoadingId === shop.id}
                        onClick={() => handleShopDecision(shop.id, 'APPROVED')}
                        className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        disabled={actionLoadingId === shop.id}
                        onClick={() => handleShopDecision(shop.id, 'REJECTED')}
                        className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Moderation Tools: Shop Status, User Status & Order Cancellation */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleShopStatusOverride}
          className="rounded-xl border bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            Shop Status Override
          </h2>
          <div className="flex gap-3">
            <input
              type="number"
              placeholder="Shop ID"
              value={modShopId}
              onChange={(e) => setModShopId(e.target.value)}
              className="w-1/2 rounded-md border px-3 py-2 text-sm text-slate-900"
              required
            />
            <select
              value={modShopStatus}
              onChange={(e) => setModShopStatus(e.target.value as ShopStatus)}
              className="w-1/2 rounded-md border px-3 py-2 text-sm text-slate-900"
            >
              <option value="APPROVED">Approved</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="REJECTED">Rejected</option>
              <option value="PENDING_APPROVAL">Pending</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            Update Shop
          </button>
        </form>

        <form
          onSubmit={handleUserStatusSubmit}
          className="rounded-xl border bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            Update User Status
          </h2>
          <div className="flex gap-3">
            <input
              type="number"
              placeholder="User ID"
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              className="w-1/2 rounded-md border px-3 py-2 text-sm text-slate-900"
              required
            />
            <select
              value={targetUserStatus}
              onChange={(e) => setTargetUserStatus(e.target.value as UserStatus)}
              className="w-1/2 rounded-md border px-3 py-2 text-sm text-slate-900"
            >
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            Update User
          </button>
        </form>

        <form
          onSubmit={handleOrderCancelSubmit}
          className="rounded-xl border bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            Admin Order Cancellation
          </h2>
          <div className="flex gap-3">
            <input
              type="number"
              placeholder="Order ID"
              value={cancelOrderId}
              onChange={(e) => setCancelOrderId(e.target.value)}
              className="w-1/3 rounded-md border px-3 py-2 text-sm text-slate-900"
              required
            />
            <input
              type="text"
              placeholder="Reason (optional note)"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-2/3 rounded-md border px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 cursor-pointer"
          >
            Force Cancel Order
          </button>
        </form>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number | string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 shadow-sm ${
        highlight ? 'border-amber-300 bg-amber-50' : 'bg-white'
      }`}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
