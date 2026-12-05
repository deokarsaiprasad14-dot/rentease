"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  getNotifications,
  markNotificationRead,
} from "@/lib/api";

type NotificationItem = {
  id: string;
  user_id: string;
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

function formatDate(value: string) {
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

function formatTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateTime(value: string) {
  return `${formatDate(value)} · ${formatTime(value)}`;
}

function getNotificationIcon(type: string) {
  const normalized = type.toUpperCase();

  if (
    normalized === "PAYMENT_SUCCESS" ||
    normalized === "PAYMENT_FAILED"
  ) {
    return "₹";
  }

  if (
    normalized === "RENT_REMINDER" ||
    normalized === "RENT_DUE" ||
    normalized === "RENT_OVERDUE"
  ) {
    return "▤";
  }

  if (
    normalized === "MAINTENANCE" ||
    normalized === "MAINTENANCE_UPDATE"
  ) {
    return "⚒";
  }

  if (
    normalized === "RENTAL_REQUEST" ||
    normalized === "RENTAL_REQUEST_APPROVED" ||
    normalized === "RENTAL_REQUEST_REJECTED"
  ) {
    return "✓";
  }

  if (
    normalized === "AGREEMENT" ||
    normalized === "AGREEMENT_CREATED" ||
    normalized === "AGREEMENT_EXPIRING"
  ) {
    return "▣";
  }

  return "🔔";
}

function getNotificationStyle(type: string) {
  const normalized = type.toUpperCase();

  if (
    normalized === "PAYMENT_SUCCESS"
  ) {
    return "bg-emerald-50 text-emerald-700";
  }

  if (
    normalized === "PAYMENT_FAILED"
  ) {
    return "bg-red-50 text-red-700";
  }

  if (
    normalized === "RENT_REMINDER" ||
    normalized === "RENT_DUE" ||
    normalized === "RENT_OVERDUE"
  ) {
    return "bg-amber-50 text-amber-700";
  }

  if (
    normalized === "MAINTENANCE" ||
    normalized === "MAINTENANCE_UPDATE"
  ) {
    return "bg-cyan-50 text-cyan-700";
  }

  if (
    normalized === "RENTAL_REQUEST" ||
    normalized === "RENTAL_REQUEST_APPROVED"
  ) {
    return "bg-emerald-50 text-emerald-700";
  }

  if (
    normalized === "RENTAL_REQUEST_REJECTED"
  ) {
    return "bg-red-50 text-red-700";
  }

  if (
    normalized === "AGREEMENT" ||
    normalized === "AGREEMENT_CREATED" ||
    normalized === "AGREEMENT_EXPIRING"
  ) {
    return "bg-slate-100 text-slate-700";
  }

  return "bg-emerald-50 text-emerald-700";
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

export default function OwnerNotificationsPage() {
  const router = useRouter();

  const [notifications, setNotifications] =
    useState<NotificationItem[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  const [filter, setFilter] = useState<
    "ALL" | "UNREAD" | "READ"
  >("ALL");

  const [search, setSearch] = useState("");

  const [selectedNotification, setSelectedNotification] =
    useState<NotificationItem | null>(null);

  const [markingId, setMarkingId] =
    useState<string | null>(null);

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    const token =
      localStorage.getItem("access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await getNotifications();

      const notificationList: NotificationItem[] =
        Array.isArray(data)
          ? data
          : Array.isArray(data?.notifications)
            ? data.notifications
            : [];

      setNotifications(notificationList);

      setSelectedNotification((current) => {
        if (!current) {
          return null;
        }

        const updated = notificationList.find(
          (notification) =>
            notification.id === current.id,
        );

        return updated || null;
      });
    } catch (err) {
      console.error(
        "Unable to load owner notifications:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load notifications.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkRead(
    notificationId: string,
  ) {
    if (!notificationId) {
      setError(
        "Notification ID is missing.",
      );
      return;
    }

    if (markingId === notificationId) {
      return;
    }

    try {
      setMarkingId(notificationId);
      setError("");
      setSuccessMessage("");

      await markNotificationRead(
        notificationId,
      );

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? {
                ...notification,
                is_read: true,
              }
            : notification,
        ),
      );

      setSelectedNotification((current) =>
        current?.id === notificationId
          ? {
              ...current,
              is_read: true,
            }
          : current,
      );

      setSuccessMessage(
        "Notification marked as read.",
      );

      window.setTimeout(() => {
        setSuccessMessage("");
      }, 2500);
    } catch (err) {
      console.error(
        "Mark notification as read failed:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark notification as read.",
      );
    } finally {
      setMarkingId(null);
    }
  }

  async function handleNotificationClick(
    notification: NotificationItem,
  ) {
    setSelectedNotification(notification);

    if (!notification.is_read) {
      await handleMarkRead(notification.id);
    }
  }

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read,
  ).length;

  const readCount = notifications.filter(
    (notification) => notification.is_read,
  ).length;

  const paymentCount = notifications.filter(
    (notification) =>
      notification.notification_type
        .toUpperCase()
        .includes("PAYMENT"),
  ).length;

  const maintenanceCount = notifications.filter(
    (notification) =>
      notification.notification_type
        .toUpperCase()
        .includes("MAINTENANCE"),
  ).length;

  const filteredNotifications = useMemo(() => {
    let result = notifications;

    if (filter === "UNREAD") {
      result = result.filter(
        (notification) =>
          !notification.is_read,
      );
    }

    if (filter === "READ") {
      result = result.filter(
        (notification) =>
          notification.is_read,
      );
    }

    const normalizedSearch =
      search.trim().toLowerCase();

    if (normalizedSearch) {
      result = result.filter(
        (notification) =>
          notification.title
            .toLowerCase()
            .includes(normalizedSearch) ||
          notification.message
            .toLowerCase()
            .includes(normalizedSearch) ||
          notification.notification_type
            .toLowerCase()
            .includes(normalizedSearch),
      );
    }

    return result;
  }, [notifications, filter, search]);

  function logout() {
    localStorage.removeItem("access_token");
    router.push("/login");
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
                icon="▣"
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
                icon="⚒"
                onClick={() =>
                  router.push(
                    "/owner/maintenance",
                  )
                }
              />

              <NavItem
                label="Notifications"
                icon="♢"
                active
                onClick={() =>
                  router.push(
                    "/owner/notifications",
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
                  "/owner/profile",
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
                    Owner Portal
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
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search notifications..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>

            <div className="ml-4 flex items-center gap-4">
              <button
                type="button"
                onClick={loadNotifications}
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
                  Owner Portal
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                  Notifications
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Stay updated with payments, tenants, agreements, rent, and maintenance.
                </p>
              </div>

              <button
                type="button"
                onClick={loadNotifications}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:text-emerald-700"
              >
                ↻ Refresh
              </button>
            </div>

            {/* ALERTS */}
            {error && (
              <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                <span>{error}</span>

                <button
                  type="button"
                  onClick={() => setError("")}
                  className="font-bold"
                >
                  ×
                </button>
              </div>
            )}

            {successMessage && (
              <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-700">
                {successMessage}
              </div>
            )}

            {/* SUMMARY CARDS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-lg">
                    🔔
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    ALL
                  </span>
                </div>

                <div className="text-2xl font-bold text-slate-900">
                  {notifications.length}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  Total Notifications
                </div>
              </div>

              <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg">
                    ●
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                    NEW
                  </span>
                </div>

                <div className="text-2xl font-bold text-amber-700">
                  {unreadCount}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  Unread Notifications
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                    ✓
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                    READ
                  </span>
                </div>

                <div className="text-2xl font-bold text-emerald-700">
                  {readCount}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  Read Notifications
                </div>
              </div>

              <div className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-lg">
                    🔔
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-600">
                    ACTIVITY
                  </span>
                </div>

                <div className="text-2xl font-bold text-cyan-700">
                  {paymentCount +
                    maintenanceCount}
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  Payment & Maintenance Updates
                </div>
              </div>
            </div>

            {/* FILTER BAR */}
            <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-800">
                    Notification Center
                  </div>

                  <div className="mt-1 text-xs text-slate-400">
                    {filteredNotifications.length}{" "}
                    notifications shown
                  </div>
                </div>

                <div className="flex rounded-xl bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() =>
                      setFilter("ALL")
                    }
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      filter === "ALL"
                        ? "bg-white text-emerald-700 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    All{" "}
                    <span className="ml-1 text-[10px]">
                      {notifications.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFilter("UNREAD")
                    }
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      filter === "UNREAD"
                        ? "bg-white text-emerald-700 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Unread{" "}
                    <span className="ml-1 text-[10px]">
                      {unreadCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFilter("READ")
                    }
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      filter === "READ"
                        ? "bg-white text-emerald-700 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Read{" "}
                    <span className="ml-1 text-[10px]">
                      {readCount}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* NOTIFICATIONS */}
            <div className="mt-4">
              {loading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500" />

                  <p className="mt-4 text-sm text-slate-500">
                    Loading notifications...
                  </p>
                </div>
              ) : filteredNotifications.length ===
                0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-2xl">
                    🔔
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-slate-800">
                    No notifications
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    You're all caught up.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredNotifications.map(
                    (notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() =>
                          handleNotificationClick(
                            notification,
                          )
                        }
                        className={`group w-full rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:border-emerald-200 hover:shadow-md ${
                          notification.is_read
                            ? "border-slate-200"
                            : "border-emerald-200 bg-emerald-50/20"
                        }`}
                      >
                        <div className="flex gap-4">
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-base font-bold ${getNotificationStyle(
                              notification.notification_type,
                            )}`}
                          >
                            {getNotificationIcon(
                              notification.notification_type,
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                              <div className="flex items-center gap-2">
                                <h3
                                  className={`text-sm ${
                                    notification.is_read
                                      ? "font-semibold text-slate-800"
                                      : "font-bold text-slate-900"
                                  }`}
                                >
                                  {
                                    notification.title
                                  }
                                </h3>

                                {!notification.is_read && (
                                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                )}
                              </div>

                              <span className="shrink-0 text-xs text-slate-400">
                                {formatDate(
                                  notification.created_at,
                                )}{" "}
                                ·{" "}
                                {formatTime(
                                  notification.created_at,
                                )}
                              </span>
                            </div>

                            <p className="mt-2 text-sm leading-6 text-slate-600">
                              {
                                notification.message
                              }
                            </p>

                            <div className="mt-3 flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {notification.notification_type.replace(
                                  /_/g,
                                  " ",
                                )}
                              </span>

                              {!notification.is_read && (
                                <span className="text-xs font-semibold text-emerald-600 opacity-0 transition group-hover:opacity-100">
                                  Click to mark as read →
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* DETAIL MODAL */}
      {selectedNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl text-base font-bold ${getNotificationStyle(
                    selectedNotification.notification_type,
                  )}`}
                >
                  {getNotificationIcon(
                    selectedNotification.notification_type,
                  )}
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">
                    Notification
                  </div>

                  <h2 className="mt-1 text-lg font-bold text-slate-900">
                    {
                      selectedNotification.title
                    }
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedNotification(
                    null,
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                ×
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="flex items-center justify-between">
                <StatusBadge
                  isRead={
                    selectedNotification.is_read
                  }
                />

                <span className="text-xs text-slate-400">
                  {formatDateTime(
                    selectedNotification.created_at,
                  )}
                </span>
              </div>

              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-sm leading-7 text-slate-700">
                  {
                    selectedNotification.message
                  }
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Notification Type
                </div>

                <div className="mt-2 text-sm font-semibold text-slate-700">
                  {selectedNotification.notification_type.replace(
                    /_/g,
                    " ",
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Notification ID
                </div>

                <div className="mt-2 break-all font-mono text-xs text-slate-500">
                  {selectedNotification.id}
                </div>
              </div>

              {!selectedNotification.is_read && (
                <button
                  type="button"
                  disabled={
                    markingId ===
                    selectedNotification.id
                  }
                  onClick={() =>
                    handleMarkRead(
                      selectedNotification.id,
                    )
                  }
                  className="w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {markingId ===
                  selectedNotification.id
                    ? "Marking as read..."
                    : "Mark as Read"}
                </button>
              )}

              {selectedNotification.is_read && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-5 py-3 text-center text-sm font-semibold text-emerald-700">
                  ✓ This notification has been read.
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-5">
              <button
                type="button"
                onClick={() =>
                  setSelectedNotification(
                    null,
                  )
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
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

function StatusBadge({
  isRead,
}: {
  isRead: boolean;
}) {
  if (isRead) {
    return (
      <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
        Read
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Unread
    </span>
  );
}