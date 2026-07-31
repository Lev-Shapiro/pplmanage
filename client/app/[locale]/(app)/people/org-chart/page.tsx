'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { DepartmentOrgChart } from '@/components/people/department-org-chart';
import { OrgChartTabs, type OrgChartTabKey } from '@/components/people/org-chart-tabs';
import { PeopleOrgChart } from '@/components/people/people-org-chart';
import { PeoplePageHeader } from '@/components/people/people-page-header';

export default function PeopleOrgChartPage() {
  const tNav = useTranslations('Nav');
  const [tab, setTab] = useState<OrgChartTabKey>('people');

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <PeoplePageHeader title={tNav('orgChart')}>
        <OrgChartTabs value={tab} onChange={setTab} />
      </PeoplePageHeader>

      {tab === 'people' ? (
        <div role="tabpanel" id="org-chart-panel-people" aria-labelledby="org-chart-tab-people">
          <PeopleOrgChart />
        </div>
      ) : (
        <div role="tabpanel" id="org-chart-panel-departments" aria-labelledby="org-chart-tab-departments">
          <DepartmentOrgChart />
        </div>
      )}
    </div>
  );
}
