import { app, BrowserWindow, ipcMain } from 'electron';
import fs from 'fs/promises';
import path from 'path';

export interface DailyTask {
  id: string;
  text: string;
  date: string; // YYYY-MM-DD
  done: boolean;
}

const DAILY_FILENAME = 'canban-daily.json';

function getDailyFilePath(): string {
  return path.join(app.getPath('userData'), DAILY_FILENAME);
}

async function loadDaily(): Promise<DailyTask[]> {
  try {
    const content = await fs.readFile(getDailyFilePath(), 'utf-8');
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (t): t is DailyTask =>
        Boolean(t && typeof t.id === 'string' && typeof t.text === 'string' && typeof t.date === 'string')
    );
  } catch {
    return [];
  }
}

async function saveDaily(items: DailyTask[]): Promise<void> {
  const dir = path.dirname(getDailyFilePath());
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(getDailyFilePath(), JSON.stringify(items, null, 2), 'utf-8');
}

function getArchiveFilePath(): string {
  return path.join(app.getPath('userData'), 'canban-daily-archive.json');
}

async function archiveDailyTasks(items: DailyTask[]): Promise<void> {
  try {
    let archive: DailyTask[] = [];
    try {
      const content = await fs.readFile(getArchiveFilePath(), 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) archive = parsed;
    } catch {
      archive = [];
    }
    archive.push(...items);
    const dir = path.dirname(getArchiveFilePath());
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(getArchiveFilePath(), JSON.stringify(archive, null, 2), 'utf-8');
  } catch {
    // Якщо архівувати не вийшло — не ламаємо основний потік
  }
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

let popupWindow: BrowserWindow | null = null;
let checkTimer: NodeJS.Timeout | null = null;
let lastPopupDate = '';

function showDailyPopup(tasks: DailyTask[]): void {
  if (popupWindow && !popupWindow.isDestroyed()) {
    popupWindow.focus();
    return;
  }

  popupWindow = new BrowserWindow({
    width: 460,
    height: 520,
    minWidth: 340,
    minHeight: 320,
    backgroundColor: '#0F1117',
    title: 'Canban — Завдання на сьогодні',
    autoHideMenuBar: true,
    alwaysOnTop: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  const payload = JSON.stringify(
    tasks.map((t) => ({ id: t.id, text: t.text, done: t.done }))
  );
  popupWindow.loadURL(
    `data:text/html;charset=utf-8,${encodeURIComponent(buildPopupHtml(payload))}`
  );

  popupWindow.on('closed', () => {
    popupWindow = null;
  });
}

function buildPopupHtml(tasksJson: string): string {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8">
<title>Завдання на сьогодні</title>
<style>
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    background: #0d1017;
    color: #e8edf5;
    font-family: 'Segoe UI', sans-serif;
    display: flex;
    flex-direction: column;
    padding: 20px;
  }
  h1 { font-size: 16px; margin: 0 0 4px; }
  .sub { font-size: 12px; color: #9aa5b8; margin-bottom: 14px; }
  ul {
    flex: 1;
    margin: 0 0 14px;
    padding: 0;
    list-style: none;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  li {
    background: #1a202c;
    border: 1px solid rgba(148,163,184,0.18);
    border-radius: 8px;
    padding: 9px 12px;
    font-size: 13.5px;
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
  }
  li:hover { border-color: rgba(59,130,246,0.5); }
  li.done { opacity: 0.55; }
  li.done .txt { text-decoration: line-through; }
  input[type="checkbox"] {
    width: 16px;
    height: 16px;
    accent-color: #3b82f6;
    cursor: pointer;
    flex-shrink: 0;
  }
  .empty { color: #6c788e; font-size: 13px; cursor: default; }
  .empty:hover { border-color: rgba(148,163,184,0.18); }
  button {
    align-self: flex-end;
    background: #3b82f6;
    color: #fff;
    border: none;
    border-radius: 7px;
    padding: 8px 18px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  button:hover { background: #2563eb; }
</style>
</head>
<body>
  <h1>📋 Завдання на сьогодні</h1>
  <div class="sub" id="date"></div>
  <ul id="list"></ul>
  <button onclick="window.close()">Закрити</button>
  <script>
    const tasks = ${tasksJson};
    const list = document.getElementById('list');
    const now = new Date();
    document.getElementById('date').textContent = now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (tasks.length === 0) {
      list.innerHTML = '<li class="empty">Завдань на сьогодні немає</li>';
    } else {
      for (const t of tasks) {
        const li = document.createElement('li');
        if (t.done) li.classList.add('done');
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = t.done;
        cb.addEventListener('change', () => {
          window.chrome.webview ? null : null;
          window.location.hash = t.id + (cb.checked ? ':done' : ':undone');
        });
        const span = document.createElement('span');
        span.className = 'txt';
        span.textContent = t.text;
        li.appendChild(cb);
        li.appendChild(span);
        list.appendChild(li);
      }
    }
  </script>
</body>
</html>`;
}

async function checkDaily(): Promise<void> {
  const today = todayISO();
  let items = await loadDaily();

  // Перенос невиконаних завдань з минулих днів на сьогодні
  let changed = false;
  for (const item of items) {
    if (!item.done && item.date < today) {
      item.date = today;
      changed = true;
    }
  }

  // Виконані завдання минулих днів прибираємо зі списку (архівуємо в окремий файл)
  const archived = items.filter((t) => t.done && t.date < today);
  if (archived.length > 0) {
    await archiveDailyTasks(archived);
    items = items.filter((t) => !(t.done && t.date < today));
    changed = true;
  }

  if (changed) {
    await saveDaily(items);
  }

  const todayTasks = items.filter((t) => t.date === today);
  const hasUndone = todayTasks.some((t) => !t.done);

  // Автопопап один раз за день, якщо є невиконані завдання
  if (hasUndone && lastPopupDate !== today) {
    lastPopupDate = today;
    showDailyPopup(todayTasks);
  }
}

function scheduleCheck(): void {
  if (checkTimer) clearTimeout(checkTimer);
  const tick = () => {
    void checkDaily();
    checkTimer = setTimeout(tick, 30_000);
  };
  tick();
}

export function registerDailyHandlers(): void {
  ipcMain.handle('daily:list', async () => {
    const today = todayISO();
    let items = await loadDaily();

    // Перенос невиконаних на сьогодні + архівація виконаних минулих днів
    let changed = false;
    for (const item of items) {
      if (!item.done && item.date < today) {
        item.date = today;
        changed = true;
      }
    }
    const archived = items.filter((t) => t.done && t.date < today);
    if (archived.length > 0) {
      await archiveDailyTasks(archived);
      items = items.filter((t) => !(t.done && t.date < today));
      changed = true;
    }
    if (changed) await saveDaily(items);

    return items.filter((t) => t.date === today);
  });

  ipcMain.handle('daily:add', async (_event, text: string, date: string) => {
    const items = await loadDaily();
    items.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: text.trim(),
      date,
      done: false
    });
    await saveDaily(items);
    return true;
  });

  ipcMain.handle('daily:add-batch', async (_event, texts: string[], date: string) => {
    if (!Array.isArray(texts) || texts.length === 0) return true;
    const items = await loadDaily();
    const now = Date.now();
    texts.forEach((text, idx) => {
      items.push({
        id: `${now}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        text: String(text).trim(),
        date,
        done: false
      });
    });
    await saveDaily(items);
    return true;
  });

  ipcMain.handle('daily:toggle', async (_event, taskId: string, done: boolean) => {
    const items = await loadDaily();
    const item = items.find((t) => t.id === taskId);
    if (item) {
      item.done = done;
      await saveDaily(items);
    }
    return true;
  });

  ipcMain.handle('daily:archive', async () => {
    try {
      const content = await fs.readFile(getArchiveFilePath(), 'utf-8');
      const parsed = JSON.parse(content);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (t): t is DailyTask =>
            Boolean(t && typeof t.id === 'string' && typeof t.text === 'string' && typeof t.date === 'string')
        )
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    } catch {
      return [];
    }
  });

  scheduleCheck();
}