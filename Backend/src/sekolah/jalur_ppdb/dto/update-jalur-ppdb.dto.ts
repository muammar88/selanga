import { PartialType } from '@nestjs/mapped-types';
import { CreateJalurPpdbDto } from './create-jalur-ppdb.dto';

export class UpdateJalurPpdbDto extends PartialType(CreateJalurPpdbDto) {}
