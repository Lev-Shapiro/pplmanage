import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { ItemsService } from './items.service';

describe('ItemsService', () => {
  let service: ItemsService;
  let prisma: { item: Record<string, jest.Mock> };

  beforeEach(async () => {
    prisma = {
      item: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [ItemsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(ItemsService);
  });

  it('lists items ordered by newest first', async () => {
    prisma.item.findMany.mockResolvedValue([
      { id: '1', name: 'a', createdAt: new Date() },
    ]);

    const result = await service.findAll();

    expect(prisma.item.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: 'desc' },
    });
    expect(result).toHaveLength(1);
  });

  it('throws NotFoundException when the item does not exist', async () => {
    prisma.item.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('creates an item with the given name', async () => {
    prisma.item.create.mockResolvedValue({
      id: '1',
      name: 'New',
      createdAt: new Date(),
    });

    const result = await service.create({ name: 'New' });

    expect(prisma.item.create).toHaveBeenCalledWith({ data: { name: 'New' } });
    expect(result.name).toBe('New');
  });

  it('deletes an existing item', async () => {
    prisma.item.findUnique.mockResolvedValue({
      id: '1',
      name: 'a',
      createdAt: new Date(),
    });
    prisma.item.delete.mockResolvedValue(undefined);

    await service.remove('1');

    expect(prisma.item.delete).toHaveBeenCalledWith({ where: { id: '1' } });
  });
});
