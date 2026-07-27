import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/database/prisma.service';
import { CompanyLinkDto } from './dto/company-link.dto';

@Injectable()
export class CompanyLinksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<CompanyLinkDto[]> {
    const links = await this.prisma.companyLink.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    return links.map((link) => ({
      id: link.id,
      label: link.label,
      url: link.url,
    }));
  }
}
