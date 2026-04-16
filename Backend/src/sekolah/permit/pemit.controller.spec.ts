import { Test, TestingModule } from '@nestjs/testing';
import { $Enums } from '@prisma/client';
import { CreatePermitDto } from './dto/create-permit.dto';
import { PermitEntity } from './entities/permit.entity';
import { PermitController } from './permit.controller';
import { PermitService } from './permit.service';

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

    controller = module.get<PermitController>(PermitController);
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
    it('should create and return a new permit', async () => {
      const createDto: CreatePermitDto = {
        pegawai_id: 1,
        permit_type: $Enums.PermitType.izin,
        start_date: new Date(),
        end_date: new Date(),
        reason: 'Sakit',
      };

      const newPermit = { id: 1, ...createDto };
      mockPermitService.create.mockResolvedValue(newPermit);

      const result = await controller.create(1, createDto);

      expect(result).toBe(newPermit);
      expect(service.create).toHaveBeenCalledWith(1, createDto);
    });
  });

  describe('remove', () => {
    it('should remove a permit', async () => {
      const permit = { id: 1 };
      mockPermitService.remove.mockResolvedValue(undefined);

      await controller.remove(permit);

      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });
});
