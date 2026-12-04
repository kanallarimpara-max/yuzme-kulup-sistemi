import { dayDiff, type Phase } from './season.ts';

/** Menü veya alerjen kuralı değişince artırılır; önceki onaylar düşer. */
export const MENU_RULES = 2;

export type Allergen = 'sut' | 'yumurta' | 'balik' | 'gluten' | 'soya' | 'baklagil' | 'diger';
export type Nutrition = {
  clubId: string; allergens: Allergen[]; plant: boolean; general: string; heavy: string; taper: string; preRace: string; afterRace: string;
  checkedAt: string; consentAt: string;
};
export type Meal = { when: string; label: string; foods: string[] };

// Etiketi markaya göre değişen yiyeceklerde güvenli taraf seçilir.
export const FOOD_ALLERGENS: Record<string, readonly Allergen[]> = {
  Bulgur: ['gluten'],
  'Tam buğday makarnası': ['gluten', 'yumurta'],
  Makarna: ['gluten', 'yumurta'],
  'Tam tahıllı ekmek': ['gluten', 'sut', 'soya'],
  'Beyaz ekmek': ['gluten', 'sut', 'soya'],
  'Tuzlu kraker': ['gluten', 'sut', 'soya'],
  'Domates çorbası': ['gluten', 'sut', 'soya'],
  Yoğurt: ['sut'],
  Ayran: ['sut'],
  'Alışılmış bitkisel yoğurt alternatifi': ['soya', 'gluten', 'baklagil'],
  Yumurta: ['yumurta'],
  Balık: ['balik'],
  Tofu: ['soya', 'baklagil'],
  Mercimek: ['baklagil'],
  Nohut: ['baklagil'],
  Fasulye: ['baklagil'],
  Pirinç: [], Patates: [], Tavuk: [], Muz: [], Armut: [], Elma: [], 'Elma püresi': [],
  'Renkli mevsim sebzeleri': [], 'Soyulup pişirilmiş havuç': [],
  'Pirinç patlağı': [], Zeytin: [], 'Tuzlu haşlanmış patates': [], Su: [],
};

const GRAINS = ['Bulgur', 'Tam buğday makarnası', 'Makarna', 'Pirinç', 'Patates'];
const BREADS = ['Tam tahıllı ekmek', 'Beyaz ekmek'];
const YOGURTS = ['Yoğurt', 'Alışılmış bitkisel yoğurt alternatifi'];
const SALTY = ['Ayran', 'Domates çorbası', 'Tuzlu kraker'];
const PROTEINS = ['Yumurta', 'Tavuk', 'Balık', 'Mercimek', 'Nohut', 'Fasulye', 'Tofu'];

function substitutes(food: string, mainMeal: boolean, plant: boolean, easy: boolean): string[] {
  // Ana öğündeki ekmek tahılın yerine geçer; ara öğünde hafif karşılığı verilir.
  if (GRAINS.includes(food) || (mainMeal && BREADS.includes(food))) return ['Pirinç', 'Patates'];
  if (BREADS.includes(food)) return ['Pirinç patlağı'];
  if (YOGURTS.includes(food)) return ['Muz'];
  if (SALTY.includes(food)) return [easy ? 'Tuzlu haşlanmış patates' : 'Zeytin'];
  if (!PROTEINS.includes(food)) return [];
  if (!plant) return ['Tavuk', 'Yumurta', 'Balık'];
  // Yarışa yakın düşük lifli günde baklagil kullanılmaz.
  return easy ? ['Tofu'] : ['Mercimek', 'Nohut', 'Fasulye', 'Tofu'];
}

/** Otomatik menüye engel. Diyetisyen planı "diğer" alerjide de kullanılabilir, kontrol ve rıza yine gerekir. */
export function blockReason(n?: Nutrition): string | null {
  if (!n?.checkedAt) return 'Beslenme bilgisi kontrol edilmedi.';
  if (!n.consentAt) return 'Veli rızası kaydedilmedi.';
  if (n.allergens.includes('diger')) return 'Diğer alerji için diyetisyen planı gerekli.';
  return null;
}

/** Alerjene uymayan yiyecekleri değiştirir. Güvenli karşılık yoksa veya yiyecek listede değilse null döner. */
export function adaptMeals(meals: Meal[], n: Nutrition, easy: boolean): { meals: Meal[]; changes: string[] } | null {
  const safe = (food: string) => Object.hasOwn(FOOD_ALLERGENS, food) && !FOOD_ALLERGENS[food].some((a) => n.allergens.includes(a));
  const changes = new Set<string>();
  const adapted: Meal[] = [];
  for (const meal of meals) {
    const foods = new Set<string>();
    const mainMeal = meal.foods.some((food) => PROTEINS.includes(food));
    for (const food of meal.foods) {
      if (!Object.hasOwn(FOOD_ALLERGENS, food)) return null;
      const next = safe(food) ? food : substitutes(food, mainMeal, n.plant, easy).find(safe);
      if (!next) return null;
      if (next !== food) changes.add(`${food} yerine ${next}`);
      foods.add(next);
    }
    adapted.push({ ...meal, foods: [...foods] });
  }
  return { meals: adapted, changes: [...changes] };
}

/** Rıza yokken tutulabilecek kayıt: hiçbir sağlık bilgisi içermez. */
export const emptyNutrition = (clubId: string, checkedAt: string): Nutrition =>
  ({ clubId, allergens: [], plant: false, general: '', heavy: '', taper: '', preRace: '', afterRace: '', checkedAt, consentAt: '' });

/** Süresi dolan veya 30 gün içinde dolacak lisans ve evrak. */
export function expiring(dates: { license?: string; paper?: string }, today: string) {
  return (['license', 'paper'] as const).flatMap((kind) => {
    const date = dates[kind];
    const left = date ? dayDiff(date, today) : Infinity;
    return date && left <= 30 ? [{ kind, date, left }] : [];
  });
}

/** Diyetisyenin o döneme özgü planı, yoksa genel planı. */
export function dietPlan(n: Nutrition, phase: Phase | null, preRace: boolean, hard: boolean): string {
  const period = phase === 'recovery' ? n.afterRace : preRace ? n.preRace : phase === 'taper' ? n.taper : hard ? n.heavy : '';
  return period.trim() || n.general.trim();
}
