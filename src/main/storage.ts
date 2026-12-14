import { app } from 'electron';
import fs from 'fs/promises';
import path from 'path';
import { BoardData, DEFAULT_COLUMNS, TaskCard, UrgencyMode } from '../shared/types';

const DATA_FILENAME = 'canban-data.json';

/** Приводить збережене значення кольору картки до актуальної схеми (жовтий/червоний/зелений) */
function normalizeUrgency(value: unknown): UrgencyMode {
  if (value === 'yellow' || value === 'red' || value === 'green') return value;
  // Старі значення: normal -> авто, medium -> жовтий, high/critical -> червоний
  if (value === 'medium') return 'yellow';
  if (value === 'high' || value === 'critical') return 'red';
  return 'auto';
}

function getDataFilePath(): string {
  return path.join(app.getPath('userData'), DATA_FILENAME);
}

function offsetDateISO(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createInitialBoardData(): BoardData {
  const now = new Date().toISOString();
  const currentYear = new Date().getFullYear();
  const sampleTasks: TaskCard[] = [
    {
      id: 'sample-1',
      title: 'ЖК Сонячний, вул. Лесі Українки 14',
      kp: '',
      notes: 'Повний огляд та фотофіксація фасаду',
      year: currentYear,
      columnId: 'queue',
      deadline: offsetDateISO(-1),
      hasTerms: true,
      urgency: 'auto',
      order: 0,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'sample-2',
      title: 'БЦ Арена, корпус Б — первинні документи',
      kp: '',
      notes: '',
      year: currentYear,
      columnId: 'queue',
      deadline: offsetDateISO(1),
      hasTerms: false,
      urgency: 'auto',
      order: 1,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'sample-3',
      title: 'Котедж с. Лісники — технічний обмір',
      kp: '',
      notes: '',
      year: 2025,
      columnId: 'queue',
      deadline: offsetDateISO(4),
      hasTerms: true,
      urgency: 'auto',
      order: 2,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'sample-4',
      title: 'Оцінка складу №4, промзона Північна',
      kp: '',
      notes: 'Об’єкт обстежено, залишилось звірити площу',
      year: 2025,
      columnId: 'in_progress_object',
      deadline: offsetDateISO(1),
      hasTerms: false,
      urgency: 'auto',
      order: 0,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'sample-5',
      title: 'Офіс Київ, вул. Хрещатик 22',
      kp: '',
      notes: 'Узгодження фінальної таблиці розрахунків',
      year: 2023,
      columnId: 'in_progress_conclusion',
      deadline: offsetDateISO(3),
      hasTerms: false,
      urgency: 'auto',
      order: 0,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'sample-6',
      title: 'Будівництво ТРЦ — очікування довідки БТІ',
      kp: '',
      notes: 'Призупинено до отримання плану поверху',
      year: 2023,
      columnId: 'pause',
      deadline: offsetDateISO(7),
      hasTerms: false,
      urgency: 'auto',
      order: 0,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'sample-7',
      title: 'Експертиза об’єкта — вул. Садова 9',
      kp: '',
      notes: 'Висновок передано замовнику',
      year: 2023,
      columnId: 'done',
      deadline: offsetDateISO(-2),
      hasTerms: false,
      urgency: 'auto',
      order: 0,
      createdAt: now,
      updatedAt: now
    }
  ];

  return {
    version: 1,
    columns: DEFAULT_COLUMNS.map((col) => ({ ...col })),
    tasks: sampleTasks
  };
}

export function normalizeBoardData(raw: unknown): BoardData {
  if (!raw || typeof raw !== 'object') {
    return createInitialBoardData();
  }

  const candidate = raw as Partial<BoardData>;
  const columnMap = new Map(DEFAULT_COLUMNS.map((c) => [c.id, { ...c }]));

  if (Array.isArray(candidate.columns)) {
    for (const col of candidate.columns) {
      if (col && typeof col.id === 'string' && columnMap.has(col.id as typeof DEFAULT_COLUMNS[number]['id'])) {
        const base = columnMap.get(col.id as typeof DEFAULT_COLUMNS[number]['id'])!;
        columnMap.set(base.id, {
          id: base.id,
          title: typeof col.title === 'string' && col.title.trim() ? col.title.trim() : base.title,
          color: typeof col.color === 'string' ? col.color : base.color
        });
      }
    }
  }

  const validColumnIds = new Set(DEFAULT_COLUMNS.map((c) => c.id));
  const tasks: TaskCard[] = Array.isArray(candidate.tasks)
    ? candidate.tasks
        .filter((t): t is TaskCard => Boolean(t && typeof t.id === 'string' && typeof t.title === 'string'))
        .map((t, index) => {
          const validDeadline =
            typeof t.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.deadline)
              ? t.deadline
              : null;
          const inferredYear =
            typeof t.year === 'number' && t.year >= 2000 && t.year <= 2100
              ? t.year
              : validDeadline
                ? Number(validDeadline.slice(0, 4))
                : new Date().getFullYear();

          return {
            id: t.id,
            title: t.title,
            kp: typeof t.kp === 'string' ? t.kp : '',
            notes: typeof t.notes === 'string' ? t.notes : '',
            year: inferredYear,
            columnId: validColumnIds.has(t.columnId) ? t.columnId : 'queue',
            deadline: validDeadline,
            hasTerms: Boolean(t.hasTerms),
            urgency: normalizeUrgency(t.urgency),
            order: typeof t.order === 'number' ? t.order : index,
            createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
            updatedAt: typeof t.updatedAt === 'string' ? t.updatedAt : new Date().toISOString()
          };
        })
    : [];

  return {
    version: 1,
    columns: DEFAULT_COLUMNS.map((c) => columnMap.get(c.id)!),
    tasks
  };
}

export async function loadBoardData(): Promise<BoardData> {
  const filePath = getDataFilePath();
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return normalizeBoardData(JSON.parse(content));
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      const initial = createInitialBoardData();
      await saveBoardData(initial);
      return initial;
    }

    // Спроба відновлення з резервної копії
    try {
      const bakContent = await fs.readFile(`${filePath}.bak`, 'utf-8');
      return normalizeBoardData(JSON.parse(bakContent));
    } catch {
      return createInitialBoardData();
    }
  }
}

export async function saveBoardData(data: BoardData): Promise<boolean> {
  const filePath = getDataFilePath();
  const dir = path.dirname(filePath);
  const tmpPath = `${filePath}.tmp`;
  const bakPath = `${filePath}.bak`;

  await fs.mkdir(dir, { recursive: true });
  const serialized = JSON.stringify(data, null, 2);
  await fs.writeFile(tmpPath, serialized, 'utf-8');

  try {
    await fs.access(filePath);
    await fs.copyFile(filePath, bakPath);
  } catch {
    // Перше збереження — попереднього файлу ще немає
  }

  await fs.rename(tmpPath, filePath);
  return true;
}
