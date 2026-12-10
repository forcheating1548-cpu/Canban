import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { ColumnId, TaskCard as TaskCardType } from '../shared/types';
import { Column } from './components/Column';
import { DailyTasksModal } from './components/DailyTasksModal';
import { TaskCard } from './components/TaskCard';
import { TaskModal } from './components/TaskModal';
import { BoardFilterMode, TopBar } from './components/TopBar';
import { useBoard } from './hooks/useBoard';
import { getEffectiveUrgency } from './utils/urgency';

export const App: React.FC = () => {
  const {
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
  } = useBoard();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<BoardFilterMode>('all');
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskCardType | null>(null);
  const [dailyModalOpen, setDailyModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 4
      }
    })
  );

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTasksByColumn = useMemo(() => {
    const grouped = new Map<ColumnId, TaskCardType[]>();
    const totals = new Map<ColumnId, number>();

    for (const col of board.columns) {
      grouped.set(col.id, []);
      totals.set(col.id, 0);
    }

    const sortedAll = [...board.tasks].sort((a, b) => a.order - b.order);

    for (const task of sortedAll) {
      totals.set(task.columnId, (totals.get(task.columnId) ?? 0) + 1);

      if (normalizedQuery) {
        const hay = `${task.kp} ${task.title} ${task.notes}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) continue;
      }

      if (filterMode === 'terms' && !task.hasTerms) continue;
      if (filterMode === 'urgent') {
        const eff = getEffectiveUrgency(task);
        if (eff !== 'yellow' && eff !== 'red') continue;
      }

      grouped.get(task.columnId)?.push(task);
    }

    return { grouped, totals };
  }, [board.columns, board.tasks, normalizedQuery, filterMode]);

  const activeTask = useMemo(
    () => board.tasks.find((t) => t.id === activeTaskId) ?? null,
    [board.tasks, activeTaskId]
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveTaskId(String(event.active.id));
  };

  // Миттєво переносимо картку в стовпець під курсором, щоб ціль завжди
  // підсвічувався і drop-зона стовпця завжди актуальна
  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const draggedId = String(active.id);
    const overId = String(over.id);

    const draggedTask = board.tasks.find((t) => t.id === draggedId);
    if (!draggedTask) return;

    const overColumn = board.columns.find((c) => c.id === overId);
    if (overColumn && draggedTask.columnId !== overColumn.id) {
      updateTask(draggedId, { columnId: overColumn.id });
      return;
    }

    const overTask = board.tasks.find((t) => t.id === overId);
    if (overTask && overTask.id !== draggedId && overTask.columnId !== draggedTask.columnId) {
      updateTask(draggedId, { columnId: overTask.columnId });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTaskId(null);
    if (!over) return;

    const draggedId = String(active.id);
    const overId = String(over.id);

    const isColumnTarget = board.columns.some((c) => c.id === overId);
    if (isColumnTarget) {
      moveOrReorderTask(draggedId, overId as ColumnId);
      return;
    }

    const overTask = board.tasks.find((t) => t.id === overId);
    if (overTask && overTask.id !== draggedId) {
      moveOrReorderTask(draggedId, overTask.columnId, overTask.id);
    }
  };

  const handleExportBackup = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.exportBackup(board);
    if (res.ok) showToast('Резервну копію збережено');
    else if (!res.canceled) showToast(res.error ?? 'Помилка експорту');
  };

  const handleImportBackup = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.importBackup();
    if (res.ok && res.data) {
      replaceBoard(res.data);
      showToast('Дані успішно відновлено');
    } else if (!res.canceled) {
      showToast(res.error ?? 'Помилка імпорту');
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <span>Завантаження дошки Canban...</span>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <TopBar
        totalTasks={board.tasks.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterMode={filterMode}
        onFilterModeChange={setFilterMode}
        autostart={autostart}
        onToggleAutostart={(enabled) => void toggleAutostart(enabled)}
        onAddClick={() => {
          setEditingTask(null);
          setModalOpen(true);
        }}
        onQuickReminderClick={() => setDailyModalOpen(true)}
        onExportBackup={() => void handleExportBackup()}
        onImportBackup={() => void handleImportBackup()}
        statusMessage={statusMessage}
      />

      <main className="board-container">
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveTaskId(null)}
        >
          <div className="board-columns">
            {board.columns.map((column) => (
              <Column
                key={column.id}
                column={column}
                tasks={filteredTasksByColumn.grouped.get(column.id) ?? []}
                totalInColumn={filteredTasksByColumn.totals.get(column.id) ?? 0}
                onQuickAdd={(colId, title) =>
                  addTask({
                    columnId: colId,
                    title,
                    kp: '',
                    year: new Date().getFullYear()
                  })
                }
                onUpdateTask={updateTask}
                onEditTask={(task) => {
                  setEditingTask(task);
                  setModalOpen(true);
                }}
                onDeleteTask={deleteTask}
                onChangeColumnColor={setColumnColor}
                onSortByDeadline={sortColumnByDeadline}
              />
            ))}
          </div>

          <DragOverlay>
            {activeTask ? (
              <TaskCard
                task={activeTask}
                isOverlay
                onUpdate={() => {}}
                onEdit={() => {}}
                onDelete={() => {}}
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>

      <TaskModal
        open={modalOpen}
        columns={board.columns}
        initialTask={editingTask}
        defaultYear={new Date().getFullYear()}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={(payload) => {
          if (payload.id) {
            updateTask(payload.id, {
              title: payload.title,
              kp: payload.kp,
              notes: payload.notes,
              year: payload.year,
              columnId: payload.columnId,
              deadline: payload.deadline,
              hasTerms: payload.hasTerms,
              urgency: payload.urgency
            });
          } else {
            addTask(payload);
          }
        }}
        onDelete={deleteTask}
      />

      <DailyTasksModal
        open={dailyModalOpen}
        onClose={() => setDailyModalOpen(false)}
        onAdd={async (text, date) => {
          if (window.electronAPI) {
            await window.electronAPI.addDailyTask(text, date);
          }
        }}
        onToggle={async (taskId, done) => {
          if (window.electronAPI) {
            await window.electronAPI.toggleDailyTask(taskId, done);
          }
        }}
      />
    </div>
  );
};
