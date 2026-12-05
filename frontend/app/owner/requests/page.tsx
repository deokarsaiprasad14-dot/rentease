"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getOwnerProperties,
  getPropertyUnits,
} from "@/lib/api";

const API_URL = "http://127.0.0.1:8000";

type RequestStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

type RentalRequest = {
  id: string;
  tenant_id: string;
  unit_id: string;
  message?: string | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;

  tenant_name?: string;
  tenant_email?: string;
  tenant_phone?: string;

  property_name?: string;
  property_address?: string;

  unit_number?: string;
  unit_type?: string;
  monthly_rent?: number;
  security_deposit?: number;
};

type Tenant = {
  id?: string;
  user_id?: string;
  tenant_id?: string;
  full_name?: string;
  name?: string;
  tenant_name?: string;
  email?: string;
  phone?: string;
};

type Unit = {
  id: string;
  unit_number: string;
  unit_type: string;
  monthly_rent: number;
  security_deposit: number;
  status: string;
};

type Property = {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  property_type?: string;
};

type UnitInfo = {
  unit: Unit;
  property: Property;
};

function getErrorMessage(data: any, fallback: string) {
  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (Array.isArray(data?.detail)) {
    return data.detail
      .map((error: { msg?: string }) => error.msg || "Invalid input")
      .join(", ");
  }

  if (data?.detail) {
    return JSON.stringify(data.detail);
  }

  return fallback;
}

async function authenticatedRequest(
  endpoint: string,
  options: RequestInit = {},
) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("You are not logged in.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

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
      getErrorMessage(data, "Request failed."),
    );
  }

  return data;
}

function formatMoney(amount?: number | null) {
  if (amount === undefined || amount === null) {
    return "-";
  }

  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function formatDate(value?: string | null) {
  if (!value) {
    return "-";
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

function statusClass(status: RequestStatus) {
  switch (status) {
    case "APPROVED":
      return "bg-green-100 text-green-700";

    case "REJECTED":
      return "bg-red-100 text-red-700";

    case "CANCELLED":
      return "bg-gray-100 text-gray-700";

    case "PENDING":
    default:
      return "bg-yellow-100 text-yellow-700";
  }
}

function statusLabel(status: RequestStatus) {
  switch (status) {
    case "APPROVED":
      return "Approved";

    case "REJECTED":
      return "Rejected";

    case "CANCELLED":
      return "Cancelled";

    case "PENDING":
    default:
      return "Pending";
  }
}

export default function OwnerRequestsPage() {
  const router = useRouter();

  const [requests, setRequests] = useState<RentalRequest[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [unitMap, setUnitMap] = useState<Map<string, UnitInfo>>(
    new Map(),
  );

  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(
    null,
  );

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedRequest, setSelectedRequest] =
    useState<RentalRequest | null>(null);

  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    loadPage();
  }, []);

  async function loadPage() {
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.push("/");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const [requestData, tenantData, propertyData] =
        await Promise.all([
          authenticatedRequest(
            "/api/v1/rental-requests/owner",
          ),

          authenticatedRequest(
            "/api/v1/tenant/owner-tenants",
          ),

          getOwnerProperties(),
        ]);

      // ------------------------------------------------------
      // RENTAL REQUESTS
      // ------------------------------------------------------

      let loadedRequests: RentalRequest[] = [];

      if (Array.isArray(requestData)) {
        loadedRequests = requestData;
      } else if (Array.isArray(requestData?.requests)) {
        loadedRequests = requestData.requests;
      }

      setRequests(loadedRequests);

      // ------------------------------------------------------
      // TENANTS
      // ------------------------------------------------------

      let loadedTenants: Tenant[] = [];

      if (Array.isArray(tenantData)) {
        loadedTenants = tenantData;
      } else if (Array.isArray(tenantData?.tenants)) {
        loadedTenants = tenantData.tenants;
      }

      setTenants(loadedTenants);

      // ------------------------------------------------------
      // PROPERTIES
      // ------------------------------------------------------

      let loadedProperties: Property[] = [];

      if (Array.isArray(propertyData)) {
        loadedProperties = propertyData;
      } else if (Array.isArray(propertyData?.properties)) {
        loadedProperties = propertyData.properties;
      }

      setProperties(loadedProperties);

      // ------------------------------------------------------
      // IMPORTANT:
      // Load units separately for every property.
      //
      // /api/v1/properties does not necessarily contain units.
      // ------------------------------------------------------

      const unitResults = await Promise.all(
        loadedProperties.map(async (property) => {
          try {
            const result = await getPropertyUnits(property.id);

            if (Array.isArray(result)) {
              return {
                property,
                units: result,
              };
            }

            if (Array.isArray(result?.units)) {
              return {
                property,
                units: result.units,
              };
            }

            return {
              property,
              units: [],
            };
          } catch (unitError) {
            console.error(
              `Failed to load units for property ${property.id}`,
              unitError,
            );

            return {
              property,
              units: [],
            };
          }
        }),
      );

      // ------------------------------------------------------
      // Build unit lookup map
      // ------------------------------------------------------

      const newUnitMap = new Map<string, UnitInfo>();

      for (const result of unitResults) {
        for (const unit of result.units) {
          if (!unit?.id) {
            continue;
          }

          newUnitMap.set(unit.id, {
            unit,
            property: result.property,
          });
        }
      }

      setUnitMap(newUnitMap);
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to load rental requests.",
      );
    } finally {
      setLoading(false);
    }
  }

  // ----------------------------------------------------------
  // Tenant lookup
  // ----------------------------------------------------------

  const tenantMap = useMemo(() => {
    const map = new Map<string, Tenant>();

    for (const tenant of tenants) {
      const possibleIds = [
        tenant.id,
        tenant.user_id,
        tenant.tenant_id,
      ];

      for (const id of possibleIds) {
        if (id) {
          map.set(id, tenant);
        }
      }
    }

    return map;
  }, [tenants]);

  // ----------------------------------------------------------
  // Enrich requests
  // ----------------------------------------------------------

  function enrichRequest(
    request: RentalRequest,
  ): RentalRequest {
    const tenant = tenantMap.get(request.tenant_id);

    const unitInfo = unitMap.get(request.unit_id);

    return {
      ...request,

      tenant_name:
        request.tenant_name ||
        tenant?.tenant_name ||
        tenant?.full_name ||
        tenant?.name,

      tenant_email:
        request.tenant_email ||
        tenant?.email,

      tenant_phone:
        request.tenant_phone ||
        tenant?.phone,

      unit_number:
        request.unit_number ||
        unitInfo?.unit.unit_number,

      unit_type:
        request.unit_type ||
        unitInfo?.unit.unit_type,

      monthly_rent:
        request.monthly_rent ??
        unitInfo?.unit.monthly_rent,

      security_deposit:
        request.security_deposit ??
        unitInfo?.unit.security_deposit,

      property_name:
        request.property_name ||
        unitInfo?.property.name,

      property_address:
        request.property_address ||
        (unitInfo
          ? `${unitInfo.property.address}, ${unitInfo.property.city}, ${unitInfo.property.state} ${unitInfo.property.pincode}`
          : undefined),
    };
  }

  // ----------------------------------------------------------
  // Approve / Reject
  // ----------------------------------------------------------

  async function changeRequestStatus(
    request: RentalRequest,
    status: "APPROVED" | "REJECTED",
    reason?: string,
  ) {
    try {
      setProcessingId(request.id);
      setError("");
      setSuccess("");

      const body: {
        status: string;
        reason?: string;
        rejection_reason?: string;
      } = {
        status,
      };

      if (reason?.trim()) {
        body.reason = reason.trim();
        body.rejection_reason = reason.trim();
      }

      await authenticatedRequest(
        `/api/v1/rental-requests/${request.id}/status`,
        {
          method: "PUT",
          body: JSON.stringify(body),
        },
      );

      if (status === "APPROVED") {
        setSuccess(
          "Rental request approved successfully. The tenant has been notified.",
        );
      } else {
        setSuccess(
          "Rental request rejected successfully. The tenant has been notified.",
        );
      }

      setShowRejectModal(false);
      setSelectedRequest(null);
      setRejectReason("");

      await loadPage();
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to update rental request.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  function openRejectModal(request: RentalRequest) {
    setSelectedRequest(request);
    setRejectReason("");
    setError("");
    setShowRejectModal(true);
  }

  function closeRejectModal() {
    if (processingId) {
      return;
    }

    setShowRejectModal(false);
    setSelectedRequest(null);
    setRejectReason("");
  }

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    router.push("/");
  }

  const enrichedRequests = requests.map(enrichRequest);

  const pendingRequests = enrichedRequests.filter(
    (request) => request.status === "PENDING",
  );

  const approvedRequests = enrichedRequests.filter(
    (request) => request.status === "APPROVED",
  );

  const rejectedRequests = enrichedRequests.filter(
    (request) => request.status === "REJECTED",
  );

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold text-blue-600">
              RentEase
            </h1>

            <p className="text-sm text-gray-500">
              Owner Rental Requests
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => router.push("/owner")}
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Dashboard
            </button>

            <button
              onClick={() =>
                router.push("/owner/properties")
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Properties
            </button>

            <button
              onClick={() =>
                router.push("/owner/requests")
              }
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
            >
              Requests
            </button>

            <button
              onClick={() =>
                router.push("/owner/tenants")
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Tenants
            </button>

            <button
              onClick={() =>
                router.push("/owner/invoices")
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Invoices
            </button>

            <button
              onClick={() =>
                router.push("/owner/maintenance")
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Maintenance
            </button>

            <button
              onClick={logout}
              className="rounded-lg px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>

      {/* Main */}
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold">
            Rental Requests
          </h2>

          <p className="mt-1 text-gray-500">
            Review tenant requests for your available rooms
            and flats.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Stats */}
        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Total Requests
            </p>

            <p className="mt-2 text-3xl font-bold text-blue-600">
              {enrichedRequests.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Pending
            </p>

            <p className="mt-2 text-3xl font-bold text-yellow-600">
              {pendingRequests.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Approved
            </p>

            <p className="mt-2 text-3xl font-bold text-green-600">
              {approvedRequests.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Rejected
            </p>

            <p className="mt-2 text-3xl font-bold text-red-600">
              {rejectedRequests.length}
            </p>
          </div>
        </div>

        {/* Refresh */}
        <div className="mb-5 flex justify-end">
          <button
            onClick={loadPage}
            disabled={loading}
            className="rounded-lg border bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            Refresh Requests
          </button>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

            <p className="mt-4 text-sm text-gray-500">
              Loading rental requests...
            </p>
          </div>
        ) : enrichedRequests.length === 0 ? (
          <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-3xl">
              📋
            </div>

            <h3 className="mt-5 text-xl font-semibold">
              No Rental Requests
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              New tenant rental requests will appear here
              when someone requests one of your available
              units.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {enrichedRequests.map((request) => (
              <div
                key={request.id}
                className="rounded-xl border bg-white p-6 shadow-sm"
              >
                {/* Top */}
                <div className="flex flex-col justify-between gap-5 lg:flex-row">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-xl font-semibold">
                        {request.property_name ||
                          "Rental Property"}
                      </h3>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(
                          request.status,
                        )}`}
                      >
                        {statusLabel(request.status)}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-gray-500">
                      Requested on{" "}
                      {formatDate(request.created_at)}
                    </p>
                  </div>

                  <div className="text-left lg:text-right">
                    <p className="text-xs text-gray-500">
                      Monthly Rent
                    </p>

                    <p className="text-2xl font-bold text-blue-600">
                      {formatMoney(request.monthly_rent)}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      Deposit:{" "}
                      {formatMoney(
                        request.security_deposit,
                      )}
                    </p>
                  </div>
                </div>

                {/* Details */}
                <div className="mt-6 grid grid-cols-1 gap-4 border-t pt-5 md:grid-cols-2 lg:grid-cols-4">
                  {/* Tenant */}
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">
                      Tenant
                    </p>

                    <p className="mt-1 font-medium">
                      {request.tenant_name || "Tenant"}
                    </p>

                    {request.tenant_email && (
                      <p className="mt-1 break-all text-xs text-gray-500">
                        {request.tenant_email}
                      </p>
                    )}

                    {request.tenant_phone && (
                      <p className="mt-1 text-xs text-gray-500">
                        {request.tenant_phone}
                      </p>
                    )}
                  </div>

                  {/* Unit */}
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">
                      Unit
                    </p>

                    <p className="mt-1 font-medium">
                      {request.unit_number
                        ? `Unit ${request.unit_number}`
                        : "Unknown Unit"}
                    </p>

                    {request.unit_type && (
                      <p className="mt-1 text-xs text-gray-500">
                        {request.unit_type}
                      </p>
                    )}

                    {/* Always show UUID only as small secondary info */}
                    <p className="mt-1 break-all text-[10px] text-gray-400">
                      ID: {request.unit_id}
                    </p>
                  </div>

                  {/* Property */}
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">
                      Property
                    </p>

                    <p className="mt-1 font-medium">
                      {request.property_name ||
                        "Unknown Property"}
                    </p>

                    {request.property_address && (
                      <p className="mt-1 text-xs text-gray-500">
                        {request.property_address}
                      </p>
                    )}
                  </div>

                  {/* Updated */}
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">
                      Last Updated
                    </p>

                    <p className="mt-1 font-medium">
                      {formatDate(request.updated_at)}
                    </p>
                  </div>
                </div>

                {/* Tenant message */}
                {request.message && (
                  <div className="mt-5 rounded-lg bg-gray-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Tenant Message
                    </p>

                    <p className="mt-2 text-sm leading-6 text-gray-700">
                      {request.message}
                    </p>
                  </div>
                )}

                {/* Pending actions */}
                {request.status === "PENDING" && (
                  <div className="mt-6 flex flex-col gap-3 border-t pt-5 sm:flex-row sm:justify-end">
                    <button
                      onClick={() =>
                        openRejectModal(request)
                      }
                      disabled={
                        processingId === request.id
                      }
                      className="rounded-lg border border-red-200 px-6 py-3 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Reject Request
                    </button>

                    <button
                      onClick={() =>
                        changeRequestStatus(
                          request,
                          "APPROVED",
                        )
                      }
                      disabled={
                        processingId === request.id
                      }
                      className="rounded-lg bg-green-600 px-6 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                    >
                      {processingId === request.id
                        ? "Processing..."
                        : "Approve Request"}
                    </button>
                  </div>
                )}

                {/* Approved */}
                {request.status === "APPROVED" && (
                  <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4">
                    <p className="font-semibold text-green-800">
                      Rental request approved
                    </p>

                    <p className="mt-1 text-sm text-green-700">
                      The tenant has been notified and the
                      approved rental workflow has been
                      triggered.
                    </p>
                  </div>
                )}

                {/* Rejected */}
                {request.status === "REJECTED" && (
                  <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4">
                    <p className="font-semibold text-red-800">
                      Rental request rejected
                    </p>

                    <p className="mt-1 text-sm text-red-700">
                      This request is no longer awaiting
                      owner action.
                    </p>
                  </div>
                )}

                {/* Cancelled */}
                {request.status === "CANCELLED" && (
                  <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
                    <p className="font-semibold text-gray-700">
                      Rental request cancelled
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-5">
              <div>
                <h3 className="text-xl font-bold">
                  Reject Rental Request
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  You can provide a reason for the tenant.
                </p>
              </div>

              <button
                onClick={closeRejectModal}
                disabled={!!processingId}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-600 hover:bg-gray-200"
              >
                ×
              </button>
            </div>

            <div className="p-6">
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm font-semibold">
                  {selectedRequest.property_name ||
                    "Rental Property"}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  Tenant:{" "}
                  {selectedRequest.tenant_name ||
                    "Tenant"}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  Unit:{" "}
                  {selectedRequest.unit_number
                    ? `Unit ${selectedRequest.unit_number}`
                    : "Unknown Unit"}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  Rent:{" "}
                  {formatMoney(
                    selectedRequest.monthly_rent,
                  )}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  Deposit:{" "}
                  {formatMoney(
                    selectedRequest.security_deposit,
                  )}
                </p>
              </div>

              <label className="mt-5 block text-sm font-medium">
                Rejection Reason
                <span className="ml-1 font-normal text-gray-400">
                  (Optional)
                </span>
              </label>

              <textarea
                value={rejectReason}
                onChange={(event) =>
                  setRejectReason(event.target.value)
                }
                rows={5}
                maxLength={1000}
                placeholder="Example: The unit has already been reserved."
                className="mt-2 w-full resize-none rounded-lg border px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <div className="mt-1 text-right text-xs text-gray-400">
                {rejectReason.length}/1000
              </div>

              {error && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={closeRejectModal}
                  disabled={!!processingId}
                  className="rounded-lg border px-5 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  onClick={() =>
                    changeRequestStatus(
                      selectedRequest,
                      "REJECTED",
                      rejectReason,
                    )
                  }
                  disabled={!!processingId}
                  className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  {processingId
                    ? "Rejecting..."
                    : "Reject Request"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}