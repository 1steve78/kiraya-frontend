import { apiClient } from './client';

export type ShopStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';

export interface AdminMetrics {
  totalUsers: number;
  totalShops: number;
  pendingShopApprovals: number;
  activeOrders: number;
  availableDeliveryPartners: number;
}

export interface AdminShop {
  id: number;
  name: string;
  description?: string;
  address: string;
  phone?: string;
  latitude?: number | null;
  longitude?: number | null;
  status: ShopStatus;
  ownerId?: number | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  createdAt?: string;
}

export interface AdminActionResponse {
  message: string;
}

interface PendingShopsPage {
  content?: AdminShop[];
}

export const adminApi = {
  getMetrics: async (): Promise<AdminMetrics> => {
    return apiClient.get<AdminMetrics>('/admin/dashboard');
  },

  getPendingShops: async (): Promise<AdminShop[]> => {
    const response = await apiClient.get<PendingShopsPage | AdminShop[]>(
      '/admin/shops/pending?page=0&size=50&sortBy=id&direction=desc'
    );
    return Array.isArray(response) ? response : (response?.content ?? []);
  },

  updateShopStatus: async (
    shopId: number,
    status: ShopStatus
  ): Promise<AdminActionResponse> => {
    return apiClient.patch<AdminActionResponse>(`/admin/shops/${shopId}/status`, {
      status,
    });
  },

  updateUserStatus: async (
    userId: number,
    status: UserStatus
  ): Promise<AdminActionResponse> => {
    return apiClient.patch<AdminActionResponse>(`/admin/users/${userId}/status`, {
      status,
    });
  },

  cancelOrder: async (orderId: number): Promise<AdminActionResponse> => {
    return apiClient.patch<AdminActionResponse>(`/admin/orders/${orderId}/cancel`);
  },
};
