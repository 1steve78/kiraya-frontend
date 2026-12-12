'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LocateFixed, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { catalogApi } from '@/lib/api/catalog';

export default function ShopSettingsPage() {
  const { user, isAuthLoaded, isAuthenticated } = useAuth();
  const shopId = isAuthLoaded && isAuthenticated ? user?.shopId : null;

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!isAuthLoaded) return;
    if (!shopId) {
      setLoading(false);
      return;
    }

    const loadShop = async () => {
      try {
        setLoading(true);
        setFeedback(null);
        const shop = await catalogApi.getShopById(shopId);
        setName(shop.name ?? '');
        setAddress(shop.address ?? '');
        setPhone(shop.phone ?? '');
        setLatitude(shop.latitude != null ? String(shop.latitude) : '');
        setLongitude(shop.longitude != null ? String(shop.longitude) : '');
      } catch (err) {
        console.error('Failed to load shop profile', err);
        setFeedback({
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Unable to load shop profile. Ensure your shop is approved.',
        });
      } finally {
        setLoading(false);
      }
    };

    loadShop();
  }, [isAuthLoaded, shopId]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setFeedback({ type: 'error', message: 'Geolocation is not supported by your browser.' });
      return;
    }
    setIsLocating(true);
    setFeedback(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(String(Number(pos.coords.latitude.toFixed(6))));
        setLongitude(String(Number(pos.coords.longitude.toFixed(6))));
        setIsLocating(false);
      },
      (geoErr) => {
        setFeedback({
          type: 'error',
          message: geoErr.message || 'Unable to retrieve your current location.',
        });
        setIsLocating(false);
      },
      { timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId) return;

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (latitude === '' || longitude === '' || Number.isNaN(lat) || Number.isNaN(lng)) {
      setFeedback({ type: 'error', message: 'Valid latitude and longitude are required.' });
      return;
    }

    try {
      setSaving(true);
      setFeedback(null);
      const updated = await catalogApi.updateShop(shopId, {
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        latitude: lat,
        longitude: lng,
      });
      setName(updated.name ?? name);
      setAddress(updated.address ?? address);
      setPhone(updated.phone ?? phone);
      if (updated.latitude != null) setLatitude(String(updated.latitude));
      if (updated.longitude != null) setLongitude(String(updated.longitude));
      setFeedback({ type: 'success', message: 'Shop settings updated successfully.' });
    } catch (err) {
      console.error('Failed to update shop settings', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update shop settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!isAuthLoaded) {
    return (
      <div className="rounded-xl border bg-white p-6 text-sm text-slate-500">
        Loading shop settings...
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
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Shop Settings</h1>
        <p className="text-sm text-slate-500">
          Update your store details, contact number, and dispatch coordinates.
        </p>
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

      {loading ? (
        <div className="rounded-xl border bg-white p-6 text-sm text-slate-500">
          Loading shop details...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-xl border bg-white p-6 shadow-sm space-y-5">
          <div>
            <label htmlFor="shop-name" className="block text-sm font-medium text-slate-700 mb-1">
              Shop Name
            </label>
            <input
              id="shop-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm text-slate-900"
              required
            />
          </div>

          <div>
            <label htmlFor="shop-address" className="block text-sm font-medium text-slate-700 mb-1">
              Address
            </label>
            <textarea
              id="shop-address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm text-slate-900"
              required
            />
          </div>

          <div>
            <label htmlFor="shop-phone" className="block text-sm font-medium text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="shop-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm text-slate-900"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Coordinates
              </label>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 px-2.5 py-1 rounded-md cursor-pointer"
              >
                {isLocating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5" />
                )}
                <span>Use Current Location</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="shop-lat" className="block text-xs text-slate-500 mb-1">
                  Latitude
                </label>
                <input
                  id="shop-lat"
                  type="number"
                  step="any"
                  min={-90}
                  max={90}
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full rounded-md border px-3 py-2 text-sm text-slate-900"
                  required
                />
              </div>
              <div>
                <label htmlFor="shop-lng" className="block text-xs text-slate-500 mb-1">
                  Longitude
                </label>
                <input
                  id="shop-lng"
                  type="number"
                  step="any"
                  min={-180}
                  max={180}
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full rounded-md border px-3 py-2 text-sm text-slate-900"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}
    </div>
  );
}
