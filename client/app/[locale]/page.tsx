'use client';

import { AnniversariesCard } from '@/components/home/anniversaries-card';
import { CompanyLinksCard } from '@/components/home/company-links-card';
import { FeedSection } from '@/components/home/feed-section';
import { Greeting } from '@/components/home/greeting';
import { LeaveBalanceCarousel } from '@/components/home/leave-balance-carousel';
import { QuickActionsCard } from '@/components/home/quick-actions-card';
import { WhosOutCard } from '@/components/home/whos-out-card';

export default function HomePage() {
  return (
    <div className="mx-auto grid w-full max-w-[1090px] grid-cols-1 gap-4 p-4 lg:grid-cols-[minmax(0,721fr)_353fr] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:py-6">
      <div className="lg:col-span-2">
        <Greeting />
      </div>

      <div className="lg:col-start-2 lg:row-start-2">
        <QuickActionsCard />
      </div>

      <div className="flex flex-col gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-2">
        <WhosOutCard />
        <FeedSection />
      </div>

      <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-3">
        <LeaveBalanceCarousel />
        <AnniversariesCard />
        <CompanyLinksCard />
      </div>
    </div>
  );
}
