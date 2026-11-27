export type Role = "CUSTOMER" | "SELLER" | "WAREHOUSE" | "SUPPORT" | "ADMIN";
export type OrderStatus =
  | "PENDING" | "CONFIRMED" | "PAID" | "FULFILLING" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "REFUNDED";
export type Money = number; // paise (integer)
export interface ApiResponse<T> { data: T; requestId?: string }
export interface ApiError { error: { code: string; message: string; details?: unknown } }