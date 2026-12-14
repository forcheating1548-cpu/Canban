import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { DailyTaskInfo } from '../../shared/types';

interface DailyTasksModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (text: string, date: string) => void;
  onToggle: (taskId: string, done: boolean) => void;
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const DailyTasksModal: React.FC<DailyTasksModalProps> = ({
  open,
  onClose,
  onAdd,
  onToggle
}) => {
  const [text, setText] = useState('');
  const [date, setDate] = useState(todayISO);
  const [tasks, setTasks] = useState<DailyTaskInfo[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setText('');
    setDate(todayISO());
    void window.electronAPI?.listDailyTasks().then(setTasks ?? (() => {}));
    window.setTimeout(() => inputRef.current?.focus(), 30);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !date) return;
    onAdd(trimmed, date);
    setText('');
    void window.electronAPI?.listDailyTasks().then((list) => setTasks(list));
    inputRef.current?.focus();
  };

  const handleToggle = (taskId: string, done: boolean) => {
    onToggle(taskId, done);
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, done } : t)));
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
          <h3>Завдання на сьогодні</h3>
          <button type="button" className="icon-btn" onClick={onClose} title="Закрити">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleAdd} className="modal-form">
          <div className="field-row">
            <label className="field">
              <span>Завдання</span>
              <input
                ref={inputRef}
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Коротке завдання..."
              />
            </label>

            <label className="field date-field">
              <span>Дата</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
          </div>

          <div className="modal-footer" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="primary-btn">
              Додати
            </button>
          </div>
        </form>

        {tasks.length > 0 && (
          <div className="daily-list">
            <div className="daily-list-title">Список на {date}</div>
            <ul>
              {tasks.map((t) => (
                <li key={t.id} className={t.done ? 'done' : ''}>
                  <label className="daily-task-item">
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={(e) => handleToggle(t.id, e.target.checked)}
                    />
                    <span className="daily-task-text">{t.text}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};