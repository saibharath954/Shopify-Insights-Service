import type {
  AuthResponse,
  LoginCredentials,
  RegisterCredentials,
  AnalyticsOverview,
  OrdersByDate,
  TopCustomer,
  Tenant,
} from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Mock mode flag - set to false when backend is ready
const MOCK_MODE = true;

// Helper to get auth token
const getAuthToken = (): string | null => {
  return localStorage.getItem('authToken');
};

// Helper to get tenant ID
const getTenantId = (): string | null => {
  return localStorage.getItem('tenantId');
};

// Mock data generators
const generateMockOverview = (): AnalyticsOverview => ({
  totalCustomers: 1247,
  totalOrders: 3892,
  totalRevenue: 187456.89,
  averageOrderValue: 48.16,
  customerRepeatRate: 34.8,
  revenueChange: 12.5,
  ordersChange: 8.3,
  customersChange: 15.7,
});

const generateMockOrdersByDate = (days: number = 30): OrdersByDate[] => {
  const data: OrdersByDate[] = [];
  const today = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toISOString().split('T')[0],
      orders: Math.floor(Math.random() * 50) + 20,
      revenue: Math.random() * 5000 + 2000,
    });
  }
  
  return data;
};

const generateMockTopCustomers = (): TopCustomer[] => [
  {
    id: '1',
    name: 'Sarah Johnson',
    email: 'sarah.j@example.com',
    totalSpent: 12847.50,
    ordersCount: 47,
    trend: [100, 120, 140, 130, 150, 180, 200],
  },
  {
    id: '2',
    name: 'Michael Chen',
    email: 'mchen@example.com',
    totalSpent: 9234.20,
    ordersCount: 32,
    trend: [80, 90, 100, 110, 120, 130, 140],
  },
  {
    id: '3',
    name: 'Emma Williams',
    email: 'emma.w@example.com',
    totalSpent: 7891.75,
    ordersCount: 28,
    trend: [60, 70, 80, 90, 100, 110, 120],
  },
  {
    id: '4',
    name: 'James Rodriguez',
    email: 'jrodriguez@example.com',
    totalSpent: 6543.30,
    ordersCount: 24,
    trend: [50, 60, 70, 80, 90, 100, 110],
  },
  {
    id: '5',
    name: 'Olivia Brown',
    email: 'olivia.b@example.com',
    totalSpent: 5892.10,
    ordersCount: 21,
    trend: [40, 50, 60, 70, 80, 90, 100],
  },
];

// API functions
export const authApi = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    if (MOCK_MODE) {
      // Mock login
      await new Promise(resolve => setTimeout(resolve, 800));
      const mockResponse: AuthResponse = {
        token: 'mock_jwt_token_' + Date.now(),
        tenant: {
          id: 'tenant_123',
          name: 'Demo Store',
          email: credentials.email,
          shopifyShopUrl: 'demo-store.myshopify.com',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
      localStorage.setItem('authToken', mockResponse.token);
      localStorage.setItem('tenantId', mockResponse.tenant.id);
      return mockResponse;
    }
    
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    
    if (!response.ok) throw new Error('Login failed');
    const data = await response.json();
    localStorage.setItem('authToken', data.token);
    localStorage.setItem('tenantId', data.tenant.id);
    return data;
  },

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    if (MOCK_MODE) {
      // Mock registration
      await new Promise(resolve => setTimeout(resolve, 1000));
      const mockResponse: AuthResponse = {
        token: 'mock_jwt_token_' + Date.now(),
        tenant: {
          id: 'tenant_' + Date.now(),
          name: credentials.name,
          email: credentials.email,
          shopifyShopUrl: credentials.shopifyShopUrl,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
      localStorage.setItem('authToken', mockResponse.token);
      localStorage.setItem('tenantId', mockResponse.tenant.id);
      return mockResponse;
    }
    
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    
    if (!response.ok) throw new Error('Registration failed');
    const data = await response.json();
    localStorage.setItem('authToken', data.token);
    localStorage.setItem('tenantId', data.tenant.id);
    return data;
  },

  logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('tenantId');
  },

  isAuthenticated(): boolean {
    return !!getAuthToken();
  },
};

export const analyticsApi = {
  async getOverview(): Promise<AnalyticsOverview> {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 600));
      return generateMockOverview();
    }
    
    const tenantId = getTenantId();
    const response = await fetch(`${API_BASE_URL}/analytics/${tenantId}/overview`, {
      headers: {
        'Authorization': `Bearer ${getAuthToken()}`,
      },
    });
    
    if (!response.ok) throw new Error('Failed to fetch overview');
    return response.json();
  },

  async getOrdersByDate(startDate?: string, endDate?: string): Promise<OrdersByDate[]> {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 500));
      return generateMockOrdersByDate();
    }
    
    const tenantId = getTenantId();
    const params = new URLSearchParams();
    if (startDate) params.append('start', startDate);
    if (endDate) params.append('end', endDate);
    
    const response = await fetch(
      `${API_BASE_URL}/analytics/${tenantId}/orders-by-date?${params}`,
      {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
        },
      }
    );
    
    if (!response.ok) throw new Error('Failed to fetch orders by date');
    return response.json();
  },

  async getTopCustomers(): Promise<TopCustomer[]> {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 500));
      return generateMockTopCustomers();
    }
    
    const tenantId = getTenantId();
    const response = await fetch(`${API_BASE_URL}/analytics/${tenantId}/top-customers`, {
      headers: {
        'Authorization': `Bearer ${getAuthToken()}`,
      },
    });
    
    if (!response.ok) throw new Error('Failed to fetch top customers');
    return response.json();
  },
};

export const tenantApi = {
  async triggerIngestion(): Promise<{ message: string }> {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return { message: 'Ingestion triggered successfully' };
    }
    
    const tenantId = getTenantId();
    const response = await fetch(`${API_BASE_URL}/ingest/${tenantId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getAuthToken()}`,
      },
    });
    
    if (!response.ok) throw new Error('Failed to trigger ingestion');
    return response.json();
  },
};
