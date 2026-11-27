import {
  assertSignerSnapshot,
  resolveSigningRuntime,
  SigningRuntimeConfigurationError,
} from './signing-runtime';

describe('signing runtime', () => {
  const fingerprint = 'A'.repeat(64);
  const env = {
    SELANGA_ANDROID_KEYSTORE_PATH: '/run/secrets/release.keystore',
    SELANGA_ANDROID_KEYSTORE_PASSWORD: 'store-password',
    SELANGA_ANDROID_KEY_ALIAS: 'release',
    SELANGA_ANDROID_KEY_PASSWORD: 'key-password',
    SELANGA_SIGNING_IDENTITY: 'selanga-test-release',
    SELANGA_SIGNING_FINGERPRINT: fingerprint,
  };

  it('accepts complete builder-only secrets', () => {
    expect(resolveSigningRuntime(env, () => true)).toMatchObject({
      identity: 'selanga-test-release',
      fingerprint,
    });
  });

  it('fails safely when keystore or password is missing', () => {
    expect(() =>
      resolveSigningRuntime(
        { ...env, SELANGA_ANDROID_KEYSTORE_PASSWORD: '' },
        () => true,
      ),
    ).toThrow(SigningRuntimeConfigurationError);
    expect(() => resolveSigningRuntime(env, () => false)).toThrow(
      'tidak tersedia atau tidak lengkap',
    );
  });

  it('rejects a worker signer that differs from the job snapshot', () => {
    const runtime = resolveSigningRuntime(env, () => true);
    expect(() =>
      assertSignerSnapshot(runtime, {
        signingIdentity: 'other-signer',
        signingFingerprint: fingerprint,
      }),
    ).toThrow('tidak cocok dengan snapshot');
    expect(() =>
      assertSignerSnapshot(runtime, {
        signingIdentity: 'selanga-test-release',
        signingFingerprint: 'B'.repeat(64),
      }),
    ).toThrow('tidak cocok dengan snapshot');
  });
});
