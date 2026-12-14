import { contextBridge, ipcRenderer } from 'electron';
import { BoardData, ElectronAPI } from '../shared/types';

const electronAPI: ElectronAPI = {
  loadBoard: () => ipcRenderer.invoke('board:load'),
  saveBoard: (data: BoardData) => ipcRenderer.invoke('board:save', data),
  getAutostart: () => ipcRenderer.invoke('app:get-autostart'),
  setAutostart: (enabled: boolean) => ipcRenderer.invoke('app:set-autostart', enabled),
  exportBackup: (data: BoardData) => ipcRenderer.invoke('board:export-backup', data),
  importBackup: () => ipcRenderer.invoke('board:import-backup'),
  listDailyTasks: () => ipcRenderer.invoke('daily:list'),
  addDailyTask: (text: string, date: string) => ipcRenderer.invoke('daily:add', text, date),
  addDailyTasks: (texts: string[], date: string) => ipcRenderer.invoke('daily:add-batch', texts, date),
  toggleDailyTask: (taskId: string, done: boolean) => ipcRenderer.invoke('daily:toggle', taskId, done),
  listDailyArchive: () => ipcRenderer.invoke('daily:archive')
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
