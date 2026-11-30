import { Test, TestingModule } from '@nestjs/testing';
import { GrupService } from './grup.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateGrupDto } from './dto/create-grup.dto';
import { GrupEntity } from './entities/grup.entity';

describe('GrupService', () => {
  let service: GrupService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GrupService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<GrupService>(GrupService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of groups and total', async () => {
      const mockGroups = [{ id: 1, name: 'Admin Group' }];
      prismaMock.groupSekolah.findMany.mockResolvedValue(mockGroups as any);
      prismaMock.groupSekolah.count.mockResolvedValue(1);

      const result = await service.findAll(1, 'Admin', 1, 10);

      expect(result.data.list.length).toBe(1);
      expect(result.data.total).toBe(1);
      expect(prismaMock.groupSekolah.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.groupSekolah.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll(1)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    it('should return a group if found', async () => {
      const mockGroup = { id: 1, name: 'Admin Group' };
      prismaMock.groupSekolah.findFirst.mockResolvedValue(mockGroup as any);

      const result = await service.findOne(1, 1);
      expect(result.name).toBe('Admin Group');
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.groupSekolah.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    const mockUser = { id: 1, role: 'admin', sekolah_id: 1 };
    
    it('should create a group', async () => {
      const dto: CreateGrupDto = { name: 'New Group', access: { menus: [] } };
      prismaMock.groupSekolah.create.mockResolvedValue({ id: 2, ...dto } as any);

      const result = await service.create(1, dto, mockUser);
      expect(result.name).toBe('New Group');
    });

    it('should throw InternalServerErrorException on validateAccess failure', async () => {
      const dto: CreateGrupDto = { name: 'New Group', access: { menus: [99] } };
      prismaMock.menu.findFirst.mockResolvedValue({ id: 99, name: 'Pengaturan' } as any);
      
      await expect(service.create(1, dto, mockUser)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('update', () => {
    const mockUser = { id: 1, role: 'admin', sekolah_id: 1 };
    
    it('should update a group', async () => {
      const mockEntity = { id: 1, name: 'Old Group' } as GrupEntity;
      prismaMock.groupSekolah.update.mockResolvedValue({ id: 1, name: 'Updated Group' } as any);

      const result = await service.update(mockEntity, { name: 'Updated Group' }, mockUser);
      expect(result.name).toBe('Updated Group');
    });
  });

  describe('remove', () => {
    it('should remove a group', async () => {
      const mockEntity = { id: 1, name: 'Group' } as GrupEntity;
      prismaMock.groupSekolah.delete.mockResolvedValue({ id: 1 } as any);

      await service.remove(mockEntity);
      expect(prismaMock.groupSekolah.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.groupSekolah.delete.mockRejectedValue(new Error('DB Error'));
      await expect(service.remove({ id: 1 } as any)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getMenus', () => {
    const mockUserAdmin = { id: 1, role: 'admin', sekolah_id: 1 };

    it('should return menus for admin', async () => {
      prismaMock.tab.findMany.mockResolvedValue([{ id: 1, name: 'Tab 1' }] as any);
      prismaMock.menu.findMany.mockResolvedValue([
        { id: 1, name: 'Dashboard', submenus: [] }
      ] as any);

      const result = await service.getMenus(mockUserAdmin);
      expect(result.data.length).toBe(1);
    });

    it('should handle errors', async () => {
      prismaMock.menu.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.getMenus(mockUserAdmin)).rejects.toThrow(InternalServerErrorException);
    });
  });
});
