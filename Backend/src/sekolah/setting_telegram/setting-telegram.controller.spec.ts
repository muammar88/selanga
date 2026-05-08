import { Test, TestingModule } from '@nestjs/testing';
import { SettingTelegramController } from './setting-telegram.controller';
import { SettingTelegramService } from './setting-telegram.service';
import { UpdateSettingTelegramDto } from './dto/update-setting-telegram.dto';

describe('SettingTelegramController', () => {
  let controller: SettingTelegramController;
  let service: SettingTelegramService;

  const mockSettingTelegramService = {
    getSetting: jest.fn(),
    updateSetting: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SettingTelegramController],
      providers: [
        {
          provide: SettingTelegramService,
          useValue: mockSettingTelegramService,
        },
      ],
    }).compile();

    controller = module.get<SettingTelegramController>(SettingTelegramController);
    service = module.get<SettingTelegramService>(SettingTelegramService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('get', () => {
    it('should return setting successfully', async () => {
      const expectedResult = { telegram_bot_token: 'token123', telegram_chat_id: 'chat123' };
      mockSettingTelegramService.getSetting.mockResolvedValue(expectedResult);

      const result = await controller.get(1);

      expect(result).toEqual({ data: expectedResult });
      expect(mockSettingTelegramService.getSetting).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    it('should update setting successfully', async () => {
      const dto: UpdateSettingTelegramDto = { telegram_bot_token: 'newtoken', telegram_chat_id: 'newchat' };
      const expectedResult = { telegram_bot_token: 'newtoken', telegram_chat_id: 'newchat' };
      mockSettingTelegramService.updateSetting.mockResolvedValue(expectedResult);

      const result = await controller.update(1, dto);

      expect(result).toEqual({ data: expectedResult });
      expect(mockSettingTelegramService.updateSetting).toHaveBeenCalledWith(1, dto);
    });
  });
});
