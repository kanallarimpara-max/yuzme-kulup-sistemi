/** Gelir gider süzgeci, maaş ve borç satırları. Para kuruş, tarih YYYY-AA-GG. */
export type Period = 'gun' | 'hafta' | 'ay' | '3ay' | 'ozel' | 'tumu';
export type Range = { from: string; to: string };

const iso = (d: Date) => d.toISOString().slice(0, 10);
const at = (s: string) => new Date(`${s}T12:00:00Z`);
const monthEnd = (y: number, m: number) => iso(new Date(Date.UTC(y, m + 1, 0, 12)));

export function periodRange(period: Period, today: string, custom?: Range): Range {
  const d = at(today);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  switch (period) {
    case 'gun': return { from: today, to: today };
    case 'hafta': {
      const start = new Date(d);
      start.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
      const end = new Date(start);
      end.setUTCDate(start.getUTCDate() + 6);
      return { from: iso(start), to: iso(end) };
    }
    case 'ay': return { from: `${today.slice(0, 7)}-01`, to: monthEnd(y, m) };
    case '3ay': return { from: iso(new Date(Date.UTC(y, m - 2, 1, 12))), to: monthEnd(y, m) };
    case 'ozel': {
      const a = custom?.from || today;
      const b = custom?.to || today;
      return a <= b ? { from: a, to: b } : { from: b, to: a };
    }
    default: return { from: '0000-01-01', to: '9999-12-31' };
  }
}

type Installment = { dueDate: string; amountKurus: number; paidAt?: string };
type Dated = { date: string; amountKurus: number };

/** Aralıktaki gelir gider özeti. Ciro ve alacak vadeye, tahsilat ödeme gününe, gider ve maaş kayıt gününe göre. */
export function financeInRange({ plans, expenses, salaries }: { plans: { installments: Installment[] }[]; expenses: Dated[]; salaries: Dated[] }, r: Range) {
  const inR = (d?: string) => Boolean(d) && d! >= r.from && d! <= r.to;
  const sum = (rows: { amountKurus: number }[]) => rows.reduce((s, x) => s + x.amountKurus, 0);
  const items = plans.flatMap((p) => p.installments);
  const due = items.filter((i) => inR(i.dueDate));
  const paid = items.filter((i) => inR(i.paidAt));
  const exp = expenses.filter((e) => inR(e.date));
  const sal = salaries.filter((e) => inR(e.date));
  const months = new Map<string, { month: string; collected: number; expense: number }>();
  const bucket = (date: string) => {
    const month = date.slice(0, 7);
    if (!months.has(month)) months.set(month, { month, collected: 0, expense: 0 });
    return months.get(month)!;
  };
  paid.forEach((i) => { bucket(i.paidAt!).collected += i.amountKurus; });
  [...exp, ...sal].forEach((e) => { bucket(e.date).expense += e.amountKurus; });
  const collectedKurus = sum(paid);
  const expenseKurus = sum(exp);
  const salaryKurus = sum(sal);
  return {
    revenueKurus: sum(due), collectedKurus, receivableKurus: sum(due.filter((i) => !i.paidAt)), expenseKurus, salaryKurus,
    profitKurus: collectedKurus - expenseKurus - salaryKurus,
    monthly: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)),
  };
}

type Pay = { id: string; lessonId?: string; coachId?: string; coachIds: string[]; coachPayKurus: number };
type Salary = { coachId: string; lessonId?: string; amountKurus: number };
export type SalaryRow = { key: string; coachId: string; lessonId: string; lessonName: string; totalKurus: number; paidKurus: number; remainingKurus: number };

/**
 * Her antrenörün her ders saati için maaşı ayrı satır. Kişi başı kayıt (`lessonId_uid`) yoksa eski ders kaydı
 * (`lessonPay/{lessonId}`) her görevliye tam tutar sayılır. Dersi yazılmamış eski ödemeler en eski dersten başlayarak düşülür.
 */
export function salaryRows(pays: Pay[], lessons: { id: string; name: string; startDate: string }[], salaries: Salary[]): SalaryRow[] {
  const rows: SalaryRow[] = [];
  const seen = new Set<string>();
  for (const p of pays) {
    const lessonId = p.lessonId ?? p.id;
    for (const coachId of p.coachId ? [p.coachId] : p.coachIds) {
      const key = `${lessonId}_${coachId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const paid = salaries.filter((s) => s.coachId === coachId && s.lessonId === lessonId).reduce((t, s) => t + s.amountKurus, 0);
      rows.push({ key, coachId, lessonId, lessonName: lessons.find((l) => l.id === lessonId)?.name ?? 'Silinmiş ders', totalKurus: p.coachPayKurus, paidKurus: paid, remainingKurus: p.coachPayKurus - paid });
    }
  }
  const start = (r: SalaryRow) => lessons.find((l) => l.id === r.lessonId)?.startDate ?? '';
  for (const coachId of new Set(rows.map((r) => r.coachId))) {
    let left = salaries.filter((s) => s.coachId === coachId && !s.lessonId).reduce((t, s) => t + s.amountKurus, 0);
    for (const r of rows.filter((x) => x.coachId === coachId).sort((a, b) => start(a).localeCompare(start(b)))) {
      const take = Math.min(left, Math.max(0, r.remainingKurus));
      r.paidKurus += take;
      r.remainingKurus -= take;
      left -= take;
    }
  }
  return rows;
}

export type Debt = { id: string; title: string; creditor: string; amountKurus: number; dueDate: string };
export function debtRows<T extends Debt>(debts: T[], expenses: { debtId?: string; amountKurus: number }[]) {
  return debts.map((d) => {
    const paidKurus = expenses.filter((e) => e.debtId === d.id).reduce((t, e) => t + e.amountKurus, 0);
    return { ...d, paidKurus, remainingKurus: d.amountKurus - paidKurus };
  });
}
