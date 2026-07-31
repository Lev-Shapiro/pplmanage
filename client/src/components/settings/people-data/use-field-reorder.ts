'use client';

import { useState, type DragEvent } from 'react';
import type { PeopleFieldDto } from '@/api/model';

export interface FieldReorder {
  items: PeopleFieldDto[];
  draggingId: string | null;
  handleDragStart: (id: string) => (event: DragEvent<HTMLElement>) => void;
  handleDragOver: (id: string) => (event: DragEvent<HTMLElement>) => void;
  handleDrop: (event: DragEvent<HTMLElement>) => void;
}

export function useFieldReorder(
  fields: PeopleFieldDto[],
  onReorder: (fieldId: string, order: number) => void,
): FieldReorder {
  const [items, setItems] = useState(fields);
  const [syncedFields, setSyncedFields] = useState(fields);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  if (syncedFields !== fields) {
    setSyncedFields(fields);
    setItems(fields);
  }

  function handleDragStart(id: string) {
    return (event: DragEvent<HTMLElement>) => {
      setDraggingId(id);
      event.dataTransfer.effectAllowed = 'move';
    };
  }

  function handleDragOver(id: string) {
    return (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      if (draggingId === null || draggingId === id) return;

      setItems((current) => {
        const from = current.findIndex((item) => item.id === draggingId);
        const to = current.findIndex((item) => item.id === id);
        if (from === -1 || to === -1) return current;

        const next = [...current];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
      });
    };
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    if (draggingId === null) return;

    const order = items.findIndex((item) => item.id === draggingId);
    setDraggingId(null);
    if (order !== -1) {
      onReorder(draggingId, order);
    }
  }

  return { items, draggingId, handleDragStart, handleDragOver, handleDrop };
}
