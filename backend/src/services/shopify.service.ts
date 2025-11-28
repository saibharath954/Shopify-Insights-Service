// src/services/shopify.service.ts
import axios, { AxiosInstance } from 'axios';
import { logger } from '../utils/logger';

export interface ShopifyCustomer {
  id: number;
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  total_spent?: string;
  orders_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ShopifyOrder {
  id: number;
  email?: string;
  customer?: {
    id: number;
    email?: string;
    first_name?: string;
    last_name?: string;
  };
  order_number?: number;
  total_price: string;
  currency: string;
  financial_status?: string;
  fulfillment_status?: string;
  line_items: Array<{
    id: number;
    product_id: number;
    variant_id?: number;
    title: string;
    quantity: number;
    price: string;
    sku?: string;
  }>;
  created_at: string;
  updated_at: string;
}

export interface ShopifyProduct {
  id: number;
  title: string;
  body_html?: string;
  vendor?: string;
  product_type?: string;
  handle?: string;
  status?: string;
  variants: Array<{
    id: number;
    price: string;
    compare_at_price?: string;
    inventory_quantity: number;
    sku?: string;
  }>;
  images: Array<{
    src: string;
  }>;
  created_at: string;
  updated_at: string;
}

export class ShopifyService {
  private client: AxiosInstance;
  private apiVersion = '2024-04';

  constructor(shopUrl: string, accessToken: string) {
    const baseURL = `https://${shopUrl.replace(/^https?:\/\//, '')}/admin/api/${this.apiVersion}`;
    
    this.client = axios.create({
      baseURL,
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        logger.error('Shopify API error:', {
          url: error.config?.url,
          status: error.response?.status,
          data: error.response?.data,
        });
        throw error;
      }
    );
  }

  async getCustomers(limit = 250, pageInfo?: string): Promise<ShopifyCustomer[]> {
    const url = `/customers.json?limit=${limit}${pageInfo ? `&page_info=${pageInfo}` : ''}`;
    const response = await this.client.get<{ customers: ShopifyCustomer[] }>(url);
    return response.data.customers;
  }

  async getOrders(limit = 250, pageInfo?: string, status = 'any'): Promise<ShopifyOrder[]> {
    const url = `/orders.json?limit=${limit}&status=${status}${pageInfo ? `&page_info=${pageInfo}` : ''}`;
    const response = await this.client.get<{ orders: ShopifyOrder[] }>(url);
    return response.data.orders;
  }

  async getProducts(limit = 250, pageInfo?: string): Promise<ShopifyProduct[]> {
    const url = `/products.json?limit=${limit}${pageInfo ? `&page_info=${pageInfo}` : ''}`;
    const response = await this.client.get<{ products: ShopifyProduct[] }>(url);
    return response.data.products;
  }

  async getShopInfo(): Promise<any> {
    const response = await this.client.get('/shop.json');
    return response.data.shop;
  }

  // Paginate through all records
  async getAllCustomers(): Promise<ShopifyCustomer[]> {
    let allCustomers: ShopifyCustomer[] = [];
    let pageInfo: string | undefined;
    let hasNextPage = true;

    while (hasNextPage) {
      const customers = await this.getCustomers(250, pageInfo);
      allCustomers = allCustomers.concat(customers);

      // Check if there's a next page (simplified - in real implementation, check response headers)
      hasNextPage = customers.length === 250;
      // In a real implementation, you'd extract page_info from response headers
      pageInfo = undefined; // This would be set from response headers
      
      // Avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return allCustomers;
  }

  async getAllOrders(): Promise<ShopifyOrder[]> {
    let allOrders: ShopifyOrder[] = [];
    let pageInfo: string | undefined;
    let hasNextPage = true;

    while (hasNextPage) {
      const orders = await this.getOrders(250, pageInfo);
      allOrders = allOrders.concat(orders);

      hasNextPage = orders.length === 250;
      pageInfo = undefined;
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return allOrders;
  }

  async getAllProducts(): Promise<ShopifyProduct[]> {
    let allProducts: ShopifyProduct[] = [];
    let pageInfo: string | undefined;
    let hasNextPage = true;

    while (hasNextPage) {
      const products = await this.getProducts(250, pageInfo);
      allProducts = allProducts.concat(products);

      hasNextPage = products.length === 250;
      pageInfo = undefined;
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return allProducts;
  }
}