import { API_URL } from '@/config/config';
import api from '@/service/api_administrator';

export interface SchoolAppConfig {
  id: string;
  schoolId: number;
  appName: string;
  appId: string;
  versionName: string;
  primaryColor: string;
  secondaryColor: string;
  logoAvailable: boolean;
  iconAvailable: boolean;
  signingIdentity: string | null;
  signingFingerprint: string | null;
  signingReady: boolean;
  signingMetadataReady?: boolean;
  builderReadiness?: 'UNKNOWN';
  identityLockedAt: string | null;
  nextVersionCode: number;
  revision: number;
}

export interface SchoolAppBuild {
  id: string;
  schoolId: number;
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'INTERRUPTED';
  phase: string;
  versionName: string;
  versionCode: number;
  packageName: string | null;
  error: string | null;
  baseRevision: string | null;
  sourceManifestHash: string | null;
  artifactAvailable: boolean;
  artifactSize: number | null;
  artifactSha256: string | null;
  signerFingerprint: string | null;
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export const schoolAppBuildsService = {
  async config(schoolId: number) {
    const response = await api.get(`/sekolah/${schoolId}/app-builds/config`);
    return response.data.data as SchoolAppConfig;
  },
  async saveConfig(
    schoolId: number,
    payload: {
      appName: string;
      versionName: string;
      primaryColor: string;
      secondaryColor: string;
      revision: number;
    },
  ) {
    const response = await api.put(`/sekolah/${schoolId}/app-builds/config`, payload);
    return response.data.data as SchoolAppConfig;
  },
  async uploadAsset(
    schoolId: number,
    type: 'logo' | 'icon',
    file: File,
    expectedRevision: number,
  ) {
    const form = new FormData();
    form.append('file', file);
    const response = await api.post(
      `/sekolah/${schoolId}/app-builds/config/${type}`,
      form,
      {
        params: { expectedRevision },
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return response.data.data as SchoolAppConfig;
  },
  async history(schoolId: number) {
    const response = await api.get(`/sekolah/${schoolId}/app-builds`, {
      params: { limit: 10 },
    });
    return response.data.data as {
      list: SchoolAppBuild[];
      total: number;
      active: SchoolAppBuild | null;
      lastSuccessful: SchoolAppBuild | null;
    };
  },
  async enqueue(schoolId: number, expectedRevision: number, requestKey: string) {
    const response = await api.post(`/sekolah/${schoolId}/app-builds`, {
      expectedRevision,
      requestKey,
    });
    return response.data.data as SchoolAppBuild;
  },
  async status(schoolId: number, jobId: string) {
    const response = await api.get(`/sekolah/${schoolId}/app-builds/${jobId}`);
    return response.data.data as SchoolAppBuild;
  },
  async logs(schoolId: number, jobId: string, cursor: number) {
    const response = await api.get(
      `/sekolah/${schoolId}/app-builds/${jobId}/logs`,
      { params: { cursor, limit: 100 } },
    );
    return response.data.data as {
      lines: string[];
      nextCursor: number;
      terminal: boolean;
    };
  },
  assetUrl(schoolId: number, type: 'logo' | 'icon', revision: number) {
    return `${API_URL}/sekolah/${schoolId}/app-builds/config/assets/${type}?r=${revision}`;
  },
  async apkUrl(schoolId: number, jobId: string) {
    const response = await api.get(
      `/sekolah/${schoolId}/app-builds/${jobId}/apk`,
      { responseType: 'blob' },
    );
    return URL.createObjectURL(response.data);
  },
};
