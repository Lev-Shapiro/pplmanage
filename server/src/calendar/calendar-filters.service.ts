import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/database/prisma.service';
import { CalendarDepartmentOptionDto } from './dto/calendar-department-option.dto';
import { CalendarFilterOptionDto } from './dto/calendar-filter-option.dto';
import { CalendarFiltersDto } from './dto/calendar-filters.dto';

const ORG_ORDER_BY = [{ sortOrder: 'asc' as const }, { name: 'asc' as const }];
const STATUSES: CalendarFilterOptionDto[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
];

@Injectable()
export class CalendarFiltersService {
  constructor(private readonly prisma: PrismaService) {}

  async options(): Promise<CalendarFiltersDto> {
    const [
      people,
      positions,
      departments,
      divisions,
      locations,
      teams,
      leaveTypes,
    ] = await Promise.all([
      this.prisma.employee.findMany({ orderBy: { fullName: 'asc' } }),
      this.prisma.position.findMany({ orderBy: ORG_ORDER_BY }),
      this.prisma.department.findMany({ orderBy: ORG_ORDER_BY }),
      this.prisma.division.findMany({ orderBy: ORG_ORDER_BY }),
      this.prisma.location.findMany({ orderBy: ORG_ORDER_BY }),
      this.prisma.team.findMany({ orderBy: ORG_ORDER_BY }),
      this.prisma.leaveType.findMany({ orderBy: { sortOrder: 'asc' } }),
    ]);

    return {
      people: people.map((employee) =>
        this.toOption(employee.id, employee.fullName),
      ),
      positions: positions.map((position) =>
        this.toOption(position.id, position.name),
      ),
      departments: departments.map((department) =>
        this.toDepartmentOption(department),
      ),
      divisions: divisions.map((division) =>
        this.toOption(division.id, division.name),
      ),
      locations: locations.map((location) =>
        this.toOption(location.id, location.name),
      ),
      teams: teams.map((team) => this.toOption(team.id, team.name)),
      leaveTypes: leaveTypes.map((leaveType) =>
        this.toOption(leaveType.id, leaveType.name),
      ),
      statuses: STATUSES,
    };
  }

  private toOption(id: string, name: string): CalendarFilterOptionDto {
    return { value: id, label: name };
  }

  private toDepartmentOption(department: {
    id: string;
    name: string;
    parentId: string | null;
  }): CalendarDepartmentOptionDto {
    return {
      value: department.id,
      label: department.name,
      parentId: department.parentId,
    };
  }
}
