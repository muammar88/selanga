import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ENVELOPE_PREFIX = 'selanga-settings';
const ENVELOPE_VERSION = 'v1';
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const DEFAULT_KEY_VERSION = '1';

export const SETTINGS_ENCRYPTION_KEY_ENV = 'SETTINGS_ENCRYPTION_KEY';
export const SETTINGS_ENCRYPTION_KEY_VERSION_ENV =
  'SETTINGS_ENCRYPTION_KEY_VERSION';

export class SettingsSecretConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SettingsSecretConfigurationError';
  }
}

export class SettingsSecretFormatError extends Error {
  constructor() {
    super('Format secret pengaturan tidak valid');
    this.name = 'SettingsSecretFormatError';
  }
}

export class SettingsSecretDecryptionError extends Error {
  constructor() {
    super('Secret pengaturan tidak dapat didekripsi');
    this.name = 'SettingsSecretDecryptionError';
  }
}

interface ParsedEnvelope {
  keyVersion: string;
  iv: Buffer;
  tag: Buffer;
  ciphertext: Buffer;
}

export class SettingsSecretEncryption {
  private key: Buffer | null = null;

  constructor(
    private readonly encodedKey: string | undefined,
    private readonly keyVersion = DEFAULT_KEY_VERSION,
  ) {
    if (!/^[A-Za-z0-9._-]{1,32}$/.test(keyVersion)) {
      throw new SettingsSecretConfigurationError(
        'Versi kunci enkripsi pengaturan tidak valid',
      );
    }
  }

  encrypt(plaintext: string): string {
    if (!plaintext || plaintext.trim().length === 0) {
      throw new SettingsSecretFormatError();
    }

    const key = this.getKey();
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, key, iv, {
      authTagLength: TAG_LENGTH,
    });
    cipher.setAAD(this.getAdditionalAuthenticatedData(this.keyVersion));

    const ciphertext = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();

    return [
      ENVELOPE_PREFIX,
      ENVELOPE_VERSION,
      this.keyVersion,
      iv.toString('base64url'),
      tag.toString('base64url'),
      ciphertext.toString('base64url'),
    ].join(':');
  }

  decrypt(envelope: string): string {
    const parsed = this.parseEnvelope(envelope);
    if (parsed.keyVersion !== this.keyVersion) {
      throw new SettingsSecretDecryptionError();
    }

    try {
      const decipher = createDecipheriv(ALGORITHM, this.getKey(), parsed.iv, {
        authTagLength: TAG_LENGTH,
      });
      decipher.setAAD(this.getAdditionalAuthenticatedData(parsed.keyVersion));
      decipher.setAuthTag(parsed.tag);

      return Buffer.concat([
        decipher.update(parsed.ciphertext),
        decipher.final(),
      ]).toString('utf8');
    } catch {
      throw new SettingsSecretDecryptionError();
    }
  }

  isEnvelope(value: string): boolean {
    return value.startsWith(`${ENVELOPE_PREFIX}:`);
  }

  private parseEnvelope(envelope: string): ParsedEnvelope {
    const parts = envelope.split(':');
    if (
      parts.length !== 6 ||
      parts[0] !== ENVELOPE_PREFIX ||
      parts[1] !== ENVELOPE_VERSION ||
      !/^[A-Za-z0-9._-]{1,32}$/.test(parts[2])
    ) {
      throw new SettingsSecretFormatError();
    }

    const iv = this.decodeBase64Url(parts[3]);
    const tag = this.decodeBase64Url(parts[4]);
    const ciphertext = this.decodeBase64Url(parts[5]);

    if (
      iv.length !== IV_LENGTH ||
      tag.length !== TAG_LENGTH ||
      ciphertext.length === 0
    ) {
      throw new SettingsSecretFormatError();
    }

    return {
      keyVersion: parts[2],
      iv,
      tag,
      ciphertext,
    };
  }

  private decodeBase64Url(value: string): Buffer {
    if (!value || !/^[A-Za-z0-9_-]+$/.test(value)) {
      throw new SettingsSecretFormatError();
    }

    const decoded = Buffer.from(value, 'base64url');
    if (decoded.toString('base64url') !== value) {
      throw new SettingsSecretFormatError();
    }
    return decoded;
  }

  private getKey(): Buffer {
    if (this.key) return this.key;
    if (!this.encodedKey) {
      throw new SettingsSecretConfigurationError(
        `${SETTINGS_ENCRYPTION_KEY_ENV} belum dikonfigurasi`,
      );
    }

    const encoded = this.encodedKey.trim();
    if (
      encoded.length === 0 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) ||
      encoded.length % 4 !== 0
    ) {
      throw new SettingsSecretConfigurationError(
        `${SETTINGS_ENCRYPTION_KEY_ENV} harus berupa base64 yang valid`,
      );
    }

    const key = Buffer.from(encoded, 'base64');
    if (key.length !== KEY_LENGTH || key.toString('base64') !== encoded) {
      throw new SettingsSecretConfigurationError(
        `${SETTINGS_ENCRYPTION_KEY_ENV} harus berisi tepat 32 byte`,
      );
    }

    this.key = key;
    return key;
  }

  private getAdditionalAuthenticatedData(keyVersion: string): Buffer {
    return Buffer.from(
      `${ENVELOPE_PREFIX}:${ENVELOPE_VERSION}:${keyVersion}`,
      'utf8',
    );
  }
}
