import data from '../data/standards.json';
import type { Standard } from './rules';

// Barajlar uygulamayla gelir, Firestore okuma kotası harcamaz. Güncelleme: node scripts/tyf-barajlar.mjs
export const STANDARDS = data.standards as Standard[] & Array<Standard & { title: string; when: string; source: string }>;
export const STANDARD_SOURCE = data.source;
export const STANDARD_SEASON = data.season;

export const groupLabel = (s: Pick<Standard, 'when'> & { title?: string }) => {
  const title = (s as { title?: string }).title ?? '';
  // TYF yeni bir yarış türü eklerse yanlış başlığa düşmez, kendi adıyla görünür.
  const name = /MİLLİ/.test(title) ? 'Milli Takım Seçmesi' : !/ŞAMPİYONA/.test(title) && title ? title : /KISA KULVAR/.test(title) ? 'Türkiye Şampiyonası (Kısa Kulvar)' : 'Türkiye Şampiyonası (Uzun Kulvar)';
  return `${name} · ${s.when}`;
};

/** Yarışın kendi havuzu. Reglaman diğer havuz için de tablo verir (ör. uzun kulvar seçmesine kısa kulvar derecesiyle başvuru); sayfa önce yarışın kendi tablosunu açar. */
export const meetPool = (title: string): '25m' | '50m' | undefined => (/UZUN KULVAR/.test(title) ? '50m' : /KISA KULVAR/.test(title) ? '25m' : undefined);
