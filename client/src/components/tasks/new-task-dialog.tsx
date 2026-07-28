'use client';

import { useEffect, useRef, useState, type FocusEvent, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { useEmployeesControllerFindAll } from '@/api/employees/employees';
import type { EmployeeDto, TaskDetailDto } from '@/api/model';
import {
  getTasksControllerCountsQueryKey,
  getTasksControllerGetByIdQueryKey,
  getTasksControllerListQueryKey,
  useTasksControllerCreate,
  useTasksControllerUpdate,
} from '@/api/tasks/tasks';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-field';
import { Dialog } from '@/components/ui/dialog';
import { SearchInput } from '@/components/ui/search-input';
import { Select } from '@/components/ui/select';
import { RichTextEditor } from './rich-text-editor';

const SEARCH_DEBOUNCE_MS = 250;
const NEW_TASK_FORM_ID = 'new-task-form';

type RecipientMode = 'specific' | 'group';

export interface NewTaskDialogProps {
  open: boolean;
  onClose: () => void;
  task?: TaskDetailDto;
}

function todayIso() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function NewTaskDialog({ open, onClose, task }: NewTaskDialogProps) {
  const t = useTranslations('Tasks');
  const queryClient = useQueryClient();
  const isEditMode = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? '');
  const [startsOn, setStartsOn] = useState(task?.startsOn ?? todayIso);
  const [dueOn, setDueOn] = useState(task?.dueOn ?? '');
  const [descriptionHtml, setDescriptionHtml] = useState(task?.descriptionHtml ?? '');
  const [recipientMode, setRecipientMode] = useState<RecipientMode>('specific');
  const [selectedPerson, setSelectedPerson] = useState<EmployeeDto | null>(task?.assignee ?? null);
  const [selectedGroup, setSelectedGroup] = useState<EmployeeDto[]>([]);
  const [employeeQuery, setEmployeeQuery] = useState(task?.assignee.fullName ?? '');
  const [debouncedEmployeeQuery, setDebouncedEmployeeQuery] = useState('');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedEmployeeQuery(employeeQuery.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [employeeQuery]);

  const employeesQuery = useEmployeesControllerFindAll(
    { search: debouncedEmployeeQuery || undefined },
    { query: { enabled: open } },
  );
  const employees = employeesQuery.data?.data ?? [];

  function resetForm() {
    setTitle('');
    setStartsOn(todayIso());
    setDueOn('');
    setDescriptionHtml('');
    setRecipientMode('specific');
    setSelectedPerson(null);
    setSelectedGroup([]);
    setEmployeeQuery('');
    setDebouncedEmployeeQuery('');
    setIsPickerOpen(false);
  }

  const createTask = useTasksControllerCreate({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: getTasksControllerListQueryKey() });
        void queryClient.invalidateQueries({ queryKey: getTasksControllerCountsQueryKey() });
        resetForm();
        onClose();
      },
    },
  });

  const updateTask = useTasksControllerUpdate({
    mutation: {
      onSuccess: () => {
        if (task) {
          void queryClient.invalidateQueries({ queryKey: getTasksControllerGetByIdQueryKey(task.id) });
        }
        void queryClient.invalidateQueries({ queryKey: getTasksControllerListQueryKey() });
        void queryClient.invalidateQueries({ queryKey: getTasksControllerCountsQueryKey() });
        onClose();
      },
    },
  });

  function handleRecipientChange(value: string) {
    setRecipientMode(value === 'group' ? 'group' : 'specific');
    setEmployeeQuery('');
    setIsPickerOpen(false);
  }

  function handleSelectPerson(employee: EmployeeDto) {
    setSelectedPerson(employee);
    setEmployeeQuery(employee.fullName);
    setIsPickerOpen(false);
  }

  function toggleGroupMember(employee: EmployeeDto) {
    setSelectedGroup((current) =>
      current.some((member) => member.id === employee.id)
        ? current.filter((member) => member.id !== employee.id)
        : [...current, employee],
    );
  }

  function removeGroupMember(id: string) {
    setSelectedGroup((current) => current.filter((member) => member.id !== id));
  }

  function handlePickerBlur(event: FocusEvent<HTMLDivElement>) {
    if (pickerRef.current?.contains(event.relatedTarget as Node)) return;
    setIsPickerOpen(false);
  }

  const assigneeIds =
    recipientMode === 'specific'
      ? selectedPerson
        ? [selectedPerson.id]
        : []
      : selectedGroup.map((member) => member.id);

  const canSave = title.trim().length > 0 && assigneeIds.length > 0;
  const isSaving = createTask.isPending || updateTask.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    const data = {
      title: title.trim(),
      startsOn,
      dueOn: dueOn || undefined,
      descriptionHtml: descriptionHtml || undefined,
      assigneeIds,
    };
    if (task) {
      updateTask.mutate({ id: task.id, data });
    } else {
      createTask.mutate({ data });
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditMode ? t('editTask') : t('newTask')}
      closeLabel={t('newTaskCloseDialog')}
      className="max-w-[995px]"
      footer={
        <Button
          type="submit"
          form={NEW_TASK_FORM_ID}
          variant="primary"
          disabled={!canSave || isSaving}
        >
          {t('newTaskSave')}
        </Button>
      }
    >
      <form id={NEW_TASK_FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex w-full flex-col gap-1">
          <label htmlFor="new-task-title" className="text-[12px] font-semibold text-muted">
            {t('newTaskTitleLabel')}
          </label>
          <input
            id="new-task-title"
            type="text"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="w-full rounded-md border border-border bg-field px-3 py-2 text-ink"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DateField id="new-task-starts-on" label={t('newTaskStartsOnLabel')} value={startsOn} onChange={setStartsOn} />
          <DateField
            id="new-task-due-on"
            label={t('newTaskDueDateLabel')}
            value={dueOn}
            onChange={setDueOn}
            hint={t('newTaskOptional')}
          />
        </div>

        <RichTextEditor value={descriptionHtml} onChange={setDescriptionHtml} hint={t('newTaskOptional')} />

        <hr className="border-border" />

        <h3 className="text-[13px] font-semibold text-ink">{t('newTaskAssignedToHeading')}</h3>

        <Select
          id="new-task-recipient"
          label={t('newTaskRecipientLabel')}
          value={recipientMode}
          onChange={handleRecipientChange}
          options={[
            { value: 'specific', label: t('newTaskRecipientSpecific') },
            { value: 'group', label: t('newTaskRecipientGroup') },
          ]}
        />

        {recipientMode === 'specific' ? (
          <div ref={pickerRef} onBlur={handlePickerBlur}>
            <SearchInput
              id="new-task-person"
              label={t('newTaskPersonLabel')}
              value={employeeQuery}
              onChange={(value) => {
                setEmployeeQuery(value);
                setSelectedPerson(null);
                setIsPickerOpen(true);
              }}
              onFocus={() => setIsPickerOpen(true)}
              placeholder={t('newTaskPersonPlaceholder')}
              autoComplete="off"
            >
              {isPickerOpen && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto rounded-card border border-border bg-surface shadow-card">
                  {employees.length === 0 ? (
                    <p className="px-3 py-2 text-[13px] text-muted">{t('newTaskPersonNoResults')}</p>
                  ) : (
                    employees.map((employee) => (
                      <button
                        key={employee.id}
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => handleSelectPerson(employee)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-canvas"
                      >
                        <Avatar name={employee.fullName} src={employee.avatarUrl} size={24} />
                        <span className="flex flex-col">
                          <span className="font-medium">{employee.fullName}</span>
                          <span className="text-[12px] text-muted">{employee.jobTitle}</span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </SearchInput>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {selectedGroup.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedGroup.map((member) => (
                  <span
                    key={member.id}
                    className="inline-flex items-center gap-1 rounded-full bg-border-strong px-2 py-1 text-[12px] font-medium text-ink"
                  >
                    {member.fullName}
                    <button type="button" aria-label={member.fullName} onClick={() => removeGroupMember(member.id)}>
                      <X size={12} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div ref={pickerRef} onBlur={handlePickerBlur}>
              <SearchInput
                id="new-task-group"
                label={t('newTaskGroupLabel')}
                value={employeeQuery}
                onChange={(value) => {
                  setEmployeeQuery(value);
                  setIsPickerOpen(true);
                }}
                onFocus={() => setIsPickerOpen(true)}
                placeholder={t('newTaskPersonPlaceholder')}
                autoComplete="off"
              >
                {isPickerOpen && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto rounded-card border border-border bg-surface shadow-card">
                    {employees.length === 0 ? (
                      <p className="px-3 py-2 text-[13px] text-muted">{t('newTaskPersonNoResults')}</p>
                    ) : (
                      employees.map((employee) => {
                        const isSelected = selectedGroup.some((member) => member.id === employee.id);
                        return (
                          <button
                            key={employee.id}
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => toggleGroupMember(employee)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-canvas"
                          >
                            <Avatar name={employee.fullName} src={employee.avatarUrl} size={24} />
                            <span className="flex flex-1 flex-col">
                              <span className="font-medium">{employee.fullName}</span>
                              <span className="text-[12px] text-muted">{employee.jobTitle}</span>
                            </span>
                            {isSelected && <Check size={16} aria-hidden="true" className="shrink-0 text-primary" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </SearchInput>
            </div>
          </div>
        )}
      </form>
    </Dialog>
  );
}
