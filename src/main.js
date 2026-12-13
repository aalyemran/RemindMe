const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, dialog, screen, shell, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const os = require('os');
const { STRINGS } = require('./i18n');

const APP_NAME = 'RemindMe';
const ICON = path.join(__dirname, '..', 'assets', 'icon.png');
// Multi-size .ico so Windows picks a sharp tray icon at every display scale. Windows loads it
// straight from disk, so the packaged app keeps it outside app.asar (see "asarUnpack").
const TRAY_ICON = path.join(__dirname, '..', 'assets', 'tray.ico').replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep);
const CHECK_EVERY_MS = 10 * 1000;
// Microsoft Store (MSIX) builds: Windows manages auto-start through the package's StartupTask.
const IS_STORE = !!process.windowsStore;

let mainWindow = null;
let tray = null;
let quitting = false;
const reminderWindows = new Map(); // taskId -> BrowserWindow

// ---------- Storage ----------
const dataFile = () => path.join(app.getPath('userData'), 'data.json');
let db = { tasks: [], log: [], settings: { priorityEnabled: false, autoStart: true, language: null } };
const S = () => STRINGS[db.settings.language] || STRINGS.ar;

// Chromium picks the language of built-in controls (date/time pickers, confirm buttons)
// once at startup, so apply the saved language before the app is ready.
const CHROMIUM_LANG = { ar: 'ar', en: 'en-GB' };
let startupLanguage = null;
try {
  startupLanguage = JSON.parse(fs.readFileSync(dataFile(), 'utf8')).settings.language;
} catch (_) { /* first run: system language */ }
if (CHROMIUM_LANG[startupLanguage]) app.commandLine.appendSwitch('lang', CHROMIUM_LANG[startupLanguage]);

function loadDb() {
  let text = null;
  try { text = fs.readFileSync(dataFile(), 'utf8'); } catch (_) { /* first run */ }
  if (text != null) {
    try {
      const raw = JSON.parse(text);
      db = {
        tasks: raw.tasks || [],
        log: raw.log || [],
        settings: { ...db.settings, ...(raw.settings || {}) },
      };
    } catch (_) {
      // Damaged file: keep a copy so the next save doesn't wipe the user's tasks for good.
      const backup = dataFile().replace(/\.json$/, `-damaged-${Date.now()}.json`);
      try { fs.copyFileSync(dataFile(), backup); } catch (_) { /* ignore */ }
    }
  }
  if (!STRINGS[db.settings.language]) {
    db.settings.language = app.getLocale().toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }
}

function saveDb() {
  const file = dataFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, file);
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('data-changed');
}

// ---------- Repeat helpers ----------
// dayOfMonth: the day a monthly task was set for, so the 31st becomes 28/29 Feb and then 31 Mar again
// (plain setMonth would turn 31 Jan into 3 Mar and drift for good).
function addInterval(date, repeat, dayOfMonth) {
  const d = new Date(date);
  if (repeat === 'daily') d.setDate(d.getDate() + 1);
  else if (repeat === 'weekly') d.setDate(d.getDate() + 7);
  else if (repeat === 'monthly') {
    const day = dayOfMonth || d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + 1);
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, lastDay));
  }
  return d;
}

// Next occurrence strictly in the future.
function nextOccurrence(task) {
  let d = new Date(task.remindAt);
  const now = Date.now();
  do { d = addInterval(d, task.repeat, task.monthDay); } while (d.getTime() <= now);
  return d.toISOString();
}

// ---------- Task actions ----------
function findTask(id) { return db.tasks.find(t => t.id === id); }

function markDone(id) {
  const t = findTask(id);
  if (!t || t.status === 'done') return;
  db.log.push({
    id: crypto.randomUUID(),
    taskId: t.id,
    title: t.title,
    details: t.details,
    repeat: t.repeat,
    priority: t.priority,
    scheduledAt: t.remindAt,
    completedAt: new Date().toISOString(),
  });
  if (t.repeat && t.repeat !== 'none') {
    t.remindAt = nextOccurrence(t);
    t.notified = false;
    t.snoozeUntil = null;
  } else {
    t.status = 'done';
    t.completedAt = new Date().toISOString();
    t.notified = true;
    t.snoozeUntil = null;
  }
  saveDb();
}

// Tomorrow at the task's own time of day (a 09:00 task snoozed at 09:05 comes back tomorrow at 09:00).
function tomorrowAt(task) {
  const at = new Date(task.remindAt);
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(at.getHours(), at.getMinutes(), 0, 0);
  return d;
}

function snooze(id, minutes) {
  const t = findTask(id);
  if (!t) return;
  const until = minutes === 'tomorrow' ? tomorrowAt(t) : new Date(Date.now() + Number(minutes) * 60000);
  if (isNaN(until)) return;
  t.snoozeUntil = until.toISOString();
  t.notified = false;
  saveDb();
}

function dismiss(id) {
  const t = findTask(id);
  if (!t) return;
  t.snoozeUntil = null;
  if (t.repeat && t.repeat !== 'none') {
    // skip this occurrence, keep the schedule going
    t.remindAt = nextOccurrence(t);
    t.notified = false;
  } else {
    t.notified = true; // stays pending -> shown as overdue
  }
  saveDb();
}

// ---------- Scheduler ----------
function dueTime(t) { return new Date(t.snoozeUntil || t.remindAt).getTime(); }

function checkReminders() {
  const now = Date.now();
  for (const t of db.tasks) {
    if (t.status !== 'pending' || t.notified) continue;
    if (dueTime(t) <= now) {
      t.notified = true;
      saveDb();
      showReminder(t);
    }
  }
}

function showReminder(task) {
  const existing = reminderWindows.get(task.id);
  if (existing && !existing.isDestroyed()) existing.destroy();

  const opts = {
    icon: ICON,
    title: S().reminderWinTitle,
    alwaysOnTop: true,
    skipTaskbar: false,
    show: false,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  };

  let win;
  let slot = null; // popup position, see below
  if (task.fullscreen) {
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    win = new BrowserWindow({ ...opts, ...display.bounds, fullscreen: true, frame: false, kiosk: false });
  } else {
    const { workArea } = screen.getPrimaryDisplay();
    const w = 440, h = 300, gap = 12;
    // Several reminders at once (e.g. missed while the PC was off): stack them upwards,
    // then start a new column, instead of drawing them all on the same spot.
    const used = new Set([...reminderWindows.values()]
      .filter((rw) => !rw.isDestroyed() && rw._slot != null).map((rw) => rw._slot));
    slot = 0;
    while (used.has(slot)) slot++;
    const perColumn = Math.max(1, Math.floor((workArea.height - 16) / (h + gap)));
    const col = Math.floor(slot / perColumn) % Math.max(1, Math.floor((workArea.width - 16) / (w + gap)));
    const row = slot % perColumn;
    const xOff = 16 + col * (w + gap);
    win = new BrowserWindow({
      ...opts, width: w, height: h,
      // bottom-left for Arabic (RTL), bottom-right for English
      x: S().dir === 'rtl' ? workArea.x + xOff : workArea.x + workArea.width - w - xOff,
      y: workArea.y + workArea.height - h - 16 - row * (h + gap),
      resizable: false, minimizable: false, maximizable: false, frame: false,
    });
  }
  win._slot = slot;
  win.setAlwaysOnTop(true, 'screen-saver');
  win.loadFile(path.join(__dirname, 'reminder.html'), { query: { id: task.id } });
  win.once('ready-to-show', () => { win.show(); win.focus(); win.flashFrame(true); });
  // only forget this window if a newer one for the same task hasn't replaced it
  win.on('closed', () => { if (reminderWindows.get(task.id) === win) reminderWindows.delete(task.id); });
  reminderWindows.set(task.id, win);
}

function closeReminder(id) {
  const w = reminderWindows.get(id);
  if (w && !w.isDestroyed()) w.close();
}

// ---------- Windows ----------
function createMainWindow(showNow) {
  mainWindow = new BrowserWindow({
    width: 1000, height: 720, minWidth: 760, minHeight: 560,
    title: APP_NAME, icon: ICON, show: false, autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  mainWindow.setMenu(null);
  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  if (showNow) mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('close', (e) => {
    if (!quitting) { e.preventDefault(); mainWindow.hide(); }
  });
}

function showMain() {
  if (!mainWindow || mainWindow.isDestroyed()) createMainWindow(true);
  else { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.show(); mainWindow.focus(); }
}

function createTray() {
  const image = fs.existsSync(TRAY_ICON) ? TRAY_ICON : nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 });
  tray = new Tray(image);
  tray.setToolTip(APP_NAME);
  tray.on('click', showMain);
  tray.on('double-click', showMain);
  updateTrayMenu();
}

function destroyTray() {
  if (tray && !tray.isDestroyed()) tray.destroy();
  tray = null;
}

function updateTrayMenu() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: S().trayOpen, click: showMain },
    { type: 'separator' },
    { label: S().trayQuit, click: () => { quitting = true; app.quit(); } },
  ]));
}

function applyAutoStart() {
  if (!app.isPackaged || IS_STORE) return; // installer build only; Store build uses its StartupTask
  app.setLoginItemSettings({ openAtLogin: !!db.settings.autoStart, args: ['--hidden'] });
}

// ---------- Excel export ----------
async function exportExcel({ from, to, rows }) {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: S().exportDialog,
    defaultPath: path.join(app.getPath('documents'), `RemindMe-${S().exportFileName}-${from || 'all'}_${to || 'all'}.xlsx`),
    filters: [{ name: 'Excel', extensions: ['xlsx'] }],
  });
  if (canceled || !filePath) return { ok: false };
  try {
    await writeExcel(filePath, { from, to, rows });
  } catch (err) {
    return { ok: false, error: S().exportError };
  }
  shell.showItemInFolder(filePath);
  return { ok: true, filePath };
}

// Excel dates have no time zone and ExcelJS writes them as UTC; shift so the sheet shows local time.
function excelLocal(isoString) {
  const d = new Date(isoString);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000);
}

async function writeExcel(filePath, { from, to, rows }) {
  const s = S();
  const fromLabel = from || s.sheetStart;
  const toLabel = to || s.sheetToday;
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = APP_NAME;
  const ws = wb.addWorksheet(s.sheetName, { views: [{ rightToLeft: s.dir === 'rtl' }] });

  const withPriority = db.settings.priorityEnabled;
  const cols = [
    { header: s.colNum, key: 'n', width: 6 },
    { header: s.colTask, key: 'title', width: 30 },
    { header: s.colDetails, key: 'details', width: 45 },
    { header: s.colRepeat, key: 'repeat', width: 12 },
  ];
  if (withPriority) cols.push({ header: s.colPriority, key: 'priority', width: 12 });
  cols.push(
    { header: s.colScheduled, key: 'scheduledAt', width: 20 },
    { header: s.colCompleted, key: 'completedAt', width: 20 },
  );

  ws.mergeCells(1, 1, 1, cols.length);
  ws.getCell(1, 1).value = s.sheetTitle(fromLabel, toLabel);
  ws.getCell(1, 1).font = { bold: true, size: 14 };
  ws.mergeCells(2, 1, 2, cols.length);
  ws.getCell(2, 1).value = s.sheetTotal(rows.length);
  ws.getCell(2, 1).font = { bold: true };

  ws.columns = cols.map(c => ({ key: c.key, width: c.width }));
  const header = ws.getRow(4);
  cols.forEach((c, i) => { header.getCell(i + 1).value = c.header; });
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D6EFD' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  rows.forEach((r, i) => {
    const row = ws.addRow({
      n: i + 1,
      title: r.title,
      details: r.details || '',
      repeat: s['repeat_' + (r.repeat || 'none')] || s.repeat_none,
      priority: r.priority ? s['priority_' + r.priority] || '' : '',
      scheduledAt: excelLocal(r.scheduledAt),
      completedAt: excelLocal(r.completedAt),
    });
    row.getCell('scheduledAt').numFmt = 'yyyy-mm-dd hh:mm';
    row.getCell('completedAt').numFmt = 'yyyy-mm-dd hh:mm';
    row.getCell('details').alignment = { wrapText: true, vertical: 'top' };
  });

  await wb.xlsx.writeFile(filePath);
}

// ---------- IPC ----------
function registerIpc() {
  ipcMain.handle('get-data', () => ({ ...db, isStore: IS_STORE }));

  ipcMain.handle('save-task', (_e, input) => {
    const when = new Date(input.remindAt);
    if (!input.title || isNaN(when)) return null;
    const remindAt = when.toISOString();
    const monthDay = when.getDate();
    if (input.id) {
      const t = findTask(input.id);
      if (!t) return null;
      Object.assign(t, {
        title: input.title, details: input.details, remindAt, monthDay, repeat: input.repeat || 'none',
        fullscreen: !!input.fullscreen,
        // priority field hidden in Settings: keep what the task had
        priority: input.priority || t.priority || 'normal',
        notified: false, snoozeUntil: null,
      });
      closeReminder(t.id); // its time changed; checkReminders shows it again if still due
    } else {
      db.tasks.push({
        id: crypto.randomUUID(), title: input.title, details: input.details, remindAt, monthDay,
        repeat: input.repeat || 'none', fullscreen: !!input.fullscreen, priority: input.priority || 'normal',
        status: 'pending', notified: false, snoozeUntil: null, createdAt: new Date().toISOString(),
      });
    }
    saveDb();
    checkReminders();
    return true;
  });

  ipcMain.handle('delete-task', (_e, id) => {
    db.tasks = db.tasks.filter(t => t.id !== id);
    closeReminder(id);
    saveDb();
  });

  ipcMain.handle('mark-done', (_e, id) => { markDone(id); closeReminder(id); });
  ipcMain.handle('snooze', (_e, id, minutes) => { snooze(id, minutes); closeReminder(id); });
  ipcMain.handle('dismiss', (_e, id) => { dismiss(id); closeReminder(id); });
  ipcMain.handle('get-task', (_e, id) => findTask(id) || null);

  ipcMain.handle('save-settings', (_e, s) => {
    const languageChanged = s.language && s.language !== db.settings.language;
    db.settings = { ...db.settings, ...s };
    saveDb();
    if (languageChanged && app.isPackaged) {
      // restart so Chromium's built-in controls switch language too
      app.relaunch({ args: process.argv.slice(1).filter((a) => a !== '--hidden') });
      quitting = true;
      destroyTray(); // app.exit skips the normal cleanup, which would leave a ghost tray icon
      app.exit(0);
      return;
    }
    applyAutoStart();
    updateTrayMenu();
    for (const w of reminderWindows.values()) if (!w.isDestroyed()) w.webContents.reload();
  });

  ipcMain.handle('export-excel', (_e, payload) => exportExcel(payload));
}

// ---------- App lifecycle ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showMain);
  if (!IS_STORE) app.setAppUserModelId('com.remindme.app'); // Store packages get their own ID

  app.whenReady().then(() => {
    loadDb();
    registerIpc();
    createTray();
    // Installer build passes --hidden at login. The Store StartupTask can't pass arguments,
    // so there we treat a launch in the first 3 minutes after boot as a login launch.
    const startHidden = process.argv.includes('--hidden') || (IS_STORE && os.uptime() < 180);
    createMainWindow(!startHidden);
    applyAutoStart();
    checkReminders();
    setInterval(checkReminders, CHECK_EVERY_MS);
    powerMonitor.on('resume', checkReminders);
    powerMonitor.on('unlock-screen', checkReminders);
  });

  app.on('before-quit', () => { quitting = true; });
  app.on('will-quit', destroyTray);
  app.on('window-all-closed', () => { /* keep running in tray */ });
}

module.exports = { writeExcel, markDone, snooze, nextOccurrence, addInterval, getDb: () => db, getStrings: S };
