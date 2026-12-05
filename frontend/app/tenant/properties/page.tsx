"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  getAvailableProperties,
  getAvailableProperty,
} from "@/lib/api";

const API_URL = "http://127.0.0.1:8000";

type Unit = {
  id: string;
  unit_number: string;
  unit_type: string;
  monthly_rent: number;
  security_deposit: number;
  status: string;
  description?: string | null;
  floor?: number | null;
  area_sqft?: number | null;
};

type Property = {
  id: string;
  owner_id?: string;
  name: string;
  property_type: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  description?: string | null;
  total_units?: number | null;

  available_units?:
    | number
    | Unit[]
    | Unit
    | null;

  units?: Unit[] | Unit | null;
};

function normalizeUnits(
  value: Unit[] | Unit | null | undefined,
): Unit[] {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value;
  }

  if (
    typeof value === "object" &&
    "id" in value &&
    "unit_number" in value
  ) {
    return [value];
  }

  return [];
}

function getAvailableUnits(
  property: Property,
): Unit[] {
  const directUnits =
    normalizeUnits(property.units);

  if (directUnits.length > 0) {
    return directUnits.filter(
      (unit) =>
        unit.status === "AVAILABLE",
    );
  }

  const availableUnits =
    normalizeUnits(
      Array.isArray(
        property.available_units,
      )
        ? property.available_units
        : property.available_units &&
            typeof property.available_units ===
              "object"
          ? property.available_units
          : null,
    );

  return availableUnits.filter(
    (unit) =>
      unit.status === "AVAILABLE",
  );
}

function getAvailableUnitCount(
  property: Property,
): number {
  if (
    typeof property.available_units ===
    "number"
  ) {
    return property.available_units;
  }

  if (
    Array.isArray(
      property.available_units,
    )
  ) {
    return property.available_units.length;
  }

  if (
    property.available_units &&
    typeof property.available_units ===
      "object"
  ) {
    return 1;
  }

  return getAvailableUnits(property).length;
}

function getTotalUnitCount(
  property: Property,
): number | string {
  if (
    typeof property.total_units ===
    "number"
  ) {
    return property.total_units;
  }

  const units = normalizeUnits(
    property.units,
  );

  if (units.length > 0) {
    return units.length;
  }

  return "-";
}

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

export default function TenantPropertiesPage() {
  const router = useRouter();

  const [properties, setProperties] =
    useState<Property[]>([]);

  const [
    selectedProperty,
    setSelectedProperty,
  ] = useState<Property | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [
    detailsLoading,
    setDetailsLoading,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  /*
   * Rental request modal
   */
  const [
    requestUnit,
    setRequestUnit,
  ] = useState<Unit | null>(null);

  const [
    requestProperty,
    setRequestProperty,
  ] = useState<Property | null>(null);

  const [requestMessage, setRequestMessage] =
    useState("");

  const [submittingRequest, setSubmittingRequest] =
    useState(false);

  const [requestError, setRequestError] =
    useState("");

  useEffect(() => {
    loadProperties();
  }, []);

  async function loadProperties() {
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
        await getAvailableProperties();

      if (Array.isArray(data)) {
        setProperties(data);
      } else if (
        Array.isArray(
          data?.properties,
        )
      ) {
        setProperties(
          data.properties,
        );
      } else {
        setProperties([]);
      }
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to load available properties.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function viewProperty(
    propertyId: string,
  ) {
    try {
      setDetailsLoading(true);
      setError("");
      setSuccess("");

      const data =
        await getAvailableProperty(
          propertyId,
        );

      if (data?.property) {
        setSelectedProperty(
          data.property,
        );
      } else {
        setSelectedProperty(data);
      }
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to load property details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  function closeDetails() {
    setSelectedProperty(null);
  }

  function openRequestModal(
    property: Property,
    unit: Unit,
  ) {
    setRequestProperty(property);
    setRequestUnit(unit);
    setRequestMessage("");
    setRequestError("");
    setSuccess("");
  }

  function closeRequestModal() {
    if (submittingRequest) {
      return;
    }

    setRequestProperty(null);
    setRequestUnit(null);
    setRequestMessage("");
    setRequestError("");
  }

  async function submitRentalRequest(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!requestUnit) {
      return;
    }

    const token =
      localStorage.getItem(
        "access_token",
      );

    if (!token) {
      router.push("/");
      return;
    }

    try {
      setSubmittingRequest(true);
      setRequestError("");
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/api/v1/rental-requests`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            unit_id:
              requestUnit.id,

            message:
              requestMessage.trim() ||
              null,
          }),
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
            "Failed to submit rental request.",
          ),
        );
      }

      /*
       * Close the request modal.
       */
      closeRequestModal();

      /*
       * Close property details as well.
       */
      setSelectedProperty(null);

      setSuccess(
        `Rental request for Unit ${requestUnit.unit_number} submitted successfully.`,
      );
    } catch (error) {
      console.error(error);

      setRequestError(
        error instanceof Error
          ? error.message
          : "Failed to submit rental request.",
      );
    } finally {
      setSubmittingRequest(false);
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
              Available Properties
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
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
            >
              Properties
            </button>

            <button
              onClick={() =>
                router.push(
                  "/tenant/requests",
                )
              }
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100"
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
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold">
            Find a Property
          </h2>

          <p className="mt-1 text-gray-500">
            Browse available rooms and flats for rent.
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
          <div className="mb-6 flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            <span>{success}</span>

            <button
              onClick={() =>
                router.push(
                  "/tenant/requests",
                )
              }
              className="ml-4 rounded-lg bg-green-600 px-4 py-2 text-xs font-medium text-white hover:bg-green-700"
            >
              View My Requests
            </button>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

            <p className="mt-4 text-sm text-gray-500">
              Loading available properties...
            </p>
          </div>
        ) : properties.length === 0 ? (
          <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-3xl">
              🏠
            </div>

            <h3 className="mt-5 text-xl font-semibold">
              No Properties Available
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              There are currently no properties
              with available units.
            </p>

            <button
              onClick={loadProperties}
              className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Refresh
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {properties.map(
              (property) => {
                const availableCount =
                  getAvailableUnitCount(
                    property,
                  );

                return (
                  <div
                    key={property.id}
                    className="overflow-hidden rounded-xl border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex h-40 items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
                      <div className="text-6xl">
                        🏠
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-xl font-semibold">
                            {property.name}
                          </h3>

                          <p className="mt-1 text-sm text-gray-500">
                            {
                              property.property_type
                            }
                          </p>
                        </div>

                        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                          Available
                        </span>
                      </div>

                      <div className="mt-5">
                        <p className="text-sm text-gray-500">
                          Location
                        </p>

                        <p className="mt-1 text-sm font-medium">
                          {
                            property.address
                          }
                        </p>

                        <p className="text-sm text-gray-600">
                          {property.city},{" "}
                          {property.state}{" "}
                          {property.pincode}
                        </p>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <div className="rounded-lg bg-gray-50 p-3">
                          <p className="text-xs text-gray-500">
                            Available Units
                          </p>

                          <p className="mt-1 text-lg font-bold text-blue-600">
                            {
                              availableCount
                            }
                          </p>
                        </div>

                        <div className="rounded-lg bg-gray-50 p-3">
                          <p className="text-xs text-gray-500">
                            Total Units
                          </p>

                          <p className="mt-1 text-lg font-bold">
                            {
                              getTotalUnitCount(
                                property,
                              )
                            }
                          </p>
                        </div>
                      </div>

                      {property.description && (
                        <p className="mt-5 line-clamp-2 text-sm leading-6 text-gray-600">
                          {
                            property.description
                          }
                        </p>
                      )}

                      <button
                        onClick={() =>
                          viewProperty(
                            property.id,
                          )
                        }
                        className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        View Property
                      </button>
                    </div>
                  </div>
                );
              },
            )}
          </div>
        )}
      </div>

      {/* Property Details Modal */}
      {selectedProperty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-5">
              <div>
                <h3 className="text-2xl font-bold">
                  {
                    selectedProperty.name
                  }
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {
                    selectedProperty.property_type
                  }
                </p>
              </div>

              <button
                onClick={
                  closeDetails
                }
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-600 hover:bg-gray-200"
              >
                ×
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Address
                  </p>

                  <p className="mt-2 font-medium">
                    {
                      selectedProperty.address
                    }
                  </p>

                  <p className="mt-1 text-sm text-gray-600">
                    {
                      selectedProperty.city
                    }
                    ,{" "}
                    {
                      selectedProperty.state
                    }{" "}
                    {
                      selectedProperty.pincode
                    }
                  </p>
                </div>

                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Property Type
                  </p>

                  <p className="mt-2 font-medium">
                    {
                      selectedProperty.property_type
                    }
                  </p>
                </div>
              </div>

              {selectedProperty.description && (
                <div className="mt-6">
                  <h4 className="font-semibold">
                    About Property
                  </h4>

                  <p className="mt-2 text-sm leading-6 text-gray-600">
                    {
                      selectedProperty.description
                    }
                  </p>
                </div>
              )}

              <div className="mt-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xl font-semibold">
                      Available Units
                    </h4>

                    <p className="mt-1 text-sm text-gray-500">
                      Choose a unit that suits your
                      requirements.
                    </p>
                  </div>

                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    {
                      getAvailableUnits(
                        selectedProperty,
                      ).length
                    }{" "}
                    Available
                  </span>
                </div>

                {getAvailableUnits(
                  selectedProperty,
                ).length === 0 ? (
                  <div className="mt-5 rounded-lg bg-yellow-50 p-5 text-center text-sm text-yellow-700">
                    No individual unit details
                    are currently available.
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    {getAvailableUnits(
                      selectedProperty,
                    ).map((unit) => (
                      <div
                        key={unit.id}
                        className="rounded-xl border p-5"
                      >
                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                          <div>
                            <div className="flex items-center gap-3">
                              <h5 className="text-lg font-semibold">
                                Unit{" "}
                                {
                                  unit.unit_number
                                }
                              </h5>

                              <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
                                AVAILABLE
                              </span>
                            </div>

                            <p className="mt-1 text-sm text-gray-500">
                              {
                                unit.unit_type
                              }
                            </p>

                            {unit.area_sqft && (
                              <p className="mt-1 text-sm text-gray-500">
                                {
                                  unit.area_sqft
                                }{" "}
                                sq.ft.
                              </p>
                            )}

                            {unit.floor !==
                              undefined &&
                              unit.floor !==
                                null && (
                                <p className="mt-1 text-sm text-gray-500">
                                  Floor{" "}
                                  {
                                    unit.floor
                                  }
                                </p>
                              )}

                            {unit.description && (
                              <p className="mt-2 text-sm text-gray-600">
                                {
                                  unit.description
                                }
                              </p>
                            )}
                          </div>

                          <div className="text-left md:text-right">
                            <p className="text-xs text-gray-500">
                              Monthly Rent
                            </p>

                            <p className="text-2xl font-bold text-blue-600">
                              {formatMoney(
                                unit.monthly_rent,
                              )}
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                              Deposit:{" "}
                              {formatMoney(
                                unit.security_deposit,
                              )}
                            </p>
                          </div>
                        </div>

                        {/* REAL REQUEST BUTTON */}
                        <div className="mt-5 border-t pt-4">
                          <button
                            onClick={() =>
                              openRequestModal(
                                selectedProperty,
                                unit,
                              )
                            }
                            className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700"
                          >
                            Request This Unit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t bg-gray-50 px-6 py-4">
              <button
                onClick={
                  closeDetails
                }
                className="rounded-lg border bg-white px-5 py-2.5 text-sm font-medium hover:bg-gray-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rental Request Modal */}
      {requestUnit &&
        requestProperty && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
              {/* Header */}
              <div className="flex items-center justify-between border-b px-6 py-5">
                <div>
                  <h3 className="text-xl font-bold">
                    Request This Unit
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    Send a rental request to the property owner.
                  </p>
                </div>

                <button
                  onClick={
                    closeRequestModal
                  }
                  disabled={
                    submittingRequest
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-600 hover:bg-gray-200 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              {/* Unit Summary */}
              <div className="px-6 pt-6">
                <div className="rounded-xl bg-blue-50 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                    Selected Property
                  </p>

                  <h4 className="mt-2 text-lg font-bold">
                    {
                      requestProperty.name
                    }
                  </h4>

                  <p className="mt-1 text-sm text-gray-600">
                    Unit{" "}
                    {
                      requestUnit.unit_number
                    }{" "}
                    •{" "}
                    {
                      requestUnit.unit_type
                    }
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500">
                        Monthly Rent
                      </p>

                      <p className="mt-1 text-lg font-bold text-blue-600">
                        {formatMoney(
                          requestUnit.monthly_rent,
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">
                        Security Deposit
                      </p>

                      <p className="mt-1 text-lg font-semibold">
                        {formatMoney(
                          requestUnit.security_deposit,
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form */}
              <form
                onSubmit={
                  submitRentalRequest
                }
                className="p-6"
              >
                <label className="mb-2 block text-sm font-medium">
                  Message to Owner
                  <span className="ml-1 font-normal text-gray-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  value={
                    requestMessage
                  }
                  onChange={(event) =>
                    setRequestMessage(
                      event.target.value,
                    )
                  }
                  rows={5}
                  maxLength={1000}
                  placeholder="Example: I am interested in renting this unit. Please let me know the available move-in date."
                  className="w-full resize-none rounded-lg border px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <div className="mt-1 text-right text-xs text-gray-400">
                  {
                    requestMessage.length
                  }
                  /1000
                </div>

                {requestError && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {
                      requestError
                    }
                  </div>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={
                      closeRequestModal
                    }
                    disabled={
                      submittingRequest
                    }
                    className="rounded-lg border px-5 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      submittingRequest
                    }
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    {submittingRequest
                      ? "Submitting..."
                      : "Submit Rental Request"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      {/* Details Loading */}
      {detailsLoading && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/30">
          <div className="rounded-xl bg-white px-6 py-5 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="h-6 w-6 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

              <span className="text-sm font-medium">
                Loading property details...
              </span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}