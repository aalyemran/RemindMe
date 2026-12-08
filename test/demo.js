// Demo: opens RemindMe with sample data in a separate temporary profile
// (your real tasks are not touched). A popup reminder fires after ~30 s
// and a fullscreen one after ~90 s.
// Usage: npx electron test/demo.js [ar|en]
const { app } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const lang = process.argv.includes('en') ? 'en' : 'ar';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'remindme-demo-'));
app.setPath('userData', profile);

const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const base = { status: 'pending', snoozeUntil: null, createdAt: iso(now), notified: false };
const ar = lang === 'ar';
fs.writeFileSync(path.join(profile, 'data.json'), JSON.stringify({
  settings: { priorityEnabled: true, autoStart: false, language: lang },
  tasks: [
    { ...base, id: 'popup', title: ar ? 'اجتماع الفريق' : 'Team meeting', details: ar ? 'قاعة الاجتماعات رقم 2' : 'Meeting room 2', remindAt: iso(now + 30e3), repeat: 'none', fullscreen: false, priority: 'normal' },
    { ...base, id: 'full', title: ar ? 'موعد الطبيب' : 'Doctor appointment', details: ar ? 'إحضار نتائج التحاليل' : 'Bring the test results', remindAt: iso(now + 90e3), repeat: 'daily', fullscreen: true, priority: 'high' },
    { ...base, id: 'weekly', title: ar ? 'مراجعة التقارير الأسبوعية' : 'Weekly report review', details: ar ? 'مراجعة تقارير المبيعات وإرسالها للإدارة' : 'Review sales reports and send to management', remindAt: iso(now + 26 * 3600e3), repeat: 'weekly', fullscreen: false, priority: 'high' },
    { ...base, id: 'overdue', title: ar ? 'الاتصال بالمورد' : 'Call the supplier', details: '', remindAt: iso(now - 2 * 3600e3), repeat: 'none', fullscreen: false, priority: 'low', notified: true },
  ],
  log: [
    { id: 'l1', taskId: 'x1', title: ar ? 'دفع فاتورة الكهرباء' : 'Pay electricity bill', details: ar ? 'عبر التطبيق البنكي' : 'Via the banking app', repeat: 'monthly', priority: 'high', scheduledAt: iso(now - 86400e3), completedAt: iso(now - 86000e3) },
    { id: 'l2', taskId: 'x2', title: ar ? 'إرسال العرض للعميل' : 'Send the offer to the client', details: '', repeat: 'none', priority: 'normal', scheduledAt: iso(now - 3 * 3600e3), completedAt: iso(now - 2.5 * 3600e3) },
  ],
}), 'utf8');

require('../src/main.js');
