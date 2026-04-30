import { ApiProperty } from '@nestjs/swagger';

export class SistemLog {
  @ApiProperty()
  id: number;

  @ApiProperty({ required: false })
  sekolah_id?: number;

  @ApiProperty({ required: false })
  user_id?: number;

  @ApiProperty()
  action: string;

  @ApiProperty({ required: false })
  module?: string;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty({ required: false })
  ip_address?: string;

  @ApiProperty({ required: false })
  meta?: any;

  @ApiProperty()
  created_at: Date;
}
