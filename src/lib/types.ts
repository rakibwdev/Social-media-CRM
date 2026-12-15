export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type RiskLevel = "low" | "medium" | "high";

export interface Seller {
  id: string;
  name: string;
  slug: string;
  domain: string;
  username: string;
  phone: string;
  email: string;
  planId: "starter" | "growth" | "scale";
  joinedAt: string;
  avatarColor: string;
  // Demo mode only: set by super admin when creating/editing a seller.
  // Seed sellers have no password set (any password works in demo).
  password?: string;
  // Set when this seller also has a real backend (Django) account/site.
  backendUserId?: number;
  backendSiteId?: number;
}

export interface Product {
  id: string;
  sellerId: string;
  name: string;
  regularPrice: number;
  discountPrice: number;
  stock: number;
  category: string;
  description: string;
  image: string; // emoji or placeholder key
  sold: number;
  status?: "draft" | "published";
}

export interface Order {
  id: string;
  sellerId: string;
  productId: string;
  productName: string;
  quantity: number;
  total: number;
  discountAmount?: number;
  couponCode?: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  status: OrderStatus;
  riskLevel: RiskLevel;
  riskScore: number;
  riskReasons: string[];
  isSpam: boolean;
  createdAt: string;
  deliveryNote?: string;
  trackingCode: string;
}

export interface Plan {
  id: "starter" | "growth" | "scale";
  name: string;
  monthlyFee: number;
  includedUnits: number;
  overagePerUnit: number;
  description: string;
  color: string;
}

export interface Coupon {
  id: string;
  sellerId: string;
  code: string;
  type: "percent" | "fixed";
  value: number; // percent (1-100) or fixed amount
  minOrder: number;
  active: boolean;
  createdAt: string;
}
