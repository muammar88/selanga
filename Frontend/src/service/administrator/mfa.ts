import api from '@/service/api_administrator';

export interface TwoFactorStatus {
  enabled: boolean;
  enabledAt: string | null;
  recoveryCodesRemaining: number;
  lockedUntil: string | null;
}

export interface TwoFactorSetup {
  setupId: string;
  expiresAt: string;
  manualKey: string;
  otpauthUri: string;
}

const noRefresh = { skipAuthRefresh: true } as any;

export const adminMfaService = {
  async status(): Promise<TwoFactorStatus> {
    const response = await api.get('/auth/2fa/status');
    return response.data.data;
  },
  async setup(password: string): Promise<TwoFactorSetup> {
    const response = await api.post(
      '/auth/2fa/setup',
      { password },
      noRefresh,
    );
    return response.data.data;
  },
  async enable(setupId: string, totp: string) {
    const response = await api.post(
      '/auth/2fa/enable',
      { setupId, totp },
      noRefresh,
    );
    return response.data.data as {
      enabled: boolean;
      recoveryCodes: string[];
    };
  },
  async regenerateRecovery(
    password: string,
    factorType: 'totp' | 'recovery',
    code: string,
  ) {
    const response = await api.post(
      '/auth/2fa/recovery/regenerate',
      { password, factorType, code },
      noRefresh,
    );
    return response.data.data as { recoveryCodes: string[] };
  },
  async disable(
    password: string,
    factorType: 'totp' | 'recovery',
    code: string,
  ) {
    const response = await api.post(
      '/auth/2fa/disable',
      { password, factorType, code },
      noRefresh,
    );
    return response.data.data as { enabled: boolean };
  },
};
