// Perintah adb, dan persiapan emulator yang baru menyala supaya hasil ujinya tidak tergantung kesibukan sistemnya.
import { execFileSync, spawn } from 'node:child_process';
import { tidur } from './peramban.mjs';

// Tanpa batas waktu, satu perintah adb yang macet menahan seluruh uji sampai batas waktu GitHub (satu jam).
export const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 180000, killSignal: 'SIGKILL' });
export const sh = c => adb('shell', c).trim();
export const coba = f => { try { return f(); } catch { return ''; } };

const BAWAAN = ['com.google.android.gms', 'com.google.android.googlequicksearchbox', 'com.google.android.apps.messaging', 'com.google.android.dialer', 'com.google.android.contacts', 'com.google.android.gm', 'com.google.android.youtube', 'com.google.android.apps.photos', 'com.google.android.apps.maps', 'com.google.android.apps.wellbeing', 'com.google.android.as', 'com.google.android.projection.gearhead', 'com.google.android.adservices.api'];

/** Dialog "tidak merespons" milik aplikasi bawaan menutupi layar dan menelan sentuhan. */
export const buangDialog = () => { for (const [, x] of coba(() => sh('dumpsys window windows | grep -E "Not Responding: "')).matchAll(/Not Responding: ([\w.]+)/g)) if (!x.startsWith('id.afterhours')) coba(() => sh('am force-stop ' + x)); };

// Emulator kadang tidak mau mati setelah semua uji lulus, dan langkahnya menunggu sampai batas waktu. Penjaga ini jalan terpisah:
// menunggu uji selesai, memberi 45 detik untuk mati dengan rapi, lalu mematikannya. Hanya di mesin GitHub.
const jagaPenutupan = () => {
  if (!process.env.GITHUB_ACTIONS) return;
  spawn('sh', ['-c', `while kill -0 ${process.pid} 2>/dev/null; do sleep 2; done; sleep 45; pkill -9 -f qemu-system-x86_64; pkill -9 crashpad_handler`], { detached: true, stdio: 'ignore' }).unref();
};

export async function siapkanEmulator() {
  jagaPenutupan();
  // Tanpa kartu grafis semuanya lambat, jadi dialog "tidak merespons" disembunyikan sejak awal.
  coba(() => sh('settings put global hide_error_dialogs 1'));
  for (let i = 0; i < 60 && !/RUNNING_UNLOCKED/.test(coba(() => sh('dumpsys user | grep State:'))); i++) await tidur(2000);
  // Layanan Google Play di emulator memulai ulang dirinya pada menit pertama, dan Android ikut mematikan aplikasi yang sedang memakai salah satu layanannya
  // (WebView memakai penyedia hurufnya). Aplikasi bawaan lain dimatikan supaya tidak berebut CPU.
  for (const x of BAWAAN) coba(() => sh(`pm disable-user --user 0 ${x}`));
  await tidur(20000);
  coba(() => sh('settings put global heads_up_notifications_enabled 0'));
  buangDialog();
  // layar dikecilkan, tata letaknya sama
  sh('wm size 480x1068'); sh('wm density 187'); await tidur(6000);
  coba(() => sh('settings put secure immersive_mode_confirmations confirmed'));
}

// Kalau dialognya disembunyikan, Android langsung mematikan aplikasi yang telat menjawab sentuhan. Di emulator itu wajar, jadi batas waktunya dimatikan untuk aplikasi yang diuji.
export const tanpaBatasWaktu = paket => sh(`am set-debug-app --persistent ${paket}`);
