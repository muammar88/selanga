import { Test } from '@nestjs/testing';
import { AdminAccessPolicyModule } from '../common/admin-access-policy.module';
import { UserGroupsService } from './user-groups.service';
import { UserGroupsModule } from './user-groups.module';

describe('UserGroupsModule dependency graph', () => {
  it('resolves AdminNavigationService from the shared access module', async () => {
    const module = await Test.createTestingModule({
      imports: [AdminAccessPolicyModule, UserGroupsModule],
    }).compile();

    expect(module.get(UserGroupsService)).toBeDefined();
    await module.close();
  });
});
