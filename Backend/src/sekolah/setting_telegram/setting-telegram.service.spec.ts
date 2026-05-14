import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { SettingTelegramService } from './setting-telegram.service';
import { UpdateSettingTelegramDto } from './dto/update-setting-telegram.dto';

describe('SettingTelegramService', () => {
  let service: SettingTelegramService;
  let prisma: PrismaService;

  const mockPrismaService = {
    sekolah: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SettingTelegramService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<SettingTelegramService>(SettingTelegramService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getSetting', () => {
    it('should return setting successfully', async () => {
      const expectedResult = { telegram_bot_token: 'token123', telegram_chat_id: 'chat123' };
      mockPrismaService.sekolah.findUnique.mockResolvedValue(expectedResult);

      const result = await service.getSetting(1);

      expect(result).toEqual(expectedResult);
      expect(mockPrismaService.sekolah.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: {
          telegram_bot_token: true,
          telegram_chat_id: true,
        },
      });
    });
  });

  describe('updateSetting', () => {
    it('should update setting successfully', async () => {
      const dto: UpdateSettingTelegramDto = { telegram_bot_token: 'newtoken', telegram_chat_id: 'newchat' };
      const expectedResult = { telegram_bot_token: 'newtoken', telegram_chat_id: 'newchat' };
      mockPrismaService.sekolah.update.mockResolvedValue(expectedResult);

      const result = await service.updateSetting(1, dto);

      expect(result).toEqual(expectedResult);
      expect(mockPrismaService.sekolah.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          telegram_bot_token: 'newtoken',
          telegram_chat_id: 'newchat',
        },
        select: {
          telegram_bot_token: true,
          telegram_chat_id: true,
        },
      });
    });
  });
});
