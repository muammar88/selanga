import { IsArray, IsString } from 'class-validator';

export class UpdateSyaratUmumDto {
  @IsArray()
  @IsString({ each: true })
  descriptions: string[];
}
