const $ = (id) => document.getElementById(id);

let data = { tasks: [], log: [], settings: {} };
let lang = null;
let T = I18N.STRINGS.ar; // current strings
let fmt = null;

const pad = (n) => String(n).padStart(2, '0');
const toDateInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTimeInput = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dueTime = (t) => new Date(t.snoozeUntil || t.remindAt).getTime();
const repeatText = (r) => T['repeat_' + (r || 'none')] || T.repeat_none;
const priorityText = (p) => T['priority_' + (p || 'normal')] || '';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function flash(node, text, ok = true) {
  node.textContent = text;
  node.className = 'msg ' + (ok ? 'ok' : 'err');
  clearTimeout(node._t);
  node._t = setTimeout(() => { node.textContent = ''; }, 4000);
}

function setLanguage(newLang) {
  if (newLang === lang) return;
  lang = newLang;
  T = I18N.applyToDocument(document, lang);
  fmt = new Intl.DateTimeFormat(T.locale, {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
  updateFormLabels();
}

// ---------- Tabs ----------
document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-page').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab));
    if (btn.dataset.tab === 'report') renderReport();
  });
});

// ---------- Form ----------
function updateFormLabels() {
  const editing = !!$('task-id').value;
  $('form-title').textContent = editing ? T.editTask : T.newTask;
  $('save-btn').textContent = editing ? T.saveEdit : T.save;
}

function resetForm() {
  $('task-form').reset();
  $('task-id').value = '';
  const d = new Date(Date.now() + 60 * 60000);
  d.setMinutes(0, 0, 0);
  $('date').value = toDateInput(d);
  $('time').value = toTimeInput(d);
  $('priority').value = 'normal';
  $('cancel-edit').classList.add('hidden');
  updateFormLabels();
}

function editTask(t) {
  const d = new Date(t.remindAt);
  $('task-id').value = t.id;
  $('title').value = t.title;
  $('details').value = t.details || '';
  $('date').value = toDateInput(d);
  $('time').value = toTimeInput(d);
  $('repeat').value = t.repeat || 'none';
  $('priority').value = t.priority || 'normal';
  $('fullscreen').checked = !!t.fullscreen;
  $('cancel-edit').classList.remove('hidden');
  updateFormLabels();
  $('title').focus();
}

$('cancel-edit').addEventListener('click', resetForm);

$('task-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('title').value.trim();
  if (!title) return flash($('form-msg'), T.needTitle, false);
  const remindAt = new Date(`${$('date').value}T${$('time').value}`);
  if (isNaN(remindAt)) return flash($('form-msg'), T.needDate, false);
  const editing = !!$('task-id').value;
  if (!editing && remindAt.getTime() < Date.now() - 60000) {
    if (!confirm(T.pastConfirm)) return;
  }
  await window.api.saveTask({
    id: $('task-id').value || null,
    title,
    details: $('details').value.trim(),
    remindAt: remindAt.toISOString(),
    repeat: $('repeat').value,
    priority: data.settings.priorityEnabled ? $('priority').value : 'normal',
    fullscreen: $('fullscreen').checked,
  });
  flash($('form-msg'), editing ? T.saved : T.added);
  resetForm();
});

// ---------- Task list ----------
function renderTasks() {
  const list = $('task-list');
  list.replaceChildren();
  const pending = data.tasks.filter((t) => t.status === 'pending').sort((a, b) => dueTime(a) - dueTime(b));
  $('pending-count').textContent = T.countTasks(pending.length);
  $('empty-list').classList.toggle('hidden', pending.length > 0);
  const now = Date.now();

  for (const t of pending) {
    const overdue = dueTime(t) <= now;
    const li = el('li', 'task' + (overdue ? ' overdue' : '') +
      (data.settings.priorityEnabled && t.priority !== 'normal' ? ` p-${t.priority}` : ''));
    const info = el('div', 'info');
    info.append(el('div', 'title', t.title));
    if (t.details) info.append(el('div', 'details', t.details));
    const meta = el('div', 'meta');
    meta.append(el('span', 'badge' + (overdue ? ' red' : ''), (overdue ? T.overdue : '') + fmt.format(new Date(t.remindAt))));
    if (t.snoozeUntil) meta.append(el('span', 'badge orange', T.snoozedUntil + fmt.format(new Date(t.snoozeUntil))));
    if (t.repeat && t.repeat !== 'none') meta.append(el('span', 'badge blue', '↻ ' + repeatText(t.repeat)));
    if (t.fullscreen) meta.append(el('span', 'badge', T.fullscreenBadge));
    if (data.settings.priorityEnabled) meta.append(el('span', 'badge' + (t.priority === 'high' ? ' red' : ''), T.priorityLabel + priorityText(t.priority)));
    info.append(meta);

    const btns = el('div', 'btns');
    const done = el('button', 'btn small success', T.done);
    done.onclick = () => window.api.markDone(t.id);
    const edit = el('button', 'btn small', T.edit);
    edit.onclick = () => editTask(t);
    const del = el('button', 'btn small danger', T.del);
    del.onclick = () => { if (confirm(T.deleteConfirm(t.title))) window.api.deleteTask(t.id); };
    btns.append(done, edit, del);

    li.append(info, btns);
    list.append(li);
  }
}

// ---------- Report ----------
function setRange(kind) {
  const today = new Date();
  let from = '', to = toDateInput(today);
  if (kind === 'today') from = to;
  else if (kind === 'week') from = toDateInput(new Date(Date.now() - 6 * 86400000));
  else if (kind === 'month') from = toDateInput(new Date(today.getFullYear(), today.getMonth(), 1));
  else if (kind === 'all') { from = ''; to = ''; }
  $('from').value = from;
  $('to').value = to;
  renderReport();
}
document.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', () => setRange(b.dataset.range)));
$('from').addEventListener('change', renderReport);
$('to').addEventListener('change', renderReport);

function reportRows() {
  const from = $('from').value ? new Date(`${$('from').value}T00:00:00`).getTime() : -Infinity;
  const to = $('to').value ? new Date(`${$('to').value}T23:59:59.999`).getTime() : Infinity;
  return data.log
    .filter((r) => { const c = new Date(r.completedAt).getTime(); return c >= from && c <= to; })
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
}

function renderReport() {
  if (!fmt) return;
  const rows = reportRows();
  const withP = !!data.settings.priorityEnabled;
  const now = Date.now();
  const pending = data.tasks.filter((t) => t.status === 'pending');
  $('stat-count').textContent = rows.length;
  $('stat-pending').textContent = pending.length;
  $('stat-overdue').textContent = pending.filter((t) => dueTime(t) <= now).length;

  const heads = [T.colNum, T.colTask, T.colDetails, T.colRepeat];
  if (withP) heads.push(T.colPriority);
  heads.push(T.colScheduled, T.colCompleted);
  $('report-head').replaceChildren(...heads.map((h) => el('th', null, h)));

  const body = $('report-body');
  body.replaceChildren();
  rows.forEach((r, i) => {
    const tr = el('tr');
    tr.append(el('td', null, i + 1), el('td', null, r.title), el('td', 'details', r.details || ''),
      el('td', null, repeatText(r.repeat)));
    if (withP) tr.append(el('td', null, r.priority ? priorityText(r.priority) : ''));
    tr.append(el('td', null, fmt.format(new Date(r.scheduledAt))), el('td', null, fmt.format(new Date(r.completedAt))));
    body.append(tr);
  });
  $('empty-report').classList.toggle('hidden', rows.length > 0);
  $('report-table').classList.toggle('hidden', rows.length === 0);
}

$('export-btn').addEventListener('click', async () => {
  const rows = reportRows();
  if (!rows.length) return flash($('report-msg'), T.noExportData, false);
  const res = await window.api.exportExcel({ from: $('from').value, to: $('to').value, rows });
  if (res.ok) flash($('report-msg'), T.exported + res.filePath);
  else if (res.error) flash($('report-msg'), res.error, false);
});

// ---------- Settings ----------
function applySettings() {
  setLanguage(data.settings.language || 'ar');
  $('set-language').value = lang;
  $('set-priority').checked = !!data.settings.priorityEnabled;
  $('set-autostart').checked = !!data.settings.autoStart;
  $('priority-wrap').classList.toggle('hidden', !data.settings.priorityEnabled);
  // Store build: Windows controls auto-start (Settings → Apps → Startup)
  $('autostart-wrap').classList.toggle('hidden', !!data.isStore);
  $('store-autostart').classList.toggle('hidden', !data.isStore);
}
$('set-language').addEventListener('change', (e) => window.api.saveSettings({ language: e.target.value }));
$('set-priority').addEventListener('change', (e) => window.api.saveSettings({ priorityEnabled: e.target.checked }));
$('set-autostart').addEventListener('change', (e) => window.api.saveSettings({ autoStart: e.target.checked }));

// ---------- Data ----------
async function refresh() {
  data = await window.api.getData();
  applySettings();
  renderTasks();
  if ($('tab-report').classList.contains('active')) renderReport();
}
window.api.onDataChanged(refresh);
setInterval(() => { if (fmt) renderTasks(); }, 30000); // keep "overdue" state fresh

resetForm();
setRange('month');
refresh();
