export type AdminRole = "admin" | "pharmacist" | "cashier";

export const OPERATIONS_ROLES = ["admin", "pharmacist", "cashier"] as const;

export const ASSIGNABLE_ROLES = ["admin", "pharmacist", "cashier"] as const;

export const ROLE_OPTIONS = [
  { value: "admin", label: "Administrator" },
  { value: "pharmacist", label: "Pharmacist/Staff" },
  { value: "cashier", label: "Cashier" },
] as const;

export type AdminUser = {
  id: number;
  username: string;
  full_name: string;
  role: string;
  email: string | null;
  phone: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
};

export type AdminSession = {
  id: number;
  username: string;
  full_name: string;
  role: string;
};

export function normalizeRole(role: string) {
  return role.trim().toLowerCase();
}

export function isAdminRole(role: string) {
  return normalizeRole(role) === "admin";
}

export function isStaffRole(role: string) {
  const value = normalizeRole(role);
  return value === "pharmacist" || value === "staff";
}

export function roleLabel(role: string) {
  const value = normalizeRole(role);
  if (value === "admin") return "Administrator";
  if (value === "cashier") return "Cashier";
  if (value === "pharmacist" || value === "staff") return "Pharmacist/Staff";
  if (value === "system") return "System";
  return role;
}

export function isCashierRole(role: string) {
  return normalizeRole(role) === "cashier";
}

export function isRegisterRole(role: string) {
  return isAdminRole(role) || isCashierRole(role);
}

export function isOperationsRole(role: string) {
  const value = normalizeRole(role);
  return (OPERATIONS_ROLES as readonly string[]).includes(value) || value === "staff";
}

export function panelHome(role: string) {
  if (isAdminRole(role)) return "/admin";
  if (isCashierRole(role)) return "/cashier";
  return "/staff";
}

export function loginHome(role: string) {
  if (isAdminRole(role)) return "/admin/login";
  if (isCashierRole(role)) return "/cashier/login";
  return "/login";
}

export function saleDetailPath(role: string, saleId: number) {
  if (isAdminRole(role)) return `/admin/sales/${saleId}`;
  if (isCashierRole(role)) return `/cashier/sales/${saleId}`;
  return `/staff/sales/${saleId}`;
}

export function panelLabel(role: string) {
  if (isAdminRole(role)) return "administrator";
  if (isCashierRole(role)) return "cashier";
  return "pharmacist/staff";
}
