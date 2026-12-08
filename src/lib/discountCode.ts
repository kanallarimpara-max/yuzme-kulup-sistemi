/**
 * İndirim kodunun karşılaştırma anahtarı. Türkçe büyük harfte "i" → "İ", "ı" → "I" olur;
 * kullanıcı "ilk" ya da "ILK" yazsa da aynı kod bulunsun diye İ, I'ya indirilir.
 */
export const discountKey = (code: string) => code.trim().toLocaleUpperCase('tr-TR').replace(/İ/g, 'I');
