# Do alag Android apps

| App | Package | Screens |
|---|---|---|
| Panda Momo Admin | `com.pandamomo.admin` | Admin CRM, Floor, Kitchen, Reports (password ke baad) |
| Panda Momo (User) | `com.pandamomo.user` | Customer menu, table picker, order, bill |

Dono ek hi codebase se bante hain. Alag package hone se ek phone par dono install ho sakte hain.

## 1. APK banana

### A) GitHub Actions (laptop par kuch install nahi karna)
1. Ye poora folder GitHub repo mein push karo.
2. Repo > **Actions** > **Build APKs** > **Run workflow**. Server URL pata ho to daal do.
3. Run poora hone par neeche **Artifacts** se dono APK download karo (zip ke andar `app-debug.apk`).

### B) Apne laptop par
Chahiye: Node 24+, Android Studio 2026.1.4+.
```bash
npm install --legacy-peer-deps
npm run apk:admin
npm run apk:user
```
APK: `android-admin/app/build/outputs/apk/debug/app-debug.apk` (user ke liye `android-user/...`).
Agar "SDK location not found" aaye to project ek baar Android Studio mein kholo (`android-admin` folder) ya `ANDROID_HOME` set karo.

## 2. Server zaroori hai
Admin aur User app alag phone par chalte hain. Order ek se doosre tak **sirf server ke through** pahunchta hai.
Server ke bina har app apna alag demo data dikhata hai.

**Test (same Wi-Fi):** laptop par `npm run dev`. Dono app mein server button dabao aur
`http://<laptop-ka-IP>:3000` daalo (jaise `http://192.168.1.5:3000`). Windows firewall puche to Allow karo.

**Live (Render / Railway):**
- Build command: `npm install --legacy-peer-deps --include=dev && npm run build`
- Start command: `NODE_ENV=production npx tsx server.ts`
- Server data `.data/` folder mein file ke roop mein rakhta hai. Free hosting par restart/redeploy par ye ud sakta hai, isliye persistent disk ya Supabase lagao.

Phir APK banate waqt URL pakka kar do, taaki customer ko kuch type na karna pade:
```bash
VITE_API_URL=https://aapka-server.onrender.com npm run apk:user
```
(PowerShell: pehle `$env:VITE_API_URL="https://..."`, phir `npm run apk:user`.)
GitHub par: repo Settings > Secrets and variables > Actions > Variables mein `SERVER_URL` banao.

QR code mein customer website ka address jaata hai: Admin app > server button > "Customer website URL"
(khaali ho to server URL).

## 3. Real customers se pehle (zaroori)
- `server.ts` ka `/api/dispatch` abhi **bina admin check** ke har action leta hai. Server URL jaanne wala koi bhi payment approve ya menu change kar sakta hai.
- Default admin password code mein fixed hai. Server chalu karke Settings se badlo. Server na mile to app purana default password hi maanta hai.
- `supabase.sql` ki policy sabko read/write deti hai.
- Test ke liye plain `http://` allowed hai. Live app mein HTTPS use karo aur `capacitor.config.ts` se `allowMixedContent` aur dono `AndroidManifest.xml` se `usesCleartextTraffic` hata do.

## 4. App ki limitations
- Notification tabhi aata hai jab app khula ho (push notification nahi hai).
- Table QR scan karne par website browser mein khulti hai, app nahi.
- Debug APK sirf test / seedha share ke liye hai. Play Store ke liye Android Studio >
  **Build > Generate Signed App Bundle or APK**, aur keystore ka backup rakho.
- GitHub Actions ke debug APK ki signing key har run mein badal sakti hai; update se pehle purana app uninstall karna padega.

## Naam / icon badalna
Naam: `capacitor.config.ts` aur `android-*/app/src/main/res/values/strings.xml`.
Icon: `android-*/app/src/main/res/mipmap-*`.
