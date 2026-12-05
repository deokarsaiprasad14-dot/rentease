"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  getOwnerPayments,
  getOwnerTenants,
  getOwnerInvoices,
} from "@/lib/api";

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
  updated_at: string;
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
  paid_date?: string | null;
  status: string;
};

type PaymentFilter =
  | "ALL"
  | "SUCCESS"
  | "PENDING"
  | "FAILED"
  | "REFUNDED";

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

function formatDateTime(
  value: string | null | undefined,
) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitial(name: string) {
  return (
    name?.trim()?.charAt(0)?.toUpperCase() ||
    "T"
  );
}

function normalizeStatus(status: string) {
  return String(status || "").toUpperCase();
}

function formatPaymentMethod(
  method: string,
) {
  const normalized = normalizeStatus(method);

  switch (normalized) {
    case "RAZORPAY":
      return "Razorpay";

    case "BANK_TRANSFER":
      return "Bank Transfer";

    case "CASH":
      return "Cash";

    case "UPI":
      return "UPI";

    case "CARD":
      return "Card";

    case "NET_BANKING":
      return "Net Banking";

    default:
      return method || "—";
  }
}

function PaymentStatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized = normalizeStatus(status);

  if (
    normalized === "SUCCESS" ||
    normalized === "PAID"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        SUCCESS
      </span>
    );
  }

  if (
    normalized === "PENDING" ||
    normalized === "CREATED"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        PENDING
      </span>
    );
  }

  if (normalized === "FAILED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
        FAILED
      </span>
    );
  }

  if (normalized === "REFUNDED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        REFUNDED
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      {normalized || "UNKNOWN"}
    </span>
  );
}

function SidebarItem({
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
          ? "bg-emerald-50 text-emerald-700"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <span className="w-5 text-center text-base">
        {icon}
      </span>

      <span>{label}</span>
    </button>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
  icon,
  type,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: string;
  type:
    | "neutral"
    | "success"
    | "warning"
    | "danger";
}) {
  const styles = {
    neutral: {
      border: "border-slate-200",
      icon: "bg-slate-50",
      iconText: "text-slate-600",
      value: "text-slate-900",
    },

    success: {
      border: "border-emerald-100",
      icon: "bg-emerald-50",
      iconText: "text-emerald-600",
      value: "text-emerald-700",
    },

    warning: {
      border: "border-amber-100",
      icon: "bg-amber-50",
      iconText: "text-amber-600",
      value: "text-amber-700",
    },

    danger: {
      border: "border-red-100",
      icon: "bg-red-50",
      iconText: "text-red-600",
      value: "text-red-600",
    },
  };

  const style = styles[type];

  return (
    <div
      className={`rounded-2xl border bg-white p-5 shadow-sm ${style.border}`}
    >
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-xl ${style.icon}`}
      >
        <span className={style.iconText}>
          {icon}
        </span>
      </div>

      <p className="mt-5 text-sm text-slate-500">
        {title}
      </p>

      <p
        className={`mt-1 text-2xl font-bold ${style.value}`}
      >
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

export default function OwnerPaymentsPage() {
  const router = useRouter();

  const [payments, setPayments] =
    useState<Payment[]>([]);

  const [tenants, setTenants] =
    useState<Tenant[]>([]);

  const [invoices, setInvoices] =
    useState<Invoice[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState<PaymentFilter>("ALL");

  const [selectedPayment, setSelectedPayment] =
    useState<Payment | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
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
        paymentData,
        tenantData,
        invoiceData,
      ] = await Promise.all([
        getOwnerPayments(),
        getOwnerTenants(),
        getOwnerInvoices(),
      ]);

      setPayments(
        Array.isArray(paymentData)
          ? paymentData
          : [],
      );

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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load payment history.",
      );
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem(
      "access_token",
    );

    localStorage.removeItem(
      "refresh_token",
    );

    router.push("/login");
  }

  /*
   * LOOKUPS
   */

  const tenantMap = useMemo(() => {
    return new Map(
      tenants.map((tenant) => [
        tenant.tenant_id,
        tenant,
      ]),
    );
  }, [tenants]);

  const invoiceMap = useMemo(() => {
    return new Map(
      invoices.map((invoice) => [
        invoice.id,
        invoice,
      ]),
    );
  }, [invoices]);

  /*
   * STATUS GROUPS
   */

  const successfulPayments =
    payments.filter((payment) => {
      const status =
        normalizeStatus(payment.status);

      return (
        status === "SUCCESS" ||
        status === "PAID"
      );
    });

  const pendingPayments =
    payments.filter((payment) => {
      const status =
        normalizeStatus(payment.status);

      return (
        status === "PENDING" ||
        status === "CREATED"
      );
    });

  const failedPayments =
    payments.filter(
      (payment) =>
        normalizeStatus(payment.status) ===
        "FAILED",
    );

  const refundedPayments =
    payments.filter(
      (payment) =>
        normalizeStatus(payment.status) ===
        "REFUNDED",
    );

  /*
   * AMOUNTS
   */

  const totalAmount = payments.reduce(
    (sum, payment) =>
      sum + Number(payment.amount || 0),
    0,
  );

  const successfulAmount =
    successfulPayments.reduce(
      (sum, payment) =>
        sum + Number(payment.amount || 0),
      0,
    );

  const pendingAmount =
    pendingPayments.reduce(
      (sum, payment) =>
        sum + Number(payment.amount || 0),
      0,
    );

  const failedAmount =
    failedPayments.reduce(
      (sum, payment) =>
        sum + Number(payment.amount || 0),
      0,
    );

  /*
   * FILTER
   */

  const filteredPayments = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    return [...payments]
      .filter((payment) => {
        if (statusFilter === "ALL") {
          return true;
        }

        const status =
          normalizeStatus(payment.status);

        if (
          statusFilter === "SUCCESS"
        ) {
          return (
            status === "SUCCESS" ||
            status === "PAID"
          );
        }

        return status === statusFilter;
      })
      .filter((payment) => {
        if (!query) {
          return true;
        }

        const tenant =
          tenantMap.get(
            payment.tenant_id,
          );

        const invoice =
          invoiceMap.get(
            payment.invoice_id,
          );

        const searchable = [
          payment.id,
          payment.invoice_id,
          payment.gateway_payment_id ||
            "",
          payment.gateway_order_id ||
            "",
          payment.payment_method,
          payment.status,
          tenant?.tenant_name || "",
          tenant?.phone || "",
          tenant?.email || "",
          tenant?.property_name || "",
          tenant?.unit_number || "",
          invoice?.invoice_number || "",
          invoice?.billing_month || "",
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(
          query,
        );
      })
      .sort((a, b) => {
        const aTime = new Date(
          a.paid_at ||
            a.created_at,
        ).getTime();

        const bTime = new Date(
          b.paid_at ||
            b.created_at,
        ).getTime();

        return bTime - aTime;
      });
  }, [
    payments,
    search,
    statusFilter,
    tenantMap,
    invoiceMap,
  ]);

  /*
   * LOADING
   */

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7faf9]">
        <div className="flex min-h-screen items-center justify-center">
          <div className="rounded-2xl border border-slate-200 bg-white px-8 py-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />

              <span className="text-sm font-medium text-slate-600">
                Loading payments...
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
                🏠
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
              <SidebarItem
                label="Dashboard"
                icon="⌂"
                onClick={() =>
                  router.push("/owner")
                }
              />

              <SidebarItem
                label="Properties"
                icon="▦"
                onClick={() =>
                  router.push(
                    "/owner/properties",
                  )
                }
              />

              <SidebarItem
                label="Tenants"
                icon="♙"
                onClick={() =>
                  router.push(
                    "/owner/tenants",
                  )
                }
              />

              <SidebarItem
                label="Invoices"
                icon="▤"
                onClick={() =>
                  router.push(
                    "/owner/invoices",
                  )
                }
              />

              <SidebarItem
                label="Payments"
                icon="▣"
                active
                onClick={() =>
                  router.push(
                    "/owner/payments",
                  )
                }
              />

              <SidebarItem
                label="Maintenance"
                icon="⚒"
                onClick={() =>
                  router.push(
                    "/owner/maintenance",
                  )
                }
              />

              <SidebarItem
                label="Reports"
                icon="▥"
                onClick={() =>
                  router.push("/owner/reports")
                }
              />
            </div>

            <div className="mb-3 mt-8 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Account
            </div>

            <SidebarItem
              label="Settings"
              icon="⚙"
              onClick={() => {}}
            />
          </div>

          <div className="mt-auto p-4">
            <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
                👑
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

          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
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
                      ⌕
                    </span>

                    <input
                      value={search}
                      onChange={(event) =>
                        setSearch(
                          event.target.value,
                        )
                      }
                      placeholder="Search payments, tenants, invoices..."
                      className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={loadData}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-lg text-slate-500 transition hover:bg-slate-50"
                  title="Refresh"
                >
                  ↻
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
                    className="hidden text-xs font-medium text-slate-400 transition hover:text-red-500 md:block"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </header>

          {/* CONTENT */}

          <div className="mx-auto max-w-[1500px] px-5 py-7 sm:px-7 xl:px-10">
            {/* HEADER */}

            <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
                  Financial Management
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Payments
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Track rent payments and gateway
                  transactions across your properties.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    "/owner/invoices",
                  )
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                <span>🧾</span>
                Manage Invoices
              </button>
            </div>

            {/* ERROR */}

            {error && (
              <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                <span className="text-lg">
                  ⚠
                </span>

                <div className="flex-1">
                  <div className="font-semibold">
                    Unable to load payments
                  </div>

                  <div className="mt-1">
                    {error}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={loadData}
                  className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-red-600 shadow-sm"
                >
                  Retry
                </button>
              </div>
            )}

            {/* SUMMARY */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                title="Total Payments"
                value={payments.length}
                subtitle={formatCurrency(
                  totalAmount,
                )}
                icon="💳"
                type="neutral"
              />

              <SummaryCard
                title="Successful"
                value={formatCurrency(
                  successfulAmount,
                )}
                subtitle={`${successfulPayments.length} successful payments`}
                icon="✓"
                type="success"
              />

              <SummaryCard
                title="Pending"
                value={formatCurrency(
                  pendingAmount,
                )}
                subtitle={`${pendingPayments.length} pending payments`}
                icon="◷"
                type="warning"
              />

              <SummaryCard
                title="Failed"
                value={formatCurrency(
                  failedAmount,
                )}
                subtitle={`${failedPayments.length} failed payments`}
                icon="!"
                type="danger"
              />
            </div>

            {/* PAYMENT HEALTH */}

            <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Payment Overview
                    </h2>

                    <p className="mt-1 text-xs text-slate-400">
                      Current payment distribution
                    </p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
                    📊
                  </div>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter(
                        "SUCCESS",
                      )
                    }
                    className="rounded-xl bg-emerald-50 p-4 text-left transition hover:bg-emerald-100"
                  >
                    <div className="text-xs text-emerald-600">
                      Successful
                    </div>

                    <div className="mt-1 text-xl font-bold text-emerald-700">
                      {successfulPayments.length}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter(
                        "PENDING",
                      )
                    }
                    className="rounded-xl bg-amber-50 p-4 text-left transition hover:bg-amber-100"
                  >
                    <div className="text-xs text-amber-600">
                      Pending
                    </div>

                    <div className="mt-1 text-xl font-bold text-amber-700">
                      {pendingPayments.length}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter(
                        "FAILED",
                      )
                    }
                    className="rounded-xl bg-red-50 p-4 text-left transition hover:bg-red-100"
                  >
                    <div className="text-xs text-red-500">
                      Failed
                    </div>

                    <div className="mt-1 text-xl font-bold text-red-600">
                      {failedPayments.length}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter(
                        "REFUNDED",
                      )
                    }
                    className="rounded-xl bg-slate-50 p-4 text-left transition hover:bg-slate-100"
                  >
                    <div className="text-xs text-slate-500">
                      Refunded
                    </div>

                    <div className="mt-1 text-xl font-bold text-slate-700">
                      {refundedPayments.length}
                    </div>
                  </button>
                </div>
              </section>

              {/* COLLECTION RATE */}

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
                    📈
                  </div>

                  <div>
                    <h2 className="font-bold text-slate-900">
                      Success Rate
                    </h2>

                    <p className="text-xs text-slate-400">
                      Payment completion
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-5">
                  <div
                    className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
                    style={{
                      background: `conic-gradient(#10b981 ${
                        payments.length > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (successfulPayments.length /
                                  payments.length) *
                                  100,
                              ),
                            )
                          : 0
                      }% * 3.6deg, #e2e8f0 0deg)`,
                    }}
                  >
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white">
                      <span className="text-xl font-bold text-slate-900">
                        {payments.length >
                        0
                          ? Math.min(
                              100,
                              Math.round(
                                (successfulPayments.length /
                                  payments.length) *
                                  100,
                              ),
                            )
                          : 0}
                        %
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="text-sm font-semibold text-slate-800">
                      {successfulPayments.length}{" "}
                      of{" "}
                      {payments.length} payments
                    </div>

                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      Successful payments
                      completed through the
                      RentEase payment system.
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* FILTERS */}

            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      "ALL",
                      "SUCCESS",
                      "PENDING",
                      "FAILED",
                      "REFUNDED",
                    ] as PaymentFilter[]
                  ).map((filter) => {
                    const active =
                      statusFilter ===
                      filter;

                    let count =
                      payments.length;

                    if (
                      filter ===
                      "SUCCESS"
                    ) {
                      count =
                        successfulPayments.length;
                    }

                    if (
                      filter ===
                      "PENDING"
                    ) {
                      count =
                        pendingPayments.length;
                    }

                    if (
                      filter ===
                      "FAILED"
                    ) {
                      count =
                        failedPayments.length;
                    }

                    if (
                      filter ===
                      "REFUNDED"
                    ) {
                      count =
                        refundedPayments.length;
                    }

                    return (
                      <button
                        key={filter}
                        type="button"
                        onClick={() =>
                          setStatusFilter(
                            filter,
                          )
                        }
                        className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                          active
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {filter ===
                        "ALL"
                          ? "All"
                          : filter ===
                              "SUCCESS"
                            ? "Successful"
                            : filter ===
                                "PENDING"
                              ? "Pending"
                              : filter ===
                                  "FAILED"
                                ? "Failed"
                                : "Refunded"}

                        <span
                          className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] ${
                            active
                              ? "bg-white/20"
                              : "bg-white"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3">
                  <div className="relative md:hidden">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      ⌕
                    </span>

                    <input
                      value={search}
                      onChange={(event) =>
                        setSearch(
                          event.target.value,
                        )
                      }
                      placeholder="Search payments..."
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-400"
                    />
                  </div>

                  <span className="hidden text-xs text-slate-400 sm:block">
                    {filteredPayments.length}{" "}
                    result
                    {filteredPayments.length ===
                    1
                      ? ""
                      : "s"}
                  </span>
                </div>
              </div>
            </section>

            {/* PAYMENT TABLE */}

            <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                    💳
                  </div>

                  <div>
                    <h2 className="font-bold text-slate-900">
                      Payment History
                    </h2>

                    <p className="text-xs text-slate-400">
                      All payment transactions
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={loadData}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  ↻ Refresh
                </button>
              </div>

              {filteredPayments.length ===
              0 ? (
                <div className="flex min-h-[380px] flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-4xl">
                    💳
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-slate-800">
                    {payments.length ===
                    0
                      ? "No payments yet"
                      : "No matching payments"}
                  </h3>

                  <p className="mt-2 max-w-md text-sm text-slate-400">
                    {payments.length ===
                    0
                      ? "Successful tenant payments will appear here automatically."
                      : "Try changing the payment filter or search term."}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1250px]">
                    <thead>
                      <tr className="bg-slate-50 text-left">
                        <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Tenant
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Property / Unit
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Invoice
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Amount
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Method
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Payment Date
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Status
                        </th>

                        <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Details
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredPayments.map(
                        (payment) => {
                          const tenant =
                            tenantMap.get(
                              payment.tenant_id,
                            );

                          const invoice =
                            invoiceMap.get(
                              payment.invoice_id,
                            );

                          return (
                            <tr
                              key={
                                payment.id
                              }
                              className="border-t border-slate-100 transition hover:bg-slate-50"
                            >
                              {/* TENANT */}

                              <td className="px-6 py-5">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                                    {getInitial(
                                      tenant?.tenant_name ||
                                        "Tenant",
                                    )}
                                  </div>

                                  <div>
                                    <div className="font-semibold text-slate-800">
                                      {tenant?.tenant_name ||
                                        "Unknown tenant"}
                                    </div>

                                    <div className="mt-1 text-xs text-slate-400">
                                      {tenant?.phone ||
                                        tenant?.email ||
                                        "—"}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* PROPERTY */}

                              <td className="px-4 py-5">
                                <div className="font-medium text-slate-700">
                                  {tenant?.property_name ||
                                    "—"}
                                </div>

                                <div className="mt-1 text-xs text-slate-400">
                                  Unit{" "}
                                  {tenant?.unit_number ||
                                    "—"}{" "}
                                  ·{" "}
                                  {tenant?.unit_type ||
                                    ""}
                                </div>
                              </td>

                              {/* INVOICE */}

                              <td className="px-4 py-5">
                                <div className="font-medium text-slate-700">
                                  {invoice?.invoice_number ||
                                    payment.invoice_id.slice(
                                      0,
                                      8,
                                    )}
                                </div>

                                {invoice?.billing_month && (
                                  <div className="mt-1 text-xs text-slate-400">
                                    {new Date(
                                      invoice.billing_month,
                                    ).toLocaleDateString(
                                      "en-IN",
                                      {
                                        month: "short",
                                        year: "numeric",
                                      },
                                    )}
                                  </div>
                                )}
                              </td>

                              {/* AMOUNT */}

                              <td className="px-4 py-5">
                                <div className="text-sm font-bold text-slate-800">
                                  {formatCurrency(
                                    payment.amount,
                                  )}
                                </div>
                              </td>

                              {/* METHOD */}

                              <td className="px-4 py-5">
                                <div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                                  {normalizeStatus(
                                    payment.payment_method,
                                  ) ===
                                  "RAZORPAY"
                                    ? "◈"
                                    : "▣"}

                                  {formatPaymentMethod(
                                    payment.payment_method,
                                  )}
                                </div>
                              </td>

                              {/* DATE */}

                              <td className="px-4 py-5">
                                <div className="text-sm text-slate-600">
                                  {formatDate(
                                    payment.paid_at ||
                                      payment.created_at,
                                  )}
                                </div>

                                <div className="mt-1 text-[11px] text-slate-400">
                                  {formatDateTime(
                                    payment.paid_at ||
                                      payment.created_at,
                                  ).split(
                                    ",",
                                  )[1] ||
                                    ""}
                                </div>
                              </td>

                              {/* STATUS */}

                              <td className="px-4 py-5">
                                <PaymentStatusBadge
                                  status={
                                    payment.status
                                  }
                                />
                              </td>

                              {/* DETAILS */}

                              <td className="px-6 py-5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedPayment(
                                      payment,
                                    )
                                  }
                                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                                >
                                  View
                                </button>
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

            {/* FOOTER INFO */}

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
                    🔐
                  </div>

                  <div>
                    <div className="text-sm font-bold text-slate-800">
                      Verified Payments
                    </div>

                    <div className="mt-1 text-xs text-slate-400">
                      Gateway payments are verified
                      by the backend.
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50">
                    💰
                  </div>

                  <div>
                    <div className="text-sm font-bold text-slate-800">
                      Total Collected
                    </div>

                    <div className="mt-1 text-sm font-bold text-emerald-600">
                      {formatCurrency(
                        successfulAmount,
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50">
                    🔗
                  </div>

                  <div>
                    <div className="text-sm font-bold text-slate-800">
                      Gateway Transactions
                    </div>

                    <div className="mt-1 text-xs text-slate-400">
                      Razorpay references are
                      available in payment details.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* PAYMENT DETAILS MODAL */}

      {selectedPayment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-5 backdrop-blur-sm"
          onClick={() =>
            setSelectedPayment(null)
          }
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                  💳
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Payment Details
                  </h2>

                  <p className="text-xs text-slate-400">
                    Transaction information
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedPayment(null)
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl text-xl text-slate-400 hover:bg-slate-50 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <div className="p-6">
              {(() => {
                const tenant =
                  tenantMap.get(
                    selectedPayment.tenant_id,
                  );

                const invoice =
                  invoiceMap.get(
                    selectedPayment.invoice_id,
                  );

                return (
                  <>
                    {/* AMOUNT */}

                    <div className="rounded-2xl bg-emerald-50 p-5 text-center">
                      <div className="text-xs font-medium text-emerald-600">
                        Payment Amount
                      </div>

                      <div className="mt-1 text-3xl font-bold text-emerald-700">
                        {formatCurrency(
                          selectedPayment.amount,
                        )}
                      </div>

                      <div className="mt-3">
                        <PaymentStatusBadge
                          status={
                            selectedPayment.status
                          }
                        />
                      </div>
                    </div>

                    {/* TENANT */}

                    <div className="mt-5 rounded-2xl border border-slate-200 p-5">
                      <div className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">
                        Tenant
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                          {getInitial(
                            tenant?.tenant_name ||
                              "Tenant",
                          )}
                        </div>

                        <div>
                          <div className="font-semibold text-slate-800">
                            {tenant?.tenant_name ||
                              "Unknown tenant"}
                          </div>

                          <div className="mt-1 text-xs text-slate-400">
                            {tenant?.email ||
                              "—"}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-slate-50 p-3">
                          <div className="text-[11px] text-slate-400">
                            Phone
                          </div>

                          <div className="mt-1 text-sm font-medium text-slate-700">
                            {tenant?.phone ||
                              "—"}
                          </div>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-3">
                          <div className="text-[11px] text-slate-400">
                            Property / Unit
                          </div>

                          <div className="mt-1 text-sm font-medium text-slate-700">
                            {tenant?.property_name ||
                              "—"}{" "}
                            · Unit{" "}
                            {tenant?.unit_number ||
                              "—"}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* TRANSACTION */}

                    <div className="mt-5 rounded-2xl border border-slate-200 p-5">
                      <div className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">
                        Transaction
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <span className="text-sm text-slate-400">
                            Payment ID
                          </span>

                          <span className="max-w-[280px] break-all text-right text-sm font-medium text-slate-700">
                            {
                              selectedPayment.id
                            }
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <span className="text-sm text-slate-400">
                            Invoice
                          </span>

                          <span className="text-right text-sm font-medium text-slate-700">
                            {invoice?.invoice_number ||
                              selectedPayment.invoice_id}
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <span className="text-sm text-slate-400">
                            Method
                          </span>

                          <span className="text-right text-sm font-semibold text-slate-700">
                            {formatPaymentMethod(
                              selectedPayment.payment_method,
                            )}
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <span className="text-sm text-slate-400">
                            Payment Date
                          </span>

                          <span className="text-right text-sm font-medium text-slate-700">
                            {formatDateTime(
                              selectedPayment.paid_at ||
                                selectedPayment.created_at,
                            )}
                          </span>
                        </div>

                        {selectedPayment.gateway_order_id && (
                          <div className="flex items-start justify-between gap-4">
                            <span className="text-sm text-slate-400">
                              Gateway Order
                            </span>

                            <span className="max-w-[280px] break-all text-right text-sm font-medium text-slate-700">
                              {
                                selectedPayment.gateway_order_id
                              }
                            </span>
                          </div>
                        )}

                        {selectedPayment.gateway_payment_id && (
                          <div className="flex items-start justify-between gap-4">
                            <span className="text-sm text-slate-400">
                              Gateway Payment
                            </span>

                            <span className="max-w-[280px] break-all text-right text-sm font-medium text-slate-700">
                              {
                                selectedPayment.gateway_payment_id
                              }
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* CLOSE */}

                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPayment(
                          null,
                        )
                      }
                      className="mt-5 w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      Close
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}