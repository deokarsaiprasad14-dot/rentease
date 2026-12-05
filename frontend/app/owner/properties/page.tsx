"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  createProperty,
  createUnit,
  getOwnerProperties,
  getPropertyUnits,
} from "@/lib/api";

type Property = {
  id: string;
  owner_id: string;
  name: string;
  property_type: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  description: string | null;
  total_units: number;
};

type UnitStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "MAINTENANCE";

type Unit = {
  id: string;
  property_id: string;
  unit_number: string;
  unit_type: string;
  monthly_rent: number;
  security_deposit: number;
  status: UnitStatus;
  description: string | null;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function getStatusClasses(status: UnitStatus) {
  if (status === "OCCUPIED") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (status === "AVAILABLE") {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function getStatusDot(status: UnitStatus) {
  if (status === "OCCUPIED") {
    return "bg-emerald-500";
  }

  if (status === "AVAILABLE") {
    return "bg-sky-500";
  }

  return "bg-amber-500";
}

function StatusBadge({
  status,
}: {
  status: UnitStatus;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wide ${getStatusClasses(
        status,
      )}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${getStatusDot(
          status,
        )}`}
      />

      {status}
    </span>
  );
}

function NavItem({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <span
        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
          active
            ? "bg-emerald-100 text-emerald-600"
            : "bg-slate-100 text-slate-500"
        }`}
      >
        {icon}
      </span>

      <span>{label}</span>
    </button>
  );
}

function StatCard({
  label,
  value,
  description,
  icon,
  accent = "emerald",
}: {
  label: string;
  value: string | number;
  description: string;
  icon: React.ReactNode;
  accent?: "emerald" | "amber" | "sky" | "slate";
}) {
  const styles = {
    emerald: {
      icon: "bg-emerald-50 text-emerald-600",
      value: "text-emerald-700",
    },
    amber: {
      icon: "bg-amber-50 text-amber-600",
      value: "text-amber-700",
    },
    sky: {
      icon: "bg-sky-50 text-sky-600",
      value: "text-sky-700",
    },
    slate: {
      icon: "bg-slate-100 text-slate-600",
      value: "text-slate-900",
    },
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </p>

          <p
            className={`mt-2 text-2xl font-bold ${styles[accent].value}`}
          >
            {value}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles[accent].icon}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function FormField({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </label>

      <input
        type={type}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
      />
    </div>
  );
}

export default function PropertiesPage() {
  const router = useRouter();

  const [properties, setProperties] = useState<
    Property[]
  >([]);

  const [units, setUnits] = useState<
    Record<string, Unit[]>
  >({});

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showAddProperty, setShowAddProperty] =
    useState(false);

  const [showAddUnit, setShowAddUnit] = useState<
    string | null
  >(null);

  const [savingProperty, setSavingProperty] =
    useState(false);

  const [savingUnit, setSavingUnit] =
    useState(false);

  const [expandedProperty, setExpandedProperty] =
    useState<string | null>(null);

  const [propertyForm, setPropertyForm] = useState({
    name: "",
    property_type: "Apartment",
    address: "",
    city: "",
    state: "",
    pincode: "",
    description: "",
    total_units: 0,
  });

  const [unitForm, setUnitForm] = useState({
    unit_number: "",
    unit_type: "1BHK",
    monthly_rent: 0,
    security_deposit: 0,
    status: "AVAILABLE" as UnitStatus,
    description: "",
  });

  useEffect(() => {
    loadProperties();
  }, []);

  async function loadProperties(
    showRefreshState = false,
  ) {
    const token =
      localStorage.getItem("access_token");

    if (!token) {
      router.push("/");
      return;
    }

    try {
      if (showRefreshState) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      setSuccess("");

      const propertyData =
        await getOwnerProperties();

      const safeProperties = Array.isArray(
        propertyData,
      )
        ? propertyData
        : [];

      setProperties(safeProperties);

      const results = await Promise.all(
        safeProperties.map(
          async (property: Property) => {
            try {
              const propertyUnits =
                await getPropertyUnits(
                  property.id,
                );

              return {
                propertyId: property.id,
                units: Array.isArray(propertyUnits)
                  ? propertyUnits
                  : [],
              };
            } catch {
              return {
                propertyId: property.id,
                units: [],
              };
            }
          },
        ),
      );

      const unitMap: Record<string, Unit[]> = {};

      for (const result of results) {
        unitMap[result.propertyId] =
          result.units;
      }

      setUnits(unitMap);

      if (safeProperties.length > 0) {
        setExpandedProperty(
          (current) =>
            current ||
            safeProperties[0].id,
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load properties.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function handleCreateProperty(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!propertyForm.name.trim()) {
      setError("Property name is required.");
      return;
    }

    setSavingProperty(true);
    setError("");
    setSuccess("");

    try {
      await createProperty({
        name: propertyForm.name.trim(),
        property_type:
          propertyForm.property_type,
        address: propertyForm.address.trim(),
        city: propertyForm.city.trim(),
        state: propertyForm.state.trim(),
        pincode: propertyForm.pincode.trim(),
        description:
          propertyForm.description.trim() ||
          undefined,
        total_units:
          Number(propertyForm.total_units) || 0,
      });

      setPropertyForm({
        name: "",
        property_type: "Apartment",
        address: "",
        city: "",
        state: "",
        pincode: "",
        description: "",
        total_units: 0,
      });

      setShowAddProperty(false);

      setSuccess(
        "Property added successfully.",
      );

      await loadProperties();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create property.",
      );
    } finally {
      setSavingProperty(false);
    }
  }

  async function handleCreateUnit(
    event: React.FormEvent<HTMLFormElement>,
    propertyId: string,
  ) {
    event.preventDefault();

    if (!unitForm.unit_number.trim()) {
      setError("Unit number is required.");
      return;
    }

    if (unitForm.monthly_rent <= 0) {
      setError(
        "Monthly rent must be greater than zero.",
      );
      return;
    }

    setSavingUnit(true);
    setError("");
    setSuccess("");

    try {
      await createUnit(propertyId, {
        unit_number:
          unitForm.unit_number.trim(),
        unit_type: unitForm.unit_type,
        monthly_rent:
          Number(unitForm.monthly_rent),
        security_deposit:
          Number(unitForm.security_deposit),
        status: unitForm.status,
        description:
          unitForm.description.trim() ||
          undefined,
      });

      setUnitForm({
        unit_number: "",
        unit_type: "1BHK",
        monthly_rent: 0,
        security_deposit: 0,
        status: "AVAILABLE",
        description: "",
      });

      setShowAddUnit(null);

      setSuccess("Unit added successfully.");

      await loadProperties();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create unit.",
      );
    } finally {
      setSavingUnit(false);
    }
  }

  const statistics = useMemo(() => {
    const allUnits = Object.values(units).flat();

    const occupied = allUnits.filter(
      (unit) => unit.status === "OCCUPIED",
    ).length;

    const available = allUnits.filter(
      (unit) => unit.status === "AVAILABLE",
    ).length;

    const maintenance = allUnits.filter(
      (unit) => unit.status === "MAINTENANCE",
    ).length;

    const monthlyRent = allUnits
      .filter(
        (unit) => unit.status === "OCCUPIED",
      )
      .reduce(
        (total, unit) =>
          total + Number(unit.monthly_rent || 0),
        0,
      );

    return {
      properties: properties.length,
      units: allUnits.length,
      occupied,
      available,
      maintenance,
      monthlyRent,
    };
  }, [properties, units]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
          </div>

          <p className="mt-4 text-sm font-medium text-slate-600">
            Loading your properties...
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Please wait a moment
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7faf9] text-slate-900">
      {/* =========================
          SIDEBAR
      ========================== */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="flex h-20 items-center border-b border-slate-100 px-6">
          <button
            type="button"
            onClick={() => router.push("/owner")}
            className="text-left"
          >
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white shadow-sm">
                R
              </div>

              <div>
                <p className="text-lg font-bold tracking-tight text-slate-900">
                  RentEase
                </p>

                <p className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
                  Owner Portal
                </p>
              </div>
            </div>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Management
          </p>

          <nav className="space-y-1">
            <NavItem
              label="Dashboard"
              icon="⌂"
              onClick={() =>
                router.push("/owner")
              }
            />

            <NavItem
              label="Properties"
              icon="⌂"
              active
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
                router.push("/owner/tenants")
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
              icon="₹"
              onClick={() =>
                router.push(
                  "/owner/payments",
                )
              }
            />

            <NavItem
              label="Maintenance"
              icon="⌁"
              onClick={() =>
                router.push(
                  "/owner/maintenance",
                )
              }
            />

            <NavItem
              label="Notifications"
              icon="♧"
              onClick={() =>
                router.push(
                  "/owner/notifications",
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
          </nav>

          <p className="mb-3 mt-8 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Account
          </p>

          <nav className="space-y-1">
            <NavItem
              label="Profile"
              icon="●"
              onClick={() =>
                router.push("/owner/profile")
              }
            />
          </nav>
        </div>

        <div className="border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem(
                "access_token",
              );
              localStorage.removeItem(
                "refresh_token",
              );
              router.push("/");
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100">
              ↪
            </span>

            Logout
          </button>
        </div>
      </aside>

      {/* =========================
          MOBILE TOP BAR
      ========================== */}
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="flex h-16 items-center justify-between px-4">
          <button
            type="button"
            onClick={() => router.push("/owner")}
            className="flex items-center gap-2"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white">
              R
            </div>

            <span className="font-bold text-slate-900">
              RentEase
            </span>
          </button>

          <button
            type="button"
            onClick={() => router.push("/owner")}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
          >
            Dashboard
          </button>
        </div>
      </div>

      {/* =========================
          MAIN CONTENT
      ========================== */}
      <div className="lg:pl-64">
        <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Top header */}
          <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Property Management
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Properties
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                Manage your rental properties, units,
                occupancy and rental information from
                one place.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  loadProperties(true)
                }
                disabled={refreshing}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span
                  className={
                    refreshing
                      ? "animate-spin"
                      : ""
                  }
                >
                  ↻
                </span>

                {refreshing
                  ? "Refreshing..."
                  : "Refresh"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowAddProperty(
                    !showAddProperty,
                  );
                  setError("");
                  setSuccess("");
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-200 transition hover:bg-emerald-700 hover:shadow-md"
              >
                <span className="text-lg leading-none">
                  +
                </span>

                Add Property
              </button>
            </div>
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
              <span className="font-bold">!</span>

              <div className="flex-1">
                <p className="font-semibold">
                  Something went wrong
                </p>

                <p className="mt-0.5 text-red-600">
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setError("")}
                className="text-red-400 hover:text-red-700"
              >
                ×
              </button>
            </div>
          )}

          {success && (
            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 font-bold">
                ✓
              </span>

              <span className="font-medium">
                {success}
              </span>

              <button
                type="button"
                onClick={() => setSuccess("")}
                className="ml-auto text-emerald-400 hover:text-emerald-700"
              >
                ×
              </button>
            </div>
          )}

          {/* Statistics */}
          <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Properties"
              value={statistics.properties}
              description="Rental properties"
              accent="slate"
              icon={
                <span className="text-xl">
                  ⌂
                </span>
              }
            />

            <StatCard
              label="Total Units"
              value={statistics.units}
              description="Across all properties"
              accent="emerald"
              icon={
                <span className="text-xl">
                  ▦
                </span>
              }
            />

            <StatCard
              label="Occupied"
              value={statistics.occupied}
              description="Currently rented"
              accent="emerald"
              icon={
                <span className="text-xl">
                  ✓
                </span>
              }
            />

            <StatCard
              label="Available"
              value={statistics.available}
              description="Ready for tenants"
              accent="sky"
              icon={
                <span className="text-xl">
                  ○
                </span>
              }
            />

            <StatCard
              label="Monthly Rent"
              value={formatCurrency(
                statistics.monthlyRent,
              )}
              description="From occupied units"
              accent="emerald"
              icon={
                <span className="text-xl font-bold">
                  ₹
                </span>
              }
            />
          </div>

          {/* Add Property */}
          {showAddProperty && (
            <section className="mb-8 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
              <div className="border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white px-6 py-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                      New Property
                    </p>

                    <h2 className="mt-1 text-xl font-bold text-slate-900">
                      Add rental property
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Enter the basic information for
                      your property.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setShowAddProperty(false)
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                  >
                    ×
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleCreateProperty}
                className="p-6"
              >
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  <FormField
                    label="Property Name"
                    value={propertyForm.name}
                    onChange={(value) =>
                      setPropertyForm({
                        ...propertyForm,
                        name: value,
                      })
                    }
                    placeholder="e.g. Sai Residency"
                    required
                  />

                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Property Type
                    </label>

                    <select
                      value={
                        propertyForm.property_type
                      }
                      onChange={(event) =>
                        setPropertyForm({
                          ...propertyForm,
                          property_type:
                            event.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
                    >
                      <option value="Apartment">
                        Apartment
                      </option>

                      <option value="House">
                        House
                      </option>

                      <option value="Flat">
                        Flat
                      </option>

                      <option value="Building">
                        Building
                      </option>

                      <option value="Villa">
                        Villa
                      </option>

                      <option value="Other">
                        Other
                      </option>
                    </select>
                  </div>

                  <FormField
                    label="Address"
                    value={propertyForm.address}
                    onChange={(value) =>
                      setPropertyForm({
                        ...propertyForm,
                        address: value,
                      })
                    }
                    placeholder="Property address"
                    required
                  />

                  <FormField
                    label="City"
                    value={propertyForm.city}
                    onChange={(value) =>
                      setPropertyForm({
                        ...propertyForm,
                        city: value,
                      })
                    }
                    placeholder="Kopargaon"
                    required
                  />

                  <FormField
                    label="State"
                    value={propertyForm.state}
                    onChange={(value) =>
                      setPropertyForm({
                        ...propertyForm,
                        state: value,
                      })
                    }
                    placeholder="Maharashtra"
                    required
                  />

                  <FormField
                    label="Pincode"
                    value={propertyForm.pincode}
                    onChange={(value) =>
                      setPropertyForm({
                        ...propertyForm,
                        pincode: value,
                      })
                    }
                    placeholder="423601"
                    required
                  />

                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Total Units
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={
                        propertyForm.total_units ||
                        ""
                      }
                      onChange={(event) =>
                        setPropertyForm({
                          ...propertyForm,
                          total_units:
                            Number(
                              event.target.value,
                            ) || 0,
                        })
                      }
                      placeholder="4"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
                    />
                  </div>

                  <div className="md:col-span-2 lg:col-span-2">
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Description
                    </label>

                    <textarea
                      value={
                        propertyForm.description
                      }
                      onChange={(event) =>
                        setPropertyForm({
                          ...propertyForm,
                          description:
                            event.target.value,
                        })
                      }
                      rows={1}
                      placeholder="Short description of the property..."
                      className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() =>
                      setShowAddProperty(false)
                    }
                    className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingProperty}
                    className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingProperty
                      ? "Adding Property..."
                      : "Add Property"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Property list */}
          {properties.length > 0 ? (
            <div className="space-y-6">
              {properties.map((property) => {
                const propertyUnits =
                  units[property.id] || [];

                const occupied =
                  propertyUnits.filter(
                    (unit) =>
                      unit.status ===
                      "OCCUPIED",
                  ).length;

                const available =
                  propertyUnits.filter(
                    (unit) =>
                      unit.status ===
                      "AVAILABLE",
                  ).length;

                const maintenance =
                  propertyUnits.filter(
                    (unit) =>
                      unit.status ===
                      "MAINTENANCE",
                  ).length;

                const propertyRent =
                  propertyUnits
                    .filter(
                      (unit) =>
                        unit.status ===
                        "OCCUPIED",
                    )
                    .reduce(
                      (total, unit) =>
                        total +
                        Number(
                          unit.monthly_rent || 0,
                        ),
                      0,
                    );

                const isExpanded =
                  expandedProperty ===
                  property.id;

                const isAddingUnit =
                  showAddUnit === property.id;

                return (
                  <section
                    key={property.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                  >
                    {/* Property header */}
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex min-w-0 items-start gap-4">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600">
                            ⌂
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">
                                {property.name}
                              </h2>

                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                                {
                                  property.property_type
                                }
                              </span>
                            </div>

                            <p className="mt-2 text-sm text-slate-500">
                              {property.address},{" "}
                              {property.city},{" "}
                              {property.state}{" "}
                              -{" "}
                              {property.pincode}
                            </p>

                            {property.description && (
                              <p className="mt-2 max-w-2xl text-sm text-slate-400">
                                {
                                  property.description
                                }
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:min-w-[430px]">
                          <MiniMetric
                            label="Units"
                            value={
                              propertyUnits.length
                            }
                          />

                          <MiniMetric
                            label="Occupied"
                            value={occupied}
                            valueClass="text-emerald-600"
                          />

                          <MiniMetric
                            label="Available"
                            value={available}
                            valueClass="text-sky-600"
                          />

                          <MiniMetric
                            label="Rent"
                            value={formatCurrency(
                              propertyRent,
                            )}
                            valueClass="text-emerald-700"
                          />
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span>
                            Total units:{" "}
                            <strong className="text-slate-600">
                              {
                                property.total_units
                              }
                            </strong>
                          </span>

                          <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />

                          <span>
                            Maintenance:{" "}
                            <strong className="text-slate-600">
                              {maintenance}
                            </strong>
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setShowAddUnit(
                                isAddingUnit
                                  ? null
                                  : property.id,
                              )
                            }
                            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                          >
                            {isAddingUnit
                              ? "Close Form"
                              : "+ Add Unit"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedProperty(
                                isExpanded
                                  ? null
                                  : property.id,
                              )
                            }
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                          >
                            {isExpanded
                              ? "Hide Units"
                              : "View Units"}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Add Unit */}
                    {isAddingUnit && (
                      <div className="border-t border-emerald-100 bg-emerald-50/40 p-5 sm:p-6">
                        <div className="mb-5">
                          <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                            Add Unit
                          </p>

                          <h3 className="mt-1 text-lg font-bold text-slate-900">
                            Add a unit to{" "}
                            {property.name}
                          </h3>
                        </div>

                        <form
                          onSubmit={(event) =>
                            handleCreateUnit(
                              event,
                              property.id,
                            )
                          }
                        >
                          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                            <FormField
                              label="Unit Number"
                              value={
                                unitForm.unit_number
                              }
                              onChange={(value) =>
                                setUnitForm({
                                  ...unitForm,
                                  unit_number:
                                    value,
                                })
                              }
                              placeholder="e.g. 104"
                              required
                            />

                            <div>
                              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Unit Type
                              </label>

                              <select
                                value={
                                  unitForm.unit_type
                                }
                                onChange={(event) =>
                                  setUnitForm({
                                    ...unitForm,
                                    unit_type:
                                      event.target
                                        .value,
                                  })
                                }
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50"
                              >
                                <option value="1BHK">
                                  1BHK
                                </option>

                                <option value="2BHK">
                                  2BHK
                                </option>

                                <option value="3BHK">
                                  3BHK
                                </option>

                                <option value="4BHK">
                                  4BHK
                                </option>

                                <option value="Room">
                                  Room
                                </option>

                                <option value="Shop">
                                  Shop
                                </option>

                                <option value="Office">
                                  Office
                                </option>

                                <option value="Other">
                                  Other
                                </option>
                              </select>
                            </div>

                            <div>
                              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Monthly Rent
                              </label>

                              <input
                                type="number"
                                min="1"
                                step="0.01"
                                value={
                                  unitForm.monthly_rent ||
                                  ""
                                }
                                onChange={(event) =>
                                  setUnitForm({
                                    ...unitForm,
                                    monthly_rent:
                                      Number(
                                        event.target
                                          .value,
                                      ) || 0,
                                  })
                                }
                                placeholder="10000"
                                required
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50"
                              />
                            </div>

                            <div>
                              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Security Deposit
                              </label>

                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={
                                  unitForm.security_deposit ||
                                  ""
                                }
                                onChange={(event) =>
                                  setUnitForm({
                                    ...unitForm,
                                    security_deposit:
                                      Number(
                                        event.target
                                          .value,
                                      ) || 0,
                                  })
                                }
                                placeholder="20000"
                                required
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50"
                              />
                            </div>

                            <div>
                              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Status
                              </label>

                              <select
                                value={
                                  unitForm.status
                                }
                                onChange={(event) =>
                                  setUnitForm({
                                    ...unitForm,
                                    status:
                                      event.target
                                        .value as UnitStatus,
                                  })
                                }
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50"
                              >
                                <option value="AVAILABLE">
                                  AVAILABLE
                                </option>

                                <option value="OCCUPIED">
                                  OCCUPIED
                                </option>

                                <option value="MAINTENANCE">
                                  MAINTENANCE
                                </option>
                              </select>
                            </div>

                            <FormField
                              label="Description"
                              value={
                                unitForm.description
                              }
                              onChange={(value) =>
                                setUnitForm({
                                  ...unitForm,
                                  description:
                                    value,
                                })
                              }
                              placeholder="Ground floor, furnished..."
                            />
                          </div>

                          <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">
                            <button
                              type="button"
                              onClick={() =>
                                setShowAddUnit(null)
                              }
                              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>

                            <button
                              type="submit"
                              disabled={savingUnit}
                              className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {savingUnit
                                ? "Adding Unit..."
                                : "Add Unit"}
                            </button>
                          </div>
                        </form>
                      </div>
                    )}

                    {/* Units */}
                    {isExpanded && (
                      <div className="border-t border-slate-100 bg-slate-50/60 p-5 sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                          <div>
                            <h3 className="text-lg font-bold text-slate-900">
                              Units
                            </h3>

                            <p className="mt-1 text-xs text-slate-400">
                              {propertyUnits.length}{" "}
                              unit
                              {propertyUnits.length ===
                              1
                                ? ""
                                : "s"}{" "}
                              in this property
                            </p>
                          </div>
                        </div>

                        {propertyUnits.length >
                        0 ? (
                          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {propertyUnits.map(
                              (unit) => (
                                <div
                                  key={unit.id}
                                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div>
                                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                        Unit
                                      </p>

                                      <h4 className="mt-1 text-2xl font-bold text-slate-900">
                                        {
                                          unit.unit_number
                                        }
                                      </h4>

                                      <p className="mt-1 text-sm text-slate-500">
                                        {
                                          unit.unit_type
                                        }
                                      </p>
                                    </div>

                                    <StatusBadge
                                      status={
                                        unit.status
                                      }
                                    />
                                  </div>

                                  <div className="my-5 h-px bg-slate-100" />

                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between gap-3">
                                      <span className="text-xs text-slate-400">
                                        Monthly Rent
                                      </span>

                                      <span className="font-bold text-emerald-700">
                                        {formatCurrency(
                                          unit.monthly_rent,
                                        )}
                                      </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-3">
                                      <span className="text-xs text-slate-400">
                                        Security Deposit
                                      </span>

                                      <span className="font-semibold text-slate-700">
                                        {formatCurrency(
                                          unit.security_deposit,
                                        )}
                                      </span>
                                    </div>
                                  </div>

                                  {unit.description && (
                                    <div className="mt-5 rounded-xl bg-slate-50 p-3">
                                      <p className="text-xs leading-5 text-slate-500">
                                        {
                                          unit.description
                                        }
                                      </p>
                                    </div>
                                  )}
                                </div>
                              ),
                            )}
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-xl text-emerald-600">
                              ▦
                            </div>

                            <h4 className="mt-4 font-semibold text-slate-900">
                              No units yet
                            </h4>

                            <p className="mt-1 text-sm text-slate-400">
                              Add the first room or
                              flat to this property.
                            </p>

                            <button
                              type="button"
                              onClick={() =>
                                setShowAddUnit(
                                  property.id,
                                )
                              }
                              className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              + Add Unit
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600">
                ⌂
              </div>

              <h2 className="mt-5 text-xl font-bold text-slate-900">
                No properties yet
              </h2>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Add your first rental property to
                start managing units, tenants and
                rent from RentEase.
              </p>

              <button
                type="button"
                onClick={() =>
                  setShowAddProperty(true)
                }
                className="mt-6 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                + Add Your First Property
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function MiniMetric({
  label,
  value,
  valueClass = "text-slate-900",
}: {
  label: string;
  value: string | number;
  valueClass?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p
        className={`mt-1 truncate text-sm font-bold ${valueClass}`}
      >
        {value}
      </p>
    </div>
  );
}