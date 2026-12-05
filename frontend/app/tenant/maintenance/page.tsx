"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  createMaintenanceRequest,
  getMyRental,
  getTenantMaintenance,
} from "@/lib/api";

type MaintenanceRequest = {
  id: string;
  unit_id: string;
  tenant_id: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  status:
    | "OPEN"
    | "IN_PROGRESS"
    | "RESOLVED"
    | "CANCELLED";
  resolution_note?: string | null;
  created_at: string;
  updated_at: string;
};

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

type RentalResponse = {
  has_active_rental: boolean;
  rental: Rental | null;
};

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

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized = String(status || "").toUpperCase();

  if (normalized === "RESOLVED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Resolved
      </span>
    );
  }

  if (normalized === "IN_PROGRESS") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
        <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
        In Progress
      </span>
    );
  }

  if (normalized === "OPEN") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Open
      </span>
    );
  }

  if (normalized === "CANCELLED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
        Cancelled
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
      {normalized || "Unknown"}
    </span>
  );
}

function PriorityBadge({
  priority,
}: {
  priority: string;
}) {
  const normalized = String(priority || "").toUpperCase();

  if (normalized === "HIGH") {
    return (
      <span className="inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
        High
      </span>
    );
  }

  if (normalized === "MEDIUM") {
    return (
      <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
        Medium
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
      Low
    </span>
  );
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
      <span className="w-5 text-center text-base">
        {icon}
      </span>

      <span>{label}</span>
    </button>
  );
}

export default function TenantMaintenancePage() {
  const router = useRouter();

  const [requests, setRequests] = useState<
    MaintenanceRequest[]
  >([]);

  const [rental, setRental] =
    useState<Rental | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState("ALL");

  const [priorityFilter, setPriorityFilter] =
    useState("ALL");

  const [selectedRequest, setSelectedRequest] =
    useState<MaintenanceRequest | null>(null);

  const [showCreateForm, setShowCreateForm] =
    useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] =
    useState("");

  const [priority, setPriority] = useState<
    "LOW" | "MEDIUM" | "HIGH"
  >("MEDIUM");

  useEffect(() => {
    loadMaintenance();
  }, []);

  async function loadMaintenance() {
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
        maintenanceData,
        rentalData,
      ] = await Promise.all([
        getTenantMaintenance(),
        getMyRental(),
      ]);

      setRequests(
        Array.isArray(maintenanceData)
          ? maintenanceData
          : [],
      );

      const rentalResponse =
        rentalData as RentalResponse;

      if (
        rentalResponse?.has_active_rental &&
        rentalResponse?.rental
      ) {
        setRental(rentalResponse.rental);
      } else {
        setRental(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load maintenance requests.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateRequest(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!rental) {
      setError(
        "No active rental was found for your account.",
      );
      return;
    }

    if (!title.trim()) {
      setError("Please enter an issue title.");
      return;
    }

    if (!description.trim()) {
      setError(
        "Please describe the maintenance issue.",
      );
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccessMessage("");

      await createMaintenanceRequest({
        unit_id: rental.unit_id,
        title: title.trim(),
        description: description.trim(),
        priority,
      });

      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      setShowCreateForm(false);

      setSuccessMessage(
        "Maintenance request submitted successfully.",
      );

      await loadMaintenance();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit maintenance request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function logout() {
    localStorage.removeItem("access_token");
    router.push("/login");
  }

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        request.status === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" ||
        request.priority === priorityFilter;

      return (
        matchesStatus && matchesPriority
      );
    });
  }, [
    requests,
    statusFilter,
    priorityFilter,
  ]);

  const totalRequests = requests.length;

  const openRequests = requests.filter(
    (request) =>
      request.status === "OPEN",
  ).length;

  const inProgressRequests =
    requests.filter(
      (request) =>
        request.status === "IN_PROGRESS",
    ).length;

  const resolvedRequests =
    requests.filter(
      (request) =>
        request.status === "RESOLVED",
    ).length;

  const highPriorityRequests =
    requests.filter(
      (request) =>
        request.priority === "HIGH",
    ).length;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
          <div className="border-b border-slate-100 px-6 py-5">
            <button
              type="button"
              onClick={() =>
                router.push("/tenant")
              }
              className="flex items-center gap-3"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-xl text-white shadow-sm">
                🏠
              </div>

              <div className="text-left">
                <div className="text-lg font-bold tracking-tight">
                  Rent
                  <span className="text-emerald-500">
                    Ease
                  </span>
                </div>

                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Smart Rental Management
                </div>
              </div>
            </button>
          </div>

          <div className="px-3 py-5">
            <div className="mb-3 px-4 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Main Menu
            </div>

            <div className="space-y-1">
              <NavItem
                label="Dashboard"
                icon="⌂"
                onClick={() =>
                  router.push("/tenant")
                }
              />

              <NavItem
                label="My Property"
                icon="⌂"
                onClick={() =>
                  router.push(
                    "/tenant/properties",
                  )
                }
              />

              <NavItem
                label="Agreement"
                icon="▤"
                onClick={() =>
                  router.push(
                    "/tenant/agreement",
                  )
                }
              />

              <NavItem
                label="Invoices"
                icon="▣"
                onClick={() =>
                  router.push(
                    "/tenant/invoices",
                  )
                }
              />

              <NavItem
                label="Payments"
                icon="₹"
                onClick={() =>
                  router.push(
                    "/tenant/payments",
                  )
                }
              />

              <NavItem
                label="Maintenance"
                icon="⚒"
                active
                onClick={() =>
                  router.push(
                    "/tenant/maintenance",
                  )
                }
              />

              <NavItem
                label="Notifications"
                icon="♢"
                onClick={() =>
                  router.push(
                    "/tenant/notifications",
                  )
                }
              />
            </div>

            <div className="mb-3 mt-8 px-4 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Account
            </div>

            <NavItem
              label="Profile"
              icon="♙"
              onClick={() =>
                router.push(
                  "/tenant/profile",
                )
              }
            />
          </div>

          <div className="mt-auto p-4">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
                  🏠
                </div>

                <div>
                  <div className="text-sm font-bold text-emerald-800">
                    RentEase
                  </div>

                  <div className="mt-1 text-xs text-emerald-700">
                    Tenant Portal
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN */}
        <section className="min-w-0 flex-1">
          {/* TOP BAR */}
          <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center">
              <div className="relative w-full max-w-xl">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                  ⌕
                </span>

                <input
                  placeholder="Search maintenance..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>

            <div className="ml-4 flex items-center gap-4">
              <button
                type="button"
                onClick={loadMaintenance}
                className="text-sm text-slate-500 transition hover:text-emerald-600"
                title="Refresh"
              >
                ↻
              </button>

              <div className="h-8 w-px bg-slate-200" />

              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-white">
                  T
                </div>

                <div className="hidden text-right sm:block">
                  <div className="text-xs font-bold text-slate-800">
                    Tenant
                  </div>

                  <div className="text-[10px] text-slate-400">
                    Renter
                  </div>
                </div>

                <button
                  type="button"
                  onClick={logout}
                  className="text-[10px] font-medium text-slate-400 hover:text-red-500"
                >
                  Logout
                </button>
              </div>
            </div>
          </header>

          <div className="p-5 lg:p-8">
            {/* HEADER */}
            <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">
                  Tenant Services
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                  Maintenance
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Report problems and track maintenance requests for your rental.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(
                    (current) => !current,
                  );
                  setError("");
                  setSuccessMessage("");
                }}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                {showCreateForm
                  ? "Close Form"
                  : "+ Report an Issue"}
              </button>
            </div>

            {/* ALERTS */}
            {error && (
              <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                <span>{error}</span>

                <button
                  type="button"
                  onClick={() => setError("")}
                  className="font-bold text-red-500 hover:text-red-700"
                >
                  ×
                </button>
              </div>
            )}

            {successMessage && (
              <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
                <span>{successMessage}</span>

                <button
                  type="button"
                  onClick={() =>
                    setSuccessMessage("")
                  }
                  className="font-bold text-emerald-500 hover:text-emerald-700"
                >
                  ×
                </button>
              </div>
            )}

            {/* ACTIVE RENTAL CARD */}
            {rental && (
              <div className="mb-6 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-xl">
                      🏠
                    </div>

                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600">
                        Your Rental
                      </div>

                      <div className="mt-1 text-base font-bold text-slate-800">
                        {rental.property_name}
                      </div>

                      <div className="mt-1 text-xs text-slate-500">
                        Unit {rental.unit_number} ·{" "}
                        {rental.unit_type} ·{" "}
                        {rental.city}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                      ACTIVE RENTAL
                    </span>

                    <span className="rounded-xl bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600">
                      Unit ID:{" "}
                      {rental.unit_number}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* CREATE FORM */}
            {showCreateForm && (
              <div className="mb-7 rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                <div className="mb-6">
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">
                    New Request
                  </div>

                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    Report a Maintenance Issue
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Tell the property owner what needs attention.
                  </p>
                </div>

                <form
                  onSubmit={
                    handleCreateRequest
                  }
                  className="space-y-5"
                >
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Issue Title
                    </label>

                    <input
                      value={title}
                      onChange={(event) =>
                        setTitle(
                          event.target.value,
                        )
                      }
                      placeholder="e.g. Bathroom tap leaking"
                      maxLength={120}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Description
                    </label>

                    <textarea
                      value={description}
                      onChange={(event) =>
                        setDescription(
                          event.target.value,
                        )
                      }
                      placeholder="Describe the problem in detail..."
                      rows={5}
                      maxLength={1000}
                      className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                    />

                    <div className="mt-1 text-right text-[11px] text-slate-400">
                      {description.length}/1000
                    </div>
                  </div>

                  <div>
                    <label className="mb-3 block text-sm font-semibold text-slate-700">
                      Priority
                    </label>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() =>
                          setPriority("LOW")
                        }
                        className={`rounded-xl border p-4 text-left transition ${
                          priority === "LOW"
                            ? "border-emerald-300 bg-emerald-50 ring-2 ring-emerald-100"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="text-sm font-bold text-slate-800">
                          Low
                        </div>

                        <div className="mt-1 text-xs text-slate-400">
                          Minor issue
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPriority(
                            "MEDIUM",
                          )
                        }
                        className={`rounded-xl border p-4 text-left transition ${
                          priority === "MEDIUM"
                            ? "border-emerald-300 bg-emerald-50 ring-2 ring-emerald-100"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="text-sm font-bold text-slate-800">
                          Medium
                        </div>

                        <div className="mt-1 text-xs text-slate-400">
                          Needs attention
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPriority("HIGH")
                        }
                        className={`rounded-xl border p-4 text-left transition ${
                          priority === "HIGH"
                            ? "border-red-200 bg-red-50 ring-2 ring-red-100"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="text-sm font-bold text-slate-800">
                          High
                        </div>

                        <div className="mt-1 text-xs text-slate-400">
                          Urgent attention
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setShowCreateForm(
                          false,
                        )
                      }
                      disabled={submitting}
                      className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting
                        ? "Submitting..."
                        : "Submit Request"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* KPI CARDS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-lg">
                    🔧
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    ALL
                  </span>
                </div>

                <div className="text-2xl font-bold text-slate-900">
                  {totalRequests}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  Total Requests
                </div>
              </div>

              <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg">
                    ◷
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                    OPEN
                  </span>
                </div>

                <div className="text-2xl font-bold text-amber-700">
                  {openRequests}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  Open Requests
                </div>
              </div>

              <div className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-lg">
                    ⚙
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-600">
                    ACTIVE
                  </span>
                </div>

                <div className="text-2xl font-bold text-cyan-700">
                  {inProgressRequests}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  In Progress
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                    ✓
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                    DONE
                  </span>
                </div>

                <div className="text-2xl font-bold text-emerald-700">
                  {resolvedRequests}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  Resolved
                </div>
              </div>
            </div>

            {/* FILTERS */}
            <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-800">
                    My Maintenance Requests
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    {filteredRequests.length} of{" "}
                    {requests.length} requests shown
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(
                        event.target.value,
                      )
                    }
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="ALL">
                      All Status
                    </option>

                    <option value="OPEN">
                      Open
                    </option>

                    <option value="IN_PROGRESS">
                      In Progress
                    </option>

                    <option value="RESOLVED">
                      Resolved
                    </option>

                    <option value="CANCELLED">
                      Cancelled
                    </option>
                  </select>

                  <select
                    value={priorityFilter}
                    onChange={(event) =>
                      setPriorityFilter(
                        event.target.value,
                      )
                    }
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="ALL">
                      All Priority
                    </option>

                    <option value="HIGH">
                      High
                    </option>

                    <option value="MEDIUM">
                      Medium
                    </option>

                    <option value="LOW">
                      Low
                    </option>
                  </select>
                </div>
              </div>
            </div>

            {/* REQUESTS */}
            <div className="mt-4">
              {loading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500" />

                  <p className="mt-4 text-sm text-slate-500">
                    Loading your maintenance requests...
                  </p>
                </div>
              ) : filteredRequests.length ===
                0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-2xl">
                    🔧
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-slate-800">
                    No maintenance requests
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                    You don't have any maintenance requests matching the selected filters.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter(
                        "ALL",
                      );
                      setPriorityFilter(
                        "ALL",
                      );
                      setShowCreateForm(
                        true,
                      );
                    }}
                    className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    + Report an Issue
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRequests.map(
                    (request) => (
                      <div
                        key={request.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-100 hover:shadow-md"
                      >
                        <div className="flex flex-col gap-5">
                          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                            <div className="flex min-w-0 items-start gap-4">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-xl">
                                🔧
                              </div>

                              <div className="min-w-0">
                                <h3 className="truncate text-base font-bold text-slate-800">
                                  {request.title}
                                </h3>

                                <p className="mt-1 text-xs text-slate-400">
                                  Unit{" "}
                                  {rental?.unit_number ||
                                    "—"}{" "}
                                  ·{" "}
                                  {rental?.property_name ||
                                    "Your Property"}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <PriorityBadge
                                priority={
                                  request.priority
                                }
                              />

                              <StatusBadge
                                status={
                                  request.status
                                }
                              />
                            </div>
                          </div>

                          <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-sm leading-6 text-slate-600">
                              {
                                request.description
                              }
                            </p>
                          </div>

                          <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                            <div className="flex flex-wrap gap-5 text-xs text-slate-400">
                              <span>
                                Created:{" "}
                                <strong className="font-semibold text-slate-600">
                                  {formatDate(
                                    request.created_at,
                                  )}
                                </strong>
                              </span>

                              <span>
                                Updated:{" "}
                                <strong className="font-semibold text-slate-600">
                                  {formatDate(
                                    request.updated_at,
                                  )}
                                </strong>
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setSelectedRequest(
                                  request,
                                )
                              }
                              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:text-emerald-700"
                            >
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* DETAILS MODAL */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">
                  Maintenance Request
                </div>

                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {selectedRequest.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedRequest(
                    null,
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                ×
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="flex flex-wrap gap-2">
                <PriorityBadge
                  priority={
                    selectedRequest.priority
                  }
                />

                <StatusBadge
                  status={
                    selectedRequest.status
                  }
                />
              </div>

              <div className="rounded-2xl bg-slate-50 p-5">
                <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Issue Description
                </div>

                <p className="text-sm leading-6 text-slate-700">
                  {
                    selectedRequest.description
                  }
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Property
                  </div>

                  <div className="mt-2 text-sm font-semibold text-slate-800">
                    {rental?.property_name ||
                      "—"}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Unit
                  </div>

                  <div className="mt-2 text-sm font-semibold text-slate-800">
                    {rental?.unit_number ||
                      "—"}{" "}
                    ·{" "}
                    {rental?.unit_type ||
                      ""}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Created
                  </div>

                  <div className="mt-2 text-sm font-semibold text-slate-800">
                    {formatDateTime(
                      selectedRequest.created_at,
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Last Updated
                  </div>

                  <div className="mt-2 text-sm font-semibold text-slate-800">
                    {formatDateTime(
                      selectedRequest.updated_at,
                    )}
                  </div>
                </div>
              </div>

              {selectedRequest.resolution_note && (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                    Resolution Note
                  </div>

                  <p className="mt-2 text-sm leading-6 text-emerald-800">
                    {
                      selectedRequest.resolution_note
                    }
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Request ID
                </div>

                <div className="mt-2 break-all font-mono text-xs text-slate-500">
                  {selectedRequest.id}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-5">
              <button
                type="button"
                onClick={() =>
                  setSelectedRequest(
                    null,
                  )
                }
                className="w-full rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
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