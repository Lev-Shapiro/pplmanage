import { Injectable, NotFoundException } from '@nestjs/common';
import { toEmployeeDto } from '../employees/employee.mapper';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { PrismaService } from '../shared/database/prisma.service';
import { PostDto } from './dto/post.dto';
import { ReactionSummaryDto } from './dto/reaction-summary.dto';

interface ReactionRow {
  emoji: string;
  employeeId: string;
}

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly currentEmployeeService: CurrentEmployeeService,
  ) {}

  async findAll(employeeId: string): Promise<PostDto[]> {
    const currentEmployee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const posts = await this.prisma.post.findMany({
      orderBy: { publishedAt: 'desc' },
      include: { author: { include: { position: true } }, reactions: true },
    });

    return posts.map((post) => ({
      id: post.id,
      title: post.title,
      bodyHtml: post.bodyHtml,
      publishedAt: post.publishedAt,
      author: toEmployeeDto(post.author),
      reactions: this.summarize(post.reactions, currentEmployee.id),
    }));
  }

  async toggleReaction(
    employeeId: string,
    postId: string,
    emoji: string,
  ): Promise<ReactionSummaryDto[]> {
    const currentEmployee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: { reactions: true },
    });
    if (!post) {
      throw new NotFoundException(`Post ${postId} not found`);
    }

    const existing = post.reactions.find(
      (reaction) =>
        reaction.employeeId === currentEmployee.id && reaction.emoji === emoji,
    );
    if (existing) {
      await this.prisma.postReaction.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.postReaction.create({
        data: { postId, employeeId: currentEmployee.id, emoji },
      });
    }

    const reactions = await this.prisma.postReaction.findMany({
      where: { postId },
    });
    return this.summarize(reactions, currentEmployee.id);
  }

  private summarize(
    reactions: ReactionRow[],
    currentEmployeeId: string,
  ): ReactionSummaryDto[] {
    const summaries = new Map<string, ReactionSummaryDto>();
    for (const reaction of reactions) {
      const summary = summaries.get(reaction.emoji) ?? {
        emoji: reaction.emoji,
        count: 0,
        reactedByMe: false,
      };
      summary.count += 1;
      summary.reactedByMe =
        summary.reactedByMe || reaction.employeeId === currentEmployeeId;
      summaries.set(reaction.emoji, summary);
    }
    return [...summaries.values()];
  }
}
