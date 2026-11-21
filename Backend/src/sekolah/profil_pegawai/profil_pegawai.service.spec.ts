import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { ProfilPegawaiService } from './profil_pegawai.service';

describe('ProfilPegawaiService', () => {
  let service: ProfilPegawaiService;
  const prisma = {
    pegawai: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfilPegawaiService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(ProfilPegawaiService);
    jest.clearAllMocks();
  });

  it('omits employee and nested school secrets', async () => {
    prisma.pegawai.findUnique.mockResolvedValue({
      id: 1,
      name: 'Pegawai Uji',
      password: 'dummy-password-hash',
      refresh_token: 'dummy-session-token',
      jabatanSekolah: { name: 'Guru' },
      sekolah: {
        id: 2,
        name: 'Sekolah Uji',
        access_token: 'dummy-stored-access',
        refresh_token: 'dummy-stored-refresh',
        jwt_secret_sekolah: 'dummy-jwt-secret',
      },
    });

    const result = await service.getProfile(1);
    const serialized = JSON.stringify(result);

    expect(result.name).toBe('Pegawai Uji');
    expect(result.sekolah.name).toBe('Sekolah Uji');
    expect(serialized).not.toContain('dummy-password-hash');
    expect(serialized).not.toContain('dummy-session-token');
    expect(serialized).not.toContain('dummy-stored-access');
    expect(serialized).not.toContain('dummy-stored-refresh');
    expect(serialized).not.toContain('dummy-jwt-secret');
  });
});
