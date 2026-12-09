export interface User {
  id: number;
  full_name: string;
  email: string;
  phone_number: string;
  address?: string | null;
  role: "admin" | "customer";
  ktp_number?: string | null;
  ktp_image_url?: string | null;
  ktp_status: "unverified" | "pending" | "verified" | "rejected";
  ktp_rejection_note?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
}

export interface Product {
  id: number;
  category_id: number;
  category?: Category;
  name: string;
  slug: string;
  brand: string;
  description: string;
  specifications: Record<string, string | number | boolean>;
  image_url?: string | null;
  mount_type: string;
  is_rentable: boolean;
  rental_price_per_day: number;
  is_sellable: boolean;
  sale_price: number;
  sale_stock: number;
  available_unit_count?: number;
  created_at: string;
  updated_at: string;
}

export interface EquipmentUnit {
  id: number;
  product_id: number;
  serial_number: string;
  condition_status: "Tersedia" | "Dipesan" | "Disewa" | "Proses Kembali" | "Maintenance";
  condition_notes?: string | null;
  updated_at: string;
}

export interface CompatibleProductEntry {
  id: number;
  compatibility_note: string;
  product: Product;
}

export interface ProductDetailData {
  product: Product;
  category?: Category;
  compatible_products: CompatibleProductEntry[];
  equipment_units: EquipmentUnit[];
}

export interface AvailabilityData {
  product_id: number;
  product_name: string;
  start_date: string;
  end_date: string;
  available_count: number;
  available_units: EquipmentUnit[];
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product?: Product;
  equipment_unit_id?: number | null;
  equipment_unit?: EquipmentUnit | null;
  item_type: "rental" | "sale";
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Order {
  id: number;
  order_code: string;
  user_id: number;
  user?: User;
  order_type: "rental" | "sale" | "mixed";
  rental_start_date?: string | null;
  rental_end_date?: string | null;
  rental_days: number;
  customer_notes?: string | null;
  total_amount: number;
  payment_status: "unpaid" | "pending" | "paid" | "expired" | "failed";
  order_status:
    | "menunggu_pembayaran"
    | "dikonfirmasi"
    | "sedang_disewa"
    | "proses_kembali"
    | "selesai"
    | "dibatalkan";
  snap_token?: string | null;
  snap_redirect_url?: string | null;
  picked_up_at?: string | null;
  returned_at?: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  whatsapp_link?: string;
}

export interface DashboardData {
  total_revenue: number;
  active_rentals: number;
  pending_ktp_count: number;
  unit_status_counts: Record<string, number>;
}

export interface ReportData {
  start_date: string;
  end_date: string;
  total_transactions: number;
  total_rental_revenue: number;
  total_sale_revenue: number;
  grand_total_revenue: number;
  orders: Order[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: unknown;
}

export interface CartItem {
  product: Product;
  item_type: "rental" | "sale";
  quantity: number;
}

declare global {
  interface Window {
    snap?: {
      pay: (
        snapToken: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}