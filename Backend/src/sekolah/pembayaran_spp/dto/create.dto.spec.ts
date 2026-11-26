import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreatePaymentSppDto } from './create.dto';

describe('CreatePaymentSppDto', () => {
  const validPayload = {
    siswa_id: 1,
    spp_siswa_ids: [1],
    amount_paid: 500_000,
    payer_name: 'Bapak',
    payment_method: 'cash',
  };

  it.each([0, -1])(
    'should reject non-positive payment amount %s',
    async (amount_paid) => {
      const dto = plainToInstance(CreatePaymentSppDto, {
        ...validPayload,
        amount_paid,
      });

      const errors = await validate(dto);

      expect(errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ property: 'amount_paid' }),
        ]),
      );
    },
  );

  it('should accept a positive payment amount', async () => {
    const dto = plainToInstance(CreatePaymentSppDto, validPayload);

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('should reject duplicate bill ids', async () => {
    const dto = plainToInstance(CreatePaymentSppDto, {
      ...validPayload,
      spp_siswa_ids: [1, 1],
    });

    const errors = await validate(dto);

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'spp_siswa_ids' }),
      ]),
    );
  });

  it('should reject a fractional payment amount', async () => {
    const dto = plainToInstance(CreatePaymentSppDto, {
      ...validPayload,
      amount_paid: 500_000.5,
    });

    const errors = await validate(dto);

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'amount_paid' }),
      ]),
    );
  });
});
