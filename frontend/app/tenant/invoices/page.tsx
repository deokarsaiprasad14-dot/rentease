"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getTenantInvoices,
  createRazorpayOrder,
  verifyRazorpayPayment,
} from "@/lib/api";

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
};

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = {
  open: () => void;
  close: () => void;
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

export default function TenantInvoicesPage() {
  const router = useRouter();

  const [invoices, setInvoices] =
    useState<Invoice[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [selectedInvoice, setSelectedInvoice] =
    useState<Invoice | null>(null);

  const [paying, setPaying] =
    useState(false);

  const [razorpayLoaded, setRazorpayLoaded] =
    useState(false);

  useEffect(() => {
    loadInvoices();
    loadRazorpayScript();
  }, []);

  async function loadInvoices() {
    const token =
      localStorage.getItem("access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data =
        await getTenantInvoices();

      setInvoices(
        Array.isArray(data) ? data : [],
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

  function loadRazorpayScript() {
    if (
      typeof window === "undefined"
    ) {
      return;
    }

    if (
      window.Razorpay
    ) {
      setRazorpayLoaded(true);
      return;
    }

    const existingScript =
      document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
      );

    if (existingScript) {
      existingScript.addEventListener(
        "load",
        () => {
          setRazorpayLoaded(true);
        },
      );

      return;
    }

    const script =
      document.createElement("script");

    script.src =
      "https://checkout.razorpay.com/v1/checkout.js";

    script.async = true;

    script.onload = () => {
      setRazorpayLoaded(true);
    };

    script.onerror = () => {
      setRazorpayLoaded(false);
      setError(
        "Unable to load Razorpay Checkout. Please check your internet connection and try again.",
      );
    };

    document.body.appendChild(script);
  }

  function formatCurrency(
    amount: number,
  ) {
    return new Intl.NumberFormat(
      "en-IN",
      {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      },
    ).format(amount);
  }

  function formatDate(
    date?: string | null,
  ) {
    if (!date) {
      return "—";
    }

    const parsedDate =
      new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime(),
      )
    ) {
      return "—";
    }

    return parsedDate.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      },
    );
  }

  function formatMonth(
    date: string,
  ) {
    if (!date) {
      return "—";
    }

    const parsedDate =
      new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime(),
      )
    ) {
      return date;
    }

    return parsedDate.toLocaleDateString(
      "en-IN",
      {
        month: "long",
        year: "numeric",
      },
    );
  }

  function statusClass(
    status: string,
  ) {
    switch (
      status?.toUpperCase()
    ) {
      case "PAID":
        return "bg-emerald-100 text-emerald-700";

      case "PENDING":
        return "bg-amber-100 text-amber-700";

      case "OVERDUE":
        return "bg-red-100 text-red-700";

      case "CANCELLED":
        return "bg-slate-100 text-slate-600";

      default:
        return "bg-slate-100 text-slate-700";
    }
  }

  async function handlePayment() {
    if (!selectedInvoice) {
      return;
    }

    if (!razorpayLoaded) {
      setError(
        "Razorpay Checkout is still loading. Please try again in a moment.",
      );
      return;
    }

    if (!window.Razorpay) {
      setError(
        "Razorpay Checkout is unavailable. Please refresh the page and try again.",
      );
      return;
    }

    try {
      setPaying(true);
      setError("");
      setSuccess("");

      /*
       * STEP 1
       *
       * Ask the RentEase backend to create
       * a Razorpay order for this invoice.
       */
      const order =
        await createRazorpayOrder(
          selectedInvoice.id,
        );

      /*
       * STEP 2
       *
       * Open the real Razorpay Checkout.
       */
      const options: RazorpayOptions = {
        key: order.razorpay_key_id,

        amount:
          order.amount_paise,

        currency:
          order.currency || "INR",

        name: "RentEase",

        description:
          `Rent payment - ${selectedInvoice.invoice_number}`,

        order_id:
          order.razorpay_order_id,

        handler:
          async (
            response,
          ) => {
            try {
              setError("");
              setSuccess("");

              /*
               * STEP 3
               *
               * Send the Razorpay payment
               * details back to RentEase.
               *
               * Backend verifies the signature
               * before marking the payment successful.
               */
              await verifyRazorpayPayment(
                {
                  payment_id:
                    order.payment_id,

                  razorpay_order_id:
                    response.razorpay_order_id,

                  razorpay_payment_id:
                    response.razorpay_payment_id,

                  razorpay_signature:
                    response.razorpay_signature,
                },
              );

              setSelectedInvoice(
                null,
              );

              setSuccess(
                "Payment completed successfully. Your invoice has been marked as paid.",
              );

              await loadInvoices();
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : "Payment verification failed.",
              );
            } finally {
              setPaying(false);
            }
          },

        theme: {
          color: "#10b981",
        },

        modal: {
          ondismiss: () => {
            setPaying(false);
          },
        },
      };

      const razorpay =
        new window.Razorpay(
          options,
        );

      razorpay.open();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start payment.",
      );

      setPaying(false);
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

  const totalInvoices =
    invoices.length;

  const paidInvoices =
    invoices.filter(
      (invoice) =>
        invoice.status === "PAID",
    ).length;

  const pendingInvoices =
    invoices.filter(
      (invoice) =>
        invoice.status === "PENDING",
    ).length;

  const overdueInvoices =
    invoices.filter(
      (invoice) =>
        invoice.status === "OVERDUE",
    ).length;

  const totalPaid =
    invoices
      .filter(
        (invoice) =>
          invoice.status === "PAID",
      )
      .reduce(
        (total, invoice) =>
          total + Number(invoice.amount),
        0,
      );

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <div className="rounded-2xl border border-slate-200 bg-white px-8 py-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />

            <span className="text-sm font-medium text-slate-600">
              Loading invoices...
            </span>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7faf9]">
      {/* HEADER */}

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-4">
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

            <p className="text-xs text-slate-400">
              Tenant Dashboard
            </p>
          </button>

          <div className="flex w-full min-w-0 items-center gap-1 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:justify-end sm:gap-2">
            <button
              type="button"
              onClick={() =>
                router.push("/tenant")
              }
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Dashboard
            </button>

            <button
              type="button"
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm"
            >
              Invoices
            </button>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/tenant/maintenance",
                )
              }
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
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
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Profile
            </button>

            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-red-600"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* CONTENT */}

      <div className="mx-auto w-full min-w-0 max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
        {/* PAGE HEADER */}

        <div className="mb-8">
          <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
            Rent Management
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Rent & Invoices
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            View your monthly rent invoices and
            make secure online payments.
          </p>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            <span className="text-lg">
              ⚠
            </span>

            <div className="flex-1">
              <div className="font-semibold">
                Payment Error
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

        {/* SUCCESS */}

        {success && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
            <span className="text-lg">
              ✓
            </span>

            <div className="flex-1">
              <div className="font-semibold">
                Payment Successful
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

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Total Invoices
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {totalInvoices}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Paid
            </p>

            <p className="mt-2 text-3xl font-bold text-emerald-600">
              {paidInvoices}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Pending
            </p>

            <p className="mt-2 text-3xl font-bold text-amber-600">
              {pendingInvoices}
            </p>
          </div>

          <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Overdue
            </p>

            <p className="mt-2 text-3xl font-bold text-red-600">
              {overdueInvoices}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Total Paid
            </p>

            <p className="mt-2 text-xl font-bold text-slate-900">
              {formatCurrency(
                totalPaid,
              )}
            </p>
          </div>
        </div>

        {/* INVOICES */}

        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                My Rent Invoices
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                Your complete rent payment history.
              </p>
            </div>

            <button
              type="button"
              onClick={loadInvoices}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              ↻ Refresh
            </button>
          </div>

          {invoices.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-4xl">
                🧾
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-800">
                No invoices found
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Your rent invoices will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Invoice
                    </th>

                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Billing Month
                    </th>

                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Amount
                    </th>

                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Due Date
                    </th>

                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Paid Date
                    </th>

                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Status
                    </th>

                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {invoices.map(
                    (invoice) => (
                      <tr
                        key={invoice.id}
                        className="transition hover:bg-slate-50"
                      >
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

                        <td className="px-6 py-5 text-slate-700">
                          {formatMonth(
                            invoice.billing_month,
                          )}
                        </td>

                        <td className="px-6 py-5 font-bold text-slate-800">
                          {formatCurrency(
                            invoice.amount,
                          )}
                        </td>

                        <td className="px-6 py-5 text-slate-600">
                          {formatDate(
                            invoice.due_date,
                          )}
                        </td>

                        <td className="px-6 py-5 text-slate-600">
                          {formatDate(
                            invoice.paid_date,
                          )}
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${statusClass(
                              invoice.status,
                            )}`}
                          >
                            {invoice.status}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          {invoice.status ===
                            "PENDING" ||
                          invoice.status ===
                            "OVERDUE" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setError("");
                                setSuccess("");
                                setSelectedInvoice(
                                  invoice,
                                );
                              }}
                              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                            >
                              Pay Now
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-600">
                              ✓ Paid
                            </span>
                          )}
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* RAZORPAY INFO */}

        <section className="mt-5 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
              🔐
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Secure Online Payment
              </h3>

              <p className="mt-1 text-xs leading-5 text-slate-400">
                Payments are processed through
                Razorpay. Your payment is verified by
                the RentEase backend before the invoice
                is marked as paid.
              </p>
            </div>

            <div className="ml-auto hidden rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700 sm:block">
              RAZORPAY
            </div>
          </div>
        </section>
      </div>

      {/* PAYMENT MODAL */}

      {selectedInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!paying) {
              setSelectedInvoice(
                null,
              );
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            {/* MODAL HEADER */}

            <div className="flex items-start justify-between">
              <div>
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                  💳
                </div>

                <h3 className="text-xl font-bold text-slate-900">
                  Pay Rent
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  {
                    selectedInvoice.invoice_number
                  }
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!paying) {
                    setSelectedInvoice(
                      null,
                    );
                  }
                }}
                disabled={paying}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-xl text-slate-400 transition hover:bg-slate-50 hover:text-slate-700 disabled:opacity-40"
              >
                ×
              </button>
            </div>

            {/* PAYMENT DETAILS */}

            <div className="mt-6 rounded-2xl bg-slate-50 p-5">
              <div className="flex justify-between gap-4">
                <span className="text-sm text-slate-500">
                  Billing Month
                </span>

                <span className="text-right text-sm font-semibold text-slate-800">
                  {formatMonth(
                    selectedInvoice.billing_month,
                  )}
                </span>
              </div>

              <div className="mt-4 flex justify-between gap-4">
                <span className="text-sm text-slate-500">
                  Due Date
                </span>

                <span className="text-right text-sm font-semibold text-slate-800">
                  {formatDate(
                    selectedInvoice.due_date,
                  )}
                </span>
              </div>

              <div className="mt-5 border-t border-slate-200 pt-5">
                <div className="flex items-end justify-between gap-4">
                  <span className="font-semibold text-slate-700">
                    Total Amount
                  </span>

                  <span className="text-2xl font-bold text-emerald-600">
                    {formatCurrency(
                      selectedInvoice.amount,
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* PAYMENT PROVIDER */}

            <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm">
                  🔐
                </div>

                <div>
                  <div className="text-sm font-bold text-emerald-800">
                    Secure Razorpay Checkout
                  </div>

                  <div className="mt-1 text-xs text-emerald-600">
                    You will be redirected to the secure
                    Razorpay payment window.
                  </div>
                </div>
              </div>
            </div>

            {/* ACTIONS */}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() =>
                  setSelectedInvoice(
                    null,
                  )
                }
                disabled={paying}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handlePayment}
                disabled={
                  paying ||
                  !razorpayLoaded
                }
                className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {paying
                  ? "Opening Razorpay..."
                  : !razorpayLoaded
                    ? "Loading Payment..."
                    : `Pay ${formatCurrency(
                        selectedInvoice.amount,
                      )}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}