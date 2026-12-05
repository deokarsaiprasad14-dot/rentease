"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { getOwnerTenants } from "@/lib/api";

type Tenant = {
  tenant_id: string;
  tenant_name: string;
  email: string;
  phone: string;

  date_of_birth?: string | null;
  permanent_address?: string | null;

  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;

  masked_aadhaar?: string | null;
  masked_pan?: string | null;

  kyc_status?: string | null;

  property_id: string;
  property_name: string;

  unit_id: string;
  unit_number: string;
  unit_type: string;

  monthly_rent: number;
  security_deposit: number;

  start_date: string;
  end_date: string;

  agreement_id: string;
  agreement_status: string;

  tenant_is_active: boolean;
};

type FilterType =
  | "ALL"
  | "ACTIVE"
  | "KYC_PENDING"
  | "KYC_VERIFIED";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(
  value: string | null | undefined,
) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitial(name: string) {
  return (
    name?.trim()?.charAt(0)?.toUpperCase() ||
    "T"
  );
}

function getKycStatus(
  tenant: Tenant,
) {
  return (
    tenant.kyc_status ||
    "NOT_SUBMITTED"
  ).toUpperCase();
}

function getKycClasses(status: string) {
  if (
    status === "VERIFIED" ||
    status === "APPROVED"
  ) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (
    status === "PENDING" ||
    status === "SUBMITTED"
  ) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (
    status === "REJECTED" ||
    status === "FAILED"
  ) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-slate-200 bg-slate-50 text-slate-600";
}

function getKycDot(status: string) {
  if (
    status === "VERIFIED" ||
    status === "APPROVED"
  ) {
    return "bg-emerald-500";
  }

  if (
    status === "PENDING" ||
    status === "SUBMITTED"
  ) {
    return "bg-amber-500";
  }

  if (
    status === "REJECTED" ||
    status === "FAILED"
  ) {
    return "bg-red-500";
  }

  return "bg-slate-400";
}

function KycBadge({
  status,
}: {
  status: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${getKycClasses(
        status,
      )}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${getKycDot(
          status,
        )}`}
      />

      {status.replaceAll("_", " ")}
    </span>
  );
}

function ActiveBadge({
  active,
}: {
  active: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
        active
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-50 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active
            ? "bg-emerald-500"
            : "bg-slate-400"
        }`}
      />

      {active ? "ACTIVE" : "INACTIVE"}
    </span>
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

function StatCard({
  label,
  value,
  description,
  icon,
  accent = "emerald",
}: {
  label: string;
  value: string | number;
  description: string;
  icon: React.ReactNode;
  accent?:
    | "emerald"
    | "amber"
    | "sky"
    | "slate";
}) {
  const styles = {
    emerald: {
      icon: "bg-emerald-50 text-emerald-600",
      value: "text-emerald-700",
    },
    amber: {
      icon: "bg-amber-50 text-amber-600",
      value: "text-amber-700",
    },
    sky: {
      icon: "bg-sky-50 text-sky-600",
      value: "text-sky-700",
    },
    slate: {
      icon: "bg-slate-100 text-slate-600",
      value: "text-slate-900",
    },
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </p>

          <p
            className={`mt-2 text-2xl font-bold ${styles[accent].value}`}
          >
            {value}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles[accent].icon}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="text-xs font-medium text-slate-400">
        {label}
      </span>

      <span className="text-sm font-semibold text-slate-700 sm:text-right">
        {value}
      </span>
    </div>
  );
}

export default function OwnerTenantsPage() {
  const router = useRouter();

  const [tenants, setTenants] = useState<
    Tenant[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [filter, setFilter] =
    useState<FilterType>("ALL");

  const [selectedTenant, setSelectedTenant] =
    useState<Tenant | null>(null);

  useEffect(() => {
    loadTenants();
  }, []);

  async function loadTenants(
    showRefreshState = false,
  ) {
    const token =
      localStorage.getItem("access_token");

    if (!token) {
      router.push("/");
      return;
    }

    try {
      if (showRefreshState) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      setSuccess("");

      const data = await getOwnerTenants();

      if (Array.isArray(data)) {
        setTenants(data);
      } else if (
        Array.isArray(data?.tenants)
      ) {
        setTenants(data.tenants);
      } else {
        setTenants([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load tenants.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const statistics = useMemo(() => {
    const active = tenants.filter(
      (tenant) => tenant.tenant_is_active,
    ).length;

    const kycPending = tenants.filter(
      (tenant) => {
        const status =
          getKycStatus(tenant);

        return (
          status === "PENDING" ||
          status === "SUBMITTED"
        );
      },
    ).length;

    const kycVerified = tenants.filter(
      (tenant) => {
        const status =
          getKycStatus(tenant);

        return (
          status === "VERIFIED" ||
          status === "APPROVED"
        );
      },
    ).length;

    const monthlyRent = tenants.reduce(
      (total, tenant) =>
        total +
        Number(tenant.monthly_rent || 0),
      0,
    );

    return {
      total: tenants.length,
      active,
      kycPending,
      kycVerified,
      monthlyRent,
    };
  }, [tenants]);

  const filteredTenants = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    return tenants.filter((tenant) => {
      const kycStatus =
        getKycStatus(tenant);

      if (
        filter === "ACTIVE" &&
        !tenant.tenant_is_active
      ) {
        return false;
      }

      if (
        filter === "KYC_PENDING" &&
        !(
          kycStatus === "PENDING" ||
          kycStatus === "SUBMITTED"
        )
      ) {
        return false;
      }

      if (
        filter === "KYC_VERIFIED" &&
        !(
          kycStatus === "VERIFIED" ||
          kycStatus === "APPROVED"
        )
      ) {
        return false;
      }

      if (!query) {
        return true;
      }

      return [
        tenant.tenant_name,
        tenant.email,
        tenant.phone,
        tenant.property_name,
        tenant.unit_number,
        tenant.unit_type,
        tenant.tenant_id,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value)
            .toLowerCase()
            .includes(query),
        );
    });
  }, [tenants, search, filter]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
          </div>

          <p className="mt-4 text-sm font-medium text-slate-600">
            Loading your tenants...
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Please wait a moment
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7faf9] text-slate-900">
      {/* =========================
          SIDEBAR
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
              active
              onClick={() =>
                router.push("/owner/tenants")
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
              onClick={() =>
                router.push("/owner/profile")
              }
            />
          </nav>
        </div>

        <div className="border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem(
                "access_token",
              );
              localStorage.removeItem(
                "refresh_token",
              );

              router.push("/");
            }}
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
          MAIN
      ========================== */}
      <div className="lg:pl-64">
        <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Header */}
          <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

                Tenant Management
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Tenants
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                View and manage tenants currently
                associated with your rental
                properties.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                loadTenants(true)
              }
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 md:self-auto"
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

          {/* Alerts */}
          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
              <span className="font-bold">!</span>

              <div className="flex-1">
                <p className="font-semibold">
                  Something went wrong
                </p>

                <p className="mt-0.5 text-red-600">
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setError("")}
                className="text-red-400 hover:text-red-700"
              >
                ×
              </button>
            </div>
          )}

          {success && (
            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 font-bold">
                ✓
              </span>

              <span className="font-medium">
                {success}
              </span>

              <button
                type="button"
                onClick={() => setSuccess("")}
                className="ml-auto text-emerald-400 hover:text-emerald-700"
              >
                ×
              </button>
            </div>
          )}

          {/* Statistics */}
          <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Tenants"
              value={statistics.total}
              description="Current rental agreements"
              accent="slate"
              icon={
                <span className="text-xl">
                  ♙
                </span>
              }
            />

            <StatCard
              label="Active Tenants"
              value={statistics.active}
              description="Currently renting"
              accent="emerald"
              icon={
                <span className="text-xl">
                  ✓
                </span>
              }
            />

            <StatCard
              label="KYC Pending"
              value={statistics.kycPending}
              description="Requires verification"
              accent="amber"
              icon={
                <span className="text-xl">
                  !
                </span>
              }
            />

            <StatCard
              label="Monthly Rent"
              value={formatCurrency(
                statistics.monthlyRent,
              )}
              description="Across active rentals"
              accent="emerald"
              icon={
                <span className="text-xl font-bold">
                  ₹
                </span>
              }
            />
          </div>

          {/* Search + filters */}
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  ⌕
                </span>

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value,
                    )
                  }
                  placeholder="Search by tenant, phone, email, property or unit..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() =>
                      setSearch("")
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <FilterButton
                  label="All"
                  active={filter === "ALL"}
                  count={statistics.total}
                  onClick={() =>
                    setFilter("ALL")
                  }
                />

                <FilterButton
                  label="Active"
                  active={
                    filter === "ACTIVE"
                  }
                  count={statistics.active}
                  onClick={() =>
                    setFilter("ACTIVE")
                  }
                />

                <FilterButton
                  label="KYC Pending"
                  active={
                    filter ===
                    "KYC_PENDING"
                  }
                  count={statistics.kycPending}
                  onClick={() =>
                    setFilter(
                      "KYC_PENDING",
                    )
                  }
                />

                <FilterButton
                  label="Verified"
                  active={
                    filter ===
                    "KYC_VERIFIED"
                  }
                  count={
                    statistics.kycVerified
                  }
                  onClick={() =>
                    setFilter(
                      "KYC_VERIFIED",
                    )
                  }
                />
              </div>
            </div>
          </section>

          {/* Results heading */}
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">
                Tenant List
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Showing{" "}
                <span className="font-semibold text-slate-600">
                  {filteredTenants.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-600">
                  {tenants.length}
                </span>{" "}
                tenants
              </p>
            </div>
          </div>

          {/* Tenant list */}
          {filteredTenants.length > 0 ? (
            <div className="space-y-4">
              {filteredTenants.map(
                (tenant) => {
                  const kycStatus =
                    getKycStatus(tenant);

                  return (
                    <article
                      key={tenant.tenant_id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="p-5 sm:p-6">
                        <div className="flex flex-col gap-5 xl:flex-row xl:items-center">
                          {/* Tenant identity */}
                          <div className="flex min-w-0 flex-1 items-start gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-lg font-bold text-emerald-700">
                              {getInitial(
                                tenant.tenant_name,
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="truncate text-lg font-bold text-slate-900">
                                  {
                                    tenant.tenant_name
                                  }
                                </h3>

                                <ActiveBadge
                                  active={
                                    tenant.tenant_is_active
                                  }
                                />
                              </div>

                              <p className="mt-1 truncate text-sm text-slate-500">
                                {tenant.email}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {tenant.phone}
                              </p>
                            </div>
                          </div>

                          {/* Property */}
                          <div className="min-w-[180px]">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                              Property
                            </p>

                            <p className="mt-1 truncate text-sm font-semibold text-slate-800">
                              {
                                tenant.property_name
                              }
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              Unit{" "}
                              {
                                tenant.unit_number
                              }{" "}
                              ·{" "}
                              {
                                tenant.unit_type
                              }
                            </p>
                          </div>

                          {/* Rent */}
                          <div className="min-w-[130px]">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                              Monthly Rent
                            </p>

                            <p className="mt-1 text-base font-bold text-emerald-700">
                              {formatCurrency(
                                tenant.monthly_rent,
                              )}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              Deposit{" "}
                              {formatCurrency(
                                tenant.security_deposit,
                              )}
                            </p>
                          </div>

                          {/* KYC */}
                          <div className="min-w-[120px]">
                            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                              KYC
                            </p>

                            <KycBadge
                              status={
                                kycStatus
                              }
                            />
                          </div>

                          {/* Action */}
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedTenant(
                                tenant,
                              )
                            }
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                          >
                            View Details
                            <span>
                              →
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Agreement strip */}
                      <div className="grid border-t border-slate-100 bg-slate-50/70 sm:grid-cols-3">
                        <div className="border-b border-slate-100 px-5 py-3 sm:border-b-0 sm:border-r">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Agreement
                          </p>

                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            {
                              tenant.agreement_status
                            }
                          </p>
                        </div>

                        <div className="border-b border-slate-100 px-5 py-3 sm:border-b-0 sm:border-r">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Start Date
                          </p>

                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            {formatDate(
                              tenant.start_date,
                            )}
                          </p>
                        </div>

                        <div className="px-5 py-3">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            End Date
                          </p>

                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            {formatDate(
                              tenant.end_date,
                            )}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                },
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600">
                ♙
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                No tenants found
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {search ||
                filter !== "ALL"
                  ? "Try changing your search or filter."
                  : "Tenants with active rental agreements will appear here."}
              </p>

              {(search ||
                filter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("ALL");
                  }}
                  className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* =========================
          TENANT DETAIL MODAL
      ========================== */}
      {selectedTenant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          onMouseDown={() =>
            setSelectedTenant(null)
          }
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            {/* Modal header */}
            <div className="border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white px-6 py-5 sm:px-7">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-xl font-bold text-white shadow-sm">
                    {getInitial(
                      selectedTenant.tenant_name,
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-900">
                        {
                          selectedTenant.tenant_name
                        }
                      </h2>

                      <ActiveBadge
                        active={
                          selectedTenant.tenant_is_active
                        }
                      />
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                      {
                        selectedTenant.email
                      }
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {
                        selectedTenant.phone
                      }
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedTenant(null)
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-lg text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Modal body */}
            <div className="max-h-[calc(90vh-150px)] overflow-y-auto p-6 sm:p-7">
              <div className="grid gap-5 md:grid-cols-2">
                {/* Rental */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      ⌂
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-900">
                        Rental Details
                      </h3>

                      <p className="text-xs text-slate-400">
                        Current property
                      </p>
                    </div>
                  </div>

                  <DetailRow
                    label="Property"
                    value={
                      selectedTenant.property_name
                    }
                  />

                  <DetailRow
                    label="Unit"
                    value={
                      <>
                        Unit{" "}
                        {
                          selectedTenant.unit_number
                        }{" "}
                        ·{" "}
                        {
                          selectedTenant.unit_type
                        }
                      </>
                    }
                  />

                  <DetailRow
                    label="Monthly Rent"
                    value={
                      <span className="text-emerald-700">
                        {formatCurrency(
                          selectedTenant.monthly_rent,
                        )}
                      </span>
                    }
                  />

                  <DetailRow
                    label="Security Deposit"
                    value={formatCurrency(
                      selectedTenant.security_deposit,
                    )}
                  />
                </section>

                {/* Agreement */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                      ▤
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-900">
                        Agreement
                      </h3>

                      <p className="text-xs text-slate-400">
                        Rental agreement
                      </p>
                    </div>
                  </div>

                  <DetailRow
                    label="Status"
                    value={
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700">
                        {
                          selectedTenant.agreement_status
                        }
                      </span>
                    }
                  />

                  <DetailRow
                    label="Start Date"
                    value={formatDate(
                      selectedTenant.start_date,
                    )}
                  />

                  <DetailRow
                    label="End Date"
                    value={formatDate(
                      selectedTenant.end_date,
                    )}
                  />

                  <DetailRow
                    label="Agreement ID"
                    value={
                      <span className="max-w-[210px] truncate font-mono text-xs">
                        {
                          selectedTenant.agreement_id
                        }
                      </span>
                    }
                  />
                </section>

                {/* KYC */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      ✓
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-900">
                        KYC Information
                      </h3>

                      <p className="text-xs text-slate-400">
                        Identity verification
                      </p>
                    </div>
                  </div>

                  <DetailRow
                    label="KYC Status"
                    value={
                      <KycBadge
                        status={getKycStatus(
                          selectedTenant,
                        )}
                      />
                    }
                  />

                  <DetailRow
                    label="Date of Birth"
                    value={formatDate(
                      selectedTenant.date_of_birth,
                    )}
                  />

                  <DetailRow
                    label="Aadhaar"
                    value={
                      selectedTenant.masked_aadhaar ||
                      "Not submitted"
                    }
                  />

                  <DetailRow
                    label="PAN"
                    value={
                      selectedTenant.masked_pan ||
                      "Not submitted"
                    }
                  />
                </section>

                {/* Contact */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                      ●
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-900">
                        Personal Details
                      </h3>

                      <p className="text-xs text-slate-400">
                        Tenant information
                      </p>
                    </div>
                  </div>

                  <DetailRow
                    label="Email"
                    value={
                      selectedTenant.email
                    }
                  />

                  <DetailRow
                    label="Phone"
                    value={
                      selectedTenant.phone
                    }
                  />

                  <DetailRow
                    label="Address"
                    value={
                      selectedTenant.permanent_address ||
                      "Not provided"
                    }
                  />

                  <DetailRow
                    label="Emergency Contact"
                    value={
                      selectedTenant
                        .emergency_contact_name
                        ? `${selectedTenant.emergency_contact_name}${
                            selectedTenant.emergency_contact_phone
                              ? ` · ${selectedTenant.emergency_contact_phone}`
                              : ""
                          }`
                        : "Not provided"
                    }
                  />
                </section>
              </div>

              <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                <p className="text-xs leading-5 text-emerald-700">
                  Sensitive identity information is
                  displayed in masked form for security.
                </p>
              </div>
            </div>

            {/* Modal footer */}
            <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:px-7">
              <button
                type="button"
                onClick={() =>
                  setSelectedTenant(null)
                }
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function FilterButton({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
        active
          ? "bg-emerald-600 text-white shadow-sm"
          : "border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800"
      }`}
    >
      {label}

      <span
        className={`rounded-full px-1.5 py-0.5 text-[10px] ${
          active
            ? "bg-white/20 text-white"
            : "bg-slate-100 text-slate-500"
        }`}
      >
        {count}
      </span>
    </button>
  );
}