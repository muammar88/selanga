import { Injectable } from '@nestjs/common';
import { AdminNavigationService } from './common/admin-navigation.service';

@Injectable()
export class AdministratorService {
  constructor(private readonly navigation: AdminNavigationService) {}

  async index(adminId: number) {
    return this.navigation.forAdmin(adminId);
  }
}
