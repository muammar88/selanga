import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { isPermitCalendarDateOrderValid } from '../permit-date';

@ValidatorConstraint({ name: 'isPermitDateRangeValid' })
export class IsPermitDateRangeValid implements ValidatorConstraintInterface {
  validate(startPermitDate: unknown, args: ValidationArguments): boolean {
    const endPermitDate = (args.object as { end_permit_date?: unknown })
      .end_permit_date;

    return isPermitCalendarDateOrderValid(startPermitDate, endPermitDate);
  }

  defaultMessage(): string {
    return 'Tanggal mulai izin tidak boleh setelah tanggal selesai izin';
  }
}
