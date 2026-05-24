import { PartialType } from '@nestjs/mapped-types';
import { CreateEkstrakulikulerDto } from './create-ekstrakulikuler.dto';

export class UpdateEkstrakulikulerDto extends PartialType(CreateEkstrakulikulerDto) {}
