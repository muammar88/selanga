import { ValidationOptions, registerDecorator } from 'class-validator';
import { parsePpdbCalendarDate } from 'src/common/ppdb/ppdb-calendar-date';

export function IsPpdbCalendarDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isPpdbCalendarDate',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          return parsePpdbCalendarDate(value) !== null;
        },
        defaultMessage() {
          return '$property harus berupa tanggal kalender YYYY-MM-DD yang valid';
        },
      },
    });
  };
}
