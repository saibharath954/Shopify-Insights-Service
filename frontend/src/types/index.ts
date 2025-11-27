export interface Tenant {
  id: string;
  name: string;
  email: string;
  shopifyShopUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  tenantId: string;
  shopifyCustomerId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  totalSpent: number;
  ordersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  tenantId: string;
  shopifyOrderId: string;
  customerId: string;
  orderNumber: string;
  totalPrice: number;
  currency: string;
  financialStatus: string;
  fulfillmentStatus?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  tenantId: string;
  shopifyProductId: string;
  title: string;
  vendor?: string;
  productType?: string;
  price: number;
  inventoryQuantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsOverview {
  totalCustomers: number;
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  customerRepeatRate: number;
  revenueChange: number;
  ordersChange: number;
  customersChange: number;
}

export interface OrdersByDate {
  date: string;
  orders: number;
  revenue: number;
}

export interface TopCustomer {
  id: string;
  name: string;
  email: string;
  totalSpent: number;
  ordersCount: number;
  trend: number[];
}

export interface AuthResponse {
  token: string;
  tenant: Tenant;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
  shopifyShopUrl?: string;
}
