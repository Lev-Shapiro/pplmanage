import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/shared/database/prisma.service';

interface ItemResponseBody {
  id: string;
  name: string;
  createdAt: string;
}

describe('ItemsController (e2e)', () => {
  let app: INestApplication<App>;
  const items = new Map<
    string,
    { id: string; name: string; createdAt: Date }
  >();
  let counter = 0;

  const prismaStub = {
    item: {
      findMany: () =>
        Promise.resolve(
          [...items.values()].sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
          ),
        ),
      findUnique: ({ where: { id } }: { where: { id: string } }) =>
        Promise.resolve(items.get(id) ?? null),
      create: ({ data: { name } }: { data: { name: string } }) => {
        counter += 1;
        const item = { id: String(counter), name, createdAt: new Date() };
        items.set(item.id, item);
        return Promise.resolve(item);
      },
      delete: ({ where: { id } }: { where: { id: string } }) => {
        items.delete(id);
        return Promise.resolve();
      },
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaStub)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates and then lists an item', async () => {
    await request(app.getHttpServer())
      .post('/items')
      .send({ name: 'First item' })
      .expect(201)
      .expect((res) => {
        expect((res.body as ItemResponseBody).name).toBe('First item');
      });

    await request(app.getHttpServer())
      .get('/items')
      .expect(200)
      .expect((res) => {
        const body = res.body as ItemResponseBody[];
        expect(body).toHaveLength(1);
        expect(body[0].name).toBe('First item');
      });
  });

  it('deletes an item', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/items')
      .send({ name: 'To delete' })
      .expect(201);
    const created = createRes.body as ItemResponseBody;

    await request(app.getHttpServer())
      .delete(`/items/${created.id}`)
      .expect(204);
    await request(app.getHttpServer()).get(`/items/${created.id}`).expect(404);
  });
});
