import { Controller, Patch, Param, Body, Put } from '@nestjs/common';
import { UpdateProfileService } from './update_profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Admin } from './entities/update_profile.entity';

@Controller('update-profile')
export class UpdateProfileController {
  constructor(private readonly updateProfileService: UpdateProfileService) {}

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateProfileDto: UpdateProfileDto,
  ): Promise<Admin> {
    return this.updateProfileService.update(Number(id), updateProfileDto);
  }
}
