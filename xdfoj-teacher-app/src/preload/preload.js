const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getApiBaseUrl: () => ipcRenderer.invoke('get-api-base-url'),
  showError: (title, message) => ipcRenderer.invoke('show-error', title, message),
  showSuccess: (title, message) => ipcRenderer.invoke('show-success', title, message),
  platform: process.platform
});
