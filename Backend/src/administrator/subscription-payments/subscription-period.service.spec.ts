import { SubscriptionPeriodService } from './subscription-period.service';

describe('SubscriptionPeriodService', () => {
  const service = new SubscriptionPeriodService();

  it('preserves a future start and old expiry when renewing an active school', () => {
    const school = {
      id: 1,
      subscription_start_at: new Date('2027-01-01T00:00:00.000Z'),
      subscription_end_at: new Date('2027-01-31T09:00:00.000Z'),
    };

    const preview = service.preview(
      school,
      1,
      new Date('2026-11-27T00:00:00.000Z'),
    );

    expect(preview.resultingStartAt).toEqual(school.subscription_start_at);
    expect(preview.resultingEndAt.toISOString()).toBe(
      '2027-02-28T09:00:00.000Z',
    );
  });

  it('starts an expired subscription from the confirmation time', () => {
    const now = new Date('2026-11-27T03:00:00.000Z');
    const preview = service.preview(
      {
        id: 2,
        subscription_start_at: new Date('2026-10-01T00:00:00.000Z'),
        subscription_end_at: new Date('2026-11-01T00:00:00.000Z'),
      },
      3,
      now,
    );

    expect(preview.isActive).toBe(false);
    expect(preview.resultingStartAt).toEqual(now);
    expect(preview.resultingEndAt.toISOString()).toBe(
      '2027-02-27T03:00:00.000Z',
    );
  });

  it('adds calendar months in the platform timezone and clamps month end', () => {
    const preview = service.preview(
      {
        id: 3,
        subscription_start_at: new Date('2026-12-31T17:30:00.000Z'),
        // 31 Januari 2027 00:30 WIB
        subscription_end_at: new Date('2027-01-30T17:30:00.000Z'),
      },
      1,
      new Date('2027-01-01T00:00:00.000Z'),
    );

    expect(preview.resultingEndAt.toISOString()).toBe(
      '2027-02-27T17:30:00.000Z',
    );
  });

  it('rejects durations outside the supported initial range', () => {
    expect(() =>
      service.preview(
        { id: 1, subscription_start_at: null, subscription_end_at: null },
        121,
      ),
    ).toThrow('1 sampai 120');
  });
});
