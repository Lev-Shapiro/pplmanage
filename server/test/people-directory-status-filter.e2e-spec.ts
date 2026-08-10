import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { PeopleService } from '../src/people/people.service';
import { PrismaService } from '../src/shared/database/prisma.service';

describe('People Directory status filter (e2e, real Postgres)', () => {
  let service: PeopleService;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    service = moduleFixture.get(PeopleService);
    prisma = moduleFixture.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('"Status: Empty" excludes every employee, since status is a required field no employee can ever have empty', async () => {
    const result = await service.directory({ status: ['empty'] });

    expect(result.total).toBe(0);
  });
});
