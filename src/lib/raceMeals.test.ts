import { describe, it, expect } from 'vitest';
import { dailyMeals } from './seasonMeals';
import { adaptMeals, emptyNutrition } from './nutrition';

describe('Onaylanacak yarış atıştırmalıkları', () => {
  it('yarış öncesini, molayı ve toparlanmayı ayırır; bilinmeyen bitiş saati uydurmaz', () => {
    const meals = dailyMeals('2026-12-04','10:00',45,4,'race',true,false,true,'');
    expect(meals[0].when).toBe('2026-12-04 07:00');
    const gap = meals.findIndex(m => m.label.includes('Yarış aralarında'));
    const after = meals.findIndex(m => m.label.includes('Son yarıştan sonra'));
    expect(gap).toBeGreaterThan(0);
    expect(after).toBeGreaterThan(gap);
    expect(meals[after].when).toBe('');
    expect(meals[gap].foods).toContain('Muz');
  });
  it('yarış arası atıştırmalıklarına da alerji uyarlaması uygular', () => {
    const n = { ...emptyNutrition('club','2026-12-04'), allergens: ['gluten' as const], checkedAt: '2026-12-04', consentAt: '2026-12-04' };
    const adapted = adaptMeals(dailyMeals('2026-12-04','10:00',60,7,'race',true,false,true,''), n, true);
    const snack = adapted?.meals.find(m => m.label.includes('Yarış aralarında'));
    expect(snack?.foods).toContain('Pirinç patlağı');
    expect(snack?.foods).not.toContain('Beyaz ekmek');
  });
});
