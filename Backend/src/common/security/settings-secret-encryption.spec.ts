import {
  SettingsSecretConfigurationError,
  SettingsSecretDecryptionError,
  SettingsSecretEncryption,
  SettingsSecretFormatError,
} from './settings-secret-encryption';

describe('SettingsSecretEncryption', () => {
  const key = Buffer.alloc(32, 7).toString('base64');
  const wrongKey = Buffer.alloc(32, 9).toString('base64');
  const encryption = new SettingsSecretEncryption(key, 'test-v1');

  it('round-trips a secret', () => {
    const plaintext = 'dummy-access-token';
    const envelope = encryption.encrypt(plaintext);

    expect(envelope).not.toContain(plaintext);
    expect(encryption.decrypt(envelope)).toBe(plaintext);
  });

  it('uses a new nonce for every encryption', () => {
    const first = encryption.encrypt('same-dummy-token');
    const second = encryption.encrypt('same-dummy-token');

    expect(first).not.toBe(second);
  });

  it('rejects a modified authentication tag', () => {
    const envelope = encryption.encrypt('dummy-refresh-token');
    const parts = envelope.split(':');
    const tag = Buffer.from(parts[4], 'base64url');
    tag[0] ^= 1;
    parts[4] = tag.toString('base64url');

    expect(() => encryption.decrypt(parts.join(':'))).toThrow(
      SettingsSecretDecryptionError,
    );
  });

  it('rejects modified ciphertext', () => {
    const envelope = encryption.encrypt('dummy-refresh-token');
    const parts = envelope.split(':');
    const ciphertext = Buffer.from(parts[5], 'base64url');
    ciphertext[0] ^= 1;
    parts[5] = ciphertext.toString('base64url');

    expect(() => encryption.decrypt(parts.join(':'))).toThrow(
      SettingsSecretDecryptionError,
    );
  });

  it('rejects a missing key only when crypto is used', () => {
    const withoutKey = new SettingsSecretEncryption(undefined, '1');

    expect(() => withoutKey.encrypt('dummy-token')).toThrow(
      SettingsSecretConfigurationError,
    );
  });

  it('rejects a wrong key', () => {
    const envelope = encryption.encrypt('dummy-token');
    const wrongEncryption = new SettingsSecretEncryption(wrongKey, 'test-v1');

    expect(() => wrongEncryption.decrypt(envelope)).toThrow(
      SettingsSecretDecryptionError,
    );
  });

  it('rejects malformed or unknown envelopes', () => {
    expect(() => encryption.decrypt('plain-text-token')).toThrow(
      SettingsSecretFormatError,
    );
    expect(() => encryption.decrypt('selanga-settings:v2:1:a:b:c')).toThrow(
      SettingsSecretFormatError,
    );
  });
});
