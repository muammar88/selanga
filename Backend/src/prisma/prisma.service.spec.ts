import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  let service: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PrismaService],
    }).compile();

    service = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('onModuleInit', () => {
    it('should connect to database successfully', async () => {
      const connectSpy = jest.spyOn(service, '$connect').mockResolvedValue(undefined);
      
      await service.onModuleInit();

      expect(connectSpy).toHaveBeenCalled();
    });

    it('should retry connection on failure', async () => {
      const connectSpy = jest.spyOn(service, '$connect')
        .mockRejectedValueOnce(new Error('Connection failed'))
        .mockResolvedValueOnce(undefined);
      
      // Mock setTimeout to execute immediately
      const timeoutSpy = jest.spyOn(global, 'setTimeout').mockImplementation((cb: any) => {
        cb();
        return {} as any;
      });

      await service.onModuleInit();

      expect(connectSpy).toHaveBeenCalledTimes(2);
      timeoutSpy.mockRestore();
    });

    it('should throw error after maximum retries', async () => {
      jest.spyOn(service, '$connect').mockRejectedValue(new Error('Connection failed'));
      
      // Mock setTimeout to execute immediately
      const timeoutSpy = jest.spyOn(global, 'setTimeout').mockImplementation((cb: any) => {
        cb();
        return {} as any;
      });

      await expect(service.onModuleInit()).rejects.toThrow('❌ Could not connect to database after multiple attempts');
      
      timeoutSpy.mockRestore();
    });
  });
});
