import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { SCHOOL_DELETION_GENERIC_ERROR, schoolDeletionRequestErrorMessage } from '../sekolah';

function axiosError(data: unknown) {
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    data,
    status: 409,
    statusText: 'Conflict',
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
}

describe('school deletion request errors', () => {
  it('shows the safe cross-tenant remediation message from the API', () => {
    expect(
      schoolDeletionRequestErrorMessage(
        axiosError({
          reason_code: 'SCHOOL_DELETION_CROSS_TENANT_REFERENCE',
          message:
            'Penghapusan tertunda karena ada relasi pegawai–jabatan lintas sekolah. Administrator perlu memperbaiki data terkait terlebih dahulu.',
        }),
      ),
    ).toBe(
      'Penghapusan tertunda karena ada relasi pegawai–jabatan lintas sekolah. Administrator perlu memperbaiki data terkait terlebih dahulu.',
    );
  });

  it('keeps the generic message for unrelated failures', () => {
    expect(
      schoolDeletionRequestErrorMessage(
        axiosError({
          reason_code: 'OTHER_ERROR',
          message: 'Detail internal yang tidak perlu ditampilkan',
        }),
      ),
    ).toBe(SCHOOL_DELETION_GENERIC_ERROR);
    expect(schoolDeletionRequestErrorMessage(new Error('network'))).toBe(
      SCHOOL_DELETION_GENERIC_ERROR,
    );
  });
});
