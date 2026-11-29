import apiSekolah from '@/service/api_sekolah';

export interface SchoolNotification {
  id: string;
  receiptId?: string;
  title: string;
  body?: string;
  source: 'MANUAL' | 'SYSTEM';
  sentAt: string;
  readAt: string | null;
}

export const notificationsService = {
  async unreadCount() {
    const response = await apiSekolah.get('/notifications/unread-count');
    return response.data.data.unreadCount as number;
  },
  async list(page = 1, limit = 10, unread = false) {
    const response = await apiSekolah.get('/notifications', {
      params: { page, limit, ...(unread ? { unread: 'true' } : {}) },
    });
    return response.data.data as {
      list: SchoolNotification[];
      total: number;
      unreadCount: number;
      page: number;
      limit: number;
    };
  },
  async detail(id: string) {
    const response = await apiSekolah.get(`/notifications/${id}`);
    return response.data.data as SchoolNotification;
  },
  async markRead(id: string) {
    const response = await apiSekolah.post(`/notifications/${id}/read`);
    return response.data.data as { readAt: string; unreadCount: number };
  },
};
