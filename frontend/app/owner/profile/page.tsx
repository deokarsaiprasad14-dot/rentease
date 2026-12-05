"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type UserProfile = {
  id?: string;
  user_id?: string;
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  is_active?: boolean;
  is_verified?: boolean;
  created_at?: string;
};

function formatDate(value?: string) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function getInitials(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "O";
  }

  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }

  return (
    parts[0].charAt(0) +
    parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="border-b border-slate-100 py-4 last:border-b-0">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
        {label}
      </p>

      <div className="mt-1.5 text-sm font-semibold text-slate-800">
        {value}
      </div>
    </div>
  );
}

function NavItem({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <span
        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
          active
            ? "bg-emerald-100 text-emerald-600"
            : "bg-slate-100 text-slate-500"
        }`}
      >
        {icon}
      </span>

      <span>{label}</span>
    </button>
  );
}

export default function OwnerProfilePage() {
  const router = useRouter();

  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile(
    showRefresh = false,
  ) {
    const token =
      localStorage.getItem("access_token");

    if (!token) {
      router.push("/");
      return;
    }

    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch(
        "http://127.0.0.1:8000/api/v1/auth/me",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const text = await response.text();

      let data: any = null;

      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      }

      if (!response.ok) {
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : "Unable to load your profile.",
        );
      }

      setProfile(
        data?.user ??
          data?.profile ??
          data,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your profile.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function logout() {
    localStorage.removeItem(
      "access_token",
    );

    localStorage.removeItem(
      "refresh_token",
    );

    router.push("/");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
          </div>

          <p className="mt-4 text-sm font-medium text-slate-600">
            Loading your profile...
          </p>
        </div>
      </main>
    );
  }

  const displayName =
    profile?.full_name ||
    profile?.name ||
    "Owner";

  const email =
    profile?.email ||
    "Not available";

  const phone =
    profile?.phone ||
    "Not available";

  const role =
    profile?.role ||
    "OWNER";

  const userId =
    profile?.id ||
    profile?.user_id ||
    "Not available";

  return (
    <main className="min-h-screen bg-[#f7faf9] text-slate-900">
      {/* =========================
          DESKTOP SIDEBAR
      ========================== */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="flex h-20 items-center border-b border-slate-100 px-6">
          <button
            type="button"
            onClick={() => router.push("/owner")}
            className="text-left"
          >
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white shadow-sm">
                R
              </div>

              <div>
                <p className="text-lg font-bold tracking-tight text-slate-900">
                  RentEase
                </p>

                <p className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
                  Owner Portal
                </p>
              </div>
            </div>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Management
          </p>

          <nav className="space-y-1">
            <NavItem
              label="Dashboard"
              icon="⌂"
              onClick={() =>
                router.push("/owner")
              }
            />

            <NavItem
              label="Properties"
              icon="⌂"
              onClick={() =>
                router.push(
                  "/owner/properties",
                )
              }
            />

            <NavItem
              label="Tenants"
              icon="♙"
              onClick={() =>
                router.push(
                  "/owner/tenants",
                )
              }
            />

            <NavItem
              label="Invoices"
              icon="▤"
              onClick={() =>
                router.push(
                  "/owner/invoices",
                )
              }
            />

            <NavItem
              label="Payments"
              icon="₹"
              onClick={() =>
                router.push(
                  "/owner/payments",
                )
              }
            />

            <NavItem
              label="Maintenance"
              icon="⌁"
              onClick={() =>
                router.push(
                  "/owner/maintenance",
                )
              }
            />

            <NavItem
              label="Notifications"
              icon="♧"
              onClick={() =>
                router.push(
                  "/owner/notifications",
                )
              }
            />

            <NavItem
              label="Reports"
              icon="▥"
              onClick={() =>
                router.push(
                  "/owner/reports",
                )
              }
            />
          </nav>

          <p className="mb-3 mt-8 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Account
          </p>

          <nav className="space-y-1">
            <NavItem
              label="Profile"
              icon="●"
              active
              onClick={() =>
                router.push(
                  "/owner/profile",
                )
              }
            />
          </nav>
        </div>

        <div className="border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100">
              ↪
            </span>

            Logout
          </button>
        </div>
      </aside>

      {/* =========================
          MOBILE TOP BAR
      ========================== */}
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="flex h-16 items-center justify-between px-4">
          <button
            type="button"
            onClick={() => router.push("/owner")}
            className="flex items-center gap-2"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white">
              R
            </div>

            <span className="font-bold text-slate-900">
              RentEase
            </span>
          </button>

          <button
            type="button"
            onClick={() => router.push("/owner")}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
          >
            Dashboard
          </button>
        </div>
      </div>

      {/* =========================
          MAIN CONTENT
      ========================== */}
      <div className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Header */}
          <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

                Account
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                My Profile
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                View your RentEase owner account
                information and account status.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                loadProfile(true)
              }
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-60 md:self-auto"
            >
              <span
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              >
                ↻
              </span>

              {refreshing
                ? "Refreshing..."
                : "Refresh"}
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              <p className="font-semibold">
                Unable to load profile
              </p>

              <p className="mt-1 text-red-600">
                {error}
              </p>

              <button
                type="button"
                onClick={() =>
                  loadProfile()
                }
                className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Profile hero */}
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-teal-50 px-6 py-8 sm:px-8 sm:py-10">
              <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-100/60 blur-3xl" />

              <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-emerald-600 text-3xl font-bold text-white shadow-lg shadow-emerald-200">
                  {getInitials(
                    displayName,
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-bold text-slate-950 sm:text-3xl">
                      {displayName}
                    </h2>

                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      Owner
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-slate-500">
                    {email}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {phone}
                  </p>
                </div>
              </div>
            </div>

            {/* Status row */}
            <div className="grid border-t border-slate-100 sm:grid-cols-3">
              <div className="border-b border-slate-100 px-6 py-5 sm:border-b-0 sm:border-r">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Account Status
                </p>

                <div className="mt-2 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />

                  <span className="text-sm font-bold text-emerald-700">
                    {profile?.is_active === false
                      ? "Inactive"
                      : "Active"}
                  </span>
                </div>
              </div>

              <div className="border-b border-slate-100 px-6 py-5 sm:border-b-0 sm:border-r">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Verification
                </p>

                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      profile?.is_verified
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                    }`}
                  />

                  <span
                    className={`text-sm font-bold ${
                      profile?.is_verified
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }`}
                  >
                    {profile?.is_verified
                      ? "Verified"
                      : "Not Verified"}
                  </span>
                </div>
              </div>

              <div className="px-6 py-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Role
                </p>

                <p className="mt-2 text-sm font-bold text-slate-800">
                  {role}
                </p>
              </div>
            </div>
          </section>

          {/* Information cards */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {/* Personal information */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  ●
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Personal Information
                  </h3>

                  <p className="text-xs text-slate-400">
                    Your registered account details
                  </p>
                </div>
              </div>

              <DetailItem
                label="Full Name"
                value={displayName}
              />

              <DetailItem
                label="Email Address"
                value={email}
              />

              <DetailItem
                label="Phone Number"
                value={phone}
              />

              <DetailItem
                label="Account Role"
                value={role}
              />
            </section>

            {/* Account information */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  ◈
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Account Information
                  </h3>

                  <p className="text-xs text-slate-400">
                    RentEase account details
                  </p>
                </div>
              </div>

              <DetailItem
                label="User ID"
                value={
                  <span className="break-all font-mono text-xs text-slate-600">
                    {userId}
                  </span>
                }
              />

              <DetailItem
                label="Account Created"
                value={formatDate(
                  profile?.created_at,
                )}
              />

              <DetailItem
                label="Account Status"
                value={
                  profile?.is_active === false
                    ? "Inactive"
                    : "Active"
                }
              />

              <DetailItem
                label="Verification Status"
                value={
                  profile?.is_verified
                    ? "Verified"
                    : "Not Verified"
                }
              />
            </section>
          </div>

          {/* Security */}
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  🔒
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Account Security
                  </h3>

                  <p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">
                    Your authentication is protected by
                    RentEase JWT-based access control.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100"
              >
                Logout
              </button>
            </div>
          </section>

          {/* Footer note */}
          <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
            <div className="flex gap-3">
              <span className="text-emerald-600">
                ✓
              </span>

              <p className="text-xs leading-5 text-emerald-700">
                Your profile information is private to
                your RentEase account. Sensitive
                authentication information is never
                displayed on this page.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}