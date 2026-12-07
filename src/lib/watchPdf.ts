import { needsImage, stripNames } from './watch';

const MAX_BYTES = 10_000_000;
const MAX_TEXT = 12000;
const MAX_SIDE = 1600;

async function openPdf(data: ArrayBuffer) {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs.getDocument({ data }).promise;
}

/** PDF'in bütün sayfalarındaki yazı, satır sırasıyla. */
export async function pdfText(data: ArrayBuffer): Promise<string> {
  const doc = await openPdf(data);
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n += 1) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    pages.push(items.map((i) => ('str' in i ? `${i.str}${i.hasEOL ? '\n' : ' '}` : '')).join(''));
  }
  return pages.join('\n');
}

/** Yazısı olmayan PDF'in ilk sayfaları resim olarak (uzun kenar en çok 1600 px); yalnız telefondaki yazı tanımaya gider. */
export async function pdfImages(data: ArrayBuffer, maxPages = 2): Promise<string[]> {
  const doc = await openPdf(data);
  const images: string[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, maxPages); n += 1) {
    const page = await doc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(2, MAX_SIDE / Math.max(base.width, base.height)) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
    images.push(canvas.toDataURL('image/jpeg', 0.8));
  }
  return images;
}

/**
 * Resimdeki yazı telefonda (Tesseract) tanınır; resim cihazdan çıkmaz.
 * Dosyalar kendi sitemizden gelir: public/tesseract (scripts/tesseract-kopyala.mjs).
 */
export async function ocrImages(images: string[]): Promise<string> {
  const { createWorker, OEM } = await import('tesseract.js');
  const base = new URL('tesseract', document.baseURI).href;
  const worker = await createWorker(['tur', 'eng'], OEM.LSTM_ONLY, {
    workerPath: `${base}/worker.min.js`, corePath: base, langPath: base, gzip: false, workerBlobURL: false,
  });
  try {
    const pages: string[] = [];
    for (const image of images) pages.push((await worker.recognize(image)).data.text);
    return pages.join('\n');
  } finally {
    await worker.terminate();
  }
}

/**
 * Yazılı PDF'te metin doğrudan, yazısız PDF'te telefonda tanınan metin kullanılır.
 * Her iki yolda da çocukların adları silinir; yapay zekâya yalnız adı silinmiş metin gider.
 */
export async function fromPdfText(text: string, names: string[], ocr: () => Promise<string>): Promise<{ text: string; ocr: boolean }> {
  if (!needsImage(text)) return { text: stripNames(text, names).slice(0, MAX_TEXT), ocr: false };
  const read = await ocr();
  if (needsImage(read)) throw new Error('Bu dosyadan yazı okunamadı.');
  return { text: stripNames(read, names).slice(0, MAX_TEXT), ocr: true };
}

/** Dosyayı Worker'a gidecek adı silinmiş metne çevirir. PDF ve sayfa resimleri cihazdan çıkmaz. */
export async function prepareWatchRequest(file: File, names: string[]): Promise<{ text: string; ocr: boolean }> {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) throw new Error('Yalnız PDF yüklenebilir.');
  if (file.size > MAX_BYTES) throw new Error('Dosya en fazla 10 MB olabilir.');
  const data = await file.arrayBuffer();
  const text = await pdfText(data.slice(0)).catch(() => { throw new Error('PDF açılamadı. Dosya şifreli veya bozuk olabilir.'); });
  return fromPdfText(text, names, async () => ocrImages(await pdfImages(data)));
}
