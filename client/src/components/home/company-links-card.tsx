'use client';

import { Link2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCompanyLinksControllerFindAll } from '@/api/company-links/company-links';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { IconBox } from '@/components/ui/icon-box';

export function CompanyLinksCard() {
  const t = useTranslations('Home');
  const linksQuery = useCompanyLinksControllerFindAll();
  const links = linksQuery.data?.data ?? [];

  return (
    <Card data-testid="company-links-card">
      <CardHeader iconBox={<IconBox icon={Link2} tone="yellow" />} title={t('companyLinksTitle')} />
      <CardBody className="flex flex-col gap-2">
        {links.length === 0 ? (
          <p className="text-[13px] text-muted">{t('companyLinksEmpty')}</p>
        ) : (
          links.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-link hover:underline"
            >
              {link.label}
            </a>
          ))
        )}
      </CardBody>
    </Card>
  );
}
