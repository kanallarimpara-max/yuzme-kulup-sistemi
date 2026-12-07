import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Trash2 } from 'lucide-react';
import { useSession } from '../../lib/session';
import { db, useCollection } from '../../lib/store';
import { toIso } from '../../lib/rules';
import { dateTr, money, toKurus } from '../../lib/format';
import { debtRows, salaryRows } from '../../lib/finance';
import { useConfirm } from '../../lib/confirm';
import type { Debt, Expense, Lesson, LessonPay, SalaryPayment, User } from '../../lib/types';

type Target =
  | { kind: 'maas'; title: string; coachId: string; lessonId: string; totalKurus: number; paidKurus: number; remainingKurus: number }
  | { kind: 'borc'; title: string; debtId: string; totalKurus: number; paidKurus: number; remainingKurus: number };

const amountProps = { inputMode: 'decimal' as const, pattern: '[0-9₺ ]+([.,][0-9]+)*', title: 'Örnek: 1.500 veya 1.500,50' };

/** Yönetici: antrenör maaşları (ders saati başına) ve elle girilen borçlar. Ödemeler gelir gidere işlenir. */
export default function Debts() {
  const { club } = useSession();
  const clubId = club?.id ?? '';
  const scope = { clubId };
  const lessons = useCollection<Lesson>('lessons', scope);
  const pays = useCollection<LessonPay>('lessonPay', scope);
  const salaries = useCollection<SalaryPayment>('salaries', scope);
  const expenses = useCollection<Expense>('expenses', scope);
  const debts = useCollection<Debt>('debts', scope);
  const users = useCollection<User>('users', scope);
  const [form, setForm] = useState({ title: '', creditor: '', amount: '', dueDate: toIso(new Date()) });
  const [target, setTarget] = useState<Target | null>(null);
  const [status, setStatus] = useState('');
  const [confirmDialog, confirm] = useConfirm();

  const salary = salaryRows(pays, lessons, salaries);
  const other = debtRows(debts, expenses);
  const name = (id: string) => users.find((u) => u.id === id)?.name ?? 'Antrenör';
  const totalLeft = [...salary, ...other].reduce((t, r) => t + Math.max(0, r.remainingKurus), 0);

  const addDebt = async (e: FormEvent) => {
    e.preventDefault();
    await db.add('debts', { clubId, title: form.title.trim(), creditor: form.creditor.trim(), amountKurus: toKurus(form.amount), dueDate: form.dueDate });
    setForm({ ...form, title: '', creditor: '', amount: '' });
  };
  const removeDebt = async (d: Debt & { paidKurus: number }) => {
    if (!(await confirm({ title: `${d.title} borcu silinsin mi?`, text: d.paidKurus ? 'Yapılmış ödemeler gelir giderde kalır.' : undefined, ok: 'Sil', danger: true }))) return;
    await db.remove('debts', d.id);
  };

  return (
    <div className="page">
      <header className="page-head"><div><h1>Borçlar</h1><p className="page-meta">Antrenör maaşları ve elle girilen borçlar. Ödeme kaydı gelir gidere de işlenir.</p></div></header>
      <section className="stats three">
        <article><span>Toplam kalan borç</span><strong className="fit">{money(totalLeft)}</strong></article>
        <article><span>Kalan maaş</span><strong className="fit">{money(salary.reduce((t, r) => t + Math.max(0, r.remainingKurus), 0))}</strong></article>
        <article><span>Kalan diğer borç</span><strong className="fit">{money(other.reduce((t, r) => t + Math.max(0, r.remainingKurus), 0))}</strong></article>
      </section>
      {status && <p className="ok" role="status">{status}</p>}
      <section className="card">
        <h2>Antrenör maaşları</h2>
        {salary.length === 0 ? <p className="muted">Ders açarken girilen maaşlar burada görünür.</p> : <div className="table-wrap"><table>
          <thead><tr><th>Ödendi</th><th>Antrenör</th><th>Ders saati</th><th>Toplam</th><th>Ödenen</th><th>Kalan</th></tr></thead>
          <tbody>{salary.map((r) => {
            const title = `${name(r.coachId)} · ${r.lessonName}`;
            return <tr key={r.key}>
              <td><PayBox done={r.remainingKurus <= 0} part={r.paidKurus > 0} label={title} onOpen={() => setTarget({ kind: 'maas', title, coachId: r.coachId, lessonId: r.lessonId, totalKurus: r.totalKurus, paidKurus: r.paidKurus, remainingKurus: r.remainingKurus })} /></td>
              <td>{name(r.coachId)}</td><td>{r.lessonName}</td><td>{money(r.totalKurus)}</td><td>{money(r.paidKurus)}</td><td>{money(r.remainingKurus)}</td>
            </tr>;
          })}</tbody>
        </table></div>}
      </section>
      <section className="card stack">
        <h2>Diğer borçlar</h2>
        {other.length > 0 && <div className="table-wrap"><table>
          <thead><tr><th>Ödendi</th><th>Borç</th><th>Alacaklı</th><th>Son tarih</th><th>Toplam</th><th>Ödenen</th><th>Kalan</th><th /></tr></thead>
          <tbody>{other.map((d) => <tr key={d.id}>
            <td><PayBox done={d.remainingKurus <= 0} part={d.paidKurus > 0} label={d.title} onOpen={() => setTarget({ kind: 'borc', title: d.title, debtId: d.id, totalKurus: d.amountKurus, paidKurus: d.paidKurus, remainingKurus: d.remainingKurus })} /></td>
            <td>{d.title}</td><td>{d.creditor}</td><td>{dateTr(d.dueDate)}</td><td>{money(d.amountKurus)}</td><td>{money(d.paidKurus)}</td><td>{money(d.remainingKurus)}</td>
            <td><button className="ghost icon" aria-label={`${d.title} borcunu sil`} onClick={() => removeDebt(d)}><Trash2 size={16} /></button></td>
          </tr>)}</tbody>
        </table></div>}
        <form className="stack" onSubmit={addDebt}>
          <h3>Borç ekle</h3>
          <div className="form-grid">
            <label>Açıklama<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label>Alacaklı<input value={form.creditor} onChange={(e) => setForm({ ...form, creditor: e.target.value })} /></label>
            <label>Tutar (TL)<input required {...amountProps} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
            <label>Son ödeme tarihi<input type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></label>
          </div>
          <div className="form-actions"><button className="primary">Borç ekle</button></div>
        </form>
      </section>
      {target && <PayDialog target={target} onClose={() => setTarget(null)} onSave={async (amountKurus, date) => {
        if (target.kind === 'maas') await db.add('salaries', { clubId, coachId: target.coachId, lessonId: target.lessonId, date, amountKurus });
        else await db.add('expenses', { clubId, title: `Borç ödemesi: ${target.title}`, category: 'Borç ödemesi', date, amountKurus, debtId: target.debtId });
        setTarget(null);
        setStatus(`${target.title} için ${money(amountKurus)} ödeme kaydedildi.`);
      }} />}
      {confirmDialog}
    </div>
  );
}

function PayBox({ done, part, label, onOpen }: { done: boolean; part: boolean; label: string; onOpen: () => void }) {
  return <button type="button" className={`pay-box${done ? ' done' : part ? ' part' : ''}`} aria-label={`${label}: ${done ? 'ödendi' : part ? 'kısmen ödendi' : 'ödenmedi'}. Ödeme gir`} onClick={onOpen}>{done ? '✓' : part ? '½' : ''}</button>;
}

function PayDialog({ target, onClose, onSave }: { target: Target; onClose: () => void; onSave: (amountKurus: number, date: string) => Promise<void> }) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(toIso(new Date()));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const kurus = toKurus(amount);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!(kurus > 0)) { setError('Ödenen tutarı girin.'); return; }
    setBusy(true);
    try { await onSave(kurus, date); } catch { setError('Kaydedilemedi, bağlantını kontrol et.'); setBusy(false); }
  };
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="odeme-baslik" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2 id="odeme-baslik">{target.kind === 'maas' ? 'Maaş ödemesi' : 'Borç ödemesi'}</h2>
        <p className="muted">{target.title}</p>
        <dl className="pay-sum">
          <div><dt>Toplam</dt><dd>{money(target.totalKurus)}</dd></div>
          <div><dt>Ödenen</dt><dd>{money(target.paidKurus)}</dd></div>
          <div><dt>Kalan</dt><dd>{money(target.remainingKurus)}</dd></div>
        </dl>
        <div className="form-grid">
          <label>Şimdi ödenen (TL)<input ref={first} required {...amountProps} value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} /></label>
          <label>Ödeme tarihi<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        {kurus > 0 && <p className="muted">Ödemeden sonra kalan: {money(target.remainingKurus - kurus)}{kurus > target.remainingKurus ? ' (fazla ödeme)' : ''}</p>}
        <div className="form-actions">
          <button type="button" className="ghost" disabled={busy || target.remainingKurus <= 0} onClick={() => setAmount((target.remainingKurus / 100).toFixed(2).replace('.', ','))}>Kalanın tamamı</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="form-actions"><button className="primary" disabled={busy}>{busy ? 'Kaydediliyor…' : 'Ödemeyi kaydet'}</button><button type="button" onClick={onClose}>Vazgeç</button></div>
      </form>
    </div>,
    document.body,
  );
}
