"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import {
  changePassword,
  getSettings,
  updateSettings,
} from "@/lib/api";

type SettingsData = {
  id: string;
  user_id: string;

  whatsapp_enabled: boolean;
  sms_enabled: boolean;
  email_enabled: boolean;
  in_app_enabled: boolean;

  rent_reminders: boolean;
  payment_notifications: boolean;
  maintenance_notifications: boolean;
  agreement_notifications: boolean;

  rent_reminder_days: number;
  default_due_day: number;
  default_agreement_duration_months: number;

  theme: "light" | "dark" | "system";
  accent_color: "emerald" | "teal" | "green";
  compact_mode: boolean;
  animations_enabled: boolean;

  language: string;
  currency: string;
  date_format: string;
  timezone: string;

  privacy_mode: boolean;
  show_sensitive_information: boolean;

  created_at: string;
  updated_at: string;
};

type SettingToggleProps = {
  title: string;
  description: string;
  enabled: boolean;
  onChange: (value: boolean) => void;
};

function SettingToggle({
  title,
  description,
  enabled,
  onChange,
}: SettingToggleProps) {
  return (
    <div className="flex items-center justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5">
      <div>
        <p className="text-sm font-semibold text-slate-900">
          {title}
        </p>

        <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
          {description}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onChange(!enabled)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${
          enabled ? "bg-emerald-500" : "bg-slate-300"
        }`}
        aria-label={`Toggle ${title}`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${
            enabled ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function SelectField({
  label,
  description,
  value,
  options,
  onChange,
}: {
  label: string;
  description?: string;
  value: string | number;
  options: {
    label: string;
    value: string | number;
  }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <label className="block">
        <p className="text-sm font-semibold text-slate-900">
          {label}
        </p>

        {description && (
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {description}
          </p>
        )}

        <select
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
        >
          {options.map((option) => (
            <option
              key={String(option.value)}
              value={String(option.value)}
            >
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function NumberField({
  label,
  description,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <label className="block">
        <p className="text-sm font-semibold text-slate-900">
          {label}
        </p>

        {description && (
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {description}
          </p>
        )}

        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(event) =>
            onChange(Number(event.target.value))
          }
          className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
        />
      </label>
    </div>
  );
}

export default function TenantSettingsPage() {
  const router = useRouter();

  const [settings, setSettings] =
    useState<SettingsData | null>(null);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [saved, setSaved] = useState(false);

  const [error, setError] = useState("");

  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [changingPassword, setChangingPassword] =
    useState(false);

  const [passwordSuccess, setPasswordSuccess] =
    useState("");

  const [passwordError, setPasswordError] =
    useState("");

  const [showCurrentPassword, setShowCurrentPassword] =
    useState(false);

  const [showNewPassword, setShowNewPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  useEffect(() => {
    const token =
      localStorage.getItem("access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    loadSettings();
  }, [router]);

  async function loadSettings() {
    try {
      setLoading(true);
      setError("");

      const data = await getSettings();

      setSettings(data as SettingsData);
    } catch (err) {
      console.error(
        "Tenant settings loading error:",
        err,
      );

      setError(
        "Unable to load your settings. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function updateSetting<
    K extends keyof SettingsData,
  >(
    key: K,
    value: SettingsData[K],
  ) {
    setSettings((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        [key]: value,
      };
    });
  }

  async function handleSave() {
    if (!settings) {
      return;
    }

    try {
      setSaving(true);
      setSaved(false);
      setError("");

      const updated = await updateSettings({
        whatsapp_enabled:
          settings.whatsapp_enabled,

        sms_enabled:
          settings.sms_enabled,

        email_enabled:
          settings.email_enabled,

        in_app_enabled:
          settings.in_app_enabled,

        rent_reminders:
          settings.rent_reminders,

        payment_notifications:
          settings.payment_notifications,

        maintenance_notifications:
          settings.maintenance_notifications,

        agreement_notifications:
          settings.agreement_notifications,

        rent_reminder_days:
          settings.rent_reminder_days,

        default_due_day:
          settings.default_due_day,

        default_agreement_duration_months:
          settings.default_agreement_duration_months,

        theme:
          settings.theme,

        accent_color:
          settings.accent_color,

        compact_mode:
          settings.compact_mode,

        animations_enabled:
          settings.animations_enabled,

        language:
          settings.language,

        currency:
          settings.currency,

        date_format:
          settings.date_format,

        timezone:
          settings.timezone,

        privacy_mode:
          settings.privacy_mode,

        show_sensitive_information:
          settings.show_sensitive_information,
      });

      setSettings(
        updated as SettingsData,
      );

      setSaved(true);

      window.setTimeout(() => {
        setSaved(false);
      }, 3000);
    } catch (err) {
      console.error(
        "Tenant settings save error:",
        err,
      );

      setError(
        "Unable to save settings. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword() {
    setPasswordSuccess("");
    setPasswordError("");

    if (
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      setPasswordError(
        "Please fill in all password fields.",
      );
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(
        "New password must be at least 8 characters long.",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        "New password and confirmation password do not match.",
      );
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "New password must be different from your current password.",
      );
      return;
    }

    try {
      setChangingPassword(true);

      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setPasswordSuccess(
        "Password changed successfully.",
      );
    } catch (err) {
      console.error(
        "Tenant password change error:",
        err,
      );

      setPasswordError(
        "Unable to change password. Please check your current password and try again.",
      );
    } finally {
      setChangingPassword(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");

    localStorage.removeItem("access_token");

    localStorage.removeItem("refresh_token");

    localStorage.removeItem("user");

    router.push("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-lg font-bold text-emerald-600">
            R
          </div>

          <p className="mt-4 text-sm font-semibold text-slate-700">
            Loading settings...
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Loading your saved preferences
          </p>
        </div>
      </main>
    );
  }

  if (!settings) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7faf9] px-4">
        <div className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            !
          </div>

          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Settings unavailable
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {error ||
              "We could not load your settings."}
          </p>

          <button
            type="button"
            onClick={loadSettings}
            className="mt-6 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7faf9] text-slate-900">
      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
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
              Tenant Portal
            </p>
          </button>

          <nav className="flex w-full min-w-0 items-center gap-2 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:justify-end sm:overflow-visible">
            <button
              type="button"
              onClick={() =>
                router.push("/tenant")
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Dashboard
            </button>

            <button
              type="button"
              onClick={() =>
                router.push("/tenant/invoices")
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Invoices
            </button>

            <button
              type="button"
              onClick={() =>
                router.push("/tenant/agreement")
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Agreement
            </button>

            <button
              type="button"
              onClick={() =>
                router.push("/tenant/maintenance")
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Maintenance
            </button>

            <button
              type="button"
              onClick={() =>
                router.push("/tenant/profile")
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Profile
            </button>

            <button
              type="button"
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-emerald-100"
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

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6 lg:py-10">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
            Tenant Portal
          </p>

          <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Settings
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Manage your RentEase preferences,
                notifications and account settings.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-200 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : "Save Changes"}
            </button>
          </div>
        </div>

        {/* SUCCESS */}

        {saved && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 font-bold">
              ✓
            </span>

            <span className="font-semibold">
              Settings saved successfully.
            </span>
          </div>
        )}

        {/* ERROR */}

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100 font-bold">
              !
            </span>

            <div>
              <p className="font-semibold">
                Something went wrong
              </p>

              <p className="mt-1 text-xs">
                {error}
              </p>
            </div>
          </div>
        )}

        {/* NOTIFICATIONS */}

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              🔔
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Notifications
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Choose which RentEase notifications
                you want to receive.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <SettingToggle
              title="In-app notifications"
              description="Show rental, payment, maintenance and agreement updates inside RentEase."
              enabled={
                settings.in_app_enabled
              }
              onChange={(value) =>
                updateSetting(
                  "in_app_enabled",
                  value,
                )
              }
            />

            <SettingToggle
              title="Email notifications"
              description="Receive important account and rental updates by email."
              enabled={
                settings.email_enabled
              }
              onChange={(value) =>
                updateSetting(
                  "email_enabled",
                  value,
                )
              }
            />

            <SettingToggle
              title="WhatsApp notifications"
              description="Enable WhatsApp notifications when a WhatsApp provider is connected."
              enabled={
                settings.whatsapp_enabled
              }
              onChange={(value) =>
                updateSetting(
                  "whatsapp_enabled",
                  value,
                )
              }
            />

            <SettingToggle
              title="SMS notifications"
              description="Enable SMS notifications when an SMS provider is connected."
              enabled={
                settings.sms_enabled
              }
              onChange={(value) =>
                updateSetting(
                  "sms_enabled",
                  value,
                )
              }
            />

            <SettingToggle
              title="Payment notifications"
              description="Get notified about your rent payments and payment status."
              enabled={
                settings.payment_notifications
              }
              onChange={(value) =>
                updateSetting(
                  "payment_notifications",
                  value,
                )
              }
            />

            <SettingToggle
              title="Maintenance notifications"
              description="Receive updates about your maintenance requests."
              enabled={
                settings.maintenance_notifications
              }
              onChange={(value) =>
                updateSetting(
                  "maintenance_notifications",
                  value,
                )
              }
            />

            <SettingToggle
              title="Agreement notifications"
              description="Receive important rental agreement updates."
              enabled={
                settings.agreement_notifications
              }
              onChange={(value) =>
                updateSetting(
                  "agreement_notifications",
                  value,
                )
              }
            />

            <SettingToggle
              title="Rent reminders"
              description="Receive reminders about upcoming and overdue rent payments."
              enabled={
                settings.rent_reminders
              }
              onChange={(value) =>
                updateSetting(
                  "rent_reminders",
                  value,
                )
              }
            />
          </div>
        </section>

        {/* RENT PREFERENCES */}

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              ₹
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Rent Preferences
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Configure your rent reminder preferences.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <NumberField
              label="Rent reminder days"
              description="Number of days before the due date to remind you."
              value={
                settings.rent_reminder_days
              }
              min={0}
              max={30}
              onChange={(value) =>
                updateSetting(
                  "rent_reminder_days",
                  value,
                )
              }
            />

            <SelectField
              label="Reminder timing"
              description="Choose how early you want rent reminders."
              value={
                settings.rent_reminder_days
              }
              options={[
                {
                  label: "On due date",
                  value: 0,
                },
                {
                  label: "1 day before",
                  value: 1,
                },
                {
                  label: "3 days before",
                  value: 3,
                },
                {
                  label: "5 days before",
                  value: 5,
                },
                {
                  label: "7 days before",
                  value: 7,
                },
                {
                  label: "14 days before",
                  value: 14,
                },
              ]}
              onChange={(value) =>
                updateSetting(
                  "rent_reminder_days",
                  Number(value),
                )
              }
            />
          </div>
        </section>

        {/* PAYMENT */}

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              ◉
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Payment Preferences
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Configure your payment display preferences.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <SelectField
              label="Currency"
              description="Currency used throughout your RentEase account."
              value={settings.currency}
              options={[
                {
                  label: "Indian Rupee (INR)",
                  value: "INR",
                },
                {
                  label: "US Dollar (USD)",
                  value: "USD",
                },
                {
                  label: "Euro (EUR)",
                  value: "EUR",
                },
                {
                  label: "British Pound (GBP)",
                  value: "GBP",
                },
              ]}
              onChange={(value) =>
                updateSetting(
                  "currency",
                  value,
                )
              }
            />
          </div>
        </section>

        {/* APPEARANCE */}

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              ◈
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Appearance
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Customize the RentEase interface.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <SelectField
              label="Theme"
              description="Choose your interface appearance."
              value={settings.theme}
              options={[
                {
                  label: "Light",
                  value: "light",
                },
                {
                  label: "Dark",
                  value: "dark",
                },
                {
                  label: "System",
                  value: "system",
                },
              ]}
              onChange={(value) =>
                updateSetting(
                  "theme",
                  value as
                    | "light"
                    | "dark"
                    | "system",
                )
              }
            />

            <SelectField
              label="Accent color"
              description="Choose your preferred RentEase accent."
              value={
                settings.accent_color
              }
              options={[
                {
                  label: "Emerald",
                  value: "emerald",
                },
                {
                  label: "Teal",
                  value: "teal",
                },
                {
                  label: "Green",
                  value: "green",
                },
              ]}
              onChange={(value) =>
                updateSetting(
                  "accent_color",
                  value as
                    | "emerald"
                    | "teal"
                    | "green",
                )
              }
            />
          </div>

          <div className="mt-4 space-y-3">
            <SettingToggle
              title="Compact mode"
              description="Use a more compact layout with reduced spacing."
              enabled={
                settings.compact_mode
              }
              onChange={(value) =>
                updateSetting(
                  "compact_mode",
                  value,
                )
              }
            />

            <SettingToggle
              title="Animations"
              description="Enable smooth interface transitions and animations."
              enabled={
                settings.animations_enabled
              }
              onChange={(value) =>
                updateSetting(
                  "animations_enabled",
                  value,
                )
              }
            />
          </div>

          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Current interface
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  RentEase{" "}
                  {settings.theme} theme
                  with{" "}
                  {settings.accent_color} accent.
                </p>
              </div>

              <span className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                Saved
              </span>
            </div>
          </div>
        </section>

        {/* REGIONAL */}

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              ◌
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Regional
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Configure language, date and timezone
                preferences.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <SelectField
              label="Language"
              description="Interface language."
              value={settings.language}
              options={[
                {
                  label: "English (India)",
                  value: "en-IN",
                },
                {
                  label: "English (US)",
                  value: "en-US",
                },
              ]}
              onChange={(value) =>
                updateSetting(
                  "language",
                  value,
                )
              }
            />

            <SelectField
              label="Date format"
              description="How dates are displayed."
              value={settings.date_format}
              options={[
                {
                  label: "DD MMM YYYY",
                  value: "DD MMM YYYY",
                },
                {
                  label: "DD/MM/YYYY",
                  value: "DD/MM/YYYY",
                },
                {
                  label: "MM/DD/YYYY",
                  value: "MM/DD/YYYY",
                },
                {
                  label: "YYYY-MM-DD",
                  value: "YYYY-MM-DD",
                },
              ]}
              onChange={(value) =>
                updateSetting(
                  "date_format",
                  value,
                )
              }
            />

            <SelectField
              label="Timezone"
              description="Timezone used for dates and notifications."
              value={settings.timezone}
              options={[
                {
                  label:
                    "India Standard Time (Asia/Kolkata)",
                  value: "Asia/Kolkata",
                },
                {
                  label: "UTC",
                  value: "UTC",
                },
              ]}
              onChange={(value) =>
                updateSetting(
                  "timezone",
                  value,
                )
              }
            />
          </div>
        </section>

        {/* PRIVACY */}

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              ◉
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Privacy & Data
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Control how sensitive information is
                displayed.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <SettingToggle
              title="Privacy mode"
              description="Reduce the visibility of sensitive account information."
              enabled={
                settings.privacy_mode
              }
              onChange={(value) =>
                updateSetting(
                  "privacy_mode",
                  value,
                )
              }
            />

            <SettingToggle
              title="Show sensitive information"
              description="Allow sensitive information to be displayed when supported."
              enabled={
                settings.show_sensitive_information
              }
              onChange={(value) =>
                updateSetting(
                  "show_sensitive_information",
                  value,
                )
              }
            />
          </div>
        </section>

        {/* SECURITY */}

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              🔒
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Security
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Manage your RentEase account security.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {/* CHANGE PASSWORD */}

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="mb-5">
                <p className="text-sm font-semibold text-slate-900">
                  Change password
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Update your RentEase account password securely.
                  Your current password is required.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {/* CURRENT PASSWORD */}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Current password
                  </label>

                  <div className="relative mt-2">
                    <input
                      type={
                        showCurrentPassword
                          ? "text"
                          : "password"
                      }
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(
                          event.target.value,
                        )
                      }
                      autoComplete="current-password"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-20 text-sm text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                      placeholder="Current password"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowCurrentPassword(
                          (current) => !current,
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      {showCurrentPassword
                        ? "Hide"
                        : "Show"}
                    </button>
                  </div>
                </div>

                {/* NEW PASSWORD */}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    New password
                  </label>

                  <div className="relative mt-2">
                    <input
                      type={
                        showNewPassword
                          ? "text"
                          : "password"
                      }
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(
                          event.target.value,
                        )
                      }
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-20 text-sm text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                      placeholder="At least 8 characters"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowNewPassword(
                          (current) => !current,
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      {showNewPassword
                        ? "Hide"
                        : "Show"}
                    </button>
                  </div>
                </div>

                {/* CONFIRM PASSWORD */}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Confirm new password
                  </label>

                  <div className="relative mt-2">
                    <input
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(
                          event.target.value,
                        )
                      }
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-20 text-sm text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                      placeholder="Confirm new password"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(
                          (current) => !current,
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      {showConfirmPassword
                        ? "Hide"
                        : "Show"}
                    </button>
                  </div>
                </div>
              </div>

              {/* PASSWORD SUCCESS */}

              {passwordSuccess && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
                  {passwordSuccess}
                </div>
              )}

              {/* PASSWORD ERROR */}

              {passwordError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                  {passwordError}
                </div>
              )}

              {/* CHANGE PASSWORD BUTTON */}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={handleChangePassword}
                  disabled={changingPassword}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-100 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {changingPassword
                    ? "Changing Password..."
                    : "Change Password"}
                </button>
              </div>
            </div>

            {/* LOGOUT */}

            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Sign out of RentEase
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  This will remove your current login
                  session from this browser.
                </p>
              </div>

              <button
                type="button"
                onClick={logout}
                className="rounded-xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
              >
                Logout
              </button>
            </div>
          </div>
        </section>

        {/* DANGER ZONE */}

        <section className="mt-6 rounded-3xl border border-red-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
              !
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Danger Zone
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Account actions that require extra caution.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-red-100 bg-red-50/50 p-5">
            <p className="text-sm font-semibold text-slate-900">
              Account deletion
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Permanent account deletion will be
              implemented after the account lifecycle
              and rental rules are finalized.
            </p>

            <button
              type="button"
              disabled
              className="mt-4 rounded-xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-300"
            >
              Delete Account
            </button>
          </div>
        </section>

        {/* SAVE FOOTER */}

        <div className="mt-6 flex flex-col justify-between gap-4 rounded-3xl border border-emerald-100 bg-emerald-50/60 p-5 sm:flex-row sm:items-center">
          <div className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
              ✓
            </span>

            <div>
              <p className="text-sm font-semibold text-emerald-800">
                Settings are stored securely
              </p>

              <p className="mt-1 text-xs leading-5 text-emerald-700">
                Your preferences are stored in your
                RentEase account and remain available
                after refreshing the page.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : "Save Changes"}
          </button>
        </div>
      </div>
    </main>
  );
}   