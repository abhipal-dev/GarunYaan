'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, KeyRound, ShieldCheck, AlertTriangle } from 'lucide-react';
import LiveFleetMap from '@/components/LiveFleetMap';
import { BrandLogo } from '@/components/BrandLogo';
import { clearSession, getStoredToken, getStoredUser } from '@/lib/session';
import type { AuthUser, LicensedVehicle } from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function FleetPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [vehicles, setVehicles] = useState<LicensedVehicle[]>([]);
  const [licenseCap, setLicenseCap] = useState<{ usedVehicles: number; maxVehicles: number } | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [regNo, setRegNo] = useState('');
  const [label, setLabel] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadVehicles = useCallback(async () => {
    const token = getStoredToken();
    const storedUser = getStoredUser();
    setUser(storedUser);
    if (!token || !storedUser) return;

    try {
      const res = await fetch(`${API_BASE}/v1/vehicles`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setVehicles(json.vehicles || []);
        setLicenseCap(json.ownerLicense || null);
      }
    } catch {
      // Backend offline fallback preserves LiveFleetMap view
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setSubmitting(true);
    const token = getStoredToken();
    try {
      const payload: Record<string, string> = {
        registrationNumber: regNo,
        vehicleLabel: label,
        driverName,
      };
      if (driverPhone.trim()) payload.driverPhone = driverPhone.trim();

      const res = await fetch(`${API_BASE}/v1/vehicles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || 'Could not add vehicle');
        return;
      }

      setRegNo('');
      setLabel('');
      setDriverName('');
      setDriverPhone('');
      setShowAddForm(false);
      await loadVehicles();
    } catch {
      setErr('Cannot connect to backend API on port 4000.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveVehicle = async (vehicleId: string) => {
    setErr('');
    const token = getStoredToken();
    try {
      const res = await fetch(`${API_BASE}/v1/vehicles/${vehicleId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await loadVehicles();
      }
    } catch {
      setErr('Unable to remove vehicle.');
    }
  };

  const handleLogout = () => {
    clearSession();
    setUser(null);
    router.push('/login');
  };

  const atLicenseCap =
    licenseCap !== null && user?.role === 'fleet' && licenseCap.usedVehicles >= licenseCap.maxVehicles;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <BrandLogo dark />
          </Link>
          <span className="text-xs text-slate-400">
            {user
              ? `${user.fleetName} (@${user.username} · ${user.role})`
              : 'Live Fleet Demo'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-semibold">
          {user?.role === 'root' && (
            <Link
              href="/root"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1467e8] hover:bg-blue-600 text-white"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Root Console</span>
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1467e8] hover:bg-blue-600 text-white"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Portal</span>
            </Link>
          )}
          <Link href="/" className="text-slate-300 hover:text-white px-2">
            Home
          </Link>
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Sign out
            </button>
          ) : (
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-lg bg-[#FF7A00] hover:bg-[#EA580C] text-white"
            >
              Log in
            </Link>
          )}
        </div>
      </header>

      <main className="w-full max-w-[1600px] mx-auto p-4 sm:p-6 space-y-5">
        {/* Vehicle Licensing Bar when signed in */}
        {user && licenseCap && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Vehicle Licensing Quota
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      atLicenseCap
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {licenseCap.usedVehicles} / {licenseCap.maxVehicles} Vehicles Licensed
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {atLicenseCap
                    ? 'You have used all allotted vehicle licenses. Contact your Admin or Root to expand capacity.'
                    : 'Register vehicles inside your licensed quota and enter the 6-digit pairing code on the driver Android phone.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setErr('');
                  setShowAddForm((prev) => !prev);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddForm ? 'Close Form' : 'Add Licensed Vehicle'}</span>
              </button>
            </div>

            {err && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{err}</span>
              </div>
            )}

            {showAddForm && (
              <form
                onSubmit={handleAddVehicle}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-800"
              >
                <input
                  required
                  value={regNo}
                  onChange={(e) => setRegNo(e.target.value)}
                  placeholder="Plate (e.g. UP-80-GY-2211)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-[#FF7A00]"
                />
                <input
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Model (e.g. Tata Ace)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-[#FF7A00]"
                />
                <input
                  required
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="Driver Name"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-[#FF7A00]"
                />
                <input
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                  placeholder="Driver Mobile (optional)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-[#FF7A00]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                >
                  {submitting ? 'Adding...' : 'Activate License'}
                </button>
              </form>
            )}

            {vehicles.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                {vehicles.map((v) => (
                  <div
                    key={v.vehicleId}
                    className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{v.registrationNumber}</div>
                      <div className="text-slate-400">
                        {v.vehicleLabel} · {v.driverName}
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1 text-[#FF9E44] font-mono">
                        <KeyRound className="w-3 h-3" />
                        <span>Pair: {v.pairingCode}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      title="Release vehicle license"
                      onClick={() => handleRemoveVehicle(v.vehicleId)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <LiveFleetMap />
      </main>
    </div>
  );
}
