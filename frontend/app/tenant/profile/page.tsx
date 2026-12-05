"use client";

import { FormEvent, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  authenticatedFetch,
  createTenantProfile,
  getTenantProfile,
  updateTenantProfile,
} from "@/lib/api";

type TenantProfile = {
  id?: string;
  user_id?: string;
  date_of_birth?: string | null;
  aadhaar_number?: string | null;
  pan_number?: string | null;
  permanent_address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  created_at?: string;
  updated_at?: string;
};

type CurrentUser = {
  id?: string;
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
};

const inputClass =
  "mt-2 block w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClass = "text-sm font-medium text-slate-700";

const sectionClass =
  "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className={labelClass}>{label}</label>
      {children}
      {hint ? (
        <p className="mt-1.5 text-xs leading-5 text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-700">
        {number}
      </span>

      <div className="min-w-0">
        <h3 className="font-semibold tracking-tight text-slate-900">
          {title}
        </h3>
        <p className="mt-1 text-sm leading-5 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function TenantProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<TenantProfile | null>(null);
  const [currentUser, setCurrentUser] =
    useState<CurrentUser | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [dateOfBirth, setDateOfBirth] = useState("");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [permanentAddress, setPermanentAddress] = useState("");
  const [emergencyContactName, setEmergencyContactName] =
    useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] =
    useState("");

  useEffect(() => {
    void loadProfile();
    // Load the profile once when this page mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadProfile() {
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.push("/");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [profileData, userData] = await Promise.all([
        getTenantProfile(),
        getCurrentUser(),
      ]);

      setProfile(profileData || null);
      setCurrentUser(userData || null);

      setDateOfBirth(profileData?.date_of_birth || "");
      setAadhaarNumber(profileData?.aadhaar_number || "");
      setPanNumber(profileData?.pan_number || "");
      setPermanentAddress(profileData?.permanent_address || "");
      setEmergencyContactName(
        profileData?.emergency_contact_name || "",
      );
      setEmergencyContactPhone(
        profileData?.emergency_contact_phone || "",
      );
    } catch (loadError) {
      console.error(loadError);

      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function getCurrentUser(): Promise<CurrentUser> {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("You are not logged in.");
    }

    const response = await fetch(
      "http://127.0.0.1:8000/api/v1/auth/me",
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
        typeof data?.detail === "string"
          ? data.detail
          : "Failed to load account information.",
      );
    }

    return data;
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const profileData = {
        date_of_birth: dateOfBirth || undefined,
        aadhaar_number: aadhaarNumber.trim() || undefined,
        pan_number: panNumber.trim() || undefined,
        permanent_address:
          permanentAddress.trim() || undefined,
        emergency_contact_name:
          emergencyContactName.trim() || undefined,
        emergency_contact_phone:
          emergencyContactPhone.trim() || undefined,
      };

      if (profile) {
        await updateTenantProfile(profileData);
        setSuccess("Profile updated successfully.");
      } else {
        const createdProfile =
          await createTenantProfile(profileData);

        setProfile(createdProfile || profileData);
        setSuccess("Profile created successfully.");
      }

      await loadProfile();
    } catch (saveError) {
      console.error(saveError);

      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to save your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    router.push("/");
  }

  function maskAadhaar(value?: string | null) {
    if (!value) return "Not provided";

    const cleaned = value.replace(/\s/g, "");

    if (cleaned.length <= 4) return "••••";

    return `XXXX XXXX ${cleaned.slice(-4)}`;
  }

  function maskPan(value?: string | null) {
    if (!value) return "Not provided";

    const cleaned = value.trim();

    if (cleaned.length <= 4) return "••••";

    return `${"*".repeat(
      Math.max(cleaned.length - 4, 0),
    )}${cleaned.slice(-4)}`;
  }

  function formatDate(date?: string | null) {
    if (!date) return "Not provided";

    // Avoid timezone shifts for YYYY-MM-DD values.
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const [year, month, day] = date.split("-");

      return `${day} ${new Date(
        Number(year),
        Number(month) - 1,
        Number(day),
      ).toLocaleString("en-IN", {
        month: "short",
      })} ${year}`;
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />

          <p className="mt-4 font-medium text-slate-800">
            Loading your profile
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Please wait a moment...
          </p>
        </div>
      </main>
    );
  }

  const displayName =
    currentUser?.full_name ||
    currentUser?.name ||
    "Tenant";

  const displayEmail =
    currentUser?.email || "Email not available";

  const displayPhone =
    currentUser?.phone || "Phone not available";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const navItems = [
    { label: "Dashboard", href: "/tenant" },
    { label: "Invoices", href: "/tenant/invoices" },
    { label: "Maintenance", href: "/tenant/maintenance" },
    { label: "Agreement", href: "/tenant/agreement" },
    { label: "Notifications", href: "/tenant/notifications" },
  ];

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Header and navigation */}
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
              const active = item.href === "/tenant/profile";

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
              Account settings
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              My profile
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              Keep your personal details and verification
              information up to date.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Tenant account
          </div>
        </div>

        {/* Error message */}
        {error ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <span className="mt-0.5 font-bold">!</span>

            <div className="min-w-0 flex-1">{error}</div>

            <button
              type="button"
              onClick={() => setError("")}
              className="shrink-0 rounded-lg px-2 py-1 font-semibold hover:bg-rose-100"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {/* Success message */}
        {success ? (
          <div
            role="status"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            <span className="font-bold">✓</span>

            <p className="min-w-0 flex-1">{success}</p>

            <button
              type="button"
              onClick={() => setSuccess("")}
              className="shrink-0 rounded-lg px-2 py-1 font-semibold hover:bg-emerald-100"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(270px,0.8fr)_minmax(0,1.7fr)] xl:gap-6">
          {/* Profile summary sidebar */}
          <aside className="min-w-0 space-y-5">
            <section className={sectionClass}>
              <div className="flex flex-col items-center text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-600 to-violet-600 text-2xl font-bold text-white shadow-lg shadow-emerald-600/20">
                  {initials || "T"}
                </div>

                <h2 className="mt-4 break-words text-xl font-bold tracking-tight text-slate-950">
                  {displayName}
                </h2>

                <p className="mt-1 max-w-full break-all text-sm text-slate-500">
                  {displayEmail}
                </p>

                <p className="mt-1 break-words text-sm text-slate-500">
                  {displayPhone}
                </p>

                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Profile overview
                </span>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-slate-900">
                    Verification details
                  </h3>

                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500">
                    PRIVATE
                  </span>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xs font-bold text-blue-700">
                      ID
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500">
                        Aadhaar number
                      </p>

                      <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                        {maskAadhaar(profile?.aadhaar_number)}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-xs font-bold text-violet-700">
                      PAN
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500">
                        PAN number
                      </p>

                      <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                        {maskPan(profile?.pan_number)}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-xs font-bold text-amber-700">
                      DOB
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500">
                        Date of birth
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {formatDate(profile?.date_of_birth)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
                  i
                </span>

                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-emerald-950">
                    Your information matters
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-emerald-900/75">
                    Your Aadhaar and PAN are masked in this
                    summary for privacy. Only provide accurate
                    details when updating your profile.
                  </p>
                </div>
              </div>
            </section>
          </aside>

          {/* Profile edit form */}
          <section className="min-w-0">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Account information */}
              <section className={sectionClass}>
                <SectionHeading
                  number="01"
                  title="Account information"
                  description="These details come from your registered account."
                />

                <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="Full name">
                    <input
                      type="text"
                      value={displayName}
                      disabled
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Email address">
                    <input
                      type="email"
                      value={displayEmail}
                      disabled
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Phone number">
                    <input
                      type="text"
                      value={displayPhone}
                      disabled
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Account type">
                    <input
                      type="text"
                      value="Tenant"
                      disabled
                      className={inputClass}
                    />
                  </Field>
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  To change your name, email or phone number,
                  use the account-management process available
                  in your app.
                </p>
              </section>

              {/* Personal information */}
              <section className={sectionClass}>
                <SectionHeading
                  number="02"
                  title="Personal information"
                  description="Add your personal details to keep your tenant record complete."
                />

                <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="Date of birth">
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(event) =>
                        setDateOfBirth(event.target.value)
                      }
                      className={inputClass}
                    />
                  </Field>

                  <Field
                    label="Permanent address"
                    hint="Use the full address, including city and PIN code."
                  >
                    <input
                      type="text"
                      value={permanentAddress}
                      onChange={(event) =>
                        setPermanentAddress(event.target.value)
                      }
                      placeholder="Enter your permanent address"
                      maxLength={500}
                      className={inputClass}
                    />
                  </Field>
                </div>
              </section>

              {/* Identity verification */}
              <section className={sectionClass}>
                <SectionHeading
                  number="03"
                  title="Identity verification"
                  description="Enter identification details carefully. Your ID numbers are masked in the profile summary."
                />

                <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field
                    label="Aadhaar number"
                    hint="Enter the 12-digit number without spaces."
                  >
                    <input
                      type="text"
                      value={aadhaarNumber}
                      onChange={(event) =>
                        setAadhaarNumber(
                          event.target.value.replace(/\D/g, ""),
                        )
                      }
                      placeholder="12-digit Aadhaar number"
                      maxLength={12}
                      inputMode="numeric"
                      autoComplete="off"
                      className={inputClass}
                    />
                  </Field>

                  <Field
                    label="PAN number"
                    hint="Letters are automatically converted to uppercase."
                  >
                    <input
                      type="text"
                      value={panNumber}
                      onChange={(event) =>
                        setPanNumber(
                          event.target.value
                            .toUpperCase()
                            .replace(/[^A-Z0-9]/g, ""),
                        )
                      }
                      placeholder="ABCDE1234F"
                      maxLength={10}
                      autoComplete="off"
                      className={`${inputClass} uppercase`}
                    />
                  </Field>
                </div>
              </section>

              {/* Emergency contact */}
              <section className={sectionClass}>
                <SectionHeading
                  number="04"
                  title="Emergency contact"
                  description="Add someone who can be contacted if an urgent situation arises."
                />

                <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="Contact name">
                    <input
                      type="text"
                      value={emergencyContactName}
                      onChange={(event) =>
                        setEmergencyContactName(event.target.value)
                      }
                      placeholder="Enter contact's full name"
                      maxLength={150}
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Contact phone">
                    <input
                      type="tel"
                      value={emergencyContactPhone}
                      onChange={(event) =>
                        setEmergencyContactPhone(event.target.value)
                      }
                      placeholder="Enter contact phone number"
                      maxLength={20}
                      className={inputClass}
                    />
                  </Field>
                </div>
              </section>

              {/* Save action */}
              <div className="sticky bottom-3 z-10 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg shadow-slate-900/5 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-5 text-slate-500">
                    Review your details before saving your changes.
                  </p>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    {saving ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Saving changes...
                      </>
                    ) : profile ? (
                      "Save profile changes"
                    ) : (
                      "Create tenant profile"
                    )}
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>

        <footer className="mt-8 border-t border-slate-200 pt-5 text-center text-xs text-slate-500">
          RentEase · Tenant profile
        </footer>
      </div>
    </main>
  );
}