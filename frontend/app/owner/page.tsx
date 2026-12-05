"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Building2, Users, FileText, Wallet, Wrench, Bell, BarChart3, Settings, CalendarDays, ArrowRight, DoorOpen, ShieldCheck, Rocket, ClipboardList, CreditCard, CircleDollarSign, Clock, House, Crown } from "lucide-react";

import {
  getOwnerSummary,
  getOwnerTenants,
  getOwnerInvoices,
  getOwnerProperties,
  getPropertyUnits,
} from "@/lib/api";

import MonthlyRentChart from "@/components/owner/MonthlyRentChart";

type Summary = {
  total_properties: number;
  total_units: number;
  occupied_units: number;
  available_units: number;
  maintenance_units: number;
  total_tenants: number;
  monthly_rent: number;
};

type Tenant = {
  tenant_id: string;
  tenant_name: string;
  email: string;
  phone: string;
  property_id: string;
  property_name: string;
  unit_id: string;
  unit_number: string;
  unit_type: string;
  monthly_rent: number;
  security_deposit: number;
  agreement_id: string;
  agreement_status: string;
  tenant_is_active: boolean;
};

type Invoice = {
  id: string;
  agreement_id?: string;
  tenant_id: string;
  invoice_number: string;
  billing_month: string;
  amount: number;
  due_date: string;
  paid_date: string | null;
  status: string;
  created_at?: string;
  updated_at?: string;
};

type Property = {
  id: string;
  name: string;
  property_type: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  description: string | null;
  total_units: number;
};

type Unit = {
  id: string;
  property_id: string;
  unit_number: string;
  unit_type: string;
  monthly_rent: number;
  security_deposit: number;
  status:
    | "AVAILABLE"
    | "OCCUPIED"
    | "MAINTENANCE";
};

type PropertyWithUnits = Property & {
  units: Unit[];
};

type MonthlyRentData = {
  month: string;
  expected: number;
  collected: number;
};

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

function Icon({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-600">
      {children}
    </span>
  );
}


function IconRenderer({ name }: { name: string }) {
  const icons: Record<string, React.ComponentType<{ size?: number }>> = {
    LayoutDashboard, Building2, Users, FileText, Wallet,
    Wrench, Bell, BarChart3, Settings,
  };
  const Component = icons[name];
  return Component ? <Component size={18} aria-hidden="true" /> : null;
}

function NavItem({
  label,
  icon,
  active = false,
  onClick,
}: {
  label: string;
  icon: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
        active
          ? "bg-emerald-50 text-emerald-700 shadow-sm"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <span className="flex w-5 justify-center"><IconRenderer name={icon} /></span>

      <span>{label}</span>
    </button>
  );
}

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized = String(status || "")
    .toUpperCase();

  if (
    normalized === "PAID" ||
    normalized === "ACTIVE"
  ) {
    return (
      <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
        {normalized}
      </span>
    );
  }

  if (
    normalized === "PENDING" ||
    normalized === "CREATED"
  ) {
    return (
      <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
        {normalized}
      </span>
    );
  }

  if (
    normalized === "OVERDUE" ||
    normalized === "FAILED"
  ) {
    return (
      <span className="inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
        {normalized}
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
      {normalized || "UNKNOWN"}
    </span>
  );
}

export default function OwnerDashboard() {
  const router = useRouter();

  const [summary, setSummary] =
    useState<Summary | null>(null);

  const [tenants, setTenants] =
    useState<Tenant[]>([]);

  const [invoices, setInvoices] =
    useState<Invoice[]>([]);

  const [properties, setProperties] =
    useState<PropertyWithUnits[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    const token =
      localStorage.getItem("access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [
        summaryData,
        tenantData,
        invoiceData,
        propertyData,
      ] = await Promise.all([
        getOwnerSummary(),
        getOwnerTenants(),
        getOwnerInvoices(),
        getOwnerProperties(),
      ]);

      const propertyResults =
        await Promise.all(
          (Array.isArray(propertyData)
            ? propertyData
            : []
          ).map(
            async (property: Property) => {
              try {
                const units =
                  await getPropertyUnits(
                    property.id,
                  );

                return {
                  ...property,
                  units: Array.isArray(units)
                    ? units
                    : [],
                };
              } catch {
                return {
                  ...property,
                  units: [],
                };
              }
            },
          ),
        );

      setSummary(summaryData);
      setTenants(
        Array.isArray(tenantData)
          ? tenantData
          : [],
      );
      setInvoices(
        Array.isArray(invoiceData)
          ? invoiceData
          : [],
      );
      setProperties(propertyResults);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("access_token");
    router.push("/login");
  }

  /*
   * CURRENT MONTH
   */

  const currentMonth = new Date()
    .toISOString()
    .slice(0, 7);

  const currentMonthInvoices = useMemo(() => {
    return invoices.filter(
      (invoice) =>
        invoice.billing_month ===
        currentMonth,
    );
  }, [invoices, currentMonth]);

  /*
   * COLLECTED RENT
   */

  const currentMonthPaidInvoices =
    useMemo(() => {
      return invoices.filter((invoice) => {
        if (
          String(invoice.status).toUpperCase() !==
            "PAID" ||
          !invoice.paid_date
        ) {
          return false;
        }

        return invoice.paid_date.startsWith(
          currentMonth,
        );
      });
    }, [invoices, currentMonth]);

  const collectedRent =
    currentMonthPaidInvoices.reduce(
      (total, invoice) =>
        total + Number(invoice.amount || 0),
      0,
    );

  /*
   * PENDING RENT
   */

  const pendingRent =
    currentMonthInvoices
      .filter((invoice) => {
        const status =
          String(
            invoice.status,
          ).toUpperCase();

        return (
          status === "PENDING" ||
          status === "CREATED"
        );
      })
      .reduce(
        (total, invoice) =>
          total + Number(invoice.amount || 0),
        0,
      );

  /*
   * OVERDUE RENT
   */

  const overdueRent = invoices
    .filter(
      (invoice) =>
        String(
          invoice.status,
        ).toUpperCase() === "OVERDUE",
    )
    .reduce(
      (total, invoice) =>
        total + Number(invoice.amount || 0),
      0,
    );

  /*
   * OCCUPANCY
   */

  const occupancyRate =
    summary && summary.total_units > 0
      ? Math.round(
          (summary.occupied_units /
            summary.total_units) *
            100,
        )
      : 0;

  /*
   * COLLECTION RATE
   *
   * Use actual current-month invoice total
   * when available.
   */

  const currentMonthExpected =
    currentMonthInvoices.reduce(
      (total, invoice) =>
        total + Number(invoice.amount || 0),
      0,
    );

  const expectedRent =
    currentMonthExpected > 0
      ? currentMonthExpected
      : Number(summary?.monthly_rent || 0);

  const collectionRate =
    expectedRent > 0
      ? Math.min(
          100,
          Math.round(
            (collectedRent / expectedRent) *
              100,
          ),
        )
      : 0;

  /*
   * MONTHLY RENT CHART
   */

  const monthlyRentData: MonthlyRentData[] =
    useMemo(() => {
      const months: {
        key: string;
        label: string;
      }[] = [];

      const now = new Date();

      for (let i = 5; i >= 0; i--) {
        const date = new Date(
          now.getFullYear(),
          now.getMonth() - i,
          1,
        );

        const key = `${date.getFullYear()}-${String(
          date.getMonth() + 1,
        ).padStart(2, "0")}`;

        const label =
          date.toLocaleDateString(
            "en-IN",
            {
              month: "short",
            },
          );

        months.push({
          key,
          label,
        });
      }

      return months.map((month) => {
        const expected = invoices
          .filter(
            (invoice) =>
              invoice.billing_month ===
              month.key,
          )
          .reduce(
            (total, invoice) =>
              total +
              Number(invoice.amount || 0),
            0,
          );

        const collected = invoices
          .filter(
            (invoice) =>
              String(
                invoice.status,
              ).toUpperCase() ===
                "PAID" &&
              Boolean(invoice.paid_date) &&
              invoice.paid_date!.startsWith(
                month.key,
              ),
          )
          .reduce(
            (total, invoice) =>
              total +
              Number(invoice.amount || 0),
            0,
          );

        return {
          month: month.label,
          expected,
          collected,
        };
      });
    }, [invoices]);

  /*
   * RECENT PAYMENTS
   */

  const recentPayments = [
    ...invoices,
  ]
    .filter(
      (invoice) =>
        String(
          invoice.status,
        ).toUpperCase() === "PAID",
    )
    .sort((a, b) => {
      const aDate = a.paid_date
        ? new Date(
            a.paid_date,
          ).getTime()
        : 0;

      const bDate = b.paid_date
        ? new Date(
            b.paid_date,
          ).getTime()
        : 0;

      return bDate - aDate;
    })
    .slice(0, 5);

  /*
   * UPCOMING / OVERDUE
   */

  const upcomingInvoices = [
    ...invoices,
  ]
    .filter((invoice) => {
      const status =
        String(
          invoice.status,
        ).toUpperCase();

      return (
        status === "PENDING" ||
        status === "CREATED" ||
        status === "OVERDUE"
      );
    })
    .sort(
      (a, b) =>
        new Date(
          a.due_date,
        ).getTime() -
        new Date(
          b.due_date,
        ).getTime(),
    )
    .slice(0, 5);

  const tenantMap = new Map(
    tenants.map((tenant) => [
      tenant.tenant_id,
      tenant,
    ]),
  );

  /*
   * LOADING
   */

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7faf9]">
        <div className="flex min-h-screen items-center justify-center">
          <div className="rounded-2xl bg-white px-8 py-6 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center gap-3">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />

              <span className="text-sm font-medium text-slate-600">
                Loading RentEase...
              </span>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7faf9] text-slate-900">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}

        <aside className="hidden w-[250px] shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
          <div className="px-6 pb-5 pt-7">
            <button
              type="button"
              onClick={() =>
                router.push("/owner")
              }
              className="flex items-center gap-3"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-2xl text-white shadow-lg shadow-emerald-200">
                <Building2 size={20} aria-hidden="true" />
              </div>

              <div className="text-left">
                <div className="text-2xl font-bold tracking-tight">
                  Rent
                  <span className="text-emerald-600">
                    Ease
                  </span>
                </div>

                <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
                  Smart Rental Management
                </div>
              </div>
            </button>
          </div>

          <div className="px-4">
            <div className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Main Menu
            </div>

            <div className="space-y-1">
              <NavItem
                label="Dashboard"
                icon="LayoutDashboard"
                active
                onClick={() =>
                  router.push("/owner")
                }
              />

              <NavItem
                label="Properties"
                icon="Building2"
                onClick={() =>
                  router.push(
                    "/owner/properties",
                  )
                }
              />

              <NavItem
                label="Tenants"
                icon="Users"
                onClick={() =>
                  router.push(
                    "/owner/tenants",
                  )
                }
              />

              <NavItem
                label="Invoices"
                icon="FileText"
                onClick={() =>
                  router.push(
                    "/owner/invoices",
                  )
                }
              />

              <NavItem
                label="Payments"
                icon="Wallet"
                onClick={() =>
                  router.push(
                    "/owner/payments",
                  )
                }
              />

              <NavItem
                label="Maintenance"
                icon="Wrench"
                onClick={() =>
                  router.push(
                    "/owner/maintenance",
                  )
                }
              />

              <NavItem
                label="Notifications"
                icon="Bell"
                onClick={() =>
                  router.push(
                    "/owner/notifications",
                  )
                }
              />

              <NavItem
                label="Reports"
                icon="BarChart3"
                onClick={() =>
                  router.push("/owner/reports")
                }
              />
            </div>

            <div className="mb-3 mt-8 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Account
            </div>

            <NavItem
              label="Settings"
              icon="Settings"
              onClick={() =>
                router.push("/owner/settings")
              }
            />
          </div>

          <div className="mt-auto p-4">
            <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
                <Crown size={20} aria-hidden="true" />
              </div>

              <div className="text-sm font-bold text-emerald-700">
                RentEase Pro
              </div>

              <div className="mt-1 text-xs leading-5 text-slate-500">
                Upgrade for more features
              </div>

              <button
                type="button"
                className="mt-3 w-full rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Upgrade Now →
              </button>
            </div>
          </div>
        </aside>

        {/* MAIN */}

        <section className="min-w-0 flex-1">
          {/* TOP BAR */}

          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="flex h-[76px] items-center justify-between gap-4 px-5 sm:px-7 xl:px-10">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    router.push("/owner")
                  }
                  className="text-xl font-bold lg:hidden"
                >
                  <span className="text-emerald-600">
                    Rent
                  </span>
                  Ease
                </button>

                <div className="hidden max-w-xl flex-1 md:flex">
                  <div className="flex w-full items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
                    <span className="text-slate-400">
                      âŒ•
                    </span>

                    <span className="text-sm text-slate-400">
                      Search properties, tenants,
                      invoices...
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl text-lg text-slate-500 transition hover:bg-slate-50"
                >
                  <Bell size={20} aria-hidden="true" />
                  {invoices.some(
                    (invoice) =>
                      String(
                        invoice.status,
                      ).toUpperCase() ===
                      "OVERDUE",
                  ) && (
                    <span className="absolute right-1 top-1 flex h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
                  )}
                </button>

                <div className="hidden h-8 w-px bg-slate-200 sm:block" />

                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 font-semibold text-white">
                    O
                  </div>

                  <div className="hidden text-left sm:block">
                    <div className="text-sm font-semibold text-slate-900">
                      Owner
                    </div>

                    <div className="text-xs text-slate-400">
                      Property Owner
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={logout}
                    className="hidden text-xs font-medium text-slate-400 hover:text-red-500 md:block"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </header>

          <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-slate-200 bg-white px-1 pt-2 pb-[env(safe-area-inset-bottom)] shadow-lg lg:hidden">
  <button type="button" onClick={() => router.push("/owner")} className="flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-emerald-700">
    <span className="text-xl"><LayoutDashboard size={20} aria-hidden="true" /></span>
    <span className="text-[10px] font-medium">Dashboard</span>
  </button>
  <button type="button" onClick={() => router.push("/owner/notifications")} className="flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-slate-600">
    <span className="text-xl"><Bell size={20} aria-hidden="true" /></span>
    <span className="text-[10px] font-medium">Notifications</span>
  </button>
  <button type="button" onClick={() => router.push("/owner/profile")} className="flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-slate-600">
    <span className="text-xl"><Users size={20} aria-hidden="true" /></span>
    <span className="text-[10px] font-medium">Profile</span>
  </button>
  <button type="button" onClick={() => router.push("/owner/settings")} className="flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-slate-600">
    <span className="text-xl"><Settings size={20} aria-hidden="true" /></span>
    <span className="text-[10px] font-medium">Settings</span>
  </button>
</nav>

<div className="mx-auto w-full min-w-0 max-w-[1500px] px-3 pb-24 pt-5 sm:px-7 sm:py-7 xl:px-10">
            {/* ERROR */}

            {error && (
              <div className="mb-6 flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                <span>{error}</span>

                <button
                  type="button"
                  onClick={loadDashboard}
                  className="rounded-lg bg-white px-3 py-2 font-semibold shadow-sm"
                >
                  Retry
                </button>
              </div>
            )}

            {/* PAGE HEADER */}

            <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
                  Owner Dashboard
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Good morning, Owner
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Here's what's happening with your
                  rental properties today.
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white px-5 py-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                    <CalendarDays size={20} aria-hidden="true" />
                  </div>

                  <div>
                    <div className="text-sm font-semibold text-slate-800">
                      {new Date().toLocaleDateString(
                        "en-IN",
                        {
                          weekday: "long",
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </div>

                    <div className="mt-0.5 text-xs text-slate-400">
                      Have a productive day!
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* KPI CARDS */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <button
                type="button"
                onClick={() =>
                  router.push(
                    "/owner/properties",
                  )
                }
                className="group rounded-2xl border border-emerald-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <Icon><Building2 size={20} aria-hidden="true" /></Icon>

                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    →
                  </span>
                </div>

                <div className="mt-5 text-sm text-slate-500">
                  Total Properties
                </div>

                <div className="mt-1 text-3xl font-bold text-slate-900">
                  {summary?.total_properties ??
                    0}
                </div>

                <div className="mt-2 text-xs text-slate-400">
                  Your managed properties
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    "/owner/properties",
                  )
                }
                className="group rounded-2xl border border-amber-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg text-amber-600">
                    <DoorOpen size={20} aria-hidden="true" />
                  </span>

                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                    →
                  </span>
                </div>

                <div className="mt-5 text-sm text-slate-500">
                  Total Units
                </div>

                <div className="mt-1 text-3xl font-bold text-slate-900">
                  {summary?.total_units ?? 0}
                </div>

                <div className="mt-2 text-xs text-slate-400">
                  Across all properties
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    "/owner/tenants",
                  )
                }
                className="group rounded-2xl border border-emerald-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <Icon><Users size={20} aria-hidden="true" /></Icon>

                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    →
                  </span>
                </div>

                <div className="mt-5 text-sm text-slate-500">
                  Occupied Units
                </div>

                <div className="mt-1 text-3xl font-bold text-slate-900">
                  {summary?.occupied_units ??
                    0}
                </div>

                <div className="mt-2 text-xs font-medium text-emerald-600">
                  {occupancyRate}% occupancy
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    "/owner/properties",
                  )
                }
                className="group rounded-2xl border border-teal-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-lg text-teal-600">
                    <DoorOpen size={20} aria-hidden="true" />
                  </span>

                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                    →
                  </span>
                </div>

                <div className="mt-5 text-sm text-slate-500">
                  Available Units
                </div>

                <div className="mt-1 text-3xl font-bold text-slate-900">
                  {summary?.available_units ??
                    0}
                </div>

                <div className="mt-2 text-xs text-slate-400">
                  {summary?.total_units
                    ? Math.round(
                        ((summary.available_units ||
                          0) /
                          summary.total_units) *
                          100,
                      )
                    : 0}
                  % available
                </div>
              </button>
            </div>

            {/* TOP DASHBOARD CARDS */}

            <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.85fr)]">
              
            {/* RENT COLLECTION */}
            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Icon><Wrench size={20} aria-hidden="true" /></Icon>

                  <div className="min-w-0">
                    <h2 className="font-bold text-slate-900">
                      Rent Collection
                    </h2>

                    <p className="text-xs text-slate-400">
                      Current month
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 sm:px-3">
                  This Month
                </span>
              </div>

              <div className="mt-6 sm:mt-7">
                <div className="text-3xl font-bold text-slate-900">
                  {formatCurrency(expectedRent)}
                </div>

                <div className="mt-1 text-sm text-slate-500">
                  Expected Rent
                </div>

                <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all"
                    style={{
                      width: `${collectionRate}%`,
                    }}
                  />
                </div>

                <div className="mt-2 text-right text-xs font-semibold text-emerald-600">
                  {collectionRate}% collected
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 sm:mt-6 sm:gap-3">
                <div className="min-w-0 rounded-xl bg-emerald-50 p-2 sm:p-4">
                  <div className="break-words text-base font-bold text-emerald-700 sm:text-lg">
                    {formatCurrency(collectedRent)}
                  </div>

                  <div className="mt-1 text-xs text-emerald-600">
                    Collected
                  </div>
                </div>

                <div className="min-w-0 rounded-xl bg-amber-50 p-2 sm:p-4">
                  <div className="break-words text-base font-bold text-amber-700 sm:text-lg">
                    {formatCurrency(pendingRent)}
                  </div>

                  <div className="mt-1 text-xs text-amber-600">
                    Pending
                  </div>
                </div>

                <div className="min-w-0 rounded-xl bg-red-50 p-2 sm:p-4">
                  <div className="break-words text-base font-bold text-red-600 sm:text-lg">
                    {formatCurrency(overdueRent)}
                  </div>

                  <div className="mt-1 text-xs text-red-500">
                    Overdue
                  </div>
                </div>
              </div>
            </section>

              {/* OCCUPANCY */}

              <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <Icon><Building2 size={20} aria-hidden="true" /></Icon>

                  <div>
                    <h2 className="font-bold text-slate-900">
                      Occupancy Overview
                    </h2>

                    <p className="text-xs text-slate-400">
                      Unit distribution
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-5 sm:gap-8">
                  <div
                    className="relative flex h-32 w-32 shrink-0 items-center justify-center rounded-full sm:h-36 sm:w-36"
                    style={{
                      background: `conic-gradient(#10b981 ${occupancyRate * 3.6}deg, #e2e8f0 0deg)`,
                    }}
                  >
                    <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white">
                      <span className="text-2xl font-bold text-slate-900">
                        {occupancyRate}%
                      </span>

                      <span className="text-[11px] text-slate-400">
                        Occupied
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="flex items-center justify-between gap-8">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />

                        <span className="text-slate-500">
                          Occupied
                        </span>
                      </div>

                      <span className="font-bold text-slate-800">
                        {summary?.occupied_units ??
                          0}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-8">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />

                        <span className="text-slate-500">
                          Available
                        </span>
                      </div>

                      <span className="font-bold text-slate-800">
                        {summary?.available_units ??
                          0}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-8">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />

                        <span className="text-slate-500">
                          Maintenance
                        </span>
                      </div>

                      <span className="font-bold text-slate-800">
                        {summary?.maintenance_units ??
                          0}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* QUICK ACTIONS */}

              <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <Icon><Rocket size={20} aria-hidden="true" /></Icon>

                  <div>
                    <h2 className="font-bold text-slate-900">
                      Quick Actions
                    </h2>

                    <p className="text-xs text-slate-400">
                      Common tasks
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/owner/properties",
                      )
                    }
                    className="rounded-2xl bg-emerald-50 p-4 text-left transition hover:bg-emerald-100"
                  >
                    <div className="text-lg">
                      <Building2 size={20} aria-hidden="true" />
                    </div>

                    <div className="mt-3 text-sm font-semibold text-slate-800">
                      Add Property
                    </div>

                    <div className="mt-1 text-xs text-emerald-600">
                      Open →
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/owner/properties",
                      )
                    }
                    className="rounded-2xl bg-teal-50 p-4 text-left transition hover:bg-teal-100"
                  >
                    <div className="text-lg">
                      <DoorOpen size={20} aria-hidden="true" />
                    </div>

                    <div className="mt-3 text-sm font-semibold text-slate-800">
                      Add Unit
                    </div>

                    <div className="mt-1 text-xs text-teal-600">
                      Open →
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/owner/tenants",
                      )
                    }
                    className="rounded-2xl bg-emerald-50 p-4 text-left transition hover:bg-emerald-100"
                  >
                    <div className="text-lg">
                      <Users size={20} aria-hidden="true" />
                    </div>

                    <div className="mt-3 text-sm font-semibold text-slate-800">
                      View Tenants
                    </div>

                    <div className="mt-1 text-xs text-emerald-600">
                      Open →
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/owner/invoices",
                      )
                    }
                    className="rounded-2xl bg-teal-50 p-4 text-left transition hover:bg-teal-100"
                  >
                    <div className="text-lg">
                      <ClipboardList size={20} aria-hidden="true" />
                    </div>

                    <div className="mt-3 text-sm font-semibold text-slate-800">
                      Create Invoice
                    </div>

                    <div className="mt-1 text-xs text-teal-600">
                      Open →
                    </div>
                  </button>
                </div>
              </section>
            </div>

            {/* MONTHLY RENT CHART */}

            <div className="mt-5">
              <MonthlyRentChart
                data={monthlyRentData}
              />
            </div>

            {/* PAYMENTS */}

            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              {/* RECENT PAYMENTS */}

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                  <div className="flex items-center gap-3">
                    <Icon><Wallet size={20} aria-hidden="true" /></Icon>

                    <div>
                      <h2 className="font-bold text-slate-900">
                        Recent Payments
                      </h2>

                      <p className="text-xs text-slate-400">
                        Latest successful payments
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/owner/invoices",
                      )
                    }
                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                  >
                    View All →
                  </button>
                </div>

                {recentPayments.length ===
                0 ? (
                  <div className="px-6 py-12 text-center">
                    <div className="text-4xl opacity-40">
                      <CreditCard size={20} aria-hidden="true" />
                    </div>

                    <p className="mt-3 text-sm font-medium text-slate-600">
                      No payments yet
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Successful rent payments
                      will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-left">
                      <thead>
                        <tr className="bg-slate-50 text-left text-xs font-semibold text-slate-400">
                          <th className="px-6 py-3">
                            Tenant
                          </th>

                          <th className="px-4 py-3">
                            Property / Unit
                          </th>

                          <th className="px-4 py-3">
                            Amount
                          </th>

                          <th className="px-4 py-3">
                            Date
                          </th>

                          <th className="px-4 py-3">
                            Status
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {recentPayments.map(
                          (invoice) => {
                            const tenant =
                              tenantMap.get(
                                invoice.tenant_id,
                              );

                            return (
                              <tr
                                key={
                                  invoice.id
                                }
                                className="border-t border-slate-100"
                              >
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                                      {getInitial(
                                        tenant?.tenant_name ||
                                          "Tenant",
                                      )}
                                    </div>

                                    <div>
                                      <div className="text-sm font-semibold text-slate-800">
                                        {tenant?.tenant_name ||
                                          "Tenant"}
                                      </div>

                                      <div className="text-xs text-slate-400">
                                        {tenant?.phone ||
                                          "—"}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                <td className="px-4 py-4">
                                  <div className="text-sm font-medium text-slate-700">
                                    {tenant?.property_name ||
                                      "—"}
                                  </div>

                                  <div className="text-xs text-slate-400">
                                    Unit{" "}
                                    {tenant?.unit_number ||
                                      "—"}
                                  </div>
                                </td>

                                <td className="px-4 py-4 text-sm font-bold text-slate-800">
                                  {formatCurrency(
                                    invoice.amount,
                                  )}
                                </td>

                                <td className="px-4 py-4 text-sm text-slate-500">
                                  {formatDate(
                                    invoice.paid_date,
                                  )}
                                </td>

                                <td className="px-4 py-4">
                                  <StatusBadge status="PAID" />
                                </td>
                              </tr>
                            );
                          },
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* UPCOMING / OVERDUE */}

              <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg text-amber-600">
                      â—·
                    </span>

                    <div>
                      <h2 className="font-bold text-slate-900">
                        Upcoming / Overdue Payments
                      </h2>

                      <p className="text-xs text-slate-400">
                        Payments requiring attention
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/owner/invoices",
                      )
                    }
                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                  >
                    View All →
                  </button>
                </div>

                {upcomingInvoices.length ===
                0 ? (
                  <div className="flex min-h-[210px] flex-col items-center justify-center px-6 text-center">
                    <div className="text-5xl opacity-40">
                      <CalendarDays size={20} aria-hidden="true" />
                    </div>

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No upcoming payments
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      All payments are up to
                      date!
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {upcomingInvoices.map(
                      (invoice) => {
                        const tenant =
                          tenantMap.get(
                            invoice.tenant_id,
                          );

                        return (
                          <div
                            key={
                              invoice.id
                            }
                            className="flex items-center justify-between gap-4 px-6 py-4"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-slate-800">
                                {tenant?.tenant_name ||
                                  "Tenant"}
                              </div>

                              <div className="mt-1 text-xs text-slate-400">
                                Unit{" "}
                                {tenant?.unit_number ||
                                  "—"}{" "}
                                · Due{" "}
                                {formatDate(
                                  invoice.due_date,
                                )}
                              </div>
                            </div>

                            <div className="shrink-0 text-right">
                              <div className="text-sm font-bold text-slate-800">
                                {formatCurrency(
                                  invoice.amount,
                                )}
                              </div>

                              <div className="mt-1">
                                <StatusBadge
                                  status={
                                    invoice.status
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        );
                      },
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* BOTTOM */}

            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              {/* MAINTENANCE */}

              <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg">
                      <Wrench size={20} aria-hidden="true" />
                    </span>

                    <div>
                      <h2 className="font-bold text-slate-900">
                        Maintenance Overview
                      </h2>

                      <p className="text-xs text-slate-400">
                        Units requiring maintenance
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/owner/maintenance",
                      )
                    }
                    className="text-xs font-semibold text-emerald-600"
                  >
                    View All →
                  </button>
                </div>

                <div className="flex min-h-[220px] flex-col items-center justify-center px-6 text-center">
                  {summary?.maintenance_units ? (
                    <>
                      <div className="text-5xl">
                        <Building2 size={20} aria-hidden="true" />
                      </div>

                      <div className="mt-4 text-3xl font-bold text-slate-900">
                        {
                          summary.maintenance_units
                        }
                      </div>

                      <div className="mt-1 text-sm text-slate-500">
                        unit
                        {summary.maintenance_units ===
                        1
                          ? ""
                          : "s"}{" "}
                        marked for maintenance
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-5xl opacity-40">
                        <Building2 size={20} aria-hidden="true" />
                      </div>

                      <p className="mt-4 text-sm font-semibold text-slate-700">
                        No maintenance issues
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        No units are currently
                        marked for maintenance.
                      </p>
                    </>
                  )}
                </div>
              </section>

              {/* PROPERTIES */}

              <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex items-center gap-3">
                    <Icon><Building2 size={20} aria-hidden="true" /></Icon>

                    <div>
                      <h2 className="font-bold text-slate-900">
                        Properties Overview
                      </h2>

                      <p className="text-xs text-slate-400">
                        Your properties and units
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/owner/properties",
                      )
                    }
                    className="text-xs font-semibold text-emerald-600"
                  >
                    View All →
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {properties.length ===
                  0 ? (
                    <div className="px-6 py-12 text-center text-sm text-slate-400">
                      No properties found.
                    </div>
                  ) : (
                    properties
                      .slice(0, 4)
                      .map((property) => {
                        const occupied =
                          property.units.filter(
                            (unit) =>
                              unit.status ===
                              "OCCUPIED",
                          ).length;

                        const available =
                          property.units.filter(
                            (unit) =>
                              unit.status ===
                              "AVAILABLE",
                          ).length;

                        return (
                          <button
                            type="button"
                            key={
                              property.id
                            }
                            onClick={() =>
                              router.push(
                                "/owner/properties",
                              )
                            }
                            className="flex w-full min-w-0 items-center gap-3 px-4 py-4 text-left transition hover:bg-slate-50 sm:gap-4 sm:px-6 sm:py-5"
                          >
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-2xl">
                              <Building2 size={20} aria-hidden="true" />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="truncate text-sm font-bold text-slate-800">
                                  {
                                    property.name
                                  }
                                </h3>

                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  {
                                    property.property_type
                                  }
                                </span>
                              </div>

                              <p className="mt-1 truncate text-xs text-slate-400">
                                {
                                  property.address
                                }
                                ,{" "}
                                {property.city},{" "}
                                {property.state}{" "}
                                {
                                  property.pincode
                                }
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {property.description ||
                                  "Rental property"}
                              </p>
                            </div>

                            <div className="hidden shrink-0 gap-2 sm:flex">
                              <div className="rounded-xl bg-slate-50 px-4 py-3 text-center">
                                <div className="text-[10px] text-slate-400">
                                  Units
                                </div>

                                <div className="mt-1 text-sm font-bold text-slate-800">
                                  {property
                                    .units
                                    .length ||
                                    property.total_units}
                                </div>
                              </div>

                              <div className="rounded-xl bg-emerald-50 px-4 py-3 text-center">
                                <div className="text-[10px] text-emerald-600">
                                  Occupied
                                </div>

                                <div className="mt-1 text-sm font-bold text-emerald-700">
                                  {occupied}
                                </div>
                              </div>

                              <div className="rounded-xl bg-teal-50 px-4 py-3 text-center">
                                <div className="text-[10px] text-teal-600">
                                  Available
                                </div>

                                <div className="mt-1 text-sm font-bold text-teal-700">
                                  {available}
                                </div>
                              </div>
                            </div>

                            <span className="text-lg text-slate-300">
                              ›
                            </span>
                          </button>
                        );
                      })
                  )}
                </div>
              </section>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}


