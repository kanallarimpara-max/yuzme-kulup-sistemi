import { describe, expect, it } from 'vitest';
import { adaptMeals, blockReason, dietPlan, emptyNutrition, expiring, FOOD_ALLERGENS, type Allergen, type Nutrition } from './nutrition';
import { dailyMeals, restMeals } from './seasonMeals';

const n = (x: Partial<Nutrition> = {}): Nutrition => ({ clubId: 'c1', allergens: [], plant: false, general: '', heavy: '', taper: '', preRace: '', afterRace: '', checkedAt: '2026-12-01', consentAt: '2026-12-01', ...x });
const ALL: Allergen[] = ['sut', 'yumurta', 'balik', 'gluten', 'soya', 'baklagil'];
const subsets = Array.from({ length: 64 }, (_, m) => ALL.filter((_, i) => m >> i & 1));
const ANIMAL = ['Yumurta', 'Tavuk', 'Balık', 'Yoğurt', 'Ayran'];

describe('beslenme kaydı', () => {
  it('kontrol, rıza ve diğer alerji eksikliğini ayırır', () => {
    expect(blockReason()).toBe('Beslenme bilgisi kontrol edilmedi.');
    expect(blockReason(n({ checkedAt: '' }))).toBe('Beslenme bilgisi kontrol edilmedi.');
    expect(blockReason(n({ consentAt: '' }))).toBe('Veli rızası kaydedilmedi.');
    expect(blockReason(n({ allergens: ['diger'] }))).toBe('Diğer alerji için diyetisyen planı gerekli.');
    expect(blockReason(n())).toBeNull();
  });

  it('her alerjen birleşiminde yalnız güvenli yiyecek bırakır', () => {
    for (const allergens of subsets) for (const plant of [false, true]) for (const easy of [false, true]) for (const choice of [0, 1, 2]) for (const phase of ['base', 'recovery'] as const) for (const hard of [false, true]) {
      const all = [restMeals(phase, plant, easy, choice), dailyMeals('2026-12-01', '17:00', hard ? 90 : 45, hard ? 8 : 4, phase, false, plant, easy, '', choice)];
      for (const meals of all) {
        const out = adaptMeals(meals, n({ allergens, plant }), easy);
        for (const meal of out?.meals ?? []) {
          expect(new Set(meal.foods).size).toBe(meal.foods.length);
          for (const food of meal.foods) {
            expect(FOOD_ALLERGENS).toHaveProperty([food]);
            expect(FOOD_ALLERGENS[food].some((a) => allergens.includes(a))).toBe(false);
            if (plant) expect(ANIMAL).not.toContain(food);
          }
        }
      }
    }
  });

  it('alerji yoksa menüyü değiştirmez', () => {
    const meals = dailyMeals('2026-12-01', '17:00', 90, 8, 'specific', false, false, false, '', 1);
    expect(adaptMeals(meals, n(), false)).toEqual({ meals, changes: [] });
  });

  it('alerjiye göre değişen yiyecekleri antrenöre bildirir', () => {
    const meals = [{ when: '', label: 'Ara öğün', foods: ['Elma', 'Yoğurt', 'Tam tahıllı ekmek', 'Ayran', 'Su'] }];
    expect(adaptMeals(meals, n({ allergens: ['sut', 'gluten'] }), false)).toEqual({
      meals: [{ when: '', label: 'Ara öğün', foods: ['Elma', 'Muz', 'Pirinç patlağı', 'Zeytin', 'Su'] }],
      changes: ['Yoğurt yerine Muz', 'Tam tahıllı ekmek yerine Pirinç patlağı', 'Ayran yerine Zeytin'],
    });
    expect(adaptMeals([{ when: '', label: 'Ara öğün', foods: ['Tuzlu kraker'] }], n({ allergens: ['gluten'] }), true)?.meals[0].foods).toEqual(['Tuzlu haşlanmış patates']);
  });

  it('ana öğünde ekmek yerine pirinç, ara öğünde pirinç patlağı verir', () => {
    const swap = (foods: string[], allergens: Allergen[]) => adaptMeals([{ when: '', label: '', foods }], n({ allergens }), false)?.meals[0].foods;
    expect(swap(['Tam tahıllı ekmek', 'Balık', 'Su'], ['gluten'])).toEqual(['Pirinç', 'Balık', 'Su']);
    expect(swap(['Elma', 'Yoğurt', 'Tam tahıllı ekmek', 'Su'], ['gluten'])).toEqual(['Elma', 'Yoğurt', 'Pirinç patlağı', 'Su']);
  });

  it('düşük lifli bitkisel günde yalnız tofu kullanır, baklagili geri getirmez', () => {
    expect(adaptMeals([{ when: '', label: 'Akşam', foods: ['Tofu'] }], n({ plant: true, allergens: ['soya'] }), true)).toBeNull();
    expect(adaptMeals([{ when: '', label: 'Akşam', foods: ['Tofu'] }], n({ plant: true, allergens: ['soya'] }), false)?.meals[0].foods).toEqual(['Mercimek']);
  });

  it('güvenli karşılık yoksa veya yiyecek tanınmıyorsa menü vermez', () => {
    expect(adaptMeals(restMeals('race', true, true), n({ plant: true, allergens: ['soya'] }), true)).toBeNull();
    expect(adaptMeals([{ when: '', label: 'Öğle', foods: ['Bilinmeyen yemek'] }], n(), false)).toBeNull();
  });

  it('dönem planını genel plana tercih eder', () => {
    const plans = n({ general: 'genel', heavy: 'yoğun', taper: 'taper', preRace: 'yarış öncesi', afterRace: 'yarış sonrası' });
    expect(dietPlan(plans, 'recovery', true, true)).toBe('yarış sonrası');
    expect(dietPlan(plans, 'taper', true, true)).toBe('yarış öncesi');
    expect(dietPlan(plans, 'taper', false, true)).toBe('taper');
    expect(dietPlan(plans, 'specific', false, true)).toBe('yoğun');
    expect(dietPlan(plans, 'base', false, false)).toBe('genel');
    expect(dietPlan(n({ general: 'genel', taper: '  ' }), 'taper', false, false)).toBe('genel');
    expect(dietPlan(n(), 'taper', false, false)).toBe('');
  });
});

it('bitmiş ve 30 gün içindeki belgeleri listeler', () => {
  expect(expiring({ license: '2026-11-30', paper: '2026-12-31' }, '2026-12-01')).toEqual([{ kind: 'license', date: '2026-11-30', left: -1 }, { kind: 'paper', date: '2026-12-31', left: 30 }]);
  expect(expiring({ license: '2027-01-01' }, '2026-12-01')).toEqual([]);
  expect(expiring({ license: '', paper: '2026-12-01' }, '2026-12-01')).toEqual([{ kind: 'paper', date: '2026-12-01', left: 0 }]);
  expect(expiring({}, '2026-12-01')).toEqual([]);
});

it('rıza geri alınınca bütün sağlık bilgisi boşalır', () => {
  expect(emptyNutrition('c1', '2026-12-05')).toEqual({ clubId: 'c1', allergens: [], plant: false, general: '', heavy: '', taper: '', preRace: '', afterRace: '', checkedAt: '2026-12-05', consentAt: '' });
});
