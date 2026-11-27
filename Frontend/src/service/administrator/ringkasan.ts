import api from '@/service/api_administrator';

export interface AdministratorSummary {
  asOf: string;
  timezone: string;
  duePeriod: { from: string; untilExclusive: string };
  metrics: {
    totalSchools: number;
    activeSubscriptions: number;
    dueThisMonth: number;
    expiredSubscriptions: number;
    unsetSubscriptions: number;
  };
  attention: {
    mode: 'due_this_month' | 'expired';
    page: number;
    limit: number;
    total: number;
    items: Array<{
      id: number;
      uuid: string;
      name: string | null;
      region: string | null;
      subscriptionEndAt: string;
      status: 'due_today' | 'due_soon' | 'expired';
      remainingCalendarDays: number;
    }>;
  };
  registrationsByMonth: Array<{ month: string; count: number }>;
  recentSchools: Array<{
    id: number;
    uuid: string;
    name: string | null;
    region: string | null;
    createdAt: string;
  }>;
}

export const administratorSummaryService = {
  async get(
    attention: 'due_this_month' | 'expired',
    page = 1,
    limit = 10,
  ) {
    const response = await api.get('/administrator/ringkasan', {
      params: { attention, page, limit },
    });
    return response.data.data as AdministratorSummary;
  },
};
