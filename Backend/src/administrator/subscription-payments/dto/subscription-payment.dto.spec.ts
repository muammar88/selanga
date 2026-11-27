import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateSubscriptionPaymentDto } from './subscription-payment.dto';

describe('CreateSubscriptionPaymentDto', () => {
  async function errors(amount: string) {
    const dto = plainToInstance(CreateSubscriptionPaymentDto, {
      sekolahId: 1,
      amount,
      durationMonths: 1,
      paidAt: '2026-11-27T03:00:00.000Z',
      method: 'BANK_TRANSFER',
      requestKey: 'request-key-123456789',
    });
    return validate(dto);
  }

  it.each(['1000', '123456789012345678'])(
    'accepts canonical positive integer amount %s',
    async (amount) => {
      await expect(errors(amount)).resolves.toHaveLength(0);
    },
  );

  it.each(['0', '-1', '1.5', '1e6', '1,000', '1234567890123456789'])(
    'rejects non-canonical or unsafe amount %s',
    async (amount) => {
      await expect(errors(amount)).resolves.not.toHaveLength(0);
    },
  );
});
