const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// ============================================================
// COMMON ERROR HANDLER
// ============================================================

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

// ============================================================
// LOGIN
// ============================================================

export async function loginUser(
  email: string,
  password: string,
) {
  const response = await fetch(
    `${API_URL}/api/v1/auth/login`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      getErrorMessage(data, "Login failed."),
    );
  }

  return data;
}

// ============================================================
// REGISTER
// ============================================================

export async function registerUser(data: {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  role: "OWNER" | "TENANT";
}) {
  const response = await fetch(
    `${API_URL}/api/v1/auth/register`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  const responseData = await response.json();

  if (!response.ok) {
    throw new Error(
      getErrorMessage(
        responseData,
        "Registration failed.",
      ),
    );
  }

  return responseData;
}

// ============================================================
// TOKEN REFRESH
// ============================================================

// Stores the currently running refresh request.
//
// If several API requests receive 401 at the same time,
// only ONE refresh request is sent to the backend.
// All other requests wait for the same promise.
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken =
    localStorage.getItem("refresh_token");

  if (!refreshToken) {
    return null;
  }

  // Reuse an already-running refresh request.
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/v1/auth/refresh`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            refresh_token: refreshToken,
          }),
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
        return null;
      }

      const newAccessToken =
        data?.access_token;

      if (
        typeof newAccessToken !== "string" ||
        !newAccessToken
      ) {
        return null;
      }

      localStorage.setItem(
        "access_token",
        newAccessToken,
      );

      return newAccessToken;
    } catch (error) {
      console.error(
        "Access token refresh failed:",
        error,
      );

      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// ============================================================
// AUTH FAILURE
// ============================================================

function clearAuthentication() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

function redirectToLogin() {
  clearAuthentication();

  if (
    typeof window !== "undefined" &&
    window.location.pathname !== "/"
  ) {
    window.location.href = "/";
  }
}

// ============================================================
// AUTHENTICATED FETCH
// ============================================================

export async function authenticatedFetch(
  endpoint: string,
  options: RequestInit = {},
  retryAfterRefresh = true,
) {
  const token =
    localStorage.getItem("access_token");

  if (!token) {
    throw new Error("You are not logged in.");
  }

  const response = await fetch(
    `${API_URL}${endpoint}`,
    {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );

  // ----------------------------------------------------------
  // ACCESS TOKEN EXPIRED
  // ----------------------------------------------------------

  if (
    response.status === 401 &&
    retryAfterRefresh
  ) {
    const newAccessToken =
      await refreshAccessToken();

    if (newAccessToken) {
      // Retry the original request exactly once
      // with the newly generated access token.
      return authenticatedFetch(
        endpoint,
        options,
        false,
      );
    }

    // Refresh token is also invalid/expired.
    redirectToLogin();

    throw new Error(
      "Your session has expired. Please log in again.",
    );
  }

  // ----------------------------------------------------------
  // READ RESPONSE
  // ----------------------------------------------------------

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
      getErrorMessage(
        data,
        "Request failed.",
      ),
    );
  }

  return data;
}

// ============================================================
// OWNER DASHBOARD
// ============================================================

export async function getOwnerSummary() {
  return authenticatedFetch(
    "/api/v1/tenant/owner-summary",
  );
}

export async function getOwnerTenants() {
  return authenticatedFetch(
    "/api/v1/tenant/owner-tenants",
  );
}

// ============================================================
// PROPERTIES
// ============================================================

export async function getOwnerProperties() {
  return authenticatedFetch(
    "/api/v1/properties",
  );
}

export async function createProperty(property: {
  name: string;
  property_type: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  description?: string;
  total_units: number;
}) {
  return authenticatedFetch(
    "/api/v1/properties",
    {
      method: "POST",
      body: JSON.stringify(property),
    },
  );
}

export async function updateProperty(
  propertyId: string,
  property: {
    name?: string;
    property_type?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    description?: string;
    total_units?: number;
  },
) {
  return authenticatedFetch(
    `/api/v1/properties/${propertyId}`,
    {
      method: "PUT",
      body: JSON.stringify(property),
    },
  );
}

export async function deleteProperty(
  propertyId: string,
) {
  return authenticatedFetch(
    `/api/v1/properties/${propertyId}`,
    {
      method: "DELETE",
    },
  );
}

// ============================================================
// UNITS
// ============================================================

export async function getPropertyUnits(
  propertyId: string,
) {
  return authenticatedFetch(
    `/api/v1/properties/${propertyId}/units`,
  );
}

export async function getUnit(
  propertyId: string,
  unitId: string,
) {
  return authenticatedFetch(
    `/api/v1/properties/${propertyId}/units/${unitId}`,
  );
}

export async function createUnit(
  propertyId: string,
  unit: {
    unit_number: string;
    unit_type: string;
    monthly_rent: number;
    security_deposit: number;
    status:
      | "AVAILABLE"
      | "OCCUPIED"
      | "MAINTENANCE";
    description?: string;
  },
) {
  return authenticatedFetch(
    `/api/v1/properties/${propertyId}/units`,
    {
      method: "POST",
      body: JSON.stringify(unit),
    },
  );
}

export async function updateUnit(
  propertyId: string,
  unitId: string,
  unit: {
    unit_number?: string;
    unit_type?: string;
    monthly_rent?: number;
    security_deposit?: number;
    status?:
      | "AVAILABLE"
      | "OCCUPIED"
      | "MAINTENANCE";
    description?: string;
  },
) {
  return authenticatedFetch(
    `/api/v1/properties/${propertyId}/units/${unitId}`,
    {
      method: "PUT",
      body: JSON.stringify(unit),
    },
  );
}

export async function deleteUnit(
  propertyId: string,
  unitId: string,
) {
  return authenticatedFetch(
    `/api/v1/properties/${propertyId}/units/${unitId}`,
    {
      method: "DELETE",
    },
  );
}

// ============================================================
// RENT INVOICES - OWNER
// ============================================================

export async function getOwnerInvoices() {
  return authenticatedFetch(
    "/api/v1/rent-invoices/owner",
  );
}

export async function createInvoice(invoice: {
  agreement_id: string;
  billing_month: string;
  amount: number;
  due_date: string;
}) {
  return authenticatedFetch(
    "/api/v1/rent-invoices",
    {
      method: "POST",
      body: JSON.stringify(invoice),
    },
  );
}

// ============================================================
// MARK INVOICE AS PAID
// ============================================================

export async function markInvoicePaid(
  invoiceId: string,
) {
  const paidDate = new Date()
    .toISOString()
    .split("T")[0];

  return authenticatedFetch(
    `/api/v1/rent-invoices/${invoiceId}/paid`,
    {
      method: "PUT",
      body: JSON.stringify({
        paid_date: paidDate,
      }),
    },
  );
}

// ============================================================
// RENT INVOICES - TENANT
// ============================================================

export async function getTenantInvoices() {
  return authenticatedFetch(
    "/api/v1/rent-invoices/tenant",
  );
}

// ============================================================
// PAYMENTS
// ============================================================

export async function createPayment(payment: {
  invoice_id: string;
  payment_method:
    | "RAZORPAY"
    | "CASH"
    | "BANK_TRANSFER";
}) {
  return authenticatedFetch(
    "/api/v1/payments",
    {
      method: "POST",
      body: JSON.stringify(payment),
    },
  );
}

// ============================================================
// RAZORPAY - CREATE ORDER
// ============================================================

export async function createRazorpayOrder(
  invoiceId: string,
) {
  return authenticatedFetch(
    "/api/v1/payments/razorpay/order",
    {
      method: "POST",
      body: JSON.stringify({
        invoice_id: invoiceId,
      }),
    },
  );
}

// ============================================================
// RAZORPAY - VERIFY PAYMENT
// ============================================================

export async function verifyRazorpayPayment(data: {
  payment_id: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  return authenticatedFetch(
    "/api/v1/payments/razorpay/verify",
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
}

// ============================================================
// MOCK PAYMENT - DEVELOPMENT FALLBACK
// ============================================================

export async function mockPaymentSuccess(
  paymentId: string,
  gatewayPaymentId: string,
) {
  return authenticatedFetch(
    "/api/v1/payments/mock-success",
    {
      method: "POST",
      body: JSON.stringify({
        payment_id: paymentId,
        gateway_payment_id:
          gatewayPaymentId,
      }),
    },
  );
}

// ============================================================
// PAYMENT HISTORY
// ============================================================

export async function getTenantPayments() {
  return authenticatedFetch(
    "/api/v1/payments/tenant",
  );
}

export async function getOwnerPayments() {
  return authenticatedFetch(
    "/api/v1/payments/owner",
  );
}

// ============================================================
// MAINTENANCE
// ============================================================

export async function createMaintenanceRequest(
  request: {
    unit_id: string;
    title: string;
    description: string;
    priority:
      | "LOW"
      | "MEDIUM"
      | "HIGH";
  },
) {
  return authenticatedFetch(
    "/api/v1/maintenance",
    {
      method: "POST",
      body: JSON.stringify(request),
    },
  );
}

export async function getTenantMaintenance() {
  return authenticatedFetch(
    "/api/v1/maintenance/tenant",
  );
}

export async function getOwnerMaintenance() {
  return authenticatedFetch(
    "/api/v1/maintenance/owner",
  );
}

export async function getOwnerMaintenanceRequests() {
  return authenticatedFetch(
    "/api/v1/maintenance/owner",
  );
}

export async function updateMaintenanceStatus(
  requestId: string,
  status:
    | "OPEN"
    | "IN_PROGRESS"
    | "RESOLVED"
    | "CANCELLED",
  resolutionNote?: string,
) {
  return authenticatedFetch(
    `/api/v1/maintenance/${requestId}/status`,
    {
      method: "PUT",
      body: JSON.stringify({
        status,
        resolution_note:
          resolutionNote || null,
      }),
    },
  );
}

// ============================================================
// NOTIFICATIONS
// ============================================================

export async function getNotifications() {
  return authenticatedFetch(
    "/api/v1/notifications",
  );
}

export async function markNotificationRead(
  notificationId: string,
) {
  return authenticatedFetch(
    `/api/v1/notifications/${notificationId}/read`,
    {
      method: "PUT",
    },
  );
}

// ============================================================
// USER SETTINGS
// ============================================================

export async function getSettings() {
  return authenticatedFetch(
    "/api/v1/settings",
  );
}

export async function updateSettings(
  settings: {
    whatsapp_enabled?: boolean;
    sms_enabled?: boolean;
    email_enabled?: boolean;
    in_app_enabled?: boolean;

    rent_reminders?: boolean;
    payment_notifications?: boolean;
    maintenance_notifications?: boolean;
    agreement_notifications?: boolean;

    rent_reminder_days?: number;
    default_due_day?: number;
    default_agreement_duration_months?: number;

    theme?: "light" | "dark" | "system";
    accent_color?: "emerald" | "teal" | "green";
    compact_mode?: boolean;
    animations_enabled?: boolean;

    language?: string;
    currency?: string;
    date_format?: string;
    timezone?: string;

    privacy_mode?: boolean;
    show_sensitive_information?: boolean;
  },
) {
  return authenticatedFetch(
    "/api/v1/settings",
    {
      method: "PUT",
      body: JSON.stringify(settings),
    },
  );
}

// ============================================================
// TENANT
// ============================================================

export async function getMyRental() {
  return authenticatedFetch(
    "/api/v1/tenant/my-rental",
  );
}

export async function getTenantDashboard() {
  return authenticatedFetch(
    "/api/v1/tenant/dashboard",
  );
}

export async function getTenantProfile() {
  return authenticatedFetch(
    "/api/v1/tenant/profile",
  );
}

export async function createTenantProfile(
  profile: {
    date_of_birth?: string;
    aadhaar_number?: string;
    pan_number?: string;
    permanent_address?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
  },
) {
  return authenticatedFetch(
    "/api/v1/tenant/profile",
    {
      method: "POST",
      body: JSON.stringify(profile),
    },
  );
}

export async function updateTenantProfile(
  profile: {
    date_of_birth?: string;
    aadhaar_number?: string;
    pan_number?: string;
    permanent_address?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
  },
) {
  return authenticatedFetch(
    "/api/v1/tenant/profile",
    {
      method: "PUT",
      body: JSON.stringify(profile),
    },
  );
}

// ============================================================
// AVAILABLE PROPERTIES - TENANT
// ============================================================

export async function getAvailableProperties() {
  return authenticatedFetch(
    "/api/v1/properties/available",
  );
}

export async function getAvailableProperty(
  propertyId: string,
) {
  return authenticatedFetch(
    `/api/v1/properties/available/${propertyId}`,
  );
}

// ============================================================
// CHANGE PASSWORD
// ============================================================

export async function changePassword(data: {
  current_password: string;
  new_password: string;
  confirm_password: string;
}) {
  return authenticatedFetch(
    "/api/v1/auth/change-password",
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
}
