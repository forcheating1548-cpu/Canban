import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BoardData,
  ColumnColor,
  ColumnId,
  DEFAULT_COLUMNS,
  TaskCard,
  UrgencyMode
} from '../../shared/types';

const FALLBACK_STORAGE_KEY = 'canban-board-fallback-v1';

function createFallbackBoard(): BoardData {
  return {
    version: 1,
    columns: DEFAULT_COLUMNS.map((c) => ({ ...c })),
    tasks: []
  };
}

export interface NewTaskInput {
  title: string;
  kp?: string;
  notes?: string;
  year?: number;
  columnId?: ColumnId;
  deadline?: string | null;
  hasTerms?: boolean;
  urgency?: UrgencyMode;
}

export function useBoard() {
  const [board, setBoard] = useState<BoardData>(() => createFallbackBoard());
  const [loading, setLoading] = useState(true);
  const [autostart, setAutostartState] = useState(false);
  const saveTimerRef = useRef<number | null>(null);
  const latestBoardRef = useRef<BoardData>(board);

  latestBoardRef.current = board;

  const persistNow = useCallback(async (data: BoardData) => {
    if (window.electronAPI) {
      await window.electronAPI.saveBoard(data);
    } else {
      localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(data));
    }
  }, []);

  const scheduleSave = useCallback(
    (nextBoard: BoardData) => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        void persistNow(nextBoard);
      }, 150);
    },
    [persistNow]
  );

  const updateBoard = useCallback(
    (updater: (prev: BoardData) => BoardData) => {
      setBoard((prev) => {
        const next = updater(prev);
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave]
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        if (window.electronAPI) {
          const [loaded, auto] = await Promise.all([
            window.electronAPI.loadBoard(),
            window.electronAPI.getAutostart()
          ]);
          if (mounted) {
            setBoard(loaded);
            setAutostartState(auto);
          }
        } else {
          const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
          if (raw && mounted) {
            setBoard(JSON.parse(raw) as BoardData);
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void init();

    const handleBeforeUnload = () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        void persistNow(latestBoardRef.current);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      mounted = false;
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [persistNow]);

  const toggleAutostart = useCallback(async (enabled: boolean) => {
    if (window.electronAPI) {
      const actual = await window.electronAPI.setAutostart(enabled);
      setAutostartState(actual);
    } else {
      setAutostartState(enabled);
    }
  }, []);

  const addTask = useCallback(
    (input: NewTaskInput) => {
      const title = input.title.trim();
      if (!title) return;
      const now = new Date().toISOString();
      const targetColumn = input.columnId ?? 'queue';

      updateBoard((prev) => {
        const colTasks = prev.tasks.filter((t) => t.columnId === targetColumn);
        const minOrder = colTasks.reduce((min, t) => Math.min(min, t.order), 0);
        const newTask: TaskCard = {
          id: crypto.randomUUID ? crypto.randomUUID() : `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title,
          kp: input.kp?.trim() ?? '',
          notes: input.notes?.trim() ?? '',
          year: input.year ?? new Date().getFullYear(),
          columnId: targetColumn,
          deadline: input.deadline ?? null,
          hasTerms: Boolean(input.hasTerms),
          urgency: input.urgency ?? 'auto',
          order: colTasks.length === 0 ? 0 : minOrder - 1,
          createdAt: now,
          updatedAt: now
        };
        return {
          ...prev,
          tasks: [newTask, ...prev.tasks]
        };
      });
    },
    [updateBoard]
  );

  const updateTask = useCallback(
    (taskId: string, patch: Partial<Omit<TaskCard, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      updateBoard((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, ...patch, updatedAt: now } : t
        )
      }));
    },
    [updateBoard]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      updateBoard((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId)
      }));
    },
    [updateBoard]
  );

  const setColumnColor = useCallback(
    (columnId: ColumnId, color: ColumnColor) => {
      updateBoard((prev) => ({
        ...prev,
        columns: prev.columns.map((col) =>
          col.id === columnId ? { ...col, color } : col
        )
      }));
    },
    [updateBoard]
  );

  const sortColumnByDeadline = useCallback(
    (columnId: ColumnId) => {
      updateBoard((prev) => {
        const inCol = prev.tasks
          .filter((t) => t.columnId === columnId)
          .sort((a, b) => {
            if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
            if (a.deadline) return -1;
            if (b.deadline) return 1;
            return a.order - b.order;
          })
          .map((t, index) => ({ ...t, order: index }));

        const orderMap = new Map(inCol.map((t) => [t.id, t.order]));
        return {
          ...prev,
          tasks: prev.tasks.map((t) =>
            orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id)! } : t
          )
        };
      });
    },
    [updateBoard]
  );

  const moveOrReorderTask = useCallback(
    (activeId: string, targetColumnId: ColumnId, overTaskId?: string) => {
      updateBoard((prev) => {
        const activeTask = prev.tasks.find((t) => t.id === activeId);
        if (!activeTask) return prev;

        const now = new Date().toISOString();
        const remaining = prev.tasks.filter((t) => t.id !== activeId);
        const destTasks = remaining
          .filter((t) => t.columnId === targetColumnId)
          .sort((a, b) => a.order - b.order);

        let insertIndex = destTasks.length;
        if (overTaskId) {
          const foundIdx = destTasks.findIndex((t) => t.id === overTaskId);
          if (foundIdx !== -1) insertIndex = foundIdx;
        }

        const updatedActive: TaskCard = {
          ...activeTask,
          columnId: targetColumnId,
          updatedAt: now
        };
        destTasks.splice(insertIndex, 0, updatedActive);

        const reindexedDest = new Map(
          destTasks.map((t, idx) => [t.id, { ...t, order: idx }])
        );

        const nextTasks = remaining
          .filter((t) => t.columnId !== targetColumnId)
          .concat(Array.from(reindexedDest.values()));

        return {
          ...prev,
          tasks: nextTasks
        };
      });
    },
    [updateBoard]
  );

  const replaceBoard = useCallback(
    (nextBoard: BoardData) => {
      setBoard(nextBoard);
      void persistNow(nextBoard);
    },
    [persistNow]
  );

  return {
    board,
    loading,
    autostart,
    toggleAutostart,
    addTask,
    updateTask,
    deleteTask,
    setColumnColor,
    sortColumnByDeadline,
    moveOrReorderTask,
    replaceBoard
  };
}
