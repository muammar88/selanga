import * as fs from 'node:fs';

export class SigningRuntimeConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SigningRuntimeConfigurationError';
  }
}

export interface SigningRuntimeConfiguration {
  keystorePath: string;
  keystorePassword: string;
  keyAlias: string;
  keyPassword: string;
  identity: string;
  fingerprint: string;
}

export function resolveSigningRuntime(
  env: NodeJS.ProcessEnv,
  exists: (filePath: string) => boolean = fs.existsSync,
): SigningRuntimeConfiguration {
  const config = {
    keystorePath: env.SELANGA_ANDROID_KEYSTORE_PATH?.trim() ?? '',
    keystorePassword:
      env.SELANGA_ANDROID_KEYSTORE_PASSWORD?.trim() ?? '',
    keyAlias: env.SELANGA_ANDROID_KEY_ALIAS?.trim() ?? '',
    keyPassword: env.SELANGA_ANDROID_KEY_PASSWORD?.trim() ?? '',
    identity: env.SELANGA_SIGNING_IDENTITY?.trim() ?? '',
    fingerprint: normalizeFingerprint(
      env.SELANGA_SIGNING_FINGERPRINT ?? '',
    ),
  };
  if (
    !config.keystorePath ||
    !config.keystorePassword ||
    !config.keyAlias ||
    !config.keyPassword ||
    !config.identity ||
    config.fingerprint.length !== 64 ||
    !exists(config.keystorePath)
  ) {
    throw new SigningRuntimeConfigurationError(
      'Signing release worker tidak tersedia atau tidak lengkap',
    );
  }
  return config;
}

export function assertSignerSnapshot(
  runtime: SigningRuntimeConfiguration,
  snapshot: Record<string, unknown>,
) {
  const snapshotIdentity =
    typeof snapshot.signingIdentity === 'string'
      ? snapshot.signingIdentity.trim()
      : '';
  const snapshotFingerprint = normalizeFingerprint(
    typeof snapshot.signingFingerprint === 'string'
      ? snapshot.signingFingerprint
      : '',
  );
  if (
    snapshotIdentity !== runtime.identity ||
    snapshotFingerprint !== runtime.fingerprint ||
    snapshotFingerprint.length !== 64
  ) {
    throw new SigningRuntimeConfigurationError(
      'Identitas signer worker tidak cocok dengan snapshot build',
    );
  }
}

export function normalizeFingerprint(value: string) {
  return value.replace(/[^A-Fa-f0-9]/g, '').toUpperCase();
}
