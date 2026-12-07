// Akıllı saat PDF okuyucusunu denemek için sahte verili örnek raporlar üretir.
// Çıktı: indirilenler/saat-ornek/ (repoya girmez). Gerçek kişi adı yoktur.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { jsPDF } from 'jspdf';

const require = createRequire(import.meta.url);
const font = readFileSync(require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf')).toString('base64');
const out = 'indirilenler/saat-ornek';
mkdirSync(out, { recursive: true });

function report(file, title, lines) {
  const doc = new jsPDF();
  doc.addFileToVFS('DejaVu.ttf', font);
  doc.addFont('DejaVu.ttf', 'DejaVu', 'normal');
  doc.setFont('DejaVu');
  doc.setFontSize(16);
  doc.text(title, 15, 20);
  doc.setFontSize(11);
  lines.forEach((line, i) => doc.text(line, 15, 34 + i * 7));
  writeFileSync(`${out}/${file}`, Buffer.from(doc.output('arraybuffer')));
}

report('ornek-tr.pdf', 'Havuzda Yüzme · 08.12.2026', [
  'Sporcu: Deneme Sporcu', 'Cihaz: Garmin Swim 2', 'Havuz uzunluğu: 25 m',
  'Toplam süre: 1:02:15', 'Mesafe: 1,5 km', 'Ortalama nabız: 142 atım/dk', 'Maksimum nabız: 176 atım/dk',
  'Ortalama SpO2: %97', 'En düşük SpO2: %94', 'Kalori: 410 kcal', 'Ortalama kulaç hızı: 28 kulaç/dk', 'Ortalama SWOLF: 38',
  'Turlar:', '1. 400 m  7:10  ort. nabız 131', '2. 8x50 m  6:40  ort. nabız 151', '3. 300 m  5:45  ort. nabız 139',
]);

report('ornek-en.pdf', 'Pool Swim Workout · Dec 8, 2026', [
  'Athlete: Test Swimmer', 'Device: Apple Watch', 'Pool length: 25 m',
  'Workout time: 58:30', 'Distance: 1,400 m', 'Avg Heart Rate: 138 bpm', 'Max Heart Rate: 171 bpm',
  'Blood Oxygen: 98%', 'Active Calories: 365 kcal', 'Avg Stroke Rate: 26 spm',
]);

console.log(`Örnekler yazıldı: ${out}/ornek-tr.pdf, ${out}/ornek-en.pdf`);
