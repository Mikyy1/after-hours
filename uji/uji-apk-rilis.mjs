// Pemeriksaan terakhir sebelum rilis: APK bertanda tangan asli dipasang di emulator, dibuka, dan dibuka lagi tanpa internet.
// node uji/uji-apk-rilis.mjs <apk rilis>
import { tidur } from './peramban.mjs';
import { adb, coba, sh, siapkanEmulator, tanpaBatasWaktu } from './emulator.mjs';

const R = 'id.afterhours.game';
const siap = async nama => {
  for (let i = 0; i < 300; i++) {
    const m = coba(() => adb('logcat', '-d', '-v', 'raw', '-s', 'AfterHours:I')).match(/siap: versi ([\d.]+) dalam (\d+) ms/);
    if (m) return console.log(`LULUS  ${nama}: versi ${m[1]}, ${m[2]} ms di emulator`);
    await tidur(1000);
  }
  console.log(coba(() => adb('logcat', '-d', '-t', '300')));
  throw Error('GAGAL  ' + nama);
};
const buka = () => { adb('logcat', '-c'); adb('shell', 'am', 'start', '-W', '-n', `${R}/${R}.MainActivity`); };

await siapkanEmulator();
adb('install', '-r', process.argv[2]);
tanpaBatasWaktu(R);
buka(); await siap('APK rilis terbuka');
sh('svc wifi disable'); sh('svc data disable'); await tidur(2500);
adb('shell', 'am', 'force-stop', R);
buka(); await siap('APK rilis terbuka tanpa internet');
