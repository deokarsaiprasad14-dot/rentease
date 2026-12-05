"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "http://127.0.0.1:8000";

type RentalRequestStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

type RentalRequest = {
  id: string;
  tenant_id: string;
  unit_id: string;
  message?: string | null;
  status: RentalRequestStatus;
  created_at: string;
  updated_at: string;

  unit_number?: string;
  unit_type?: string;
  monthly_rent?: number;
  security_deposit?: number;

  property_name?: string;
  property_address?: string;
};

type UnitRequestData = {
  unitId: string;
  unitNumber?: string;
  unitType?: string;
  monthlyRent?: number;
  securityDeposit?: number;
  propertyName?: string;
};

function getErrorMessage(
  data: any,
  fallback: string,
) {
  if (
    typeof data?.detail === "string"
  ) {
    return data.detail;
  }

  if (Array.isArray(data?.detail)) {
    return data.detail
      .map(
        (error: {
          msg?: string;
        }) =>
          error.msg ||
          "Invalid input",
      )
      .join(", ");
  }

  if (data?.detail) {
    return JSON.stringify(
      data.detail,
    );
  }

  return fallback;
}

async function authenticatedRequest(
  endpoint: string,
  options: RequestInit = {},
) {
  const token =
    localStorage.getItem(
      "access_token",
    );

  if (!token) {
    throw new Error(
      "You are not logged in.",
    );
  }

  const response = await fetch(
    `${API_URL}${endpoint}`,
    {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
        "Content-Type":
          "application/json",
      },
    },
  );

  const text =
    await response.text();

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
      getErrorMessage(
        data,
        "Request failed.",
      ),
    );
  }

  return data;
}

export default function TenantRequestsPage() {
  const router = useRouter();

  const [requests, setRequests] =
    useState<RentalRequest[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [showForm, setShowForm] =
    useState(false);

  const [selectedUnit, setSelectedUnit] =
    useState<UnitRequestData | null>(
      null,
    );

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    loadRequests();
  }, []);

  async function loadRequests() {
    const token =
      localStorage.getItem(
        "access_token",
      );

    if (!token) {
      router.push("/");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data =
        await authenticatedRequest(
          "/api/v1/rental-requests/my",
        );

      if (Array.isArray(data)) {
        setRequests(data);
      } else if (
        Array.isArray(
          data?.requests,
        )
      ) {
        setRequests(
          data.requests,
        );
      } else {
        setRequests([]);
      }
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

  function openRequestForm(
    unit: UnitRequestData,
  ) {
    setSelectedUnit(unit);
    setMessage("");
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeRequestForm() {
    if (submitting) {
      return;
    }

    setShowForm(false);
    setSelectedUnit(null);
    setMessage("");
  }

  function hasPendingRequest(
    unitId: string,
  ) {
    return requests.some(
      (request) =>
        request.unit_id ===
          unitId &&
        request.status ===
          "PENDING",
    );
  }

  async function submitRequest(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!selectedUnit) {
      return;
    }

    if (
      hasPendingRequest(
        selectedUnit.unitId,
      )
    ) {
      setError(
        "You already have a pending request for this unit.",
      );
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await authenticatedRequest(
        "/api/v1/rental-requests",
        {
          method: "POST",
          body: JSON.stringify({
            unit_id:
              selectedUnit.unitId,
            message:
              message.trim() ||
              null,
          }),
        },
      );

      setShowForm(false);
      setSelectedUnit(null);
      setMessage("");

      setSuccess(
        "Rental request submitted successfully.",
      );

      await loadRequests();
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to submit rental request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function logout() {
    localStorage.removeItem(
      "access_token",
    );

    localStorage.removeItem(
      "refresh_token",
    );

    router.push("/");
  }

  function formatMoney(
    amount?: number | null,
  ) {
    if (
      amount === undefined ||
      amount === null
    ) {
      return "Not specified";
    }

    return `₹${amount.toLocaleString(
      "en-IN",
    )}`;
  }

  function formatDate(
    value?: string | null,
  ) {
    if (!value) {
      return "-";
    }

    const date =
      new Date(value);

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

  function statusClass(
    status: RentalRequestStatus,
  ) {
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

  function statusLabel(
    status: RentalRequestStatus,
  ) {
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
              Rental Requests
            </p>
          </div>

          <nav className="flex items-center gap-2">
            <button
              onClick={() =>
                router.push(
                  "/tenant",
                )
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Dashboard
            </button>

            <button
              onClick={() =>
                router.push(
                  "/tenant/properties",
                )
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Properties
            </button>

            <button
              onClick={() =>
                router.push(
                  "/tenant/requests",
                )
              }
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
            >
              Requests
            </button>

            <button
              onClick={() =>
                router.push(
                  "/tenant/invoices",
                )
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Invoices
            </button>

            <button
              onClick={() =>
                router.push(
                  "/tenant/maintenance",
                )
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Maintenance
            </button>

            <button
              onClick={() =>
                router.push(
                  "/tenant/profile",
                )
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Profile
            </button>

            <button
              onClick={() =>
                router.push(
                  "/tenant/notifications",
                )
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Notifications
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
      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-bold">
              My Rental Requests
            </h2>

            <p className="mt-1 text-gray-500">
              Track properties and units you have requested.
            </p>
          </div>

          <button
            onClick={() =>
              router.push(
                "/tenant/properties",
              )
            }
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
          >
            Find a Property
          </button>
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

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Total Requests
            </p>

            <p className="mt-2 text-3xl font-bold text-blue-600">
              {requests.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Pending
            </p>

            <p className="mt-2 text-3xl font-bold text-yellow-600">
              {
                requests.filter(
                  (request) =>
                    request.status ===
                    "PENDING",
                ).length
              }
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Approved
            </p>

            <p className="mt-2 text-3xl font-bold text-green-600">
              {
                requests.filter(
                  (request) =>
                    request.status ===
                    "APPROVED",
                ).length
              }
            </p>
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

            <p className="mt-4 text-sm text-gray-500">
              Loading your requests...
            </p>
          </div>
        ) : requests.length === 0 ? (
          /* Empty */
          <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-3xl">
              🏠
            </div>

            <h3 className="mt-5 text-xl font-semibold">
              No Rental Requests
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              You haven't requested any property yet.
              Browse available properties and send a rental
              request.
            </p>

            <button
              onClick={() =>
                router.push(
                  "/tenant/properties",
                )
              }
              className="mt-6 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
            >
              Browse Properties
            </button>
          </div>
        ) : (
          /* Request list */
          <div className="space-y-5">
            {requests.map(
              (request) => (
                <div
                  key={request.id}
                  className="rounded-xl border bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-5 md:flex-row">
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
                          {statusLabel(
                            request.status,
                          )}
                        </span>
                      </div>

                      <div className="mt-3 space-y-1 text-sm text-gray-600">
                        <p>
                          <span className="font-medium">
                            Unit:
                          </span>{" "}
                          {request.unit_number ||
                            request.unit_id}
                        </p>

                        {request.unit_type && (
                          <p>
                            <span className="font-medium">
                              Type:
                            </span>{" "}
                            {
                              request.unit_type
                            }
                          </p>
                        )}

                        {request.property_address && (
                          <p>
                            <span className="font-medium">
                              Address:
                            </span>{" "}
                            {
                              request.property_address
                            }
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-left md:text-right">
                      {request.monthly_rent !==
                        undefined && (
                        <p className="text-2xl font-bold text-blue-600">
                          {formatMoney(
                            request.monthly_rent,
                          )}
                        </p>
                      )}

                      {request.security_deposit !==
                        undefined && (
                        <p className="mt-1 text-sm text-gray-500">
                          Deposit:{" "}
                          {formatMoney(
                            request.security_deposit,
                          )}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Message */}
                  {request.message && (
                    <div className="mt-5 rounded-lg bg-gray-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Your Message
                      </p>

                      <p className="mt-2 text-sm text-gray-700">
                        {request.message}
                      </p>
                    </div>
                  )}

                  {/* Dates */}
                  <div className="mt-5 grid grid-cols-1 gap-3 border-t pt-5 text-sm md:grid-cols-2">
                    <div>
                      <span className="text-gray-500">
                        Requested:
                      </span>{" "}
                      <span className="font-medium">
                        {formatDate(
                          request.created_at,
                        )}
                      </span>
                    </div>

                    <div className="md:text-right">
                      <span className="text-gray-500">
                        Updated:
                      </span>{" "}
                      <span className="font-medium">
                        {formatDate(
                          request.updated_at,
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Approved */}
                  {request.status ===
                    "APPROVED" && (
                    <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4">
                      <p className="font-semibold text-green-800">
                        Rental request approved
                      </p>

                      <p className="mt-1 text-sm text-green-700">
                        Your owner has approved this rental
                        request. Continue to your agreement or
                        dashboard to see the rental details.
                      </p>
                    </div>
                  )}

                  {/* Rejected */}
                  {request.status ===
                    "REJECTED" && (
                    <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4">
                      <p className="font-semibold text-red-800">
                        Request rejected
                      </p>

                      <p className="mt-1 text-sm text-red-700">
                        This rental request was rejected by the
                        property owner.
                      </p>
                    </div>
                  )}

                  {/* Pending */}
                  {request.status ===
                    "PENDING" && (
                    <div className="mt-5 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                      <p className="font-semibold text-yellow-800">
                        Waiting for owner response
                      </p>

                      <p className="mt-1 text-sm text-yellow-700">
                        Your request is currently pending. The
                        property owner needs to approve or reject
                        it.
                      </p>
                    </div>
                  )}
                </div>
              ),
            )}
          </div>
        )}
      </div>

      {/* Request Modal */}
      {showForm &&
        selectedUnit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
              {/* Modal header */}
              <div className="flex items-center justify-between border-b px-6 py-5">
                <div>
                  <h3 className="text-xl font-bold">
                    Request This Unit
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    Send a rental request to the property
                    owner.
                  </p>
                </div>

                <button
                  onClick={
                    closeRequestForm
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-600 hover:bg-gray-200"
                >
                  ×
                </button>
              </div>

              {/* Unit summary */}
              <div className="border-b px-6 py-5">
                <div className="rounded-lg bg-blue-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                    Selected Unit
                  </p>

                  <p className="mt-2 text-lg font-semibold">
                    {selectedUnit.propertyName ||
                      "Property"}
                  </p>

                  <p className="mt-1 text-sm text-gray-600">
                    Unit{" "}
                    {selectedUnit.unitNumber ||
                      selectedUnit.unitId}
                    {selectedUnit.unitType
                      ? ` • ${selectedUnit.unitType}`
                      : ""}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-5">
                    <div>
                      <p className="text-xs text-gray-500">
                        Monthly Rent
                      </p>

                      <p className="font-bold text-blue-600">
                        {formatMoney(
                          selectedUnit.monthlyRent,
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">
                        Security Deposit
                      </p>

                      <p className="font-semibold">
                        {formatMoney(
                          selectedUnit.securityDeposit,
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form */}
              <form
                onSubmit={submitRequest}
                className="p-6"
              >
                <label className="mb-2 block text-sm font-medium">
                  Message to Owner
                  <span className="ml-1 font-normal text-gray-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  value={message}
                  onChange={(event) =>
                    setMessage(
                      event.target.value,
                    )
                  }
                  maxLength={1000}
                  rows={5}
                  placeholder="Example: I am interested in renting this unit. I would like to know more about the move-in date."
                  className="w-full resize-none rounded-lg border px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <div className="mt-1 text-right text-xs text-gray-400">
                  {message.length}/1000
                </div>

                {error && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={
                      closeRequestForm
                    }
                    disabled={submitting}
                    className="rounded-lg border px-5 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    {submitting
                      ? "Submitting..."
                      : "Submit Request"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
    </main>
  );
}