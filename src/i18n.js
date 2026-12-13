// Shared translations for the main process (require) and pages (<script>).
(function (root) {
  const STRINGS = {
    ar: {
      dir: 'rtl',
      locale: 'ar-u-nu-latn',
      tabTasks: 'المهام', tabReport: 'التقرير', tabSettings: 'الإعدادات',
      newTask: 'مهمة جديدة', editTask: 'تعديل المهمة',
      title: 'عنوان المهمة *', titlePh: 'مثال: اجتماع مع الفريق',
      details: 'التفاصيل', detailsPh: 'تفاصيل إضافية (اختياري)',
      date: 'التاريخ *', time: 'الوقت *',
      repeat: 'التكرار', priority: 'الأولوية',
      repeat_none: 'بدون تكرار', repeat_daily: 'يومي', repeat_weekly: 'أسبوعي', repeat_monthly: 'شهري',
      priority_low: 'منخفضة', priority_normal: 'عادية', priority_high: 'عالية',
      fullscreen: 'عرض التذكير بملء الشاشة',
      save: 'حفظ المهمة', saveEdit: 'حفظ التعديلات', cancelEdit: 'إلغاء التعديل',
      upcoming: 'المهام القادمة', countTasks: (n) => `${n} مهمة`,
      emptyList: 'لا توجد مهام. أضف مهمة جديدة من النموذج.',
      needTitle: 'يرجى كتابة عنوان المهمة', needDate: 'يرجى تحديد التاريخ والوقت',
      pastConfirm: 'الموعد المحدد في الماضي، وسيظهر التذكير فوراً. هل تريد المتابعة؟',
      saved: 'تم حفظ التعديلات', added: 'تمت إضافة المهمة',
      overdue: 'متأخرة — ', snoozedUntil: 'مؤجلة حتى ', fullscreenBadge: 'ملء الشاشة',
      priorityLabel: 'الأولوية: ',
      done: '✓ تم', edit: 'تعديل', del: 'حذف', deleteConfirm: (t) => `حذف المهمة «${t}»؟`,
      reportTitle: 'تقرير المهام المنجزة', from: 'من', to: 'إلى',
      rangeToday: 'اليوم', rangeWeek: 'آخر 7 أيام', rangeMonth: 'هذا الشهر', rangeAll: 'الكل',
      statDone: 'مهمة منجزة', statOverdue: 'مهام متأخرة حالياً', statPending: 'مهام قيد الانتظار حالياً',
      export: 'تصدير إلى Excel', emptyReport: 'لا توجد مهام منجزة في هذه الفترة.',
      noExportData: 'لا توجد بيانات للتصدير في هذه الفترة', exported: 'تم حفظ ملف Excel: ',
      colNum: '#', colTask: 'المهمة', colDetails: 'التفاصيل', colRepeat: 'التكرار', colPriority: 'الأولوية',
      colScheduled: 'موعد التذكير', colCompleted: 'تاريخ الإنجاز',
      settingsTitle: 'الإعدادات', language: 'اللغة',
      setPriority: 'تفعيل حقل الأولوية للمهام', setAutostart: 'تشغيل RemindMe تلقائياً مع بدء Windows',
      storeAutostart: 'يعمل RemindMe تلقائياً مع بدء Windows. لإيقاف ذلك: إعدادات Windows ← التطبيقات ← بدء التشغيل.',
      trayHint: 'عند إغلاق النافذة يبقى التطبيق يعمل في شريط المهام (بجانب الساعة) حتى تصلك التذكيرات. للخروج نهائياً: انقر بالزر الأيمن على الأيقونة واختر «خروج».',
      // reminder window
      reminder: 'تذكير', markDone: '✓ تم الإنجاز', snooze: 'تأجيل', dismiss: 'إغلاق',
      min5: '5 دقائق', min10: '10 دقائق', min30: '30 دقيقة', snoozeFor: 'مدة التأجيل',
      hour1: 'ساعة', hour2: 'ساعتان', hour3: '3 ساعات', hour4: '4 ساعات', hour5: '5 ساعات', hour6: '6 ساعات',
      tomorrow: (time) => `غداً ${time}`,
      repeats: 'يتكرر: ',
      // main process
      trayOpen: 'فتح RemindMe', trayQuit: 'خروج', reminderWinTitle: 'RemindMe - تذكير',
      exportDialog: 'تصدير التقرير إلى Excel', exportFileName: 'تقرير',
      exportError: 'تعذر حفظ الملف. تأكد أنه غير مفتوح في Excel.',
      sheetName: 'التقرير', sheetStart: 'البداية', sheetToday: 'اليوم',
      sheetTitle: (f, t) => `تقرير المهام المنجزة — من ${f} إلى ${t}`,
      sheetTotal: (n) => `إجمالي المهام المنجزة: ${n}`,
    },
    en: {
      dir: 'ltr',
      locale: 'en-GB',
      tabTasks: 'Tasks', tabReport: 'Report', tabSettings: 'Settings',
      newTask: 'New task', editTask: 'Edit task',
      title: 'Task title *', titlePh: 'e.g. Team meeting',
      details: 'Details', detailsPh: 'Extra details (optional)',
      date: 'Date *', time: 'Time *',
      repeat: 'Repeat', priority: 'Priority',
      repeat_none: 'No repeat', repeat_daily: 'Daily', repeat_weekly: 'Weekly', repeat_monthly: 'Monthly',
      priority_low: 'Low', priority_normal: 'Normal', priority_high: 'High',
      fullscreen: 'Show reminder fullscreen',
      save: 'Save task', saveEdit: 'Save changes', cancelEdit: 'Cancel',
      upcoming: 'Upcoming tasks', countTasks: (n) => `${n} ${n === 1 ? 'task' : 'tasks'}`,
      emptyList: 'No tasks yet. Add one using the form.',
      needTitle: 'Please enter a task title', needDate: 'Please choose a date and time',
      pastConfirm: 'This time is in the past, so the reminder will show right away. Continue?',
      saved: 'Changes saved', added: 'Task added',
      overdue: 'Overdue — ', snoozedUntil: 'Snoozed until ', fullscreenBadge: 'Fullscreen',
      priorityLabel: 'Priority: ',
      done: '✓ Done', edit: 'Edit', del: 'Delete', deleteConfirm: (t) => `Delete the task "${t}"?`,
      reportTitle: 'Completed tasks report', from: 'From', to: 'To',
      rangeToday: 'Today', rangeWeek: 'Last 7 days', rangeMonth: 'This month', rangeAll: 'All',
      statDone: 'Tasks completed', statOverdue: 'Currently overdue', statPending: 'Currently pending',
      export: 'Export to Excel', emptyReport: 'No completed tasks in this period.',
      noExportData: 'Nothing to export for this period', exported: 'Excel file saved: ',
      colNum: '#', colTask: 'Task', colDetails: 'Details', colRepeat: 'Repeat', colPriority: 'Priority',
      colScheduled: 'Reminder time', colCompleted: 'Completed on',
      settingsTitle: 'Settings', language: 'Language',
      setPriority: 'Enable the priority field for tasks', setAutostart: 'Start RemindMe automatically with Windows',
      storeAutostart: 'RemindMe starts automatically with Windows. To turn this off: Windows Settings → Apps → Startup.',
      trayHint: 'Closing the window keeps the app running next to the clock so your reminders still arrive. To quit completely, right-click the icon and choose "Quit".',
      reminder: 'Reminder', markDone: '✓ Done', snooze: 'Snooze', dismiss: 'Close',
      min5: '5 minutes', min10: '10 minutes', min30: '30 minutes', snoozeFor: 'Snooze for',
      hour1: '1 hour', hour2: '2 hours', hour3: '3 hours', hour4: '4 hours', hour5: '5 hours', hour6: '6 hours',
      tomorrow: (time) => `Tomorrow at ${time}`,
      repeats: 'Repeats: ',
      trayOpen: 'Open RemindMe', trayQuit: 'Quit', reminderWinTitle: 'RemindMe - Reminder',
      exportDialog: 'Export report to Excel', exportFileName: 'Report',
      exportError: 'Could not save the file. Make sure it is not open in Excel.',
      sheetName: 'Report', sheetStart: 'the beginning', sheetToday: 'today',
      sheetTitle: (f, t) => `Completed tasks report — from ${f} to ${t}`,
      sheetTotal: (n) => `Total completed tasks: ${n}`,
    },
  };

  // Applies data-i18n / data-i18n-ph attributes and page direction.
  function applyToDocument(doc, lang) {
    const s = STRINGS[lang] || STRINGS.ar;
    doc.documentElement.lang = lang;
    doc.documentElement.dir = s.dir;
    doc.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = s[n.dataset.i18n]; });
    doc.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = s[n.dataset.i18nPh]; });
    return s;
  }

  const api = { STRINGS, applyToDocument };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.I18N = api;
})(this);
