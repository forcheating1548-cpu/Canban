import React from 'react';
import {
  Download,
  Filter,
  History,
  Kanban,
  ListChecks,
  Plus,
  Search,
  Upload,
  X
} from 'lucide-react';

declare const __APP_VERSION__: string;

export type BoardFilterMode = 'all' | 'urgent' | 'terms';

interface TopBarProps {
  totalTasks: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filterMode: BoardFilterMode;
  onFilterModeChange: (mode: BoardFilterMode) => void;
  autostart: boolean;
  onToggleAutostart: (enabled: boolean) => void;
  onAddClick: () => void;
  onQuickReminderClick: () => void;
  onHistoryClick: () => void;
  onExportBackup: () => void;
  onImportBackup: () => void;
  statusMessage: string | null;
}

export const TopBar: React.FC<TopBarProps> = ({
  totalTasks,
  searchQuery,
  onSearchChange,
  filterMode,
  onFilterModeChange,
  autostart,
  onToggleAutostart,
  onAddClick,
  onQuickReminderClick,
  onHistoryClick,
  onExportBackup,
  onImportBackup,
  statusMessage
}) => {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand">
          <span className="brand-icon">
            <Kanban size={18} />
          </span>
          <span className="brand-title">Canban</span>
          <span className="brand-version" title="Версія застосунку">
            v{__APP_VERSION__}
          </span>
          <span className="brand-count" title="Усього записів на дошці">
            {totalTasks}
          </span>
        </div>

        <div className="search-box">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Пошук задач..."
            className="search-input"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              title="Очистити пошук"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="filter-group" role="group" aria-label="Фільтр задач">
          <span className="filter-label">
            <Filter size={13} />
          </span>
          <button
            type="button"
            className={`filter-chip ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => onFilterModeChange('all')}
          >
            Усі
          </button>
          <button
            type="button"
            className={`filter-chip ${filterMode === 'urgent' ? 'active' : ''}`}
            onClick={() => onFilterModeChange('urgent')}
            title="Показати задачі з близьким або простроченим дедлайном"
          >
            Термінові
          </button>
          <button
            type="button"
            className={`filter-chip ${filterMode === 'terms' ? 'active' : ''}`}
            onClick={() => onFilterModeChange('terms')}
            title="Показати задачі з відміткою «Строки»"
          >
            Строки
          </button>
        </div>

      </div>

      <div className="topbar-right">
        {statusMessage && <span className="status-toast">{statusMessage}</span>}

        <div className="backup-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onExportBackup}
            title="Експортувати резервну копію (JSON)"
          >
            <Download size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onImportBackup}
            title="Імпортувати резервну копію (JSON)"
          >
            <Upload size={15} />
          </button>
        </div>

        <label className="autostart-toggle" title="Запускати застосунок автоматично під час входу в Windows">
          <input
            type="checkbox"
            checked={autostart}
            onChange={(e) => onToggleAutostart(e.target.checked)}
          />
          <span className="toggle-track">
            <span className="toggle-thumb" />
          </span>
          <span className="toggle-label">Запуск з Windows</span>
        </label>

        <button type="button" className="secondary-btn reminder-btn" onClick={onQuickReminderClick} title="Список завдань на сьогодні з галочками">
          <ListChecks size={14} />
          <span>На сьогодні</span>
        </button>

        <button type="button" className="secondary-btn reminder-btn" onClick={onHistoryClick} title="Історія виконаних завдань">
          <History size={14} />
          <span>Історія</span>
        </button>

        <button type="button" className="primary-btn" onClick={onAddClick}>
          <Plus size={15} />
          <span>Додати задачу</span>
        </button>
      </div>
    </header>
  );
};
