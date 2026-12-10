import { ColumnColor, UrgencyMode } from '../../shared/types';

export interface ColumnColorPreset {
  id: ColumnColor;
  label: string;
  accent: string;
  headerBg: string;
  columnBg: string;
  border: string;
}

export const COLUMN_COLOR_PRESETS: Record<ColumnColor, ColumnColorPreset> = {
  slate: {
    id: 'slate',
    label: 'Графіт',
    accent: '#64748B',
    headerBg: 'rgba(100, 116, 139, 0.12)',
    columnBg: '#161A23',
    border: 'rgba(148, 163, 184, 0.14)'
  },
  blue: {
    id: 'blue',
    label: 'Синій',
    accent: '#3B82F6',
    headerBg: 'rgba(59, 130, 246, 0.14)',
    columnBg: '#151B28',
    border: 'rgba(59, 130, 246, 0.24)'
  },
  purple: {
    id: 'purple',
    label: 'Фіолетовий',
    accent: '#A855F7',
    headerBg: 'rgba(168, 85, 247, 0.14)',
    columnBg: '#191726',
    border: 'rgba(168, 85, 247, 0.24)'
  },
  amber: {
    id: 'amber',
    label: 'Бурштин',
    accent: '#F59E0B',
    headerBg: 'rgba(245, 158, 11, 0.14)',
    columnBg: '#1C1A16',
    border: 'rgba(245, 158, 11, 0.24)'
  },
  emerald: {
    id: 'emerald',
    label: 'Смарагд',
    accent: '#10B981',
    headerBg: 'rgba(16, 185, 129, 0.14)',
    columnBg: '#141E1B',
    border: 'rgba(16, 185, 129, 0.24)'
  },
  cyan: {
    id: 'cyan',
    label: 'Бірюза',
    accent: '#06B6D4',
    headerBg: 'rgba(6, 182, 212, 0.14)',
    columnBg: '#141D24',
    border: 'rgba(6, 182, 212, 0.24)'
  },
  rose: {
    id: 'rose',
    label: 'Бордо',
    accent: '#F43F5E',
    headerBg: 'rgba(244, 63, 94, 0.14)',
    columnBg: '#1E161B',
    border: 'rgba(244, 63, 94, 0.24)'
  }
};

export const COLUMN_COLOR_LIST: ColumnColorPreset[] = Object.values(COLUMN_COLOR_PRESETS);

export const URGENCY_OPTIONS: { value: UrgencyMode; label: string; dotColor: string }[] = [
  { value: 'auto', label: 'Авто (від дедлайну)', dotColor: '#60A5FA' },
  { value: 'yellow', label: 'Жовтий', dotColor: '#EAB308' },
  { value: 'red', label: 'Червоний', dotColor: '#EF4444' },
  { value: 'green', label: 'Зелений', dotColor: '#22C55E' }
];
