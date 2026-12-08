import { useMemo, useState, type FormEvent } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Trash2 } from 'lucide-react';
import { useSession } from '../../lib/session';
import { db, useCollection } from '../../lib/store';
import { toIso } from '../../lib/rules';
import { debtRows, financeInRange, periodRange, salaryRows, type Period } from '../../lib/finance';
import { Link } from 'react-router-dom';
import { dateTr, money, toKurus } from '../../lib/format';
import type { Debt, Enrollment, Expense, Lesson, LessonPay, SalaryPayment, Student } from '../../lib/types';

const PERIODS: [Period, string][] = [['gun', 'Bugün'], ['hafta', 'Bu hafta'], ['ay', 'Bu ay'], ['3ay', 'Son 3 ay'], ['ozel', 'Tarih aralığı'], ['tumu', 'Tümü']];

export default function Finance() {
  const { club } = useSession();
  const clubId = club?.id ?? '';
  const scope = { clubId };
  const enrollments = useCollection<Enrollment>('enrollments', scope);
  const expenses = useCollection<Expense>('expenses', scope);
  const salaries = useCollection<SalaryPayment>('salaries', scope);
  const lessons = useCollection<Lesson>('lessons', scope);
  const students = useCollection<Student>('students', scope);
  const pays = useCollection<LessonPay>('lessonPay', scope);
  const debts = useCollection<Debt>('debts', scope);
  // Borç kartı süre süzgecinden bağımsızdır: bugün kalan toplam borç (antrenör maaşları + elle girilen borçlar).
  const debtLeft = [...salaryRows(pays, lessons, salaries), ...debtRows(debts, expenses)].reduce((t, r) => t + Math.max(0, r.remainingKurus), 0);
  const [expense, setExpense] = useState({ title: '', category: 'Havuz kirası', date: toIso(new Date()), amount: '' });
  const [period, setPeriod] = useState<Period>('ay');
  const [custom, setCustom] = useState({ from: toIso(new Date()), to: toIso(new Date()) });
  const range = periodRange(period, toIso(new Date()), custom);
  const f = useMemo(() => financeInRange({ plans: enrollments, expenses, salaries }, range), [enrollments, expenses, salaries, range.from, range.to]);
  const shownExpenses = expenses.filter((x) => x.date >= range.from && x.date <= range.to).sort((a, b) => b.date.localeCompare(a.date));
  const expected = lessons.reduce((s, l) => s + l.feeKurus * students.filter((x) => x.lessonId === l.id).length, 0);
  const chart = f.monthly.map((m) => ({ month: m.month, Tahsilat: m.collected / 100, Gider: m.expense / 100 }));

  const addExpense = async (e: FormEvent) => {
    e.preventDefault();
    await db.add('expenses', { clubId, title: expense.title.trim(), category: expense.category, date: expense.date, amountKurus: toKurus(expense.amount) });
    setExpense({ ...expense, title: '', amount: '' });
  };

  return (
    <div className="page">
      <header className="page-head"><div><h1>Gelir gider</h1><p className="page-meta">{period === 'tumu' ? 'Bütün kayıtlar' : `${dateTr(range.from)} – ${dateTr(range.to)}`}</p></div></header>
      <section className="card stack" aria-label="Süre">
        <div className="chips" role="group" aria-label="Süre seç">{PERIODS.map(([key, label]) => <button type="button" key={key} aria-pressed={period === key} className={period === key ? 'chip on' : 'chip'} onClick={() => setPeriod(key)}>{label}</button>)}</div>
        {period === 'ozel' && <div className="form-grid">
          <label>Başlangıç<input type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /></label>
          <label>Bitiş<input type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></label>
        </div>}
      </section>
      <section className="stats finance">
        <article><span>Ciro</span><strong className="fit">{money(f.revenueKurus)}</strong></article>
        <article><span>Tahsil edilen</span><strong className="fit">{money(f.collectedKurus)}</strong></article>
        <article><span>Vadesi gelen alacak</span><strong className="fit">{money(f.receivableKurus)}</strong></article>
        <article><span>Gider</span><strong className="fit">{money(f.expenseKurus)}</strong></article>
        <article><span>Ödenen maaş</span><strong className="fit">{money(f.salaryKurus)}</strong></article>
        <article><span>Net kâr</span><strong className="fit">{money(f.profitKurus)}</strong></article>
        <article><span>Öğrenci sayısına göre gelir</span><strong className="fit">{money(expected)}</strong></article>
        <article><span>Kalan borç</span><strong className="fit">{money(debtLeft)}</strong></article>
      </section>
      <section className="card"><h2>Aylık tahsilat ve gider</h2>
        {chart.length === 0 ? <p className="muted">Henüz finans hareketi yok.</p> : <div className="chart"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart}><CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="month" stroke="var(--muted)" fontSize={12} /><YAxis stroke="var(--muted)" fontSize={12} width={64} /><Tooltip cursor={{ fill: 'var(--panel-2)' }} formatter={(v) => money(Number(v) * 100)} contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--text)' }} /><Legend /><Bar dataKey="Tahsilat" fill="var(--accent)" radius={[4, 4, 0, 0]} /><Bar dataKey="Gider" fill="var(--orange)" radius={[4, 4, 0, 0]} /></BarChart>
        </ResponsiveContainer></div>}
      </section>
      <div className="two-col">
        <form className="card stack" onSubmit={addExpense}><h2>Gider ekle</h2>
          <label>Açıklama<input required value={expense.title} onChange={(e) => setExpense({ ...expense, title: e.target.value })} /></label>
          <div className="form-grid">
            <label>Kategori<select value={expense.category} onChange={(e) => setExpense({ ...expense, category: e.target.value })}>{['Havuz kirası', 'Malzeme', 'Personel', 'Ulaşım', 'Yarış', 'Diğer'].map((c) => <option key={c}>{c}</option>)}</select></label>
            <label>Tarih<input type="date" required value={expense.date} onChange={(e) => setExpense({ ...expense, date: e.target.value })} /></label>
            <label>Tutar (TL)<input required inputMode="decimal" pattern="[0-9₺ ]+([.,][0-9]+)*" title="Örnek: 1.500 veya 1.500,50" value={expense.amount} onChange={(e) => setExpense({ ...expense, amount: e.target.value })} /></label>
          </div><button className="primary">Gider ekle</button>
        </form>
        <section className="card stack"><h2>Maaş ve borç ödemeleri</h2><p className="muted">Antrenör maaşları ders saati başına, diğer borçlar tek tek Borçlar sayfasında izlenir. Orada girilen ödeme buraya kendiliğinden işlenir.</p><div><Link className="button" to="/borclar">Borçlara git</Link></div></section>
      </div>
      <section className="card"><h2>Giderler</h2>{shownExpenses.length === 0 && <p className="muted">Bu sürede gider yok.</p>}<ul className="simple-list">{shownExpenses.map((x) => <li key={x.id}><span>{x.title}<small>{x.category} · {dateTr(x.date)} · {money(x.amountKurus)}</small></span><button className="ghost icon" aria-label={`${x.title} giderini sil`} onClick={() => db.remove('expenses', x.id)}><Trash2 size={16} /></button></li>)}</ul></section>
    </div>
  );
}
