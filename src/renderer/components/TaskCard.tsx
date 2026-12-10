import React, { useEffect, useRef, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, FileText, Pencil, Trash2 } from 'lucide-react';
import { TaskCard as TaskCardType, UrgencyMode } from '../../shared/types';
import {
  formatFullDate,
  formatShortDate,
  getEffectiveUrgency,
  getRelativeDeadlineText,
  todayISO
} from '../utils/urgency';

interface TaskCardProps {
  task: TaskCardType;
  isOverlay?: boolean;
  onUpdate: (taskId: string, patch: Partial<Omit<TaskCardType, 'id' | 'createdAt'>>) => void;
  onEdit: (task: TaskCardType) => void;
  onDelete: (taskId: string) => void;
}

const URGENCY_CYCLE: UrgencyMode[] = ['auto', 'yellow', 'red', 'green'];

const URGENCY_TOOLTIPS: Record<UrgencyMode, string> = {
  auto: 'Колір: Авто (від дедлайну)',
  yellow: 'Колір: Жовтий',
  red: 'Колір: Червоний',
  green: 'Колір: Зелений'
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  isOverlay = false,
  onUpdate,
  onEdit,
  onDelete
}) => {
  const [dateOpen, setDateOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: task.id,
    data: {
      type: 'task',
      task
    },
    disabled: isOverlay
  });

  useEffect(() => {
    if (!dateOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setDateOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [dateOpen]);

  const effectiveUrgency = getEffectiveUrgency(task);
  const isQueue = task.columnId === 'queue';

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging && !isOverlay ? 0.35 : 1
  };

  const stopDrag = (e: React.PointerEvent | React.MouseEvent) => {
    e.stopPropagation();
  };

  const handleCycleUrgency = (e: React.MouseEvent) => {
    e.stopPropagation();
    const idx = URGENCY_CYCLE.indexOf(task.urgency);
    const next = URGENCY_CYCLE[(idx + 1) % URGENCY_CYCLE.length];
    onUpdate(task.id, { urgency: next });
  };

  return (
    <article
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      className={`task-card urgency-${effectiveUrgency} ${isOverlay ? 'is-overlay' : ''}`}
      onDoubleClick={() => onEdit(task)}
    >
      <div className="task-card-top">
        <div className="task-title" title={task.title}>
          {task.title}
        </div>
        <div className="task-hover-actions" onPointerDown={stopDrag}>
          <button
            type="button"
            className="card-action-btn"
            onClick={handleCycleUrgency}
            title={`${URGENCY_TOOLTIPS[task.urgency]} (клік — змінити)`}
          >
            <span className={`urgency-dot mode-${task.urgency}`} />
          </button>
          <button
            type="button"
            className="card-action-btn"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(task);
            }}
            title="Редагувати"
          >
            <Pencil size={11} />
          </button>
          <button
            type="button"
            className="card-action-btn danger"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(task.id);
            }}
            title="Видалити"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {task.kp && (
        <div className="task-kp" title={`КП: ${task.kp}`}>
          <span className="task-kp-label">КП</span>
          <span className="task-kp-value">{task.kp}</span>
        </div>
      )}

      {task.notes && (
        <div className="task-notes" title={task.notes}>
          <FileText size={10} />
          <span>{task.notes}</span>
        </div>
      )}

      <div className="task-card-bottom" onPointerDown={stopDrag}>
        <div className="card-bottom-left">
          <div className="deadline-wrapper" ref={popoverRef}>
            <button
              type="button"
              className={`deadline-pill ${task.deadline ? 'has-date' : 'no-date'}`}
              onClick={(e) => {
                e.stopPropagation();
                setDateOpen((prev) => !prev);
              }}
              title={
                task.deadline
                  ? `${formatFullDate(task.deadline)} (${getRelativeDeadlineText(task.deadline)}) — натисніть для зміни`
                  : 'Натисніть, щоб задати дедлайн'
              }
            >
              <Calendar size={10} />
              <span>{task.deadline ? formatShortDate(task.deadline) : 'Дедлайн'}</span>
            </button>

            {dateOpen && (
              <div className="date-popover" onClick={(e) => e.stopPropagation()}>
                <input
                  type="date"
                  className="date-popover-input"
                  value={task.deadline ?? ''}
                  onChange={(e) => {
                    onUpdate(task.id, { deadline: e.target.value || null });
                    setDateOpen(false);
                  }}
                />
                <div className="date-quick-row">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdate(task.id, { deadline: todayISO(0) });
                      setDateOpen(false);
                    }}
                  >
                    Сьогодні
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdate(task.id, { deadline: todayISO(1) });
                      setDateOpen(false);
                    }}
                  >
                    Завтра
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdate(task.id, { deadline: todayISO(3) });
                      setDateOpen(false);
                    }}
                  >
                    +3 дн
                  </button>
                  {task.deadline && (
                    <button
                      type="button"
                      className="clear-date"
                      onClick={() => {
                        onUpdate(task.id, { deadline: null });
                        setDateOpen(false);
                      }}
                    >
                      Скинути
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <span className="year-badge" title={`Рік задачі: ${task.year}`}>
            {task.year}
          </span>
        </div>

        {isQueue ? (
          <label
            className={`terms-checkbox ${task.hasTerms ? 'checked' : ''}`}
            title="Незалежна відмітка «Строки»"
          >
            <input
              type="checkbox"
              checked={task.hasTerms}
              onChange={(e) => onUpdate(task.id, { hasTerms: e.target.checked })}
            />
            <span>Строки</span>
          </label>
        ) : (
          task.hasTerms && (
            <span className="terms-passive-badge" title="Відмітка «Строки» активна">
              Строки
            </span>
          )
        )}
      </div>
    </article>
  );
};
