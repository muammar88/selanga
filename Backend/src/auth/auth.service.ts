import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthDto } from './dto/auth.dto';
import { UserService } from 'src/user/user.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(private userService: UserService) {}
  async login(dto: AuthDto) {
    const user = await this.userService.findOneByUsername(dto.username);
    if (user) {
      return { message: 'user ditemukan' };
    }

    throw new UnauthorizedException();
  }
}
