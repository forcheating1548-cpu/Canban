import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DailyTaskInfo } from '../../shared/types';

interface DailyHistoryModalProps {
  open: boolean;
  onClose: () => void;
}

export const DailyHistoryModal: React.FC<DailyHistoryModalProps> = ({ open, onClose }) => {
  const [items, setItems] = useState<DailyTaskInfo[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setQuery('');
    void window.electronAPI?.listDailyArchive().then((list) => setItems(list ?? []));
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

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = normalizedQuery
    ? items.filter((t) => `${t.text} ${t.date}`.toLowerCase().includes(normalizedQuery))
    : items;

  // Групуємо по датах (список уже відсортований від новіших до старіших)
  const groups = new Map<string, DailyTaskInfo[]>();
  for (const item of filtered) {
    const list = groups.get(item.date);
    if (list) list.push(item);
    else groups.set(item.date, [item]);
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal-card"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <h3>Історія виконаних завдань</h3>
          <button type="button" className="icon-btn" onClick={onClose} title="Закрити">
            <X size={16} />
          </button>
        </div>

        <div className="history-search">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук по історії..."
            className="search-input"
            style={{ width: '100%' }}
          />
        </div>

        <div className="history-body">
          {filtered.length === 0 ? (
            <div className="column-empty">
              {items.length === 0 ? 'Архів порожній' : 'Нічого не знайдено'}
            </div>
          ) : (
            Array.from(groups.entries()).map(([date, tasks]) => (
              <div key={date} className="history-date-group">
                <div className="history-date-label">{date}</div>
                <ul>
                  {tasks.map((t) => (
                    <li key={t.id} className="history-item">
                      <span className="history-check">✓</span>
                      <span className="daily-task-text">{t.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>

        <div className="modal-footer" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="secondary-btn" onClick={onClose}>
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
};