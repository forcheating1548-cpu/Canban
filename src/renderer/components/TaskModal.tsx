import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  ColumnConfig,
  ColumnId,
  TaskCard,
  UrgencyMode
} from '../../shared/types';
import { URGENCY_OPTIONS } from '../utils/colors';
import { todayISO } from '../utils/urgency';

interface TaskModalProps {
  open: boolean;
  columns: ColumnConfig[];
  initialTask: TaskCard | null;
  defaultColumnId?: ColumnId;
  defaultYear?: number;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    title: string;
    kp: string;
    notes: string;
    year: number;
    columnId: ColumnId;
    deadline: string | null;
    hasTerms: boolean;
    urgency: UrgencyMode;
  }) => void;
  onDelete?: (taskId: string) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  open,
  columns,
  initialTask,
  defaultColumnId = 'queue',
  defaultYear = new Date().getFullYear(),
  onClose,
  onSave,
  onDelete
}) => {
  const [title, setTitle] = useState('');
  const [kp, setKp] = useState('');
  const [notes, setNotes] = useState('');
  const [year, setYear] = useState<number>(defaultYear);
  const [columnId, setColumnId] = useState<ColumnId>(defaultColumnId);
  const [deadline, setDeadline] = useState('');
  const [hasTerms, setHasTerms] = useState(false);
  const [urgency, setUrgency] = useState<UrgencyMode>('auto');
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setKp(initialTask.kp);
      setNotes(initialTask.notes);
      setYear(initialTask.year);
      setColumnId(initialTask.columnId);
      setDeadline(initialTask.deadline ?? '');
      setHasTerms(initialTask.hasTerms);
      setUrgency(initialTask.urgency);
    } else {
      setTitle('');
      setKp('');
      setNotes('');
      setYear(defaultYear);
      setColumnId(defaultColumnId);
      setDeadline('');
      setHasTerms(false);
      setUrgency('auto');
    }
    window.setTimeout(() => titleInputRef.current?.focus(), 30);
  }, [open, initialTask, defaultColumnId, defaultYear]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSave({
      id: initialTask?.id,
      title: trimmed,
      kp: kp.trim(),
      notes: notes.trim(),
      year: Number.isFinite(year) && year >= 2000 && year <= 2100 ? year : new Date().getFullYear(),
      columnId,
      deadline: deadline || null,
      hasTerms,
      urgency
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal-card"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <h3>{initialTask ? 'Редагувати задачу' : 'Нова задача'}</h3>
          <button type="button" className="icon-btn" onClick={onClose} title="Закрити">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <label className="field">
            <span>Назва роботи *</span>
            <input
              ref={titleInputRef}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Наприклад: ЖК Сонячний, вул. Лесі 14"
            />
          </label>

          <label className="field">
            <span>КП *</span>
            <input
              type="text"
              required
              value={kp}
              onChange={(e) => setKp(e.target.value)}
              placeholder="Наприклад: 0004"
            />
          </label>

          <div className="field-row">
            <label className="field">
              <span>Стовпець</span>
              <select
                value={columnId}
                onChange={(e) => setColumnId(e.target.value as ColumnId)}
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="field year-field">
              <span>Рік</span>
              <input
                type="number"
                min={2000}
                max={2100}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              />
            </label>

            <label className="field">
              <span>Дедлайн</span>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </label>
          </div>

          <div className="modal-quick-dates">
            <span>Швидко:</span>
            <button type="button" onClick={() => setDeadline(todayISO(0))}>
              Сьогодні
            </button>
            <button type="button" onClick={() => setDeadline(todayISO(1))}>
              Завтра
            </button>
            <button type="button" onClick={() => setDeadline(todayISO(3))}>
              +3 дні
            </button>
            <button type="button" onClick={() => setDeadline(todayISO(7))}>
              +7 днів
            </button>
            {deadline && (
              <button type="button" className="danger-text" onClick={() => setDeadline('')}>
                Очистити
              </button>
            )}
          </div>

          <div className="field-row">
            <label className="field">
              <span>Колір / Терміновість картки</span>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as UrgencyMode)}
              >
                {URGENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="field checkbox-field">
              <span>Відмітка (для «Черга»)</span>
              <label className="modal-checkbox">
                <input
                  type="checkbox"
                  checked={hasTerms}
                  onChange={(e) => setHasTerms(e.target.checked)}
                />
                <span>Строки</span>
              </label>
            </div>
          </div>

          <label className="field">
            <span>Коментар / Примітка</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Додаткові деталі або причина паузи..."
            />
          </label>

          <div className="modal-footer">
            {initialTask && onDelete ? (
              <button
                type="button"
                className="delete-btn"
                onClick={() => {
                  onDelete(initialTask.id);
                  onClose();
                }}
              >
                Видалити
              </button>
            ) : (
              <span />
            )}

            <div className="modal-footer-right">
              <button type="button" className="secondary-btn" onClick={onClose}>
                Скасувати
              </button>
              <button type="submit" className="primary-btn">
                {initialTask ? 'Зберегти' : 'Створити'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
