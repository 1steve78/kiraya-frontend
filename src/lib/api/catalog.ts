import { apiClient } from './client';

export interface Category {
  id: number;
  name: string;
  description?: string;
  shopId?: number;
}

export interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  stockQuantity: number;
  shopId?: number;
  categoryId?: number;
  categoryName?: string;
}

export interface ProductPayload {
  name: string;
  description?: string;
  price: number;
  stockQuantity: number;
  categoryId: number;
}

export interface ShopProfile {
  id: number;
  name: string;
  address: string;
  phone: string;
  ownerId: number;
  latitude?: number | null;
  longitude?: number | null;
}

export interface UpdateShopPayload {
  name: string;
  address: string;
  phone: string;
  latitude: number;
  longitude: number;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export const catalogApi = {
  // Categories (scoped to shop)
  getCategories: async (shopId: number): Promise<Category[]> => {
    return apiClient.get<Category[]>(`/shops/${shopId}/categories`);
  },

  createCategory: async (
    shopId: number,
    payload: { name: string; description?: string }
  ): Promise<Category> => {
    return apiClient.post<Category>(`/shops/${shopId}/categories`, payload);
  },

  updateCategory: async (
    categoryId: number,
    payload: { name: string; description?: string }
  ): Promise<Category> => {
    return apiClient.put<Category>(`/categories/${categoryId}`, payload);
  },

  deleteCategory: async (categoryId: number): Promise<void> => {
    await apiClient.delete(`/categories/${categoryId}`);
  },

  // Shop Products
  getShopProducts: async (
    shopId: number,
    params?: {
      search?: string;
      categoryId?: number;
      page?: number;
      size?: number;
      sort?: string;
    }
  ): Promise<PageResponse<Product>> => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.categoryId !== undefined) query.set('categoryId', String(params.categoryId));
    if (params?.page !== undefined) query.set('page', String(params.page));
    if (params?.size !== undefined) query.set('size', String(params.size));
    if (params?.sort) query.set('sort', params.sort);
    const qs = query.toString();
    return apiClient.get<PageResponse<Product>>(
      `/shops/${shopId}/products${qs ? `?${qs}` : ''}`
    );
  },

  getLowStockProducts: async (
    shopId: number,
    threshold = 11
  ): Promise<Product[]> => {
    return apiClient.get<Product[]>(
      `/shops/${shopId}/products/low-stock?threshold=${threshold}`
    );
  },

  createProduct: async (
    shopId: number,
    payload: ProductPayload
  ): Promise<Product> => {
    return apiClient.post<Product>(`/shops/${shopId}/products`, payload);
  },

  updateProduct: async (
    productId: number,
    payload: ProductPayload
  ): Promise<Product> => {
    return apiClient.put<Product>(`/products/${productId}`, payload);
  },

  deleteProduct: async (productId: number): Promise<void> => {
    await apiClient.delete(`/products/${productId}`);
  },

  // Shop Profile
  getShopById: async (shopId: number): Promise<ShopProfile> => {
    return apiClient.get<ShopProfile>(`/shops/${shopId}`);
  },

  updateShop: async (
    shopId: number,
    payload: UpdateShopPayload
  ): Promise<ShopProfile> => {
    return apiClient.put<ShopProfile>(`/shops/${shopId}`, payload);
  },
};
