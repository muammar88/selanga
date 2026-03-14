import { Test, TestingModule } from '@nestjs/testing';
import { UpdateProfileController } from './update_profile.controller';
import { UpdateProfileService } from './update_profile.service';

describe('UpdateProfileController', () => {
  let controller: UpdateProfileController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UpdateProfileController],
      providers: [UpdateProfileService],
    }).compile();

    controller = module.get<UpdateProfileController>(UpdateProfileController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
