const id = new URLSearchParams(location.search).get('id');

(async () => {
  const [t, data] = await Promise.all([window.api.getTask(id), window.api.getData()]);
  if (!t) { window.close(); return; }
  const T = I18N.applyToDocument(document, data.settings.language || 'ar');
  document.getElementById('minutes').setAttribute('aria-label', T.snoozeFor);
  const fmt = new Intl.DateTimeFormat(T.locale, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
  document.body.classList.toggle('full', !!t.fullscreen);
  document.getElementById('title').textContent = t.title;
  document.getElementById('details').textContent = t.details || '';
  const repeats = t.repeat && t.repeat !== 'none' ? ` • ${T.repeats}${T['repeat_' + t.repeat]}` : '';
  document.getElementById('time').textContent = fmt.format(new Date(t.remindAt)) + repeats;
  // "Tomorrow" = tomorrow at the task's own time of day (same rule as the main process)
  const at = new Date(t.remindAt);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(at.getHours(), at.getMinutes(), 0, 0);
  const timeFmt = new Intl.DateTimeFormat(T.locale, { hour: 'numeric', minute: '2-digit' });
  document.getElementById('opt-tomorrow').textContent = T.tomorrow(timeFmt.format(tomorrow));
  document.getElementById('done').focus();
})();

document.getElementById('done').onclick = () => window.api.markDone(id);
document.getElementById('snooze').onclick = () => {
  const v = document.getElementById('minutes').value;
  window.api.snooze(id, v === 'tomorrow' ? v : Number(v));
};
document.getElementById('dismiss').onclick = () => window.api.dismiss(id);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.api.dismiss(id); });
