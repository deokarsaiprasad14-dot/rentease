"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "http://127.0.0.1:8000";

type Agreement = {
  id: string;
  unit_id: string;
  owner_id: string;
  tenant_id: string;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  security_deposit: number;
  due_day?: number | null;
  notice_period_days?: number | null;
  maintenance_terms?: string | null;
  electricity_terms?: string | null;
  water_terms?: string | null;
  other_terms?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

function getErrorMessage(data: any, fallback: string) {
  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (Array.isArray(data?.detail)) {
    return data.detail
      .map((item: { msg?: string }) => item.msg || "Invalid input")
      .join(", ");
  }

  return fallback;
}

async function getTenantAgreement() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("You are not logged in.");
  }

  const response = await fetch(
    `${API_URL}/api/v1/rental-agreements/tenant`,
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
      getErrorMessage(data, "Failed to load rental agreement."),
    );
  }

  return data;
}

function formatMoney(amount?: number | null) {
  if (amount === undefined || amount === null) {
    return "Not specified";
  }

  return `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value?: string | null) {
  if (!value) {
    return "Not specified";
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");

    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getOrdinal(value?: number | null) {
  if (value === undefined || value === null) {
    return "Not specified";
  }

  if (value >= 11 && value <= 13) {
    return `${value}th`;
  }

  switch (value % 10) {
    case 1:
      return `${value}st`;
    case 2:
      return `${value}nd`;
    case 3:
      return `${value}rd`;
    default:
      return `${value}th`;
  }
}

function getStatusStyle(status?: string) {
  switch ((status || "").toUpperCase()) {
    case "ACTIVE":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "TERMINATED":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "EXPIRED":
      return "border-slate-200 bg-slate-100 text-slate-700";
    case "PENDING":
      return "border-amber-200 bg-amber-50 text-amber-700";
    default:
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
}

const cardClass =
  "min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-sm";

function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">
        {eyebrow}
      </p>

      <h2 className="mt-1.5 text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
        {title}
      </h2>

      {description ? (
        <p className="mt-1 text-sm leading-6 text-slate-500">
          {description}
        </p>
      ) : null}
    </div>
  );
}

function DetailItem({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-semibold leading-6 text-slate-900 sm:text-base">
        {value}
      </p>

      {description ? (
        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description}
        </p>
      ) : null}
    </div>
  );
}

function TermItem({
  title,
  description,
  value,
  index,
}: {
  title: string;
  description: string;
  value?: string | null;
  index: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xs font-bold text-emerald-700">
        {index}
      </span>

      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-slate-900">{title}</h3>

        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
          {value?.trim() || description}
        </p>
      </div>
    </div>
  );
}

export default function TenantAgreementPage() {
  const router = useRouter();

  const [agreement, setAgreement] = useState<Agreement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void loadAgreement();
    // Load the agreement once when the page mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadAgreement() {
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.push("/");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await getTenantAgreement();

      if (Array.isArray(data)) {
        const activeAgreement = data.find(
          (item: Agreement) =>
            item.status?.toUpperCase() === "ACTIVE",
        );

        setAgreement(activeAgreement || data[0] || null);
      } else if (Array.isArray(data?.agreements)) {
        const activeAgreement = data.agreements.find(
          (item: Agreement) =>
            item.status?.toUpperCase() === "ACTIVE",
        );

        setAgreement(
          activeAgreement || data.agreements[0] || null,
        );
      } else if (data?.agreement) {
        setAgreement(data.agreement);
      } else if (data && typeof data === "object") {
        setAgreement(data);
      } else {
        setAgreement(null);
      }
    } catch (loadError) {
      console.error("Agreement loading error:", loadError);

      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load agreement.",
      );
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    router.push("/");
  }

  const navItems = [
    { label: "Dashboard", href: "/tenant" },
    { label: "Invoices", href: "/tenant/invoices" },
    { label: "Maintenance", href: "/tenant/maintenance" },
    { label: "Agreement", href: "/tenant/agreement" },
    { label: "Notifications", href: "/tenant/notifications" },
    { label: "Profile", href: "/tenant/profile" },
  ];

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <button
            type="button"
            onClick={() => router.push("/tenant")}
            className="flex w-fit items-center gap-3 rounded-xl text-left outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/20"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-lg font-bold text-white shadow-sm shadow-emerald-600/20">
              R
            </span>

            <span>
              <span className="block text-lg font-bold tracking-tight text-slate-950">
                RentEase
              </span>
              <span className="block text-xs text-slate-500">
                Tenant portal
              </span>
            </span>
          </button>

          <nav
            aria-label="Tenant navigation"
            className="flex w-full max-w-full flex-wrap gap-1.5 lg:w-auto lg:justify-end"
          >
            {navItems.map((item) => {
              const active = item.href === "/tenant/agreement";

              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => router.push(item.href)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={logout}
              className="rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-9">
        {/* Page heading */}
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
              Rental documents
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Rental agreement
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              Review your rental period, payment terms and agreement
              conditions in one place.
            </p>
          </div>

          {agreement ? (
            <span
              className={`inline-flex w-fit items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold ${getStatusStyle(
                agreement.status,
              )}`}
            >
              <span className="h-2 w-2 rounded-full bg-current" />
              {agreement.status || "Status unavailable"}
            </span>
          ) : null}
        </div>

        {/* Error */}
        {error ? (
          <div
            role="alert"
            className="mb-5 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Unable to load agreement</p>
              <p className="mt-1 break-words">{error}</p>
            </div>

            <button
              type="button"
              onClick={() => void loadAgreement()}
              className="w-full shrink-0 rounded-xl border border-rose-200 bg-white px-4 py-2.5 font-semibold text-rose-700 transition hover:bg-rose-100 sm:w-auto"
            >
              Try again
            </button>
          </div>
        ) : null}

        {/* Loading */}
        {loading ? (
          <div className={`${cardClass} p-8 text-center sm:p-12`}>
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />

            <p className="mt-4 font-semibold text-slate-800">
              Loading your agreement
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Please wait while we retrieve your rental details.
            </p>
          </div>
        ) : !agreement ? (
          /* Empty state */
          <section className={`${cardClass} px-5 py-12 text-center sm:px-10 sm:py-16`}>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-8 w-8"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 3.75h7l5 5v11.5H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14 3.75v5h5M8.5 13h7M8.5 16.5h7"
                />
              </svg>
            </div>

            <h2 className="mt-5 text-xl font-bold tracking-tight text-slate-950">
              No rental agreement found
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              There is no rental agreement available for your account
              right now. Your agreement will appear here when one is
              available.
            </p>

            <button
              type="button"
              onClick={() => router.push("/tenant/properties")}
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/20 sm:w-auto"
            >
              Explore properties
            </button>
          </section>
        ) : (
          <div className="min-w-0 space-y-5">
            {/* Agreement identity */}
            <section className={`${cardClass} overflow-hidden`}>
              <div className="bg-gradient-to-br from-emerald-700 via-emerald-600 to-violet-600 p-5 text-white sm:p-7">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      RentEase document
                    </div>

                    <h2 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
                      Rental agreement details
                    </h2>

                    <p className="mt-2 text-sm leading-6 text-emerald-100">
                      Your rental terms and financial summary.
                    </p>
                  </div>

                  <div className="w-fit max-w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3">
                    <p className="text-xs font-medium text-emerald-100">
                      Agreement status
                    </p>

                    <p className="mt-1 break-words text-sm font-bold">
                      {agreement.status || "Not specified"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-6">
                <DetailItem
                  label="Agreement ID"
                  value={agreement.id || "Not specified"}
                  description="Reference for your rental agreement"
                />

                <DetailItem
                  label="Property / unit reference"
                  value={agreement.unit_id || "Not specified"}
                  description="Property unit identifier"
                />
              </div>
            </section>

            {/* Financial summary */}
            <section>
              <SectionTitle
                eyebrow="Financial overview"
                title="Your rental commitments"
                description="Review the rent, deposit and payment schedule recorded in your agreement."
              />

              <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <article className="min-w-0 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-500">
                      Monthly rent
                    </span>

                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg font-bold text-emerald-700">
                      ₹
                    </span>
                  </div>

                  <p className="mt-4 break-words text-2xl font-bold tracking-tight text-emerald-700 sm:text-3xl">
                    {formatMoney(agreement.monthly_rent)}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Recurring rental amount
                  </p>
                </article>

                <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-500">
                      Security deposit
                    </span>

                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-sm font-bold text-violet-700">
                      SD
                    </span>
                  </div>

                  <p className="mt-4 break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    {formatMoney(agreement.security_deposit)}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Deposit recorded in the agreement
                  </p>
                </article>

                <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2 sm:p-6 xl:col-span-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-500">
                      Rent due day
                    </span>

                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-sm font-bold text-amber-700">
                      DAY
                    </span>
                  </div>

                  <p className="mt-4 break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    {getOrdinal(agreement.due_day)}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Day of the month specified for rent
                  </p>
                </article>
              </div>
            </section>

            {/* Agreement period */}
            <section className={`${cardClass} p-5 sm:p-7`}>
              <SectionTitle
                eyebrow="Agreement timeline"
                title="Rental period"
                description="The start and end dates recorded in your agreement."
              />

              <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
                  <div className="flex items-center gap-2 text-sm font-medium text-emerald-800">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Start date
                  </div>

                  <p className="mt-3 break-words text-xl font-bold tracking-tight text-slate-950">
                    {formatDate(agreement.start_date)}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Agreement commencement
                  </p>
                </div>

                <div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-5">
                  <div className="flex items-center gap-2 text-sm font-medium text-rose-800">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    End date
                  </div>

                  <p className="mt-3 break-words text-xl font-bold tracking-tight text-slate-950">
                    {formatDate(agreement.end_date)}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Agreement end date
                  </p>
                </div>
              </div>

              {agreement.notice_period_days !== null &&
              agreement.notice_period_days !== undefined ? (
                <div className="mt-4 flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Notice period
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Notice period specified in the agreement
                    </p>
                  </div>

                  <p className="text-sm font-bold text-slate-800">
                    {agreement.notice_period_days} days
                  </p>
                </div>
              ) : null}
            </section>

            {/* Rental terms */}
            <section className={`${cardClass} p-5 sm:p-7`}>
              <SectionTitle
                eyebrow="Agreement conditions"
                title="Rental terms"
                description="The terms below reflect the information stored in your rental agreement."
              />

              <div className="divide-y divide-slate-100">
                <TermItem
                  index="01"
                  title="Maintenance"
                  description="No specific maintenance terms provided."
                  value={agreement.maintenance_terms}
                />

                <TermItem
                  index="02"
                  title="Electricity"
                  description="No specific electricity terms provided."
                  value={agreement.electricity_terms}
                />

                <TermItem
                  index="03"
                  title="Water"
                  description="No specific water terms provided."
                  value={agreement.water_terms}
                />

                <TermItem
                  index="04"
                  title="Other terms"
                  description="No additional terms provided."
                  value={agreement.other_terms}
                />
              </div>
            </section>

            {/* Actions */}
            <section className={`${cardClass} p-4 sm:p-5`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="font-semibold text-slate-900">
                    Need to review your payments?
                  </h2>

                  <p className="mt-1 text-sm leading-5 text-slate-500">
                    Open your invoices to review your rent records.
                  </p>
                </div>

                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  <button
                    type="button"
                    onClick={() => router.push("/tenant")}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/20 sm:w-auto"
                  >
                    Back to dashboard
                  </button>

                  <button
                    type="button"
                    onClick={() => router.push("/tenant/invoices")}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/20 sm:w-auto"
                  >
                    View rent invoices
                  </button>
                </div>
              </div>
            </section>

            {/* Information note */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white font-bold text-amber-700">
                  i
                </span>

                <p className="min-w-0 text-sm leading-6 text-amber-900">
                  <strong>Important:</strong> This page displays the
                  rental agreement stored in RentEase. It is not a
                  substitute for legal advice or a determination that
                  an agreement meets every legal requirement.
                </p>
              </div>
            </div>
          </div>
        )}

        <footer className="mt-8 border-t border-slate-200 pt-5 text-center text-xs text-slate-500">
          RentEase · Tenant agreement
        </footer>
      </div>
    </main>
  );
}