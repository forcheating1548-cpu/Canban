import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ArrowUpDown, Palette, Plus } from 'lucide-react';
import {
  ColumnColor,
  ColumnConfig,
  ColumnId,
  TaskCard as TaskCardType
} from '../../shared/types';
import { COLUMN_COLOR_LIST, COLUMN_COLOR_PRESETS } from '../utils/colors';
import { TaskCard } from './TaskCard';

interface ColumnProps {
  column: ColumnConfig;
  tasks: TaskCardType[];
  totalInColumn: number;
  onQuickAdd: (columnId: ColumnId, title: string) => void;
  onUpdateTask: (taskId: string, patch: Partial<Omit<TaskCardType, 'id' | 'createdAt'>>) => void;
  onEditTask: (task: TaskCardType) => void;
  onDeleteTask: (taskId: string) => void;
  onChangeColumnColor: (columnId: ColumnId, color: ColumnColor) => void;
  onSortByDeadline: (columnId: ColumnId) => void;
}

export const Column: React.FC<ColumnProps> = ({
  column,
  tasks,
  totalInColumn,
  onQuickAdd,
  onUpdateTask,
  onEditTask,
  onDeleteTask,
  onChangeColumnColor,
  onSortByDeadline
}) => {
  const [adding, setAdding] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const colorMenuRef = useRef<HTMLDivElement | null>(null);
  const quickInputRef = useRef<HTMLInputElement | null>(null);

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: 'column',
      columnId: column.id
    }
  });

  useEffect(() => {
    if (adding) {
      quickInputRef.current?.focus();
    }
  }, [adding]);

  useEffect(() => {
    if (!colorMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (colorMenuRef.current && !colorMenuRef.current.contains(event.target as Node)) {
        setColorMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [colorMenuOpen]);

  const preset = COLUMN_COLOR_PRESETS[column.color] ?? COLUMN_COLOR_PRESETS.slate;

  // Розділення карток по роках усередині стовпця (показуємо лише якщо років більше одного)
  const yearGroups = useMemo(() => {
    const groups = new Map<number, TaskCardType[]>();
    for (const task of tasks) {
      const list = groups.get(task.year);
      if (list) list.push(task);
      else groups.set(task.year, [task]);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [tasks]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setAdding(false);
      return;
    }
    onQuickAdd(column.id, trimmed);
    setDraftTitle('');
    quickInputRef.current?.focus();
  };

  return (
    <section
      className={`kanban-column ${isOver ? 'is-over' : ''}`}
      style={{
        backgroundColor: preset.columnBg,
        borderColor: isOver ? preset.accent : preset.border
      }}
    >
      <div
        className="column-header"
        style={{
          backgroundColor: preset.headerBg,
          borderTopColor: preset.accent
        }}
      >
        <div className="column-title-wrap">
          <span
            className="column-dot"
            style={{ backgroundColor: preset.accent }}
          />
          <h2 className="column-title" title={column.title}>
            {column.title}
          </h2>
          <span className="column-count">
            {tasks.length !== totalInColumn
              ? `${tasks.length}/${totalInColumn}`
              : totalInColumn}
          </span>
        </div>

        <div className="column-actions">
          <button
            type="button"
            className="col-icon-btn"
            onClick={() => onSortByDeadline(column.id)}
            title="Сортувати стовпець за дедлайном"
          >
            <ArrowUpDown size={13} />
          </button>

          <div className="color-picker-wrap" ref={colorMenuRef}>
            <button
              type="button"
              className="col-icon-btn"
              onClick={() => setColorMenuOpen((prev) => !prev)}
              title="Змінити колір стовпця"
            >
              <Palette size={13} />
            </button>
            {colorMenuOpen && (
              <div className="color-popover">
                <div className="color-popover-title">Колір стовпця</div>
                <div className="color-swatches">
                  {COLUMN_COLOR_LIST.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`color-swatch ${column.color === item.id ? 'selected' : ''}`}
                      style={{ backgroundColor: item.accent }}
                      title={item.label}
                      onClick={() => {
                        onChangeColumnColor(column.id, item.id);
                        setColorMenuOpen(false);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="col-icon-btn"
            onClick={() => setAdding((prev) => !prev)}
            title="Швидко додати запис у цей стовпець"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {adding && (
        <form className="quick-add-form" onSubmit={handleQuickSubmit}>
          <input
            ref={quickInputRef}
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setAdding(false);
                setDraftTitle('');
              }
            }}
            placeholder="Назва роботи + Enter..."
            className="quick-add-input"
          />
          <div className="quick-add-actions">
            <button type="submit" className="quick-add-submit">
              Додати
            </button>
            <button
              type="button"
              className="quick-add-cancel"
              onClick={() => {
                setAdding(false);
                setDraftTitle('');
              }}
            >
              Скасувати
            </button>
          </div>
        </form>
      )}

      <div ref={setNodeRef} className="column-cards">
        <SortableContext
          items={tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {yearGroups.length > 1 ? (
            yearGroups.map(([year, yearTasks]) => (
              <div key={year} className="year-section">
                <div className="year-section-header">
                  <span className="year-section-line" />
                  <span className="year-section-label">{year}</span>
                  <span className="year-section-line" />
                </div>
                {yearTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onUpdate={onUpdateTask}
                    onEdit={onEditTask}
                    onDelete={onDeleteTask}
                  />
                ))}
              </div>
            ))
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onUpdate={onUpdateTask}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
              />
            ))
          )}
        </SortableContext>

        {tasks.length === 0 && !adding && (
          <div className="column-empty">Перетягніть картку або натисніть +</div>
        )}
      </div>
    </section>
  );
};
