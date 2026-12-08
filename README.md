# RemindMe

A simple, free task reminder app for Windows 10 and 11, in **English** and **Arabic (RTL)**.

تطبيق مجاني وبسيط لتذكيرك بالمهام على Windows 10 و 11، باللغتين **العربية** و**الإنجليزية**.

## Features

- Add tasks with a title, details, date and time.
- Optional repeat: daily, weekly or monthly.
- Reminder as a small popup, or **fullscreen** for each task you choose.
- In a reminder: **Done**, **Snooze** (5, 10 or 30 minutes) or **Close**.
- Runs in the system tray and can start with Windows, so reminders arrive even when the window is closed.
- **Report** of completed tasks for any date range, with **Excel (.xlsx) export**.
- Optional priority field (Low, Normal or High).
- All data stays on your PC in `%APPDATA%\RemindMe\data.json`.

## المزايا

- إضافة مهام بعنوان وتفاصيل وتاريخ ووقت.
- تكرار اختياري: يومي أو أسبوعي أو شهري.
- التذكير كنافذة صغيرة أو **بملء الشاشة** حسب اختيارك لكل مهمة.
- في التذكير: **تم الإنجاز** أو **تأجيل** (5 أو 10 أو 30 دقيقة) أو **إغلاق**.
- يعمل في شريط المهام بجانب الساعة، ويمكن تشغيله تلقائياً مع Windows.
- **تقرير** بالمهام المنجزة لأي فترة، مع **تصدير إلى Excel**.
- حقل أولوية اختياري.
- جميع البيانات تبقى على جهازك فقط.

## Download / التحميل

Get the latest installer, `RemindMe-Setup.exe`, from the [Releases](../../releases/latest) page.

حمّل أحدث نسخة `RemindMe-Setup.exe` من صفحة [Releases](../../releases/latest).

## Uninstall / إزالة التثبيت

Windows **Settings → Apps → RemindMe → Uninstall**. Your task data in `%APPDATA%\RemindMe` is kept; delete that folder to remove it as well.

**الإعدادات ← التطبيقات ← RemindMe ← إلغاء التثبيت**.

## Build from source

Requires [Node.js](https://nodejs.org) 22 or later.

```
npm ci
npm start            # run the app
npm run dist         # build the Windows installer into dist/
npm run dist:store   # build the Microsoft Store package (.appx)
```

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

- Committers and reviewers: [aalyemran](https://github.com/aalyemran)
- Approvers: [aalyemran](https://github.com/aalyemran)

Every release is built from this repository's source by GitHub Actions ([release workflow](.github/workflows/release.yml)), and each signing request is approved manually by an approver.

### Privacy policy

This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it.

## License

[MIT](LICENSE)
