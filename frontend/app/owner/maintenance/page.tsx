"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  getOwnerMaintenance,
  getOwnerTenants,
  updateMaintenanceStatus,
} from "@/lib/api";

type MaintenanceRequest = {
  id: string;
  unit_id: string;
  tenant_id: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status:
    | "OPEN"
    | "IN_PROGRESS"
    | "RESOLVED"
    | "CANCELLED";
  resolution_note?: string | null;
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

function formatDateTime(value: string | null | undefined) {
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
  return name?.trim()?.charAt(0)?.toUpperCase() || "T";
}

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized = String(status || "").toUpperCase();

  if (normalized === "RESOLVED") {
    return (
      <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
        RESOLVED
      </span>
    );
  }

  if (normalized === "OPEN") {
    return (
      <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
        OPEN
      </span>
    );
  }

  if (normalized === "IN_PROGRESS") {
    return (
      <span className="inline-flex rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
        IN PROGRESS
      </span>
    );
  }

  if (normalized === "CANCELLED") {
    return (
      <span className="inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
        CANCELLED
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
      {normalized || "UNKNOWN"}
    </span>
  );
}

function PriorityBadge({
  priority,
}: {
  priority: string;
}) {
  const normalized = String(priority || "").toUpperCase();

  if (normalized === "URGENT") {
    return (
      <span className="inline-flex rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
        URGENT
      </span>
    );
  }

  if (normalized === "HIGH") {
    return (
      <span className="inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
        HIGH
      </span>
    );
  }

  if (normalized === "MEDIUM") {
    return (
      <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
        MEDIUM
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
      LOW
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

export default function OwnerMaintenancePage() {
  const router = useRouter();

  const [requests, setRequests] = useState<
    MaintenanceRequest[]
  >([]);

  const [tenants, setTenants] = useState<Tenant[]>(
    [],
  );

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState("ALL");

  const [priorityFilter, setPriorityFilter] =
    useState("ALL");

  const [selectedRequest, setSelectedRequest] =
    useState<MaintenanceRequest | null>(null);

  const [selectedStatus, setSelectedStatus] =
    useState<
      MaintenanceRequest["status"]
    >("OPEN");

  const [resolutionNote, setResolutionNote] =
    useState("");

  const [updating, setUpdating] = useState(false);

  const [updateError, setUpdateError] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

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

      const [maintenanceData, tenantData] =
        await Promise.all([
          getOwnerMaintenance(),
          getOwnerTenants(),
        ]);

      setRequests(
        Array.isArray(maintenanceData)
          ? maintenanceData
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
          : "Unable to load maintenance requests.",
      );
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("access_token");
    router.push("/login");
  }

  function getTenant(
    request: MaintenanceRequest,
  ) {
    return tenants.find(
      (tenant) =>
        tenant.tenant_id === request.tenant_id,
    );
  }

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((request) => {
      const tenant = getTenant(request);

      const matchesSearch =
        !query ||
        request.title
          .toLowerCase()
          .includes(query) ||
        request.description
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
          .includes(query);

      const matchesStatus =
        statusFilter === "ALL" ||
        request.status === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" ||
        request.priority === priorityFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority
      );
    });
  }, [
    requests,
    tenants,
    search,
    statusFilter,
    priorityFilter,
  ]);

  const totalRequests = requests.length;

  const openRequests = requests.filter(
    (request) => request.status === "OPEN",
  ).length;

  const inProgressRequests = requests.filter(
    (request) =>
      request.status === "IN_PROGRESS",
  ).length;

  const resolvedRequests = requests.filter(
    (request) =>
      request.status === "RESOLVED",
  ).length;

  const highPriorityRequests = requests.filter(
    (request) =>
      request.priority === "HIGH" ||
      request.priority === "URGENT",
  ).length;

  function openRequest(
    request: MaintenanceRequest,
  ) {
    setSelectedRequest(request);
    setSelectedStatus(request.status);
    setResolutionNote(
      request.resolution_note || "",
    );
    setUpdateError("");
    setSuccessMessage("");
  }

  function closeModal() {
    if (updating) {
      return;
    }

    setSelectedRequest(null);
    setUpdateError("");
    setResolutionNote("");
    setSuccessMessage("");
  }

  async function handleUpdateStatus() {
    if (!selectedRequest) {
      return;
    }

    try {
      setUpdating(true);
      setUpdateError("");
      setSuccessMessage("");

      await updateMaintenanceStatus(
        selectedRequest.id,
        selectedStatus,
        resolutionNote,
      );

      const updatedAt =
        new Date().toISOString();

      setRequests((current) =>
        current.map((request) =>
          request.id === selectedRequest.id
            ? {
                ...request,
                status: selectedStatus,
                resolution_note:
                  resolutionNote || null,
                updated_at: updatedAt,
              }
            : request,
        ),
      );

      setSelectedRequest((current) =>
        current
          ? {
              ...current,
              status: selectedStatus,
              resolution_note:
                resolutionNote || null,
              updated_at: updatedAt,
            }
          : current,
      );

      setSuccessMessage(
        "Maintenance request updated successfully.",
      );
    } catch (err) {
      setUpdateError(
        err instanceof Error
          ? err.message
          : "Unable to update maintenance request.",
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
          <div className="border-b border-slate-100 px-6 py-5">
            <button
              type="button"
              onClick={() =>
                router.push("/owner")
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
                active
                onClick={() =>
                  router.push(
                    "/owner/maintenance",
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
            </div>

            <div className="mb-3 mt-8 px-4 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Account
            </div>

            <NavItem
              label="Settings"
              icon="⚙"
              onClick={() =>
                router.push("/owner/settings")
              }
            />
          </div>

          <div className="mt-auto p-4">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
                  👑
                </div>

                <div>
                  <div className="text-sm font-bold text-emerald-800">
                    RentEase Pro
                  </div>

                  <div className="mt-1 text-xs text-emerald-700">
                    Upgrade for more features
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="mt-4 w-full rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                Upgrade Now →
              </button>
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
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value,
                    )
                  }
                  placeholder="Search maintenance requests, tenants, properties..."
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
                  O
                </div>

                <div className="hidden text-right sm:block">
                  <div className="text-xs font-bold text-slate-800">
                    Owner
                  </div>

                  <div className="text-[10px] text-slate-400">
                    Property Owner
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
            {/* PAGE HEADER */}
            <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">
                  Property Management
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                  Maintenance
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Track and manage tenant maintenance requests across your properties.
                </p>
              </div>

              <button
                type="button"
                onClick={loadMaintenance}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:text-emerald-700"
              >
                ↻ Refresh
              </button>
            </div>

            {error && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* KPI CARDS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-lg">
                    🔧
                  </div>

                  <span className="text-xs font-semibold text-slate-400">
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

                  <span className="text-xs font-semibold text-amber-600">
                    ACTION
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

                  <span className="text-xs font-semibold text-cyan-600">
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

                  <span className="text-xs font-semibold text-emerald-600">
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

              <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-lg">
                    !
                  </div>

                  <span className="text-xs font-semibold text-orange-600">
                    PRIORITY
                  </span>
                </div>

                <div className="text-2xl font-bold text-orange-700">
                  {highPriorityRequests}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  High Priority
                </div>
              </div>
            </div>

            {/* FILTERS */}
            <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-800">
                    Maintenance Requests
                  </div>

                  <div className="mt-1 text-xs text-slate-400">
                    Showing {filteredRequests.length} of{" "}
                    {requests.length} requests
                  </div>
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

                    <option value="URGENT">
                      Urgent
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

            {/* REQUEST TABLE */}
            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {loading ? (
                <div className="p-12 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500" />

                  <p className="mt-4 text-sm text-slate-500">
                    Loading maintenance requests...
                  </p>
                </div>
              ) : filteredRequests.length ===
                0 ? (
                <div className="p-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl">
                    ✓
                  </div>

                  <h3 className="mt-4 text-base font-bold text-slate-800">
                    No maintenance requests
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    No requests match your current filters.
                  </p>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[1000px]">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/70">
                          <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Tenant
                          </th>

                          <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Property / Unit
                          </th>

                          <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Issue
                          </th>

                          <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Priority
                          </th>

                          <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Status
                          </th>

                          <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Created
                          </th>

                          <th className="px-5 py-4 text-right text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Action
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredRequests.map(
                          (request) => {
                            const tenant =
                              getTenant(
                                request,
                              );

                            return (
                              <tr
                                key={request.id}
                                className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                              >
                                <td className="px-5 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-700">
                                      {getInitial(
                                        tenant?.tenant_name ||
                                          "Tenant",
                                      )}
                                    </div>

                                    <div className="min-w-0">
                                      <div className="truncate text-sm font-semibold text-slate-800">
                                        {tenant?.tenant_name ||
                                          "Tenant"}
                                      </div>

                                      <div className="truncate text-xs text-slate-400">
                                        {tenant?.phone ||
                                          tenant?.email ||
                                          "—"}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                <td className="px-5 py-4">
                                  <div className="text-sm font-semibold text-slate-700">
                                    {tenant?.property_name ||
                                      "Property"}
                                  </div>

                                  <div className="mt-1 text-xs text-slate-400">
                                    Unit{" "}
                                    {tenant?.unit_number ||
                                      "—"}
                                    {tenant?.unit_type
                                      ? ` · ${tenant.unit_type}`
                                      : ""}
                                  </div>
                                </td>

                                <td className="max-w-[260px] px-5 py-4">
                                  <div className="truncate text-sm font-semibold text-slate-800">
                                    {request.title}
                                  </div>

                                  <div className="mt-1 truncate text-xs text-slate-400">
                                    {
                                      request.description
                                    }
                                  </div>
                                </td>

                                <td className="px-5 py-4">
                                  <PriorityBadge
                                    priority={
                                      request.priority
                                    }
                                  />
                                </td>

                                <td className="px-5 py-4">
                                  <StatusBadge
                                    status={
                                      request.status
                                    }
                                  />
                                </td>

                                <td className="px-5 py-4">
                                  <div className="text-sm text-slate-600">
                                    {formatDate(
                                      request.created_at,
                                    )}
                                  </div>
                                </td>

                                <td className="px-5 py-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openRequest(
                                        request,
                                      )
                                    }
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:text-emerald-700"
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

                  {/* MOBILE CARDS */}
                  <div className="divide-y divide-slate-100 md:hidden">
                    {filteredRequests.map(
                      (request) => {
                        const tenant =
                          getTenant(request);

                        return (
                          <div
                            key={request.id}
                            className="p-5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-700">
                                  {getInitial(
                                    tenant?.tenant_name ||
                                      "Tenant",
                                  )}
                                </div>

                                <div className="min-w-0">
                                  <div className="truncate text-sm font-bold text-slate-800">
                                    {request.title}
                                  </div>

                                  <div className="mt-1 truncate text-xs text-slate-400">
                                    {tenant?.tenant_name ||
                                      "Tenant"}
                                  </div>
                                </div>
                              </div>

                              <StatusBadge
                                status={
                                  request.status
                                }
                              />
                            </div>

                            <p className="mt-4 text-sm leading-6 text-slate-600">
                              {request.description}
                            </p>

                            <div className="mt-4 flex flex-wrap gap-2">
                              <PriorityBadge
                                priority={
                                  request.priority
                                }
                              />

                              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                                Unit{" "}
                                {tenant?.unit_number ||
                                  "—"}
                              </span>
                            </div>

                            <div className="mt-4 flex items-center justify-between">
                              <span className="text-xs text-slate-400">
                                {formatDate(
                                  request.created_at,
                                )}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  openRequest(
                                    request,
                                  )
                                }
                                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                View Request
                              </button>
                            </div>
                          </div>
                        );
                      },
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* DETAILS / UPDATE MODAL */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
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
                onClick={closeModal}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                ×
              </button>
            </div>

            <div className="space-y-6 p-6">
              {successMessage && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                  {successMessage}
                </div>
              )}

              {updateError && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {updateError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Tenant
                  </div>

                  <div className="mt-2 text-sm font-semibold text-slate-800">
                    {getTenant(
                      selectedRequest,
                    )?.tenant_name ||
                      "Tenant"}
                  </div>

                  <div className="mt-1 text-xs text-slate-500">
                    {getTenant(
                      selectedRequest,
                    )?.phone ||
                      getTenant(
                        selectedRequest,
                      )?.email ||
                      "—"}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Property / Unit
                  </div>

                  <div className="mt-2 text-sm font-semibold text-slate-800">
                    {getTenant(
                      selectedRequest,
                    )?.property_name ||
                      "Property"}
                  </div>

                  <div className="mt-1 text-xs text-slate-500">
                    Unit{" "}
                    {getTenant(
                      selectedRequest,
                    )?.unit_number ||
                      "—"}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Priority
                  </div>

                  <div className="mt-2">
                    <PriorityBadge
                      priority={
                        selectedRequest.priority
                      }
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Created
                  </div>

                  <div className="mt-2 text-sm font-semibold text-slate-800">
                    {formatDateTime(
                      selectedRequest.created_at,
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Description
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700">
                  {selectedRequest.description}
                </div>
              </div>

              {selectedRequest.resolution_note && (
                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Previous Resolution Note
                  </div>

                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800">
                    {
                      selectedRequest.resolution_note
                    }
                  </div>
                </div>
              )}

              <div className="border-t border-slate-100 pt-6">
                <div className="mb-4 text-sm font-bold text-slate-800">
                  Update Request
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-600">
                      Status
                    </label>

                    <select
                      value={selectedStatus}
                      onChange={(event) =>
                        setSelectedStatus(
                          event.target
                            .value as MaintenanceRequest["status"],
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                    >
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
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-600">
                      Current Status
                    </label>

                    <div className="flex h-[46px] items-center">
                      <StatusBadge
                        status={
                          selectedRequest.status
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="mb-2 block text-xs font-semibold text-slate-600">
                    Resolution Note
                  </label>

                  <textarea
                    value={resolutionNote}
                    onChange={(event) =>
                      setResolutionNote(
                        event.target.value,
                      )
                    }
                    rows={4}
                    placeholder="Add a note about the resolution or action taken..."
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={updating}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Close
              </button>

              <button
                type="button"
                onClick={handleUpdateStatus}
                disabled={updating}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {updating
                  ? "Updating..."
                  : "Update Request"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}