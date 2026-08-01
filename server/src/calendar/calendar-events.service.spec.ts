import { Test, TestingModule } from '@nestjs/testing';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { PrismaService } from '../shared/database/prisma.service';
import { CalendarEventsService } from './calendar-events.service';

const utc = (value: string) => new Date(`${value}T00:00:00.000Z`);

const sofia = {
  id: 'employee-sofia',
  fullName: 'Sofia Rossi',
  avatarUrl: null,
  position: { name: 'Project Manager' },
  birthDate: utc('1990-07-13'),
  hireDate: utc('2018-07-13'),
  locationId: 'location-kyiv',
};

describe('CalendarEventsService', () => {
  let service: CalendarEventsService;
  let prisma: {
    employee: Record<string, jest.Mock>;
    publicHoliday: Record<string, jest.Mock>;
    companyEvent: Record<string, jest.Mock>;
  };

  beforeEach(async () => {
    prisma = {
      employee: { findMany: jest.fn().mockResolvedValue([sofia]) },
      publicHoliday: { findMany: jest.fn().mockResolvedValue([]) },
      companyEvent: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarEventsService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: CurrentEmployeeService,
          useValue: {
            findCurrentOrThrow: jest.fn().mockResolvedValue(sofia),
          },
        },
      ],
    }).compile();

    service = module.get(CalendarEventsService);
  });

  it('returns a 42-day Monday-first grid flagging the current month', async () => {
    const result = await service.month('2026-07', {});

    expect(result.days).toHaveLength(42);
    expect(result.days[0].date).toBe('2026-06-29');
    expect(result.days[0].isCurrentMonth).toBe(false);
    expect(result.days[2].date).toBe('2026-07-01');
    expect(result.days[2].isCurrentMonth).toBe(true);
  });

  it('counts a birthday on its month-and-day regardless of birth year', async () => {
    const result = await service.month('2026-07', {});
    const day = result.days.find((entry) => entry.date === '2026-07-13')!;

    expect(day.counts.birthdays).toBe(1);
  });

  it('counts an anniversary on the hire month-and-day', async () => {
    const result = await service.month('2026-07', {});
    const day = result.days.find((entry) => entry.date === '2026-07-13')!;

    expect(day.counts.anniversaries).toBe(1);
  });

  it('does not count the hire year itself as an anniversary', async () => {
    prisma.employee.findMany.mockResolvedValue([
      { ...sofia, hireDate: utc('2026-07-13') },
    ]);

    const result = await service.month('2026-07', {});
    const day = result.days.find((entry) => entry.date === '2026-07-13')!;

    expect(day.counts.anniversaries).toBe(0);
  });

  it('counts holidays and company events', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      {
        id: 'h',
        name: 'Constitution Day',
        date: utc('2026-07-15'),
        country: 'Ukraine',
        locationId: null,
      },
    ]);
    prisma.companyEvent.findMany.mockResolvedValue([
      { id: 'e', title: 'All-hands', date: utc('2026-07-15') },
    ]);

    const result = await service.month('2026-07', {});
    const day = result.days.find((entry) => entry.date === '2026-07-15')!;

    expect(day.counts).toMatchObject({ holidays: 1, events: 1 });
  });

  it('zeroes the other counts when a single type is selected', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      {
        id: 'h',
        name: 'Constitution Day',
        date: utc('2026-07-15'),
        country: 'Ukraine',
        locationId: null,
      },
    ]);

    const result = await service.month('2026-07', { type: 'holidays' });
    const birthday = result.days.find((entry) => entry.date === '2026-07-13')!;
    const holiday = result.days.find((entry) => entry.date === '2026-07-15')!;

    expect(birthday.counts.birthdays).toBe(0);
    expect(holiday.counts.holidays).toBe(1);
  });

  it('groups a day into holiday, birthday and anniversary sections', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      {
        id: 'h',
        name: 'Constitution Day',
        date: utc('2026-07-13'),
        country: 'Ukraine',
        locationId: null,
      },
    ]);

    const result = await service.day('2026-07-13');

    expect(result.holidaysAndEvents).toEqual([
      {
        kind: 'HOLIDAY',
        title: 'Constitution Day',
        country: 'Ukraine',
        allDay: true,
      },
    ]);
    expect(result.birthdays.map((employee) => employee.id)).toEqual([sofia.id]);
    expect(result.anniversaries).toEqual([
      {
        employee: expect.objectContaining({ id: sofia.id }) as Record<
          string,
          unknown
        >,
        years: 8,
      },
    ]);
  });

  it('scopes the My view to the current employee', async () => {
    await service.myMonth(sofia.id, '2026-07');

    expect(prisma.employee.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: sofia.id }) as Record<
          string,
          unknown
        >,
      }),
    );
  });
});
