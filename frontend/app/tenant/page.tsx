"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getTenantDashboard,
  getNotifications,
} from "@/lib/api";

type Rental = {
  agreement_id: string;
  property_id: string;
  property_name: string;
  property_type: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  unit_id: string;
  unit_number: string;
  unit_type: string;
  monthly_rent: number;
  security_deposit: number;
  start_date: string;
  end_date: string;
  status: string;
};

type Invoice = {
  id: string;
  invoice_number: string;
  billing_month: string;
  amount: number;
  due_date: string;
  paid_date?: string | null;
  status: string;
};

type Notification = {
  id: string;
  title: string;
  message: string;
  created_at: string;
  is_read?: boolean;
};

type TenantDashboardData = {
  has_active_rental: boolean;
  rental: Rental | null;
  latest_invoice: Invoice | null;
};

export default function TenantDashboard() {
  const router = useRouter();

  const [dashboard, setDashboard] =
    useState<TenantDashboardData | null>(null);

  const [notifications, setNotifications] =
    useState<Notification[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [notificationsLoading, setNotificationsLoading] =
    useState(true);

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

    setLoading(true);
    setError("");

    /*
     * Dashboard is the important request.
     *
     * We deliberately do NOT wait for notifications.
     */
    try {
      const dashboardData =
        await getTenantDashboard();

      setDashboard(dashboardData);
    } catch (err) {
      console.error(
        "Tenant dashboard error:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your rental information.",
      );
    } finally {
      setLoading(false);
    }

    /*
     * Notifications are loaded independently.
     *
     * If notifications fail, the dashboard still works.
     */
    try {
      setNotificationsLoading(true);

      const notificationData =
        await getNotifications();

      const notificationList =
        Array.isArray(notificationData)
          ? notificationData
          : notificationData?.notifications || [];

      setNotifications(
        notificationList.slice(0, 5),
      );
    } catch (err) {
      console.error(
        "Notification loading error:",
        err,
      );

      setNotifications([]);
    } finally {
      setNotificationsLoading(false);
    }
  }

  function formatMoney(
    amount?: number | null,
  ) {
    if (
      amount === undefined ||
      amount === null
    ) {
      return "₹0";
    }

    return `₹${Number(
      amount,
    ).toLocaleString("en-IN")}`;
  }

  function formatDate(
    value?: string | null,
  ) {
    if (!value) {
      return "—";
    }

    const date = new Date(value);

    if (
      Number.isNaN(
        date.getTime(),
      )
    ) {
      return value;
    }

    return date.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      },
    );
  }

  function formatMonth(
    value?: string | null,
  ) {
    if (!value) {
      return "—";
    }

    const date = new Date(value);

    if (
      Number.isNaN(
        date.getTime(),
      )
    ) {
      return value;
    }

    return date.toLocaleDateString(
      "en-IN",
      {
        month: "long",
        year: "numeric",
      },
    );
  }

  function statusClass(
    status?: string,
  ) {
    switch (
      status?.toUpperCase()
    ) {
      case "ACTIVE":
      case "PAID":
        return "bg-emerald-100 text-emerald-700";

      case "PENDING":
        return "bg-amber-100 text-amber-700";

      case "OVERDUE":
        return "bg-red-100 text-red-700";

      default:
        return "bg-slate-100 text-slate-700";
    }
  }

  function logout() {
    localStorage.removeItem(
      "token",
    );

    localStorage.removeItem(
      "access_token",
    );

    localStorage.removeItem(
      "refresh_token",
    );

    localStorage.removeItem(
      "user",
    );

    router.push("/login");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7faf9]">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-5 py-4">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Rent
              <span className="text-emerald-600">
                Ease
              </span>
            </h1>

            <p className="mt-1 text-xs text-slate-400">
              Tenant Dashboard
            </p>
          </div>
        </header>

        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />

            <p className="mt-4 text-sm font-medium text-slate-500">
              Loading your rental information...
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#f7faf9]">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-5 py-4">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Rent
              <span className="text-emerald-600">
                Ease
              </span>
            </h1>

            <p className="mt-1 text-xs text-slate-400">
              Tenant Dashboard
            </p>
          </div>
        </header>

        <div className="mx-auto max-w-2xl px-5 py-16">
          <div className="rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl">
              ⚠
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-900">
              Unable to load dashboard
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {error}
            </p>

            <button
              type="button"
              onClick={loadDashboard}
              className="mt-6 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  const rental =
    dashboard?.rental;

  const invoice =
    dashboard?.latest_invoice;

  return (
    <main className="min-h-screen bg-[#f7faf9]">
      {/* HEADER */}

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={() =>
              router.push("/tenant")
            }
            className="text-left"
          >
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Rent
              <span className="text-emerald-600">
                Ease
              </span>
            </h1>

            <p className="mt-1 text-xs text-slate-400">
              Tenant Dashboard
            </p>
          </button>

          <nav className="flex w-full min-w-0 items-center gap-2 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:justify-end sm:overflow-visible">
            <button
              type="button"
              onClick={() =>
                router.push("/tenant")
              }
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white"
            >
              Dashboard
            </button>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/tenant/invoices",
                )
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Invoices
            </button>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/tenant/agreement",
                )
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Agreement
            </button>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/tenant/maintenance",
                )
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Maintenance
            </button>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/tenant/profile",
                )
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Profile
            </button>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/tenant/settings",
                )
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
            >
              Settings
            </button>

            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-red-600"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>

      {/* MAIN */}

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-6">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
            Tenant Portal
          </p>

          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            My Rental
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Manage your rental, rent payments,
            agreement and maintenance.
          </p>
        </div>

        {!rental ? (
          <section className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-4xl">
              🏠
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              No Active Rental
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              You currently do not have an active
              rental agreement.
            </p>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/tenant/properties",
                )
              }
              className="mt-6 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Browse Properties
            </button>
          </section>
        ) : (
          <>
            {/* SUMMARY */}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-400">
                  Property
                </p>

                <p className="mt-2 text-lg font-bold text-slate-900">
                  {rental.property_name}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Unit {rental.unit_number}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-400">
                  Monthly Rent
                </p>

                <p className="mt-2 text-2xl font-bold text-emerald-600">
                  {formatMoney(
                    rental.monthly_rent,
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-400">
                  Security Deposit
                </p>

                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {formatMoney(
                    rental.security_deposit,
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-400">
                  Agreement Status
                </p>

                <span
                  className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${statusClass(
                    rental.status,
                  )}`}
                >
                  {rental.status}
                </span>
              </div>
            </div>

            {/* PROPERTY + AGREEMENT */}

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-6 py-5">
                  <h3 className="font-bold text-slate-900">
                    Property Details
                  </h3>
                </div>

                <div className="grid gap-5 p-6 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-400">
                      Property
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {rental.property_name}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Property Type
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {rental.property_type}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Unit
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {rental.unit_number}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Unit Type
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {rental.unit_type}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-400">
                      Address
                    </p>

                    <p className="mt-1 text-sm font-semibold leading-6 text-slate-800">
                      {rental.address},{" "}
                      {rental.city},{" "}
                      {rental.state}{" "}
                      {rental.pincode}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-6 py-5">
                  <h3 className="font-bold text-slate-900">
                    Agreement Details
                  </h3>
                </div>

                <div className="p-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-400">
                        Start Date
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {formatDate(
                          rental.start_date,
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        End Date
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {formatDate(
                          rental.end_date,
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="text-xs text-slate-400">
                      Agreement ID
                    </p>

                    <p className="mt-1 break-all text-xs text-slate-600">
                      {rental.agreement_id}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/tenant/agreement",
                      )
                    }
                    className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    View Full Agreement →
                  </button>
                </div>
              </section>
            </div>

            {/* RENT / INVOICE */}

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Latest Rent Invoice
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Your most recent rent invoice.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        "/tenant/invoices",
                      )
                    }
                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                  >
                    View All
                  </button>
                </div>

                <div className="p-6">
                  {!invoice ? (
                    <div className="rounded-2xl bg-slate-50 p-6 text-center">
                      <p className="text-sm text-slate-500">
                        No rent invoice available.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-slate-400">
                            Invoice Number
                          </p>

                          <p className="mt-1 font-semibold text-slate-800">
                            {
                              invoice.invoice_number
                            }
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusClass(
                            invoice.status,
                          )}`}
                        >
                          {invoice.status}
                        </span>
                      </div>

                      <div className="mt-6 grid grid-cols-2 gap-5">
                        <div>
                          <p className="text-xs text-slate-400">
                            Billing Month
                          </p>

                          <p className="mt-1 text-sm font-semibold text-slate-800">
                            {formatMonth(
                              invoice.billing_month,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-400">
                            Due Date
                          </p>

                          <p className="mt-1 text-sm font-semibold text-slate-800">
                            {formatDate(
                              invoice.due_date,
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 flex items-end justify-between border-t border-slate-100 pt-5">
                        <span className="text-sm font-medium text-slate-500">
                          Amount
                        </span>

                        <span className="text-2xl font-bold text-slate-900">
                          {formatMoney(
                            invoice.amount,
                          )}
                        </span>
                      </div>

                      {(invoice.status ===
                        "PENDING" ||
                        invoice.status ===
                          "OVERDUE") && (
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              "/tenant/invoices",
                            )
                          }
                          className="mt-5 w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                        >
                          Pay Rent →
                        </button>
                      )}
                    </>
                  )}
                </div>
              </section>

              {/* NOTIFICATIONS */}

              <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-6 py-5">
                  <h3 className="font-bold text-slate-900">
                    Recent Notifications
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Important updates from RentEase.
                  </p>
                </div>

                <div className="p-6">
                  {notificationsLoading ? (
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-5">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-100 border-t-emerald-600" />

                      <p className="text-sm text-slate-500">
                        Loading notifications...
                      </p>
                    </div>
                  ) : notifications.length ===
                    0 ? (
                    <div className="rounded-2xl bg-slate-50 p-6 text-center">
                      <div className="text-2xl">
                        🔔
                      </div>

                      <p className="mt-2 text-sm text-slate-500">
                        No recent notifications.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notifications.map(
                        (
                          notification,
                        ) => (
                          <div
                            key={
                              notification.id
                            }
                            className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                          >
                            <div className="flex gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-sm">
                                🔔
                              </div>

                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-800">
                                  {
                                    notification.title
                                  }
                                </p>

                                <p className="mt-1 text-xs leading-5 text-slate-500">
                                  {
                                    notification.message
                                  }
                                </p>

                                <p className="mt-2 text-[10px] text-slate-400">
                                  {formatDate(
                                    notification.created_at,
                                  )}
                                </p>
                              </div>
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* QUICK ACTIONS */}

            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-bold text-slate-900">
                Quick Actions
              </h3>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      "/tenant/invoices",
                    )
                  }
                  className="rounded-2xl border border-slate-200 p-4 text-left transition hover:border-emerald-200 hover:bg-emerald-50"
                >
                  <div className="text-xl">
                    💳
                  </div>

                  <p className="mt-3 text-sm font-bold text-slate-800">
                    Pay Rent
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    View invoices and payments
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      "/tenant/agreement",
                    )
                  }
                  className="rounded-2xl border border-slate-200 p-4 text-left transition hover:border-emerald-200 hover:bg-emerald-50"
                >
                  <div className="text-xl">
                    📄
                  </div>

                  <p className="mt-3 text-sm font-bold text-slate-800">
                    Agreement
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    View rental agreement
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      "/tenant/maintenance",
                    )
                  }
                  className="rounded-2xl border border-slate-200 p-4 text-left transition hover:border-emerald-200 hover:bg-emerald-50"
                >
                  <div className="text-xl">
                    🛠️
                  </div>

                  <p className="mt-3 text-sm font-bold text-slate-800">
                    Maintenance
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Report a maintenance issue
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      "/tenant/profile",
                    )
                  }
                  className="rounded-2xl border border-slate-200 p-4 text-left transition hover:border-emerald-200 hover:bg-emerald-50"
                >
                  <div className="text-xl">
                    👤
                  </div>

                  <p className="mt-3 text-sm font-bold text-slate-800">
                    My Profile
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Manage your profile and KYC
                  </p>
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}