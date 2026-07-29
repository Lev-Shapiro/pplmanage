import { EmployeeStatus, JobLevel, WorkType } from '../generated/prisma/client';

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  BENCH: 'Bench',
  CAREER_BREAK: 'Career Break',
  FREELANCE: 'Freelance',
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
};

export const JOB_LEVEL_LABELS: Record<JobLevel, string> = {
  SENIOR: 'Senior',
  MIDDLE: 'Middle',
  JUNIOR: 'Junior',
  LEAD: 'Lead',
  ENTRY: 'Entry',
  EXECUTIVE: 'Executive',
  TEAM_LEAD: 'Team Lead',
};

export const EMPLOYEE_STATUS_LABELS: Record<EmployeeStatus, string> = {
  EMPLOYED: 'Employed',
};

function invert<T extends string>(
  labels: Record<T, string>,
): Record<string, T> {
  const byLabel: Record<string, T> = {};
  for (const [value, label] of Object.entries(labels) as [T, string][]) {
    byLabel[label] = value;
  }
  return byLabel;
}

export const WORK_TYPE_BY_LABEL = invert(WORK_TYPE_LABELS);
export const JOB_LEVEL_BY_LABEL = invert(JOB_LEVEL_LABELS);
export const EMPLOYEE_STATUS_BY_LABEL = invert(EMPLOYEE_STATUS_LABELS);
