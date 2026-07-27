'use client';

import { createContext, useContext, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { useTimeOffControllerBalances, useTimeOffControllerCreateRequest } from '@/api/time-off/time-off';
import { Button } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-field';
import { Dialog } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';

interface RequestTimeOffContextValue {
  openRequestTimeOff: () => void;
}

const RequestTimeOffContext = createContext<RequestTimeOffContextValue | null>(null);

export interface RequestTimeOffProviderProps {
  children: ReactNode;
}

export function RequestTimeOffProvider({ children }: RequestTimeOffProviderProps) {
  const t = useTranslations('Home');
  const [open, setOpen] = useState(false);
  const [success, setSuccess] = useState(false);
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const balancesQuery = useTimeOffControllerBalances({ query: { enabled: open } });
  const leaveTypeOptions = (balancesQuery.data?.data ?? []).map((entry) => ({
    value: entry.leaveType.id,
    label: entry.leaveType.name,
  }));

  const selectedLeaveTypeId = leaveTypeId || (leaveTypeOptions[0]?.value ?? '');

  const createRequest = useTimeOffControllerCreateRequest({
    mutation: {
      onSuccess: () => {
        setSuccess(true);
      },
    },
  });

  function openRequestTimeOff() {
    setSuccess(false);
    setStartDate('');
    setEndDate('');
    setOpen(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedLeaveTypeId || !startDate || !endDate) return;
    createRequest.mutate({ data: { leaveTypeId: selectedLeaveTypeId, startDate, endDate } });
  }

  return (
    <RequestTimeOffContext.Provider value={{ openRequestTimeOff }}>
      {children}

      <Dialog open={open} onClose={() => setOpen(false)} title={t('requestTimeOff')} closeLabel={t('closeDialog')}>
        {success ? (
          <p data-testid="request-time-off-success" className="text-sm font-medium text-ink">
            {t('requestTimeOffSuccess')}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <Select
              id="request-time-off-leave-type"
              label={t('leaveType')}
              value={selectedLeaveTypeId}
              onChange={setLeaveTypeId}
              options={leaveTypeOptions}
            />
            <DateField
              id="request-time-off-start-date"
              label={t('startDate')}
              value={startDate}
              onChange={setStartDate}
            />
            <DateField id="request-time-off-end-date" label={t('endDate')} value={endDate} onChange={setEndDate} />
            <Button type="submit" variant="primary">
              {t('submitRequest')}
            </Button>
          </form>
        )}
      </Dialog>
    </RequestTimeOffContext.Provider>
  );
}

export function useRequestTimeOff() {
  const context = useContext(RequestTimeOffContext);
  if (!context) {
    throw new Error('useRequestTimeOff must be used within a RequestTimeOffProvider');
  }
  return context;
}
