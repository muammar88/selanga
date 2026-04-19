import { Test, TestingModule } from '@nestjs/testing';
import { CreatePermitDto } from './dto/create-permit.dto';
import { PermitController } from './permit.controller';
import { PermitService } from './permit.service';
import { $Enums } from '@prisma/client';

describe('PermitController', () => {
  let controller: PermitController;
  let service: PermitService;

  const mockPermitService = {
    findAll: jest.fn(),
    findDataPegawaiPermit: jest.fn(),
    create: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PermitController],
      providers: [
        {
          provide: PermitService,
          useValue: mockPermitService,
        },
      ],
    }).compile();

    controller = await module.resolve<PermitController>(PermitController);
    service = module.get<PermitService>(PermitService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of permits', async () => {
      const expectedResult = { data: { list: [], total: 0 } };
      mockPermitService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(1, {
        search: '',
        page: '1',
        limit: '10',
      });

      expect(result).toBe(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(1, '', 1, 10);
    });
  });

  describe('create', () => {
    it('should create and return success message wrapped in data', async () => {
      const createDto: CreatePermitDto = {
        pegawai_id: 1,
        type: $Enums.PermitType.izin,
        start_permit_date: new Date(),
        end_permit_date: new Date(),
      };

      const mockResponse = { error: null, message: 'Success' };
      mockPermitService.create.mockResolvedValue(mockResponse);

      const result = await controller.create(1, createDto);

      expect(result).toEqual({ data: mockResponse });
      expect(service.create).toHaveBeenCalledWith(1, createDto);
    });
  });

  describe('remove', () => {
    it('should remove a permit', async () => {
      const mockEntity = { id: 1 };
      mockPermitService.remove.mockResolvedValue(undefined);

      await controller.remove(mockEntity);

      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });
});
