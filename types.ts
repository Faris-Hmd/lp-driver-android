export interface ShippingInfo {
  address: string;
  city: string;
  zip: string;
  phone: string;
  latitude?: number;
  longitude?: number;
  googleMapsLink?: string;
}

export interface ProductImage {
  url: string;
}

export interface ProductType {
  id: string;
  p_name: string;
  p_cost: number | string;
  p_cat: string;
  p_details: string;
  p_imgs: ProductImage[];
  p_qu?: number;
}

export interface OrderData {
  id: string;
  customer_email: string | null;
  customer_name?: string;
  shippingInfo?: ShippingInfo;
  productsList: ProductType[];
  status: "Processing" | "Shipped" | "Delivered" | "Cancelled";
  deliveredAt: string;
  createdAt: string;
  totalAmount: number;
  driverId?: string;
}

export interface Driver {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicle: string;
  status: "Active" | "Inactive";
  currentOrders?: string[];
  updatedAt?: string;
  picture?: string | null;
}
