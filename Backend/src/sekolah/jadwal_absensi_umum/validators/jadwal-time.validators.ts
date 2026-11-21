import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import {
  getJadwalDuration,
  parseJadwalTime,
} from '../jadwal-absensi-umum.time';

interface JadwalTimeShape {
  start_time?: unknown;
  end_time?: unknown;
  tolerance_minutes?: unknown;
}

@ValidatorConstraint({ name: 'jadwalTimeRange', async: false })
export class JadwalTimeRangeConstraint implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments): boolean {
    const object = args.object as JadwalTimeShape;
    const start = parseJadwalTime(object.start_time);
    const end = parseJadwalTime(object.end_time);

    if (start === null || end === null) {
      return false;
    }

    return end > start;
  }

  defaultMessage(): string {
    return 'Jam selesai harus lebih besar dari jam mulai dan berada pada hari yang sama.';
  }
}

@ValidatorConstraint({ name: 'jadwalTolerance', async: false })
export class JadwalToleranceConstraint implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments): boolean {
    if (value === undefined) {
      return true;
    }

    const object = args.object as JadwalTimeShape;
    const duration = getJadwalDuration(object.start_time, object.end_time);

    if (
      duration === null ||
      typeof value !== 'number' ||
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      return true;
    }

    return value <= duration;
  }

  defaultMessage(): string {
    return 'Toleransi tidak boleh melebihi durasi sesi.';
  }
}

export function IsJadwalTimeRange(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'jadwalTimeRange',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: validationOptions,
      validator: JadwalTimeRangeConstraint,
    });
  };
}

export function IsJadwalTolerance(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'jadwalTolerance',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: validationOptions,
      validator: JadwalToleranceConstraint,
    });
  };
}
