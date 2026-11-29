import { ADMIN_ACCESS_TABS } from '../common/admin-access.decorator';
import { BrokerFeesController } from './broker-fees.controller';
import { BrokerOptionsController } from './brokers.controller';

describe('BrokerFeesController access metadata', () => {
  it('requires the fee-history tab for payout mutations', () => {
    expect(
      Reflect.getMetadata(
        ADMIN_ACCESS_TABS,
        BrokerFeesController.prototype.createPayment,
      ),
    ).toEqual(['riwayat_pembayaran_fee_broker']);
    expect(
      Reflect.getMetadata(
        ADMIN_ACCESS_TABS,
        BrokerFeesController.prototype.voidPayment,
      ),
    ).toEqual(['riwayat_pembayaran_fee_broker']);
    expect(
      Reflect.getMetadata(
        ADMIN_ACCESS_TABS,
        BrokerFeesController.prototype.payments,
      ),
    ).toEqual(['riwayat_pembayaran_fee_broker']);
    expect(
      Reflect.getMetadata(
        ADMIN_ACCESS_TABS,
        BrokerFeesController.prototype.accruals,
      ),
    ).toEqual(['riwayat_pembayaran_fee_broker']);
    expect(
      Reflect.getMetadata(
        ADMIN_ACCESS_TABS,
        BrokerFeesController.prototype.payment,
      ),
    ).toEqual(['riwayat_pembayaran_fee_broker']);
  });

  it('does not retain a broad controller-level grant', () => {
    expect(
      Reflect.getMetadata(
        ADMIN_ACCESS_TABS,
        BrokerFeesController,
      ),
    ).toBeUndefined();
  });

  it('lets fee-only administrators load broker options for the payout form', () => {
    expect(
      Reflect.getMetadata(
        ADMIN_ACCESS_TABS,
        BrokerOptionsController,
      ),
    ).toContain('riwayat_pembayaran_fee_broker');
  });
});
