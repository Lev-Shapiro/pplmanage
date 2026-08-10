'use client';

import type { ReactNode } from 'react';
import { Calendar, ChevronLeft, Mail, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PersonProfileDto } from '@/api/model';
import { usePeopleControllerProfile } from '@/api/people/people';
import { Link } from '@/i18n/navigation';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export interface PersonProfileViewProps {
  initialPerson: PersonProfileDto;
}

const DATE_BADGE_CLASSES =
  'inline-flex items-center gap-1 rounded-[2px] bg-border-strong px-2 py-[2px] text-[10px] font-semibold text-muted ring-1 ring-inset ring-border-strong';

function formatStartsOn(iso: string) {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}

function ProfileField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <dl className="flex min-w-0 flex-col gap-1">
      <dt className="text-[12px] font-semibold text-muted">{label}</dt>
      <dd className="flex min-w-0 items-center gap-2 text-sm text-ink">{children}</dd>
    </dl>
  );
}

export function PersonProfileView({ initialPerson }: PersonProfileViewProps) {
  const t = useTranslations('PersonProfile');
  const td = useTranslations('Directory');

  const profileQuery = usePeopleControllerProfile(initialPerson.id);
  const person = profileQuery.data?.data ?? initialPerson;

  return (
    <div className="mx-auto flex w-full flex-1 flex-col gap-4 p-6 xl:max-w-[1130px]">
      <div className="flex flex-col gap-3">
        <Link
          href="/people/directory"
          prefetch={false}
          className="flex w-fit items-center gap-1 text-sm text-muted hover:text-ink"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          {t('backToDirectory')}
        </Link>

        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={person.fullName} src={person.avatarUrl} size={64} />
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-ink">{person.fullName}</h1>
              <Badge tone="blue">{person.status}</Badge>
            </div>
            <p className="text-sm text-muted">
              {td('positionInLocation', { position: person.position ?? '—', location: person.location ?? '—' })}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="flex flex-col gap-4 md:col-span-3">
          <Card>
            <CardHeader title={t('aboutTitle')} />
            <CardBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ProfileField label={td('fieldDepartment')}>{person.department ?? '—'}</ProfileField>
              <ProfileField label={td('fieldDivision')}>{person.division ?? '—'}</ProfileField>
              <ProfileField label={td('fieldLocation')}>{person.location ?? '—'}</ProfileField>
              <ProfileField label={td('fieldTeam')}>{person.team ?? '—'}</ProfileField>
              <ProfileField label={td('fieldWorkType')}>{person.workType ?? '—'}</ProfileField>
              <ProfileField label={td('fieldJobLevel')}>{person.jobLevel ?? '—'}</ProfileField>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('directReportsTitle')} />
            <CardBody>
              {person.reports.length === 0 ? (
                <EmptyState icon={Users} title={t('reportsEmpty')} />
              ) : (
                <ul className="flex flex-col gap-1">
                  {person.reports.map((report) => (
                    <li key={report.id}>
                      <Link
                        href={`/people/${report.id}`}
                        className="flex items-center gap-2 rounded-md px-1 py-1.5 hover:bg-field"
                      >
                        <Avatar name={report.fullName} src={report.avatarUrl} size={32} />
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-ink">{report.fullName}</span>
                          <span className="text-[12px] text-muted">{report.position ?? '—'}</span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="min-w-0 md:col-span-1">
          <Card data-testid="person-profile-sidebar">
            <CardBody className="flex min-w-0 flex-col gap-4">
              <ProfileField label={td('fieldManager')}>
                {person.manager ? (
                  <Link
                    href={`/people/${person.manager.id}`}
                    className="flex min-w-0 items-center gap-2 hover:text-link"
                  >
                    <Avatar name={person.manager.fullName} src={person.manager.avatarUrl} size={24} />
                    <span className="truncate">{person.manager.fullName}</span>
                  </Link>
                ) : (
                  '—'
                )}
              </ProfileField>

              <ProfileField label={td('columnStartsOn')}>
                <span className={DATE_BADGE_CLASSES}>
                  <Calendar size={11} aria-hidden="true" />
                  {formatStartsOn(person.startsOn)}
                </span>
              </ProfileField>

              <ProfileField label={t('fieldEmail')}>
                {person.email ? (
                  <a
                    href={`mailto:${person.email}`}
                    className="flex min-w-0 items-center gap-1 text-link hover:underline"
                  >
                    <Mail size={14} className="shrink-0" aria-hidden="true" />
                    <span className="truncate">{person.email}</span>
                  </a>
                ) : (
                  '—'
                )}
              </ProfileField>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
