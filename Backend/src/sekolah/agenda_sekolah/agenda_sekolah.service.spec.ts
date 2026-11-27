import { Test, TestingModule } from '@nestjs/testing';
import { AgendaSekolahService } from './agenda_sekolah.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { NotFoundException, InternalServerErrorException } from '@nestjs/common';

describe('AgendaSekolahService', () => {
  let service: AgendaSekolahService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    prismaMock.$transaction.mockImplementation(async (operation: any) =>
      operation(prismaMock),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgendaSekolahService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<AgendaSekolahService>(AgendaSekolahService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of agenda and total count', async () => {
      const mockAgendas = [{ id: 1, title: 'Test Agenda' }];
      prismaMock.agenda.findMany.mockResolvedValue(mockAgendas as any);
      prismaMock.agenda.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123');

      expect(result.data.list[0].title).toBe('Test Agenda');
      expect(result.data.total).toBe(1);
    });

    it('should throw InternalServerErrorException on database error', async () => {
      prismaMock.agenda.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('create', () => {
    const createDto = {
      title: 'New Agenda',
      start_date: '2025-01-01',
    };

    it('should create an agenda successfully', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue({ id: 1 } as any);
      prismaMock.agenda.create.mockResolvedValue({ id: 1, ...createDto } as any);
      prismaMock.agenda.findUnique.mockResolvedValue({
        id: 1,
        ...createDto,
      } as any);

      const result = await service.create('uuid-123', createDto as any);
      expect(result.id).toBe(1);
    });

    it('should throw NotFoundException if sekolah not found', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue(null);
      await expect(service.create('uuid-123', createDto as any)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update agenda successfully', async () => {
      prismaMock.agenda.findUnique.mockResolvedValue({ id: 1, start_date: new Date() } as any);
      prismaMock.agenda.update.mockResolvedValue({ id: 1, title: 'Updated' } as any);
      prismaMock.agenda.findUnique
        .mockResolvedValueOnce({ id: 1, start_date: new Date() } as any)
        .mockResolvedValueOnce({ id: 1, title: 'Updated' } as any);

      const result = await service.update(1, { title: 'Updated' });
      expect(result.title).toBe('Updated');
    });

    it('should throw NotFoundException if agenda not found', async () => {
      prismaMock.agenda.findUnique.mockResolvedValue(null);
      await expect(service.update(99, {})).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete agenda successfully', async () => {
      prismaMock.agenda.findUnique.mockResolvedValue({ id: 1 } as any);
      prismaMock.agenda.delete.mockResolvedValue({ id: 1 } as any);

      const result = await service.remove(1);
      expect(result.id).toBe(1);
    });
  });
});
