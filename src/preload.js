const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getData: () => ipcRenderer.invoke('get-data'),
  getTask: (id) => ipcRenderer.invoke('get-task', id),
  saveTask: (task) => ipcRenderer.invoke('save-task', task),
  deleteTask: (id) => ipcRenderer.invoke('delete-task', id),
  markDone: (id) => ipcRenderer.invoke('mark-done', id),
  snooze: (id, minutes) => ipcRenderer.invoke('snooze', id, minutes),
  dismiss: (id) => ipcRenderer.invoke('dismiss', id),
  saveSettings: (s) => ipcRenderer.invoke('save-settings', s),
  exportExcel: (payload) => ipcRenderer.invoke('export-excel', payload),
  onDataChanged: (cb) => ipcRenderer.on('data-changed', cb),
});
