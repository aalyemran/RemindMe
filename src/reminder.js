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
  document.getElementById('done').focus();
})();

document.getElementById('done').onclick = () => window.api.markDone(id);
document.getElementById('snooze').onclick = () =>
  window.api.snooze(id, Number(document.getElementById('minutes').value));
document.getElementById('dismiss').onclick = () => window.api.dismiss(id);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.api.dismiss(id); });
