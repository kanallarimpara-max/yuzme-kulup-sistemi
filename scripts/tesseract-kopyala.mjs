// Resimli saat PDF'lerini telefonda okumak için Tesseract dosyalarını public/tesseract altına koyar.
// Dosyalar kendi sitemizden sunulur; APK ve EXE'de de internetten indirme gerekmez.
// Dil dosyaları açılmış olarak konur (sunucunun kendi sıkıştırmasıyla çakışmasın diye; istemcide gzip: false).
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const require = createRequire(import.meta.url);
const out = 'public/tesseract';
mkdirSync(out, { recursive: true });

const pkgDir = (name) => dirname(require.resolve(`${name}/package.json`));
copyFileSync(join(pkgDir('tesseract.js'), 'dist', 'worker.min.js'), join(out, 'worker.min.js'));
// Yalnız LSTM dil dosyası kullanılır; tarayıcı desteğine göre biri seçilir.
for (const core of ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js']) {
  copyFileSync(join(pkgDir('tesseract.js-core'), core), join(out, core));
}
for (const lang of ['tur', 'eng']) {
  const target = join(out, `${lang}.traineddata`);
  if (existsSync(target)) continue;
  writeFileSync(target, gunzipSync(readFileSync(join(pkgDir(`@tesseract.js-data/${lang}`), '4.0.0_best_int', `${lang}.traineddata.gz`))));
}
console.log(`Tesseract dosyaları hazır: ${out}`);
