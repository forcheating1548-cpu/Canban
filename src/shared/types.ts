export type ColumnId =
  | 'queue'
  | 'in_progress_object'
  | 'in_progress_conclusion'
  | 'pause'
  | 'done';

export type ColumnColor =
  | 'slate'
  | 'blue'
  | 'purple'
  | 'amber'
  | 'emerald'
  | 'cyan'
  | 'rose';

export type UrgencyMode = 'auto' | 'yellow' | 'red' | 'green';

export type EffectiveUrgency = 'normal' | 'yellow' | 'red' | 'green' | 'done';

export interface ColumnConfig {
  id: ColumnId;
  title: string;
  color: ColumnColor;
}

export interface TaskCard {
  id: string;
  title: string;
  kp: string; // Номер КП (комерційна пропозиція)
  notes: string;
  year: number;
  columnId: ColumnId;
  deadline: string | null; // YYYY-MM-DD
  hasTerms: boolean; // Незалежна галочка "Строки" у колонці Черга
  urgency: UrgencyMode;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface BoardData {
  version: 1;
  columns: ColumnConfig[];
  tasks: TaskCard[];
}

export interface BackupResult {
  ok: boolean;
  path?: string;
  canceled?: boolean;
  error?: string;
}

export interface ImportBackupResult {
  ok: boolean;
  data?: BoardData;
  canceled?: boolean;
  error?: string;
}

export interface DailyTaskInfo {
  id: string;
  text: string;
  date: string;
  done: boolean;
}

export interface ElectronAPI {
  loadBoard: () => Promise<BoardData>;
  saveBoard: (data: BoardData) => Promise<boolean>;
  getAutostart: () => Promise<boolean>;
  setAutostart: (enabled: boolean) => Promise<boolean>;
  exportBackup: (data: BoardData) => Promise<BackupResult>;
  importBackup: () => Promise<ImportBackupResult>;
  listDailyTasks: () => Promise<DailyTaskInfo[]>;
  addDailyTask: (text: string, date: string) => Promise<boolean>;
  addDailyTasks: (texts: string[], date: string) => Promise<boolean>;
  toggleDailyTask: (taskId: string, done: boolean) => Promise<boolean>;
  listDailyArchive: () => Promise<DailyTaskInfo[]>;
}

export const DEFAULT_COLUMNS: ColumnConfig[] = [
  { id: 'queue', title: 'Черга', color: 'slate' },
  { id: 'in_progress_object', title: "В роботі — об'єкт", color: 'blue' },
  { id: 'in_progress_conclusion', title: 'В роботі — висновок', color: 'purple' },
  { id: 'pause', title: 'Пауза', color: 'amber' },
  { id: 'done', title: 'Завершено', color: 'emerald' }
];
