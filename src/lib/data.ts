import { Order, Plan, Product, Seller } from "./types";

export const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    monthlyFee: 480,
    includedUnits: 1000,
    overagePerUnit: 3,
    description: "For new sellers getting started with social sales.",
    color: "#2f7df6",
  },
  {
    id: "growth",
    name: "Growth",
    monthlyFee: 880,
    includedUnits: 1500,
    overagePerUnit: 2,
    description: "For growing stores with steady daily orders.",
    color: "#0f9f6e",
  },
  {
    id: "scale",
    name: "Scale",
    monthlyFee: 1480,
    includedUnits: 2500,
    overagePerUnit: 1,
    description: "For high-volume sellers who need the best rate.",
    color: "#7c5cff",
  },
];

export const sellers: Seller[] = [
  {
    id: "s1",
    name: "Rafi's Gadget Shop",
    slug: "rafi-gadgets",
    domain: "rafigadgets.com",
    username: "rafi",
    phone: "01711-200001",
    email: "rafi@example.com",
    planId: "starter",
    joinedAt: "2026-08-12",
    avatarColor: "#2f7df6",
  },
  {
    id: "s2",
    name: "Nila Fashion",
    slug: "nila-fashion",
    domain: "nilafashion.com",
    username: "nila",
    phone: "01822-300002",
    email: "nila@example.com",
    planId: "growth",
    joinedAt: "2026-06-03",
    avatarColor: "#e05a7a",
  },
  {
    id: "s3",
    name: "Home & Living BD",
    slug: "home-living",
    domain: "homelivingbd.com",
    username: "homebd",
    phone: "01933-400003",
    email: "home@example.com",
    planId: "scale",
    joinedAt: "2026-04-20",
    avatarColor: "#0f9f6e",
  },
];

export const products: Product[] = [
  {
    id: "p1",
    sellerId: "s1",
    name: "Wireless Earbuds Pro",
    regularPrice: 1690,
    discountPrice: 1450,
    stock: 24,
    category: "Audio",
    description:
      "Comfort-fit wireless earbuds with clear calls, deep bass, and 24-hour battery life. Perfect for daily use and commute.",
    image: "🎧",
    sold: 312,
  },
  {
    id: "p2",
    sellerId: "s1",
    name: "Smart Watch Lite",
    regularPrice: 2490,
    discountPrice: 2200,
    stock: 11,
    category: "Wearables",
    description:
      "Track steps, heart rate, and notifications with a bright display and 7-day battery. Water-resistant for everyday wear.",
    image: "⌚",
    sold: 188,
  },
  {
    id: "p3",
    sellerId: "s1",
    name: "Fast Charge Power Bank 10000mAh",
    regularPrice: 1250,
    discountPrice: 1250,
    stock: 0,
    category: "Accessories",
    description:
      "Slim 10000mAh power bank with fast charging support and dual output ports.",
    image: "🔋",
    sold: 540,
  },
  {
    id: "p4",
    sellerId: "s2",
    name: "Premium Cotton Panjabi",
    regularPrice: 2200,
    discountPrice: 1850,
    stock: 35,
    category: "Men",
    description:
      "Breathable premium cotton panjabi with a modern fit. Ideal for festivals and casual wear.",
    image: "👕",
    sold: 420,
  },
  {
    id: "p5",
    sellerId: "s2",
    name: "Silk Saree - Rose Gold",
    regularPrice: 4200,
    discountPrice: 3600,
    stock: 8,
    category: "Women",
    description:
      "Elegant silk saree with a soft rose-gold finish. Includes matching blouse piece.",
    image: "🥻",
    sold: 265,
  },
  {
    id: "p6",
    sellerId: "s2",
    name: "Classic Leather Wallet",
    regularPrice: 990,
    discountPrice: 790,
    stock: 52,
    category: "Accessories",
    description:
      "Genuine-look leather wallet with multiple card slots and a slim profile.",
    image: "👛",
    sold: 610,
  },
  {
    id: "p7",
    sellerId: "s3",
    name: "Aroma Diffuser",
    regularPrice: 1890,
    discountPrice: 1650,
    stock: 19,
    category: "Home",
    description:
      "Quiet ultrasonic diffuser that freshens your room with a calming mist and warm light.",
    image: "🕯️",
    sold: 330,
  },
  {
    id: "p8",
    sellerId: "s3",
    name: "Non-stick Cookware Set (5pcs)",
    regularPrice: 4800,
    discountPrice: 4200,
    stock: 6,
    category: "Kitchen",
    description:
      "Durable non-stick cookware set for everyday cooking. Easy to clean and evenly heated.",
    image: "🍳",
    sold: 154,
  },
];

const today = "2026-12-10";

export const initialOrders: Order[] = [
  {
    id: "ORD-1001",
    sellerId: "s1",
    productId: "p1",
    productName: "Wireless Earbuds Pro",
    quantity: 1,
    total: 1450,
    customerName: "Karim Ahmed",
    customerPhone: "01710-111222",
    customerAddress: "House 12, Road 5, Dhanmondi, Dhaka",
    status: "delivered",
    riskLevel: "low",
    riskScore: 8,
    riskReasons: [],
    isSpam: false,
    createdAt: "2026-12-07",
    trackingCode: "TRK-8841001",
  },
  {
    id: "ORD-1002",
    sellerId: "s1",
    productId: "p2",
    productName: "Smart Watch Lite",
    quantity: 2,
    total: 4400,
    customerName: "Unknown Buyer",
    customerPhone: "00000-000000",
    customerAddress: "test",
    status: "pending",
    riskLevel: "high",
    riskScore: 92,
    riskReasons: [
      "Invalid phone number format",
      "Incomplete delivery address",
      "High quantity for a new customer",
    ],
    isSpam: true,
    createdAt: "2026-12-10",
    trackingCode: "TRK-8841002",
  },
  {
    id: "ORD-1003",
    sellerId: "s1",
    productId: "p1",
    productName: "Wireless Earbuds Pro",
    quantity: 1,
    total: 1450,
    customerName: "Sadia Rahman",
    customerPhone: "01815-333444",
    customerAddress: "Flat B2, Mirpur 10, Dhaka",
    status: "shipped",
    riskLevel: "low",
    riskScore: 12,
    riskReasons: [],
    isSpam: false,
    createdAt: "2026-12-09",
    trackingCode: "TRK-8841003",
  },
  {
    id: "ORD-1004",
    sellerId: "s1",
    productId: "p3",
    productName: "Fast Charge Power Bank 10000mAh",
    quantity: 3,
    total: 3750,
    customerName: "Tanvir Hasan",
    customerPhone: "01710-111222",
    customerAddress: "House 12, Road 5, Dhanmondi, Dhaka",
    status: "pending",
    riskLevel: "medium",
    riskScore: 58,
    riskReasons: [
      "Phone number matches a previous order",
      "Delivery address matches a previous order",
    ],
    isSpam: true,
    createdAt: "2026-12-10",
    trackingCode: "TRK-8841004",
  },
  {
    id: "ORD-2001",
    sellerId: "s2",
    productId: "p4",
    productName: "Premium Cotton Panjabi",
    quantity: 1,
    total: 1850,
    customerName: "Imran Hossain",
    customerPhone: "01911-555666",
    customerAddress: "Chawkbazar, Chattogram",
    status: "confirmed",
    riskLevel: "low",
    riskScore: 5,
    riskReasons: [],
    isSpam: false,
    createdAt: "2026-12-09",
    trackingCode: "TRK-9942001",
  },
  {
    id: "ORD-2002",
    sellerId: "s2",
    productId: "p5",
    productName: "Silk Saree - Rose Gold",
    quantity: 1,
    total: 3600,
    customerName: "Mitu Akter",
    customerPhone: "01612-777888",
    customerAddress: "Uttara Sector 7, Dhaka",
    status: "pending",
    riskLevel: "low",
    riskScore: 10,
    riskReasons: [],
    isSpam: false,
    createdAt: "2026-12-10",
    trackingCode: "TRK-9942002",
  },
  {
    id: "ORD-2003",
    sellerId: "s2",
    productId: "p6",
    productName: "Classic Leather Wallet",
    quantity: 5,
    total: 3950,
    customerName: "Rasel Mia",
    customerPhone: "01300-999000",
    customerAddress: "Unknown",
    status: "pending",
    riskLevel: "high",
    riskScore: 81,
    riskReasons: [
      "Incomplete delivery address",
      "Unusually high quantity",
      "Cash-on-delivery risk pattern",
    ],
    isSpam: true,
    createdAt: "2026-12-10",
    trackingCode: "TRK-9942003",
  },
  {
    id: "ORD-3001",
    sellerId: "s3",
    productId: "p7",
    productName: "Aroma Diffuser",
    quantity: 2,
    total: 3300,
    customerName: "Farzana Yeasmin",
    customerPhone: "01755-222333",
    customerAddress: "Zindabazar, Sylhet",
    status: "shipped",
    riskLevel: "low",
    riskScore: 6,
    riskReasons: [],
    isSpam: false,
    createdAt: "2026-12-08",
    trackingCode: "TRK-7733001",
  },
  {
    id: "ORD-3002",
    sellerId: "s3",
    productId: "p8",
    productName: "Non-stick Cookware Set (5pcs)",
    quantity: 1,
    total: 4200,
    customerName: "Nasrin Jahan",
    customerPhone: "01866-444555",
    customerAddress: "Boalia, Rajshahi",
    status: "delivered",
    riskLevel: "low",
    riskScore: 3,
    riskReasons: [],
    isSpam: false,
    createdAt: "2026-12-06",
    trackingCode: "TRK-7733002",
  },
];

export function getPlan(planId: Plan["id"]) {
  return plans.find((p) => p.id === planId)!;
}

export function getSellerBySlug(slug: string) {
  return sellers.find((s) => s.slug === slug);
}

export function getSellerByDomain(domain: string) {
  return sellers.find((s) => s.domain.toLowerCase() === domain.toLowerCase());
}

export function getSellerByUsername(username: string) {
  return sellers.find((s) => s.username.toLowerCase() === username.toLowerCase());
}

export function getSeller(sellerId: string) {
  return sellers.find((s) => s.id === sellerId);
}

// --- Stored sellers (super-admin Add/Edit Seller, demo persistence) ---
// Added/edited sellers are kept in localStorage and merged over the seed
// sellers above, so admin-created sellers can log in and use the dashboard.
export const SELLERS_KEY = "smcrm_sellers";

export function loadAllSellers(): Seller[] {
  if (typeof window === "undefined") return sellers;
  try {
    const raw = localStorage.getItem(SELLERS_KEY);
    const stored: Seller[] = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(stored)) return sellers;
    const valid = stored.filter((s) => s && typeof s.id === "string" && typeof s.username === "string");
    const byId = new Map(valid.map((s) => [s.id, s]));
    const merged = sellers.map((s) => byId.get(s.id) || s);
    for (const s of valid) {
      if (!sellers.some((seed) => seed.id === s.id)) merged.push(s);
    }
    return merged;
  } catch {
    return sellers;
  }
}

export function saveAllSellers(list: Seller[]) {
  // Intentionally not swallowed: callers surface storage failures
  // (quota / private mode) instead of silently losing the seller.
  localStorage.setItem(SELLERS_KEY, JSON.stringify(list));
}

export function upsertSeller(seller: Seller): Seller[] {
  const list = loadAllSellers();
  const idx = list.findIndex((s) => s.id === seller.id);
  const next = idx >= 0 ? list.map((s) => (s.id === seller.id ? seller : s)) : [...list, seller];
  saveAllSellers(next);
  return next;
}

export function getStoredSellerByUsername(username: string) {
  return loadAllSellers().find((s) => s.username.toLowerCase() === username.trim().toLowerCase());
}

export function getStoredSellerBySlug(slug: string) {
  return loadAllSellers().find((s) => s.slug === slug);
}

export function slugifySeller(value: string) {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || ""
  );
}

export function getProductsBySeller(sellerId: string) {
  return products.filter((p) => p.sellerId === sellerId);
}

export function getOrdersBySeller(sellerId: string) {
  return initialOrders.filter((o) => o.sellerId === sellerId);
}

export function formatMoney(amount: number) {
  return `৳${amount.toLocaleString("en-BD")}`;
}

export function formatDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function calcSubscription(planId: Plan["id"], unitsSold: number) {
  const plan = getPlan(planId);
  const overUnits = Math.max(0, unitsSold - plan.includedUnits);
  const overage = overUnits * plan.overagePerUnit;
  const total = plan.monthlyFee + overage;
  return { plan, unitsSold, overUnits, overage, total };
}

export function assessRisk(input: {
  customerPhone: string;
  customerAddress: string;
  quantity: number;
  total: number;
  previousOrders: Order[];
}): { score: number; level: "low" | "medium" | "high"; reasons: string[]; isSpam: boolean } {
  const reasons: string[] = [];
  let score = 5;

  const phoneDigits = input.customerPhone.replace(/\D/g, "");
  if (phoneDigits.length < 10) {
    score += 35;
    reasons.push("Invalid phone number format");
  }
  if (input.customerAddress.trim().length < 12) {
    score += 25;
    reasons.push("Incomplete delivery address");
  }
  if (input.quantity >= 3) {
    score += 15;
    reasons.push("Unusually high quantity");
  }
  if (input.total >= 4000) {
    score += 10;
    reasons.push("High order value (COD risk)");
  }
  const samePhone = input.previousOrders.find(
    (o) => o.customerPhone === input.customerPhone
  );
  if (samePhone) {
    score += 18;
    reasons.push("Phone number matches a previous order");
  }
  const sameAddress = input.previousOrders.find(
    (o) =>
      o.customerAddress.trim().toLowerCase() ===
      input.customerAddress.trim().toLowerCase()
  );
  if (sameAddress) {
    score += 12;
    reasons.push("Delivery address matches a previous order");
  }

  score = Math.min(99, score);
  const level = score >= 70 ? "high" : score >= 40 ? "medium" : "low";
  return { score, level, reasons, isSpam: score >= 40 };
}

export function makeTrackingCode() {
  const n = Math.floor(1000000 + Math.random() * 9000000);
  return `TRK-${n}`;
}

export function makeOrderId() {
  const n = Math.floor(10000 + Math.random() * 90000);
  return `ORD-${n}`;
}

export const demoSellerId = "s1";
export const todayIso = today;
