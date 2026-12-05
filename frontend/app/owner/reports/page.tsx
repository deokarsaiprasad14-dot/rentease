"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  getOwnerInvoices,
  getOwnerPayments,
  getOwnerProperties,
  getOwnerTenants,
  getPropertyUnits,
} from "@/lib/api";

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
  start_date: string;
  end_date: string;
  agreement_id: string;
  agreement_status: string;
  tenant_is_active: boolean;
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
  status: "AVAILABLE" | "OCCUPIED" | "MAINTENANCE";
};

type Payment = {
  id: string;
  invoice_id: string;
  tenant_id: string;
  amount: number;
  payment_method: string;
  status: string;
  gateway_order_id?: string | null;
  gateway_payment_id?: string | null;
  paid_at?: string | null;
  created_at: string;
  updated_at?: string;
};

type PropertyWithUnits = Property & {
  units: Unit[];
};

type ReportStatus =
  | "ALL"
  | "PAID"
  | "PENDING"
  | "OVERDUE";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value: string | null | undefined) {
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

function formatMonth(value: string) {
  if (!value) {
    return "—";
  }

  const date = new Date(`${value}-01T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function getCurrentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function getInitial(name: string) {
  return (
    name?.trim()?.charAt(0)?.toUpperCase() ||
    "R"
  );
}

function getInvoiceStatus(invoice: Invoice): ReportStatus {
  const status = String(invoice.status || "").toUpperCase();

  if (status === "PAID") {
    return "PAID";
  }

  if (status === "OVERDUE") {
    return "OVERDUE";
  }

  if (
    invoice.due_date &&
    new Date(invoice.due_date) <
      new Date(new Date().toISOString().split("T")[0]) &&
    status !== "PAID"
  ) {
    return "OVERDUE";
  }

  return "PENDING";
}

function StatusBadge({
  status,
}: {
  status: ReportStatus | string;
}) {
  const normalized = String(status).toUpperCase();

  let classes =
    "border-slate-200 bg-slate-50 text-slate-600";

  if (normalized === "PAID") {
    classes =
      "border-emerald-200 bg-emerald-50 text-emerald-700";
  } else if (normalized === "PENDING") {
    classes =
      "border-amber-200 bg-amber-50 text-amber-700";
  } else if (normalized === "OVERDUE") {
    classes =
      "border-red-200 bg-red-50 text-red-700";
  } else if (normalized === "SUCCESS") {
    classes =
      "border-emerald-200 bg-emerald-50 text-emerald-700";
  } else if (normalized === "FAILED") {
    classes =
      "border-red-200 bg-red-50 text-red-700";
  } else if (normalized === "CREATED") {
    classes =
      "border-amber-200 bg-amber-50 text-amber-700";
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${classes}`}
    >
      {normalized}
    </span>
  );
}

function MetricCard({
  icon,
  title,
  value,
  subtitle,
  tone = "green",
}: {
  icon: string;
  title: string;
  value: string;
  subtitle: string;
  tone?: "green" | "amber" | "red" | "slate";
}) {
  const iconClass =
    tone === "green"
      ? "bg-emerald-50 text-emerald-600"
      : tone === "amber"
        ? "bg-amber-50 text-amber-600"
        : tone === "red"
          ? "bg-red-50 text-red-600"
          : "bg-slate-100 text-slate-600";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${iconClass}`}
        >
          {icon}
        </div>

        <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
          Report
        </span>
      </div>

      <p className="mt-4 text-sm font-medium text-slate-500">
        {title}
      </p>

      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {subtitle}
      </p>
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
  icon: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <span className="flex h-7 w-7 items-center justify-center text-sm">
        {icon}
      </span>

      <span>{label}</span>
    </button>
  );
}

export default function OwnerReportsPage() {
  const router = useRouter();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [properties, setProperties] = useState<
    PropertyWithUnits[]
  >([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedMonth, setSelectedMonth] =
    useState(getCurrentMonth());
  const [statusFilter, setStatusFilter] =
    useState<ReportStatus>("ALL");

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    const token =
      localStorage.getItem("access_token");

    if (!token) {
      router.push("/");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [
        invoiceData,
        tenantData,
        propertyData,
        paymentData,
      ] = await Promise.all([
        getOwnerInvoices(),
        getOwnerTenants(),
        getOwnerProperties(),
        getOwnerPayments(),
      ]);

      const safeInvoices = Array.isArray(invoiceData)
        ? invoiceData
        : [];

      const safeTenants = Array.isArray(tenantData)
        ? tenantData
        : [];

      const safeProperties = Array.isArray(propertyData)
        ? propertyData
        : [];

      const safePayments = Array.isArray(paymentData)
        ? paymentData
        : [];

      const propertyResults =
        await Promise.all(
          safeProperties.map(
            async (property: Property) => {
              try {
                const unitData =
                  await getPropertyUnits(
                    property.id,
                  );

                return {
                  ...property,
                  units: Array.isArray(unitData)
                    ? unitData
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

      setInvoices(safeInvoices);
      setTenants(safeTenants);
      setProperties(propertyResults);
      setPayments(safePayments);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load reports.",
      );
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("access_token");
    router.push("/login");
  }

  const tenantMap = useMemo(() => {
    const map = new Map<string, Tenant>();

    for (const tenant of tenants) {
      map.set(tenant.tenant_id, tenant);
    }

    return map;
  }, [tenants]);

  const selectedMonthInvoices = useMemo(() => {
    return invoices.filter(
      (invoice) =>
        invoice.billing_month === selectedMonth,
    );
  }, [invoices, selectedMonth]);

  const expectedRent = useMemo(() => {
    return selectedMonthInvoices.reduce(
      (total, invoice) =>
        total + Number(invoice.amount || 0),
      0,
    );
  }, [selectedMonthInvoices]);

  const collectedRent = useMemo(() => {
    return selectedMonthInvoices
      .filter(
        (invoice) =>
          getInvoiceStatus(invoice) === "PAID",
      )
      .reduce(
        (total, invoice) =>
          total + Number(invoice.amount || 0),
        0,
      );
  }, [selectedMonthInvoices]);

  const pendingRent = useMemo(() => {
    return selectedMonthInvoices
      .filter(
        (invoice) =>
          getInvoiceStatus(invoice) === "PENDING",
      )
      .reduce(
        (total, invoice) =>
          total + Number(invoice.amount || 0),
        0,
      );
  }, [selectedMonthInvoices]);

  const overdueRent = useMemo(() => {
    return selectedMonthInvoices
      .filter(
        (invoice) =>
          getInvoiceStatus(invoice) === "OVERDUE",
      )
      .reduce(
        (total, invoice) =>
          total + Number(invoice.amount || 0),
        0,
      );
  }, [selectedMonthInvoices]);

  const collectionRate =
    expectedRent > 0
      ? Math.round(
          (collectedRent / expectedRent) * 100,
        )
      : 0;

  const totalUnits = properties.reduce(
    (total, property) =>
      total + property.units.length,
    0,
  );

  const occupiedUnits = properties.reduce(
    (total, property) =>
      total +
      property.units.filter(
        (unit) => unit.status === "OCCUPIED",
      ).length,
    0,
  );

  const availableUnits = properties.reduce(
    (total, property) =>
      total +
      property.units.filter(
        (unit) => unit.status === "AVAILABLE",
      ).length,
    0,
  );

  const maintenanceUnits = properties.reduce(
    (total, property) =>
      total +
      property.units.filter(
        (unit) =>
          unit.status === "MAINTENANCE",
      ).length,
    0,
  );

  const occupancyRate =
    totalUnits > 0
      ? Math.round(
          (occupiedUnits / totalUnits) * 100,
        )
      : 0;

  const propertyPerformance = useMemo(() => {
    return properties.map((property) => {
      const propertyTenants = tenants.filter(
        (tenant) =>
          tenant.property_id === property.id,
      );

      const tenantIds = new Set(
        propertyTenants.map(
          (tenant) => tenant.tenant_id,
        ),
      );

      const propertyInvoices =
        selectedMonthInvoices.filter((invoice) =>
          tenantIds.has(invoice.tenant_id),
        );

      const expected =
        propertyInvoices.reduce(
          (total, invoice) =>
            total + Number(invoice.amount || 0),
          0,
        );

      const collected =
        propertyInvoices
          .filter(
            (invoice) =>
              getInvoiceStatus(invoice) ===
              "PAID",
          )
          .reduce(
            (total, invoice) =>
              total + Number(invoice.amount || 0),
            0,
          );

      const occupied = property.units.filter(
        (unit) => unit.status === "OCCUPIED",
      ).length;

      const available = property.units.filter(
        (unit) => unit.status === "AVAILABLE",
      ).length;

      return {
        ...property,
        occupied,
        available,
        maintenance:
          property.units.filter(
            (unit) =>
              unit.status === "MAINTENANCE",
          ).length,
        expected,
        collected,
      };
    });
  }, [
    properties,
    tenants,
    selectedMonthInvoices,
  ]);

  const filteredInvoices = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    return selectedMonthInvoices.filter(
      (invoice) => {
        const tenant = tenantMap.get(
          invoice.tenant_id,
        );

        const invoiceStatus =
          getInvoiceStatus(invoice);

        const matchesStatus =
          statusFilter === "ALL" ||
          invoiceStatus === statusFilter;

        if (!matchesStatus) {
          return false;
        }

        if (!query) {
          return true;
        }

        return (
          invoice.invoice_number
            .toLowerCase()
            .includes(query) ||
          tenant?.tenant_name
            ?.toLowerCase()
            .includes(query) ||
          tenant?.property_name
            ?.toLowerCase()
            .includes(query) ||
          tenant?.unit_number
            ?.toLowerCase()
            .includes(query)
        );
      },
    );
  }, [
    selectedMonthInvoices,
    tenantMap,
    search,
    statusFilter,
  ]);

  const recentPayments = useMemo(() => {
    return [...payments]
      .filter(
        (payment) =>
          String(payment.status).toUpperCase() ===
          "SUCCESS",
      )
      .sort(
        (a, b) =>
          new Date(
            b.paid_at || b.created_at,
          ).getTime() -
          new Date(
            a.paid_at || a.created_at,
          ).getTime(),
      )
      .slice(0, 8);
  }, [payments]);

  function exportCSV() {
    const rows = filteredInvoices.map(
      (invoice) => {
        const tenant = tenantMap.get(
          invoice.tenant_id,
        );

        return [
          invoice.invoice_number,
          tenant?.tenant_name || "",
          tenant?.property_name || "",
          tenant?.unit_number || "",
          invoice.billing_month,
          invoice.due_date,
          invoice.amount,
          getInvoiceStatus(invoice),
          invoice.paid_date || "",
        ];
      },
    );

    const header = [
      "Invoice Number",
      "Tenant",
      "Property",
      "Unit",
      "Billing Month",
      "Due Date",
      "Amount",
      "Status",
      "Paid Date",
    ];

    const csv = [
      header,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => {
            const text = String(value ?? "");
            return `"${text.replace(
              /"/g,
              '""',
            )}"`;
          })
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = `rentease-report-${selectedMonth}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* SIDEBAR */}

      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="border-b border-slate-100 px-6 py-5">
          <button
            type="button"
            onClick={() => router.push("/owner")}
            className="text-left"
          >
            <div className="text-xl font-bold tracking-tight text-slate-900">
              Rent<span className="text-emerald-500">Ease</span>
            </div>

            <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Smart Rental Management
            </div>
          </button>
        </div>

        <div className="px-4 pt-6">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Main Menu
          </p>

          <div className="mt-3 space-y-1">
            <NavItem
              label="Dashboard"
              icon="⌂"
              onClick={() =>
                router.push("/owner")
              }
            />

            <NavItem
              label="Properties"
              icon="▦"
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
              icon="▣"
              onClick={() =>
                router.push(
                  "/owner/payments",
                )
              }
            />

            <NavItem
              label="Maintenance"
              icon="⚒"
              onClick={() =>
                router.push(
                  "/owner/maintenance",
                )
              }
            />

            <NavItem
              label="Notifications"
              icon="🔔"
              onClick={() =>
                router.push(
                  "/owner/notifications",
                )
              }
            />

            <NavItem
                label="Reports"
                icon="▥"
                onClick={() => {
                    window.location.href = "/owner/reports";
                }}
                />
          </div>

          <p className="mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Account
          </p>

          <div className="mt-3 space-y-1">
            <NavItem
              label="Settings"
              icon="⚙"
              onClick={() => {}}
            />
          </div>
        </div>

        <div className="mt-auto border-t border-slate-100 p-4">
          <div className="rounded-2xl bg-emerald-50 p-4">
            <p className="text-xs font-semibold text-emerald-700">
              RentEase Owner
            </p>

            <p className="mt-1 text-[11px] leading-5 text-emerald-600">
              Manage your rental business from one place.
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN */}

      <main className="lg:pl-64">
        {/* TOP BAR */}

        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8">
            <div className="min-w-0 flex-1">
              <div className="hidden max-w-xl items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 sm:flex">
                <span className="text-sm text-slate-400">
                  ⌕
                </span>

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search reports, tenants, invoices..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </div>

              <div className="sm:hidden">
                <p className="text-sm font-semibold text-slate-900">
                  RentEase Reports
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/owner/notifications",
                )
              }
              className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600 sm:flex"
              title="Notifications"
            >
              🔔
            </button>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-white">
                O
              </div>

              <div className="hidden sm:block">
                <p className="text-xs font-semibold text-slate-900">
                  Owner
                </p>

                <p className="text-[10px] text-slate-400">
                  Property Owner
                </p>
              </div>

              <button
                type="button"
                onClick={logout}
                className="hidden text-xs font-medium text-slate-400 hover:text-red-500 sm:block"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8">
          {/* HEADING */}

          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">
                Business Intelligence
              </p>

              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Reports
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Understand rent collection, property performance and tenant payment status.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedMonth}
                onChange={(event) =>
                  setSelectedMonth(
                    event.target.value,
                  )
                }
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-emerald-400"
              >
                {Array.from(
                  new Set(
                    [
                      getCurrentMonth(),
                      ...invoices.map(
                        (invoice) =>
                          invoice.billing_month,
                      ),
                    ].filter(Boolean),
                  ),
                )
                  .sort()
                  .reverse()
                  .map((month) => (
                    <option
                      key={month}
                      value={month}
                    >
                      {formatMonth(month)}
                    </option>
                  ))}
              </select>

              <button
                type="button"
                onClick={loadReports}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700"
              >
                ↻ Refresh
              </button>

              <button
                type="button"
                onClick={exportCSV}
                disabled={filteredInvoices.length === 0}
                className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                ↓ Export CSV
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map(
                (item) => (
                  <div
                    key={item}
                    className="h-36 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-slate-200"
                  />
                ),
              )}
            </div>
          ) : (
            <>
              {/* KPI CARDS */}

              <section className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  icon="₹"
                  title="Expected Rent"
                  value={formatCurrency(
                    expectedRent,
                  )}
                  subtitle={`${formatMonth(
                    selectedMonth,
                  )} billing`}
                  tone="slate"
                />

                <MetricCard
                  icon="✓"
                  title="Collected"
                  value={formatCurrency(
                    collectedRent,
                  )}
                  subtitle={`${collectionRate}% collection rate`}
                  tone="green"
                />

                <MetricCard
                  icon="◷"
                  title="Pending"
                  value={formatCurrency(
                    pendingRent,
                  )}
                  subtitle="Awaiting payment"
                  tone="amber"
                />

                <MetricCard
                  icon="!"
                  title="Overdue"
                  value={formatCurrency(
                    overdueRent,
                  )}
                  subtitle="Payment past due date"
                  tone="red"
                />
              </section>

              {/* COLLECTION OVERVIEW */}

              <section className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Monthly Collection
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {formatMonth(
                          selectedMonth,
                        )}
                      </p>
                    </div>

                    <div className="rounded-xl bg-emerald-50 px-3 py-2 text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                        Collection rate
                      </p>

                      <p className="text-lg font-bold text-emerald-700">
                        {collectionRate}%
                      </p>
                    </div>
                  </div>

                  <div className="mt-8">
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-3xl font-bold text-slate-900">
                          {formatCurrency(
                            collectedRent,
                          )}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          collected of{" "}
                          {formatCurrency(
                            expectedRent,
                          )}{" "}
                          expected
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{
                          width: `${Math.min(
                            collectionRate,
                            100,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="mt-7 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-emerald-50 p-4">
                      <p className="text-xs text-emerald-600">
                        Collected
                      </p>

                      <p className="mt-1 text-lg font-bold text-emerald-700">
                        {formatCurrency(
                          collectedRent,
                        )}
                      </p>
                    </div>

                    <div className="rounded-xl bg-amber-50 p-4">
                      <p className="text-xs text-amber-600">
                        Pending
                      </p>

                      <p className="mt-1 text-lg font-bold text-amber-700">
                        {formatCurrency(
                          pendingRent,
                        )}
                      </p>
                    </div>

                    <div className="rounded-xl bg-red-50 p-4">
                      <p className="text-xs text-red-600">
                        Overdue
                      </p>

                      <p className="mt-1 text-lg font-bold text-red-700">
                        {formatCurrency(
                          overdueRent,
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* OCCUPANCY */}

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Occupancy Overview
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Current property distribution
                    </p>
                  </div>

                  <div className="mt-7 flex items-center justify-center">
                    <div
                      className="relative flex h-40 w-40 items-center justify-center rounded-full"
                      style={{
                        background: `conic-gradient(#10b981 ${
                          occupancyRate * 3.6
                        }deg, #e2e8f0 ${
                          occupancyRate * 3.6
                        }deg)`,
                      }}
                    >
                      <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                        <span className="text-2xl font-bold text-slate-900">
                          {occupancyRate}%
                        </span>

                        <span className="text-[11px] text-slate-400">
                          Occupied
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm text-slate-500">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                        Occupied
                      </span>

                      <span className="font-semibold text-slate-900">
                        {occupiedUnits}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm text-slate-500">
                        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                        Available
                      </span>

                      <span className="font-semibold text-slate-900">
                        {availableUnits}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm text-slate-500">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                        Maintenance
                      </span>

                      <span className="font-semibold text-slate-900">
                        {maintenanceUnits}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* PROPERTY PERFORMANCE */}

              <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Property Performance
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Revenue and occupancy by property
                    </p>
                  </div>

                  <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                    {properties.length}{" "}
                    {properties.length === 1
                      ? "property"
                      : "properties"}
                  </span>
                </div>

                {propertyPerformance.length ===
                0 ? (
                  <div className="p-10 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl">
                      ▦
                    </div>

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No properties found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Add a property to see performance data.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px]">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/70 text-left">
                          <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Property
                          </th>

                          <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Units
                          </th>

                          <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Occupied
                          </th>

                          <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Available
                          </th>

                          <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Expected
                          </th>

                          <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Collected
                          </th>

                          <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Collection
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {propertyPerformance.map(
                          (property) => {
                            const rate =
                              property.expected >
                              0
                                ? Math.round(
                                    (property.collected /
                                      property.expected) *
                                      100,
                                  )
                                : 0;

                            return (
                              <tr
                                key={property.id}
                                className="border-b border-slate-100 last:border-0"
                              >
                                <td className="px-6 py-4">
                                  <p className="font-semibold text-slate-900">
                                    {property.name}
                                  </p>

                                  <p className="mt-0.5 text-xs text-slate-400">
                                    {property.city},{" "}
                                    {property.state}
                                  </p>
                                </td>

                                <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                                  {property.units.length}
                                </td>

                                <td className="px-4 py-4">
                                  <span className="font-semibold text-emerald-600">
                                    {
                                      property.occupied
                                    }
                                  </span>
                                </td>

                                <td className="px-4 py-4">
                                  <span className="font-semibold text-slate-700">
                                    {
                                      property.available
                                    }
                                  </span>
                                </td>

                                <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                                  {formatCurrency(
                                    property.expected,
                                  )}
                                </td>

                                <td className="px-4 py-4 text-sm font-semibold text-emerald-600">
                                  {formatCurrency(
                                    property.collected,
                                  )}
                                </td>

                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                                      <div
                                        className="h-full rounded-full bg-emerald-500"
                                        style={{
                                          width: `${Math.min(
                                            rate,
                                            100,
                                          )}%`,
                                        }}
                                      />
                                    </div>

                                    <span className="text-xs font-semibold text-slate-600">
                                      {rate}%
                                    </span>
                                  </div>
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

              {/* TENANT PAYMENT STATUS */}

              <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Tenant Payment Status
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Invoice-level payment report for{" "}
                        {formatMonth(
                          selectedMonth,
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          "ALL",
                          "PAID",
                          "PENDING",
                          "OVERDUE",
                        ] as ReportStatus[]
                      ).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() =>
                            setStatusFilter(
                              status,
                            )
                          }
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            statusFilter ===
                            status
                              ? "bg-emerald-500 text-white"
                              : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredInvoices.length ===
                0 ? (
                  <div className="p-10 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl">
                      ₹
                    </div>

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No invoices found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Try another month or status filter.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[950px]">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/70 text-left">
                          <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Tenant
                          </th>

                          <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Property / Unit
                          </th>

                          <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Invoice
                          </th>

                          <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Due Date
                          </th>

                          <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Amount
                          </th>

                          <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Status
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredInvoices.map(
                          (invoice) => {
                            const tenant =
                              tenantMap.get(
                                invoice.tenant_id,
                              );

                            const status =
                              getInvoiceStatus(
                                invoice,
                              );

                            return (
                              <tr
                                key={invoice.id}
                                className="border-b border-slate-100 last:border-0"
                              >
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-600">
                                      {getInitial(
                                        tenant?.tenant_name ||
                                          "Tenant",
                                      )}
                                    </div>

                                    <div>
                                      <p className="font-semibold text-slate-800">
                                        {tenant?.tenant_name ||
                                          "Unknown Tenant"}
                                      </p>

                                      <p className="mt-0.5 text-xs text-slate-400">
                                        {tenant?.phone ||
                                          tenant?.email ||
                                          "—"}
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                <td className="px-4 py-4">
                                  <p className="text-sm font-semibold text-slate-700">
                                    {tenant?.property_name ||
                                      "—"}
                                  </p>

                                  <p className="mt-0.5 text-xs text-slate-400">
                                    Unit{" "}
                                    {tenant?.unit_number ||
                                      "—"}{" "}
                                    ·{" "}
                                    {tenant?.unit_type ||
                                      "—"}
                                  </p>
                                </td>

                                <td className="px-4 py-4">
                                  <p className="font-mono text-xs font-semibold text-slate-600">
                                    {
                                      invoice.invoice_number
                                    }
                                  </p>
                                </td>

                                <td className="px-4 py-4 text-sm text-slate-500">
                                  {formatDate(
                                    invoice.due_date,
                                  )}
                                </td>

                                <td className="px-4 py-4 text-sm font-bold text-slate-900">
                                  {formatCurrency(
                                    invoice.amount,
                                  )}
                                </td>

                                <td className="px-6 py-4">
                                  <StatusBadge
                                    status={
                                      status
                                    }
                                  />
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

              {/* RECENT PAYMENTS */}

              <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 p-6">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Recent Successful Payments
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Latest payment activity
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/owner/payments",
                      )
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
                  >
                    View Payments →
                  </button>
                </div>

                {recentPayments.length ===
                0 ? (
                  <div className="p-8 text-center text-sm text-slate-400">
                    No successful payments yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {recentPayments.map(
                      (payment) => {
                        const tenant =
                          tenantMap.get(
                            payment.tenant_id,
                          );

                        return (
                          <div
                            key={payment.id}
                            className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                ✓
                              </div>

                              <div>
                                <p className="text-sm font-semibold text-slate-800">
                                  {tenant?.tenant_name ||
                                    "Tenant"}
                                </p>

                                <p className="mt-0.5 text-xs text-slate-400">
                                  {tenant?.property_name ||
                                    "Property"}{" "}
                                  · Unit{" "}
                                  {tenant?.unit_number ||
                                    "—"}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-6 sm:justify-end">
                              <div className="text-right">
                                <p className="text-sm font-bold text-emerald-600">
                                  {formatCurrency(
                                    Number(
                                      payment.amount ||
                                        0,
                                    ),
                                  )}
                                </p>

                                <p className="mt-0.5 text-[11px] text-slate-400">
                                  {formatDate(
                                    payment.paid_at ||
                                      payment.created_at,
                                  )}
                                </p>
                              </div>

                              <StatusBadge status="SUCCESS" />
                            </div>
                          </div>
                        );
                      },
                    )}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}