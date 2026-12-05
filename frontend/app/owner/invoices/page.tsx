"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  createInvoice,
  getOwnerInvoices,
  getOwnerTenants,
  markInvoicePaid,
} from "@/lib/api";

type Invoice = {
  id: string;
  agreement_id: string;
  tenant_id: string;
  invoice_number: string;
  billing_month: string;
  amount: number;
  due_date: string;
  paid_date: string | null;
  status: string;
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
  start_date: string;
  end_date: string;
  agreement_id: string;
  agreement_status: string;
  tenant_is_active: boolean;
};

type FilterStatus =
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

function formatMonth(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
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

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized = normalizeStatus(status);

  if (normalized === "PAID") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        PAID
      </span>
    );
  }

  if (normalized === "OVERDUE") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
        OVERDUE
      </span>
    );
  }

  if (normalized === "CREATED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        CREATED
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      PENDING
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
  type: "neutral" | "success" | "warning" | "danger";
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
      <div className="flex items-start justify-between">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${style.icon}`}
        >
          <span className={style.iconText}>
            {icon}
          </span>
        </div>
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

export default function OwnerInvoicesPage() {
  const router = useRouter();

  const [invoices, setInvoices] =
    useState<Invoice[]>([]);

  const [tenants, setTenants] =
    useState<Tenant[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState<FilterStatus>("ALL");

  const [showCreateForm, setShowCreateForm] =
    useState(false);

  const [agreementId, setAgreementId] =
    useState("");

  const [billingMonth, setBillingMonth] =
    useState("");

  const [amount, setAmount] =
    useState("");

  const [dueDate, setDueDate] =
    useState("");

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
        invoiceData,
        tenantData,
      ] = await Promise.all([
        getOwnerInvoices(),
        getOwnerTenants(),
      ]);

      setInvoices(
        Array.isArray(invoiceData)
          ? invoiceData
          : [],
      );

      setTenants(
        Array.isArray(tenantData)
          ? tenantData
          : [],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load invoices.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleTenantChange(
    selectedAgreementId: string,
  ) {
    setAgreementId(
      selectedAgreementId,
    );

    const tenant = tenants.find(
      (item) =>
        item.agreement_id ===
        selectedAgreementId,
    );

    if (tenant) {
      setAmount(
        String(tenant.monthly_rent),
      );
    } else {
      setAmount("");
    }
  }

  async function handleCreateInvoice(
    event: React.FormEvent,
  ) {
    event.preventDefault();

    if (!agreementId) {
      setError(
        "Please select a tenant.",
      );
      return;
    }

    if (!billingMonth) {
      setError(
        "Please select a billing month.",
      );
      return;
    }

    if (
      !amount ||
      Number(amount) <= 0
    ) {
      setError(
        "Please enter a valid rent amount.",
      );
      return;
    }

    if (!dueDate) {
      setError(
        "Please select a due date.",
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await await createInvoice({
        agreement_id: agreementId,
        billing_month: `${billingMonth}-01`,
        amount: Number(amount),
        due_date: dueDate,
      });

      setSuccess(
        "Rent invoice created successfully.",
      );

      setAgreementId("");
      setBillingMonth("");
      setAmount("");
      setDueDate("");

      setShowCreateForm(false);

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create invoice.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkPaid(
    invoiceId: string,
  ) {
    const confirmed =
      window.confirm(
        "Are you sure you want to mark this invoice as paid?",
      );

    if (!confirmed) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await markInvoicePaid(invoiceId);

      setSuccess(
        "Invoice marked as paid successfully.",
      );

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark invoice as paid.",
      );
    } finally {
      setSaving(false);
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
   * TENANT LOOKUP
   */

  const tenantMap = useMemo(() => {
    return new Map(
      tenants.map((tenant) => [
        tenant.tenant_id,
        tenant,
      ]),
    );
  }, [tenants]);

  /*
   * SUMMARY
   */

  const paidInvoices = invoices.filter(
    (invoice) =>
      normalizeStatus(invoice.status) ===
      "PAID",
  );

  const pendingInvoices = invoices.filter(
    (invoice) => {
      const status =
        normalizeStatus(invoice.status);

      return (
        status === "PENDING" ||
        status === "CREATED"
      );
    },
  );

  const overdueInvoices = invoices.filter(
    (invoice) =>
      normalizeStatus(invoice.status) ===
      "OVERDUE",
  );

  const totalExpected = invoices.reduce(
    (sum, invoice) =>
      sum + Number(invoice.amount || 0),
    0,
  );

  const totalCollected =
    paidInvoices.reduce(
      (sum, invoice) =>
        sum + Number(invoice.amount || 0),
      0,
    );

  const totalPending =
    pendingInvoices.reduce(
      (sum, invoice) =>
        sum + Number(invoice.amount || 0),
      0,
    );

  const totalOverdue =
    overdueInvoices.reduce(
      (sum, invoice) =>
        sum + Number(invoice.amount || 0),
      0,
    );

  /*
   * FILTERING
   */

  const filteredInvoices = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    return [...invoices]
      .filter((invoice) => {
        if (statusFilter === "ALL") {
          return true;
        }

        if (
          statusFilter === "PENDING"
        ) {
          const status =
            normalizeStatus(
              invoice.status,
            );

          return (
            status === "PENDING" ||
            status === "CREATED"
          );
        }

        return (
          normalizeStatus(
            invoice.status,
          ) === statusFilter
        );
      })
      .filter((invoice) => {
        if (!query) {
          return true;
        }

        const tenant =
          tenantMap.get(
            invoice.tenant_id,
          );

        const searchable = [
          invoice.invoice_number,
          invoice.billing_month,
          invoice.status,
          tenant?.tenant_name || "",
          tenant?.phone || "",
          tenant?.property_name || "",
          tenant?.unit_number || "",
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(query);
      })
      .sort((a, b) => {
        return (
          new Date(
            b.due_date,
          ).getTime() -
          new Date(
            a.due_date,
          ).getTime()
        );
      });
  }, [
    invoices,
    search,
    statusFilter,
    tenantMap,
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
                Loading invoices...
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
                active
                onClick={() =>
                  router.push(
                    "/owner/invoices",
                  )
                }
              />

              <SidebarItem
                label="Payments"
                icon="▣"
                onClick={() =>
                  router.push(
                    "/owner/invoices",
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
                      placeholder="Search invoices, tenants, units..."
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
            {/* PAGE HEADER */}

            <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
                  Rent Management
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Invoices
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Create, track and manage monthly
                  rent invoices for your tenants.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(
                    !showCreateForm,
                  );

                  setError("");
                  setSuccess("");
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <span className="text-lg">
                  +
                </span>

                Create Invoice
              </button>
            </div>

            {/* MESSAGES */}

            {error && (
              <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                <span className="text-lg">
                  ⚠
                </span>

                <div className="flex-1">
                  <div className="font-semibold">
                    Something went wrong
                  </div>

                  <div className="mt-1">
                    {error}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setError("")
                  }
                  className="text-red-400 hover:text-red-600"
                >
                  ×
                </button>
              </div>
            )}

            {success && (
              <div className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
                <span className="text-lg">
                  ✓
                </span>

                <div className="flex-1">
                  <div className="font-semibold">
                    Success
                  </div>

                  <div className="mt-1">
                    {success}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSuccess("")
                  }
                  className="text-emerald-400 hover:text-emerald-600"
                >
                  ×
                </button>
              </div>
            )}

            {/* SUMMARY */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                title="Total Invoices"
                value={invoices.length}
                subtitle={formatCurrency(
                  totalExpected,
                )}
                icon="🧾"
                type="neutral"
              />

              <SummaryCard
                title="Collected"
                value={formatCurrency(
                  totalCollected,
                )}
                subtitle={`${paidInvoices.length} paid invoices`}
                icon="✓"
                type="success"
              />

              <SummaryCard
                title="Pending"
                value={formatCurrency(
                  totalPending,
                )}
                subtitle={`${pendingInvoices.length} invoices awaiting payment`}
                icon="◷"
                type="warning"
              />

              <SummaryCard
                title="Overdue"
                value={formatCurrency(
                  totalOverdue,
                )}
                subtitle={`${overdueInvoices.length} invoices overdue`}
                icon="!"
                type="danger"
              />
            </div>

            {/* CREATE INVOICE */}

            {showCreateForm && (
              <section className="mt-5 rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                        🧾
                      </div>

                      <div>
                        <h2 className="font-bold text-slate-900">
                          Create Rent Invoice
                        </h2>

                        <p className="text-xs text-slate-400">
                          Generate a monthly invoice
                          for an active tenant.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setShowCreateForm(
                        false,
                      )
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-xl text-slate-400 hover:bg-slate-50 hover:text-slate-700"
                  >
                    ×
                  </button>
                </div>

                <form
                  onSubmit={
                    handleCreateInvoice
                  }
                >
                  <div className="grid gap-5 md:grid-cols-2">
                    {/* TENANT */}

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Tenant
                      </label>

                      <select
                        value={agreementId}
                        onChange={(event) =>
                          handleTenantChange(
                            event.target.value,
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50"
                        required
                      >
                        <option value="">
                          Select tenant
                        </option>

                        {tenants
                          .filter(
                            (tenant) =>
                              tenant.agreement_status ===
                                "ACTIVE" &&
                              tenant.tenant_is_active,
                          )
                          .map((tenant) => (
                            <option
                              key={
                                tenant.agreement_id
                              }
                              value={
                                tenant.agreement_id
                              }
                            >
                              {
                                tenant.tenant_name
                              }{" "}
                              · Unit{" "}
                              {
                                tenant.unit_number
                              }
                            </option>
                          ))}
                      </select>
                    </div>

                    {/* BILLING MONTH */}

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Billing Month
                      </label>

                      <input
                        type="month"
                        value={billingMonth}
                        onChange={(event) =>
                          setBillingMonth(
                            event.target.value,
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50"
                        required
                      />
                    </div>

                    {/* AMOUNT */}

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Rent Amount
                      </label>

                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                          ₹
                        </span>

                        <input
                          type="number"
                          min="1"
                          value={amount}
                          onChange={(event) =>
                            setAmount(
                              event.target.value,
                            )
                          }
                          placeholder="7000"
                          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-4 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50"
                          required
                        />
                      </div>
                    </div>

                    {/* DUE DATE */}

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Due Date
                      </label>

                      <input
                        type="date"
                        value={dueDate}
                        onChange={(event) =>
                          setDueDate(
                            event.target.value,
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50"
                        required
                      />
                    </div>
                  </div>

                  {/* SELECTED TENANT PREVIEW */}

                  {agreementId && (
                    <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                      {(() => {
                        const tenant =
                          tenants.find(
                            (item) =>
                              item.agreement_id ===
                              agreementId,
                          );

                        if (!tenant) {
                          return null;
                        }

                        return (
                          <div className="flex flex-wrap items-center gap-4">
                            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white font-bold text-emerald-700 shadow-sm">
                              {getInitial(
                                tenant.tenant_name,
                              )}
                            </div>

                            <div>
                              <div className="text-sm font-bold text-slate-800">
                                {
                                  tenant.tenant_name
                                }
                              </div>

                              <div className="mt-1 text-xs text-slate-500">
                                {
                                  tenant.property_name
                                }{" "}
                                · Unit{" "}
                                {
                                  tenant.unit_number
                                }{" "}
                                ·{" "}
                                {tenant.unit_type}
                              </div>
                            </div>

                            <div className="ml-auto text-right">
                              <div className="text-xs text-slate-400">
                                Monthly Rent
                              </div>

                              <div className="text-sm font-bold text-emerald-700">
                                {formatCurrency(
                                  tenant.monthly_rent,
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* FORM ACTIONS */}

                  <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() =>
                        setShowCreateForm(
                          false,
                        )
                      }
                      className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving
                        ? "Creating..."
                        : "Create Invoice"}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* FILTERS */}

            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      "ALL",
                      "PAID",
                      "PENDING",
                      "OVERDUE",
                    ] as FilterStatus[]
                  ).map((filter) => {
                    const active =
                      statusFilter ===
                      filter;

                    const count =
                      filter === "ALL"
                        ? invoices.length
                        : filter ===
                            "PAID"
                          ? paidInvoices.length
                          : filter ===
                              "PENDING"
                            ? pendingInvoices.length
                            : overdueInvoices.length;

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
                              "PAID"
                            ? "Paid"
                            : filter ===
                                "PENDING"
                              ? "Pending"
                              : "Overdue"}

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
                      placeholder="Search invoices..."
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-400"
                    />
                  </div>

                  <span className="hidden text-xs text-slate-400 sm:block">
                    {filteredInvoices.length}{" "}
                    result
                    {filteredInvoices.length ===
                    1
                      ? ""
                      : "s"}
                  </span>
                </div>
              </div>
            </section>

            {/* INVOICE TABLE */}

            <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                    🧾
                  </div>

                  <div>
                    <h2 className="font-bold text-slate-900">
                      Invoice History
                    </h2>

                    <p className="text-xs text-slate-400">
                      All rental invoices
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

              {filteredInvoices.length ===
              0 ? (
                <div className="flex min-h-[350px] flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-4xl">
                    🧾
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-slate-800">
                    {invoices.length ===
                    0
                      ? "No invoices yet"
                      : "No matching invoices"}
                  </h3>

                  <p className="mt-2 max-w-md text-sm text-slate-400">
                    {invoices.length ===
                    0
                      ? "Create your first monthly rent invoice to start tracking payments."
                      : "Try changing the status filter or search term."}
                  </p>

                  {invoices.length ===
                    0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setShowCreateForm(
                          true,
                        )
                      }
                      className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      + Create Invoice
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1050px]">
                    <thead>
                      <tr className="bg-slate-50 text-left">
                        <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Invoice
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Tenant
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Property / Unit
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Billing
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Amount
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Due Date
                        </th>

                        <th className="px-4 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Status
                        </th>

                        <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Action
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
                            normalizeStatus(
                              invoice.status,
                            );

                          return (
                            <tr
                              key={
                                invoice.id
                              }
                              className="border-t border-slate-100 transition hover:bg-slate-50"
                            >
                              {/* INVOICE */}

                              <td className="px-6 py-5">
                                <div className="font-semibold text-slate-800">
                                  {
                                    invoice.invoice_number
                                  }
                                </div>

                                <div className="mt-1 text-[11px] text-slate-400">
                                  ID{" "}
                                  {invoice.id.slice(
                                    0,
                                    8,
                                  )}
                                </div>
                              </td>

                              {/* TENANT */}

                              <td className="px-4 py-5">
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

                              {/* BILLING */}

                              <td className="px-4 py-5">
                                <div className="text-sm font-medium text-slate-700">
                                  {formatMonth(
                                    invoice.billing_month,
                                  )}
                                </div>

                                {invoice.paid_date && (
                                  <div className="mt-1 text-xs text-emerald-600">
                                    Paid{" "}
                                    {formatDate(
                                      invoice.paid_date,
                                    )}
                                  </div>
                                )}
                              </td>

                              {/* AMOUNT */}

                              <td className="px-4 py-5">
                                <div className="text-sm font-bold text-slate-800">
                                  {formatCurrency(
                                    invoice.amount,
                                  )}
                                </div>
                              </td>

                              {/* DUE */}

                              <td className="px-4 py-5">
                                <div className="text-sm text-slate-600">
                                  {formatDate(
                                    invoice.due_date,
                                  )}
                                </div>
                              </td>

                              {/* STATUS */}

                              <td className="px-4 py-5">
                                <StatusBadge
                                  status={
                                    invoice.status
                                  }
                                />
                              </td>

                              {/* ACTION */}

                              <td className="px-6 py-5">
                                {status ===
                                  "PENDING" ||
                                status ===
                                  "OVERDUE" ||
                                status ===
                                  "CREATED" ? (
                                  <button
                                    type="button"
                                    disabled={
                                      saving
                                    }
                                    onClick={() =>
                                      handleMarkPaid(
                                        invoice.id,
                                      )
                                    }
                                    className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    Mark Paid
                                  </button>
                                ) : (
                                  <span className="text-xs font-medium text-slate-400">
                                    Completed
                                  </span>
                                )}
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

            {/* COLLECTION SUMMARY */}

            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-bold text-slate-900">
                    Collection Summary
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    Overall invoice collection
                    performance
                  </p>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-400">
                    Collection Rate
                  </div>

                  <div className="text-2xl font-bold text-emerald-600">
                    {totalExpected > 0
                      ? Math.min(
                          100,
                          Math.round(
                            (totalCollected /
                              totalExpected) *
                              100,
                          ),
                        )
                      : 0}
                    %
                  </div>
                </div>
              </div>

              <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-700"
                  style={{
                    width: `${
                      totalExpected > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (totalCollected /
                                totalExpected) *
                                100,
                            ),
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-emerald-50 p-4">
                  <div className="text-xs text-emerald-600">
                    Collected
                  </div>

                  <div className="mt-1 text-lg font-bold text-emerald-700">
                    {formatCurrency(
                      totalCollected,
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-amber-50 p-4">
                  <div className="text-xs text-amber-600">
                    Pending
                  </div>

                  <div className="mt-1 text-lg font-bold text-amber-700">
                    {formatCurrency(
                      totalPending,
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-red-50 p-4">
                  <div className="text-xs text-red-500">
                    Overdue
                  </div>

                  <div className="mt-1 text-lg font-bold text-red-600">
                    {formatCurrency(
                      totalOverdue,
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}