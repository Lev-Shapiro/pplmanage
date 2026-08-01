import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { PostsService } from './posts.service';

describe('PostsService', () => {
  let service: PostsService;
  let prisma: {
    post: Record<string, jest.Mock>;
    postReaction: Record<string, jest.Mock>;
  };
  let currentEmployeeService: { findCurrentOrThrow: jest.Mock };

  const currentEmployee = {
    id: 'employee-1',
    fullName: 'Lev Shapiro',
    avatarUrl: null,
    position: { name: 'Software Engineer' },
  };
  const olena = {
    id: 'employee-olena',
    fullName: 'Olena Petrenko',
    avatarUrl: null,
    position: { name: 'Head of HR' },
  };
  const daniel = {
    id: 'employee-daniel',
    fullName: 'Daniel Weber',
    avatarUrl: null,
    position: { name: 'Backend Engineer' },
  };

  beforeEach(async () => {
    prisma = {
      post: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      postReaction: {
        findMany: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
    };
    currentEmployeeService = {
      findCurrentOrThrow: jest.fn().mockResolvedValue(currentEmployee),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: PrismaService, useValue: prisma },
        { provide: CurrentEmployeeService, useValue: currentEmployeeService },
      ],
    }).compile();

    service = module.get(PostsService);
  });

  describe('findAll', () => {
    it('aggregates reactions per emoji and flags whether the current user reacted', async () => {
      prisma.post.findMany.mockImplementation(
        (args: {
          include?: { author?: { include?: { position?: boolean } } };
        }) => [
          {
            id: 'post-1',
            title: 'Welcome to the new Home page',
            bodyHtml: '<p>Welcome!</p>',
            publishedAt: new Date('2026-06-01'),
            author: args?.include?.author?.include?.position
              ? olena
              : { ...olena, position: undefined },
            reactions: [
              { id: 'reaction-1', emoji: '🎉', employeeId: daniel.id },
              { id: 'reaction-2', emoji: '🎉', employeeId: currentEmployee.id },
              { id: 'reaction-3', emoji: '👍', employeeId: daniel.id },
            ],
          },
        ],
      );

      const result = await service.findAll(currentEmployee.id);

      expect(result).toHaveLength(1);
      expect(result[0].author.jobTitle).toBe('Head of HR');
      expect(result[0].reactions).toEqual(
        expect.arrayContaining([
          { emoji: '🎉', count: 2, reactedByMe: true },
          { emoji: '👍', count: 1, reactedByMe: false },
        ]),
      );
    });
  });

  describe('toggleReaction', () => {
    const basePost = {
      id: 'post-1',
      title: 'Welcome to the new Home page',
      bodyHtml: '<p>Welcome!</p>',
      publishedAt: new Date('2026-06-01'),
      author: olena,
    };

    it('adds a reaction when the current user has not reacted with that emoji yet', async () => {
      prisma.post.findUnique.mockResolvedValue({ ...basePost, reactions: [] });
      prisma.postReaction.create.mockResolvedValue({
        id: 'reaction-new',
        emoji: '👍',
        employeeId: currentEmployee.id,
      });
      prisma.postReaction.findMany.mockResolvedValue([
        { id: 'reaction-new', emoji: '👍', employeeId: currentEmployee.id },
      ]);

      const result = await service.toggleReaction(
        currentEmployee.id,
        'post-1',
        '👍',
      );

      expect(prisma.postReaction.create).toHaveBeenCalledWith({
        data: { postId: 'post-1', employeeId: currentEmployee.id, emoji: '👍' },
      });
      expect(prisma.postReaction.delete).not.toHaveBeenCalled();
      expect(result).toEqual([{ emoji: '👍', count: 1, reactedByMe: true }]);
    });

    it('removes the reaction when the current user already reacted with that emoji', async () => {
      prisma.post.findUnique.mockResolvedValue({
        ...basePost,
        reactions: [
          {
            id: 'reaction-existing',
            emoji: '👍',
            employeeId: currentEmployee.id,
          },
        ],
      });
      prisma.postReaction.findMany.mockResolvedValue([]);

      const result = await service.toggleReaction(
        currentEmployee.id,
        'post-1',
        '👍',
      );

      expect(prisma.postReaction.delete).toHaveBeenCalledWith({
        where: { id: 'reaction-existing' },
      });
      expect(prisma.postReaction.create).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });
  });
});
