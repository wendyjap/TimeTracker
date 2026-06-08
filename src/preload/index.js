import { contextBridge, ipcRenderer } from 'electron';

// A small, explicit bridge. The renderer never touches Node or the file
// system directly — it asks the main process to do it through these calls.
contextBridge.exposeInMainWorld('api', {
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (data) => ipcRenderer.invoke('data:save', data),
  revealData: () => ipcRenderer.invoke('data:reveal'),
  exportData: (data) => ipcRenderer.invoke('data:export', data),
  importData: () => ipcRenderer.invoke('data:import'),
  saveInvoice: (payload) => ipcRenderer.invoke('invoice:save', payload)
});
