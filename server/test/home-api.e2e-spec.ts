import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/shared/database/prisma.service';

interface PostResponseBody {
  id: string;
  title: string;
  bodyHtml: string;
  publishedAt: string;
  author: {
    id: string;
    fullName: string;
    jobTitle: string;
    avatarUrl: string | null;
  };
  reactions: { emoji: string; count: number; reactedByMe: boolean }[];
}

describe('Home dashboard API (e2e)', () => {
  let app: INestApplication<App>;

  const currentEmployee = {
    id: 'employee-1',
    fullName: 'Lev Shapiro',
    jobTitle: 'Software Engineer',
    avatarUrl: null,
    isCurrentUser: true,
  };

  const prismaStub = {
    item: {},
    employee: {
      findFirst: jest.fn().mockResolvedValue(currentEmployee),
      findMany: jest.fn().mockResolvedValue([]),
    },
    post: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'post-1',
          title: 'Welcome to the new Home page',
          bodyHtml: '<p>Welcome!</p>',
          publishedAt: new Date('2026-06-01T00:00:00.000Z'),
          author: currentEmployee,
          reactions: [],
        },
      ]),
      findUnique: jest.fn(),
    },
    postReaction: {
      findMany: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
    leaveType: {
      findMany: jest.fn().mockResolvedValue([]),
      findUnique: jest.fn().mockResolvedValue(null),
    },
    leaveRequest: {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
    },
    leaveBalance: {
      findMany: jest.fn().mockResolvedValue([]),
    },
    companyLink: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'link-1',
          label: 'Website Global Cloud',
          url: 'https://globalcloud.example.com',
          sortOrder: 1,
        },
      ]),
    },
  };

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaStub)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /me returns the current employee shape', async () => {
    const response = await request(app.getHttpServer()).get('/me').expect(200);

    expect(response.body).toEqual({
      id: currentEmployee.id,
      fullName: currentEmployee.fullName,
      jobTitle: currentEmployee.jobTitle,
      avatarUrl: null,
    });
  });

  it('GET /posts returns posts with reaction summaries', async () => {
    const response = await request(app.getHttpServer())
      .get('/posts')
      .expect(200);

    const body = response.body as PostResponseBody[];

    expect(Array.isArray(response.body)).toBe(true);
    expect(body[0]).toMatchObject({
      id: 'post-1',
      title: 'Welcome to the new Home page',
      author: { id: currentEmployee.id, fullName: currentEmployee.fullName },
      reactions: [],
    });
  });

  it('POST /time-off/requests rejects an end date before the start date', async () => {
    const response = await request(app.getHttpServer())
      .post('/time-off/requests')
      .send({
        leaveTypeId: '11111111-1111-1111-1111-111111111111',
        startDate: '2026-08-05',
        endDate: '2026-08-01',
      });

    expect(response.status).toBe(400);
  });

  it('GET /company-links returns the ordered list', async () => {
    const response = await request(app.getHttpServer())
      .get('/company-links')
      .expect(200);

    expect(response.body).toEqual([
      {
        id: 'link-1',
        label: 'Website Global Cloud',
        url: 'https://globalcloud.example.com',
      },
    ]);
  });
});
