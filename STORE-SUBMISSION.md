# Publishing RemindMe on the Microsoft Store

## 1. Create your developer account (you)
1. Go to https://partner.microsoft.com/dashboard/registration and sign in with a Microsoft account.
2. Choose **Individual developer** (free) and complete the identity verification.

## 2. Reserve the app name (you)
1. In Partner Center: **Apps and games → New product → MSIX or PWA app**.
2. Reserve the name **RemindMe**. If it's taken, choose another name, such as "RemindMe Tasks".

## 3. Copy the identity values (you → me)
Open your app in Partner Center → **Product management → Product identity**. Copy these 3 values and send them to me:

| Partner Center label | Goes into `package.json` → `build.appx` |
|---|---|
| Package/Identity/Name | `identityName` |
| Package/Identity/Publisher | `publisher` (starts with `CN=`) |
| Package/Properties/PublisherDisplayName | `publisherDisplayName` |

If you used a different name than "RemindMe", send that too; it goes into `displayName`.

## 4. Build the Store package (me)
```
npm run dist:store
```
Output: `dist\RemindMe 1.0.0.appx`. The Store signs it, so no certificate is needed.

## 5. Submit (you)
In Partner Center → **Start your submission**:
- **Pricing and availability:** Free; choose the markets (countries).
- **Properties:** category *Productivity*. Privacy policy: the app keeps all data on the PC and sends nothing, so answer "No" to collecting personal data.
- **Age ratings:** fill in the questionnaire (no violence, no chat and so on, so it gets the lowest rating).
- **Packages:** upload `RemindMe 1.0.0.appx`.
- **Store listings:** add **English** and **Arabic** listings, each with a description and at least 1 screenshot (1366×768 or larger).
- Submit. Certification usually takes 1–3 business days.

You may see a warning about the **runFullTrust** capability. This is normal for desktop apps. In the notes field, explain: "Desktop reminder app built with Electron; needs full trust to show reminder windows, run in the system tray and start with Windows."

## Updating the app later
Increase `"version"` in `package.json` (for example to `1.0.1`), run `npm run dist:store` and upload the new `.appx` as a new submission. Store users get the update automatically.
