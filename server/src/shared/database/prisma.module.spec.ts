import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from './prisma.module';
import { PrismaService } from './prisma.service';

describe('PrismaModule', () => {
  beforeAll(() => {
    process.env.DATABASE_URL =
      'postgresql://postgres:postgres@localhost:5432/globalcloud_dev';
  });

  it('resolves PrismaService through NestJS DI', async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [PrismaModule],
    }).compile();

    const service = moduleRef.get(PrismaService);

    expect(service).toBeDefined();
    expect(service.constructor).toBe(PrismaService);
    expect(typeof service.item.findMany).toBe('function');
  });
});
