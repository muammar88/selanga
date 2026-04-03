import { ExecutionContext } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { JabatanController } from './jabatan.controller';
import { JabatanService } from './jabatan.service';

describe('JabatanController', () => {
  let controller: JabatanController;
  let service: JabatanService;

  const mockJabatanService = {
    findAllOptions: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JabatanController],
      providers: [
        {
          provide: JabatanService,
          useValue: mockJabatanService,
        },
      ],
    })
      .overrideGuard(JwtSekolahAuthGuard)
      .useValue({ canActivate: (context: ExecutionContext) => true })
      .compile();

    controller = module.get<JabatanController>(JabatanController);
    service = module.get<JabatanService>(JabatanService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getOptions', () => {
    it('should return jabatan options', async () => {
      const mockData = { data: [{ id: 1, name: 'Guru' }] };
      mockJabatanService.findAllOptions.mockResolvedValue(mockData);

      const result = await controller.getOptions(1);

      expect(service.findAllOptions).toHaveBeenCalledWith(1);
      expect(result).toEqual(mockData);
    });
  });
});
