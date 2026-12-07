import { describe, expect, it } from 'vitest';
import { debtRows, financeInRange, periodRange, salaryRows } from './finance';

describe('periodRange', () => {
  // 2026-12-08 salı
  it('gün, hafta (pazartesi başlar), ay, 3 ay, tümü', () => {
    expect(periodRange('gun', '2026-12-08')).toEqual({ from: '2026-12-08', to: '2026-12-08' });
    expect(periodRange('hafta', '2026-12-08')).toEqual({ from: '2026-12-07', to: '2026-12-13' });
    expect(periodRange('ay', '2026-12-08')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(periodRange('3ay', '2026-12-08')).toEqual({ from: '2026-10-01', to: '2026-12-31' });
    expect(periodRange('tumu', '2026-12-08')).toEqual({ from: '0000-01-01', to: '9999-12-31' });
  });
  it('özel aralık verilen tarihleri kullanır, ters girilirse düzeltir', () => {
    expect(periodRange('ozel', '2026-12-08', { from: '2026-12-20', to: '2026-12-01' })).toEqual({ from: '2026-12-01', to: '2026-12-20' });
  });
});

describe('financeInRange', () => {
  const plans = [{ installments: [
    { no: 1, dueDate: '2026-11-01', amountKurus: 1000, paidAt: '2026-12-02' },
    { no: 2, dueDate: '2026-12-01', amountKurus: 1000 },
    { no: 3, dueDate: '2027-01-01', amountKurus: 1000 },
  ] }];
  const expenses = [{ date: '2026-12-03', amountKurus: 300 }, { date: '2026-10-03', amountKurus: 999 }];
  const salaries = [{ date: '2026-12-05', amountKurus: 200 }];
  it('aralıktaki tahsilat, vade, gider ve maaşı toplar', () => {
    const f = financeInRange({ plans, expenses, salaries }, { from: '2026-12-01', to: '2026-12-31' });
    expect(f).toMatchObject({ revenueKurus: 1000, collectedKurus: 1000, receivableKurus: 1000, expenseKurus: 300, salaryKurus: 200, profitKurus: 500 });
  });
  it('tümü eski özetle aynı sonucu verir', () => {
    const f = financeInRange({ plans, expenses, salaries }, periodRange('tumu', '2026-12-08'));
    expect(f).toMatchObject({ revenueKurus: 3000, collectedKurus: 1000, receivableKurus: 2000, expenseKurus: 1299, salaryKurus: 200 });
  });
});

describe('salaryRows', () => {
  const lessons = [{ id: 'L1', name: '15:00', startDate: '2026-09-01' }, { id: 'L2', name: '16:00', startDate: '2026-10-01' }];
  it('her antrenörün her dersi ayrı satırdır; dersli ödeme o satıra düşer', () => {
    const pays = [
      { id: 'L1_c1', lessonId: 'L1', coachId: 'c1', coachIds: ['c1'], coachPayKurus: 5000 },
      { id: 'L1_c2', lessonId: 'L1', coachId: 'c2', coachIds: ['c2'], coachPayKurus: 2000 },
      { id: 'L2_c1', lessonId: 'L2', coachId: 'c1', coachIds: ['c1'], coachPayKurus: 4000 },
    ];
    const rows = salaryRows(pays, lessons, [{ coachId: 'c1', lessonId: 'L2', amountKurus: 1500 }]);
    expect(rows.map((r) => [r.coachId, r.lessonId, r.totalKurus, r.paidKurus, r.remainingKurus])).toEqual([
      ['c1', 'L1', 5000, 0, 5000], ['c2', 'L1', 2000, 0, 2000], ['c1', 'L2', 4000, 1500, 2500],
    ]);
  });
  it('eski kayıt: ders başına tek kayıt her antrenöre tam tutar; dersi yazılmamış ödeme eski dersten başlayarak düşer', () => {
    const pays = [{ id: 'L1', coachIds: ['c1'], coachPayKurus: 3000 }, { id: 'L2', coachIds: ['c1'], coachPayKurus: 3000 }];
    const rows = salaryRows(pays, lessons, [{ coachId: 'c1', amountKurus: 4000 }]);
    expect(rows.map((r) => [r.lessonId, r.paidKurus, r.remainingKurus])).toEqual([['L1', 3000, 0], ['L2', 1000, 2000]]);
  });
});

describe('debtRows', () => {
  it('borca bağlı giderleri ödenen sayar', () => {
    const rows = debtRows([{ id: 'd1', title: 'Malzeme', creditor: 'X', amountKurus: 1000, dueDate: '2026-12-30' }], [{ debtId: 'd1', amountKurus: 400 }, { amountKurus: 50 }]);
    expect(rows[0]).toMatchObject({ paidKurus: 400, remainingKurus: 600 });
  });
});
