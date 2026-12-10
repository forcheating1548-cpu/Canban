import { EffectiveUrgency, TaskCard } from '../../shared/types';

export function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysUntilDeadline(deadline: string | null): number | null {
  if (!deadline) return null;
  const parts = deadline.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  target.setHours(0, 0, 0, 0);

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Обчислює ефективний колір картки.
 * Ручні кольори: жовтий, червоний, зелений. 'auto' — від дедлайну.
 */
export function getEffectiveUrgency(task: TaskCard): EffectiveUrgency {
  if (task.urgency !== 'auto') {
    return task.urgency;
  }

  if (task.columnId === 'done') {
    return 'done';
  }

  const days = getDaysUntilDeadline(task.deadline);
  if (days === null) return 'normal';
  if (days <= 4) return 'yellow';
  return 'normal';
}

export function formatShortDate(deadline: string | null): string {
  if (!deadline) return '';
  const [, month, day] = deadline.split('-');
  if (!month || !day) return deadline;
  return `${day}.${month}`;
}

export function formatFullDate(deadline: string | null): string {
  if (!deadline) return 'Без дедлайну';
  const [year, month, day] = deadline.split('-');
  if (!year || !month || !day) return deadline;
  return `${day}.${month}.${year}`;
}

export function getRelativeDeadlineText(deadline: string | null): string {
  const days = getDaysUntilDeadline(deadline);
  if (days === null) return 'Дедлайн не задано';
  if (days < -1) return `Прострочено на ${Math.abs(days)} дн.`;
  if (days === -1) return 'Прострочено на 1 день';
  if (days === 0) return 'Сьогодні';
  if (days === 1) return 'Завтра';
  return `Через ${days} дн.`;
}
