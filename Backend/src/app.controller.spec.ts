import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  const mockAppService = {
    checkDomain: jest.fn(),
  };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: AppService,
          useValue: mockAppService,
        },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    appController = app.get<AppController>(AppController);
    jest.clearAllMocks();
  });

  describe('checkDomain', () => {
    it('should return site data when domain exists', async () => {
      const mockResult = { id: 1, type: 'admin', sekolah: [] };
      mockAppService.checkDomain.mockResolvedValue(mockResult);

      const result = await appController.checkDomain('test.com');

      expect(result).toEqual(mockResult);
      expect(mockAppService.checkDomain).toHaveBeenCalledWith('test.com');
    });

    it('should throw NotFoundException when domain not found', async () => {
      mockAppService.checkDomain.mockRejectedValue(new NotFoundException('Domain tidak ditemukan'));

      await expect(
        appController.checkDomain('nonexistent.com'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
