import { Test, TestingModule } from '@nestjs/testing';
import { $Enums } from '@prisma/client';
import { instanceToPlain } from 'class-transformer';
import { CreatePegawaiDto } from './dto/create-pegawai.dto';
import { UpdatePegawaiDto } from './dto/update-pegawai.dto';
import { PegawaiEntity } from './entities/pegawai.entity';
import { PegawaiController } from './pegawai.controller';
import { PegawaiService } from './pegawai.service';

describe('PegawaiController', () => {
  let controller: PegawaiController;
  let service: PegawaiService;

  const mockPegawaiService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    toResponse: jest.fn((pegawai) => pegawai),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PegawaiController],
      providers: [
        {
          provide: PegawaiService,
          useValue: mockPegawaiService,
        },
      ],
    }).compile();

    controller = await module.resolve<PegawaiController>(PegawaiController);
    service = await module.resolve<PegawaiService>(PegawaiService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('excludes password and refresh token from serialized employee data', () => {
    const plain = instanceToPlain(
      Object.assign(new PegawaiEntity(), {
        id: 1,
        username: 'pegawai',
        password: 'password-secret',
        refresh_token: 'refresh-secret',
      }),
    );

    expect(plain).not.toHaveProperty('password');
    expect(plain).not.toHaveProperty('refresh_token');
  });

  describe('findAll', () => {
    it('should return a list of pegawai', async () => {
      const expectedResult = { data: { list: [], total: 0 } };
      mockPegawaiService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(1, '', '1', '10');

      expect(result).toBe(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(1, '', 1, 10);
    });
  });

  describe('findOne', () => {
    it('should return a single pegawai', () => {
      const pegawai = { id: 1, name: 'John' } as PegawaiEntity;
      const result = controller.findOne(1, pegawai);

      expect(result).toEqual({ data: pegawai });
      expect(service.toResponse).toHaveBeenCalledWith(pegawai, 1);
    });
  });

  describe('create', () => {
    it('should create and return a new pegawai', async () => {
      const createDto: CreatePegawaiDto = {
        name: 'Jane Doe',
        nip: '123456789',
        jabatan_id: 2,
        gender: $Enums.Gender.perempuan,
        status_pegawai: $Enums.StatusPegawai.pns,
        status_aktif: $Enums.StatusAktif.aktif,
        username: 'janedoe',
        password: 'password',
      };

      const newPegawai = { id: 1, ...createDto };
      mockPegawaiService.create.mockResolvedValue(newPegawai);

      const result = await controller.create(1, createDto);

      expect(result).toEqual({ data: newPegawai });
      expect(service.create).toHaveBeenCalledWith(1, createDto, undefined);
      expect(service.toResponse).toHaveBeenCalledWith(newPegawai, 1);
    });
  });

  describe('update', () => {
    it('should update and return the pegawai', async () => {
      const pegawai = { id: 1, name: 'Old' } as PegawaiEntity;
      const updateDto: UpdatePegawaiDto = { name: 'New' };
      const updatedPegawai = { id: 1, name: 'New' } as PegawaiEntity;

      mockPegawaiService.update.mockResolvedValue(updatedPegawai);

      const result = await controller.update(1, pegawai, updateDto);

      expect(result).toEqual({ data: updatedPegawai });
      expect(service.update).toHaveBeenCalledWith(
        pegawai,
        updateDto,
        undefined,
        1,
      );
    });
  });
});
