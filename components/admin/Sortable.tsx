'use client';

import type { ElementType, ReactNode } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';

/*
  Drag-to-reorder lists for the admin. Items are identified by their position (as text),
  so the same pieces work for brands, tags, gallery items, paragraphs and menu buttons.
  Grab an item by its grip (⋮⋮), drag it up or down and let go. Keyboard works too:
  focus the grip, press Space, use the arrow keys, press Space again.
*/

export function SortableList({
  ids,
  onMove,
  children,
}: {
  ids: string[];
  onMove: (from: number, to: number) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function end(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = ids.indexOf(String(e.active.id));
    const to = ids.indexOf(String(e.over.id));
    if (from >= 0 && to >= 0) onMove(from, to);
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

type HandleProps = Record<string, unknown>;

export function SortableItem({
  id,
  as: Tag = 'div',
  className = '',
  children,
}: {
  id: string;
  as?: ElementType;
  className?: string;
  children: (handle: HandleProps) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    // vertical only: the list never slides sideways
    transform: transform ? `translate3d(0, ${Math.round(transform.y)}px, 0)` : undefined,
    transition,
    zIndex: isDragging ? 20 : undefined,
    position: 'relative' as const,
  };
  return (
    <Tag ref={setNodeRef} style={style} className={`${className}${isDragging ? ' dragging' : ''}`}>
      {children({ ...attributes, ...listeners })}
    </Tag>
  );
}

/** The grip you grab to drag. Pass it the handle given by SortableItem. */
export function Grip({ handle, label = 'Drag to reorder' }: { handle: HandleProps; label?: string }) {
  return (
    <button type="button" className="admin-grip" aria-label={label} title={label} {...handle}>
      <svg width="14" height="18" viewBox="0 0 14 18" aria-hidden>
        {[3, 9, 15].map((y) => (
          <g key={y} fill="currentColor">
            <circle cx="4" cy={y} r="1.6" />
            <circle cx="10" cy={y} r="1.6" />
          </g>
        ))}
      </svg>
    </button>
  );
}

/** Moves one item of a list from one place to another. Returns the new index of `follow` (e.g. the selected item). */
export function followIndex(follow: number, from: number, to: number): number {
  if (follow === from) return to;
  if (from < follow && to >= follow) return follow - 1;
  if (from > follow && to <= follow) return follow + 1;
  return follow;
}
