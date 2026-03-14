import {
  Injectable,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
import { Admin } from './entities/update_profile.entity';

@Injectable()
export class UpdateProfileService {
  constructor(private prisma: PrismaService) {}

  async update(id: number, dto: UpdateProfileDto) {
    const data: any = {
      username: dto.username,
      fullname: dto.fullname,
    };

    const existingAdmin = await this.prisma.admin.findUnique({
      where: {
        username: dto.username,
      },
    });

    if (existingAdmin && existingAdmin.id !== id) {
      throw new ConflictException('Username sudah digunakan');
    }

    if (dto.password) {
      // cek password dan confirm password
      if (dto.password !== dto.confirmPassword) {
        throw new BadRequestException('Password dan konfirmasi tidak cocok');
      }

      // hash password
      const hashedPassword = await bcrypt.hash(dto.password, 10);
      data.password = hashedPassword;
    }

    const admin = await this.prisma.admin.update({
      where: {
        id: id,
      },
      data: data,
    });
    return plainToInstance(Admin, admin);
  }
}
