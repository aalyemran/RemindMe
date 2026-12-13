// Smoke test: runs the real app with seeded data in a temp profile,
// captures screenshots and checks repeat logic + Excel export.
// Usage: npx electron test/smoke.js <outDir>
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const out = process.argv[process.argv.length - 1];
fs.mkdirSync(out, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'remindme-smoke-'));
app.setPath('userData', profile);

const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const base = { status: 'pending', snoozeUntil: null, createdAt: iso(now) };
fs.writeFileSync(path.join(profile, 'data.json'), JSON.stringify({
  settings: { priorityEnabled: true, autoStart: true, language: process.env.SMOKE_LANG || 'ar' },
  tasks: [
    { ...base, id: 'weekly', title: 'مراجعة التقارير الأسبوعية', details: 'مراجعة تقارير المبيعات وإرسالها للإدارة', remindAt: iso(now + 3 * 3600e3), repeat: 'weekly', fullscreen: false, priority: 'high', notified: false },
    { ...base, id: 'overdue', title: 'الاتصال بالمورد', details: '', remindAt: iso(now - 2 * 3600e3), repeat: 'none', fullscreen: false, priority: 'normal', notified: true },
    { ...base, id: 'popup', title: 'اجتماع الفريق', details: 'قاعة الاجتماعات رقم 2', remindAt: iso(now - 1000), repeat: 'none', fullscreen: false, priority: 'normal', notified: false },
    { ...base, id: 'full', title: 'موعد الطبيب', details: 'إحضار نتائج التحاليل', remindAt: iso(now - 1000), repeat: 'daily', fullscreen: true, priority: 'low', notified: false },
  ],
  log: [
    { id: 'l1', taskId: 'x1', title: 'دفع فاتورة الكهرباء', details: 'عبر التطبيق البنكي', repeat: 'monthly', priority: 'high', scheduledAt: iso(now - 86400e3), completedAt: iso(now - 86000e3) },
    { id: 'l2', taskId: 'x2', title: 'إرسال العرض للعميل', details: '', repeat: 'none', priority: 'normal', scheduledAt: iso(now - 3 * 3600e3), completedAt: iso(now - 2.5 * 3600e3) },
  ],
}), 'utf8');

const main = require('../src/main.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (win, name) => {
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(out, name + '.png'), img.toPNG());
};

app.whenReady().then(async () => {
  await wait(4000);
  const wins = BrowserWindow.getAllWindows();
  const mainWin = wins.find((w) => w.webContents.getURL().endsWith('index.html'));
  const reminders = wins.filter((w) => w.webContents.getURL().includes('reminder.html'));
  console.log('windows:', wins.length, 'reminders:', reminders.length);
  for (const r of reminders) {
    const id = new URL(r.webContents.getURL()).searchParams.get('id');
    console.log(' reminder', id, 'fullscreen=', r.isFullScreen(), 'size=', r.getSize().join('x'));
    console.log('  snooze options:', await r.webContents.executeJavaScript("[...document.querySelectorAll('#minutes option')].map(o => o.textContent).join(' | ')"));
    console.log('  position:', r.getPosition().join(','));
    await shot(r, 'reminder-' + id);
    r.destroy();
  }
  await shot(mainWin, 'tasks');
  await mainWin.webContents.executeJavaScript("document.querySelector('[data-tab=report]').click()");
  await wait(500);
  await shot(mainWin, 'report');
  await mainWin.webContents.executeJavaScript("document.querySelector('[data-tab=settings]').click()");
  await wait(1000);
  console.log('active tab:', await mainWin.webContents.executeJavaScript("document.querySelector('.tab-page.active').id + ' | ' + document.querySelector('#tab-settings').innerText.replace(/\\s+/g,' ')"));
  await shot(mainWin, 'settings');

  // Repeat logic: completing the daily task logs it and moves it to the next day
  const before = main.getDb().tasks.find((t) => t.id === 'full').remindAt;
  main.markDone('full');
  main.markDone('popup');
  const db = main.getDb();
  const full = db.tasks.find((t) => t.id === 'full');
  console.log('daily task: before', before, 'after', full.remindAt, 'status', full.status);
  console.log('one-off task status:', db.tasks.find((t) => t.id === 'popup').status);
  console.log('log entries:', db.log.length);

  // Monthly repeat keeps its day: 31 Jan -> 29 Feb 2028 -> 31 Mar 2028
  const d1 = main.addInterval(new Date(2028, 0, 31, 9, 0), 'monthly', 31);
  const d2 = main.addInterval(d1, 'monthly', 31);
  console.log('monthly:', d1.toDateString(), '->', d2.toDateString());

  // Snooze: hours and "tomorrow at the task's time"
  main.snooze('weekly', 180);
  const s3 = (new Date(main.getDb().tasks.find((t) => t.id === 'weekly').snoozeUntil) - Date.now()) / 3600e3;
  main.snooze('overdue', 'tomorrow');
  const ov = main.getDb().tasks.find((t) => t.id === 'overdue');
  console.log('snooze 3h ->', s3.toFixed(2), 'h; tomorrow ->', new Date(ov.snoozeUntil).toString(), '(task time', new Date(ov.remindAt).toTimeString().slice(0, 5) + ')');

  const xlsx = path.join(out, 'report.xlsx');
  await main.writeExcel(xlsx, { from: '', to: '', rows: db.log });
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsx);
  const ws = wb.worksheets[0];
  console.log('sheet:', ws.name, 'rtl=', ws.views[0] && ws.views[0].rightToLeft);
  ws.eachRow((row, n) => console.log(' row', n, JSON.stringify(row.values.slice(1))));
  app.exit(0);
});
