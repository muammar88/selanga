import { SetMetadata } from '@nestjs/common';

export const LOG_ACTIVITY_KEY = 'log_activity';

export interface LogActivityOptions {
  /** Deskripsi statis atau fungsi dinamis (req, res) => string */
  description: string | ((req: any, res: any) => string);

  /** Override nama modul. Default: deteksi otomatis dari URL */
  module?: string;

  /** Override aksi. Default: POST->CREATE, PUT/PATCH->UPDATE, DELETE->DELETE */
  action?: string;

  /** Domain event sudah menulis audit atomik di service yang sama. */
  skip?: boolean;
}

/**
 * Decorator untuk memberi deskripsi log eksplisit pada aksi bisnis unik.
 *
 * @example
 * @LogActivity((req, res) => `Siswa "${res?.data?.name}" dipromosikan`)
 *
 * @example
 * @LogActivity({ description: (req, res) => `...`, module: 'Pembayaran SPP' })
 */
export const LogActivity = (
  descriptionOrOptions:
    | string
    | ((req: any, res: any) => string)
    | LogActivityOptions,
): MethodDecorator => {
  const options: LogActivityOptions =
    typeof descriptionOrOptions === 'string' ||
    typeof descriptionOrOptions === 'function'
      ? { description: descriptionOrOptions }
      : descriptionOrOptions;

  return SetMetadata(LOG_ACTIVITY_KEY, options);
};
