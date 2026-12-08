import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { useConfirm } from '../../lib/confirm';
import { useSession } from '../../lib/session';
import { db, useCollection } from '../../lib/store';
import type { DiscountCode } from '../../lib/types';
import { discountKey } from '../../lib/discountCode';

const METHODS = ['Kredi kartı', 'Nakit', 'EFT / Havale'];

/** Yönetici: indirim kodları, ön kayıtta sunulan ödeme türleri ve otomatik taksit hatırlatması. */
export default function RegistrationSettings() {
  const { club } = useSession();
  const clubId = club?.id ?? '';
  const discounts = useCollection<DiscountCode>('discounts', { clubId });
  const [code, setCode] = useState({ code: '', type: 'percent' as 'percent' | 'amount', value: 10 });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [confirmDialog, confirm] = useConfirm();
  if (!club) return null;
  const methods = club.paymentMethods ?? [];

  const addCode = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setStatus('');
    const normalized = discountKey(code.code);
    if (discounts.some((d) => discountKey(d.code) === normalized)) return setError('Bu indirim kodu zaten var.');
    if (code.value <= 0 || (code.type === 'percent' && code.value > 100)) return setError('İndirim değeri geçersiz.');
    await db.add('discounts', { clubId, code: normalized, type: code.type, value: code.type === 'amount' ? Math.round(code.value * 100) : code.value, active: true });
    setCode({ code: '', type: 'percent', value: 10 });
    setStatus('İndirim kodu oluşturuldu.');
  };
  const toggleMethod = (m: string) => db.update('clubs', club.id, { paymentMethods: methods.includes(m) ? methods.filter((x) => x !== m) : [...methods, m] });

  return (
    <div className="page">
      <header className="page-head"><div><h1>Kayıt ve ödeme ayarları</h1><p className="page-meta">İndirim kodları, ön kayıtta velinin seçebileceği ödeme türleri ve taksit hatırlatması.</p></div></header>
      {status && <p className="ok" role="status">{status}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="two-col">
        <form className="card stack" onSubmit={addCode}><h2>İndirim kodları</h2>
          <div className="form-grid">
            <label>Kod<input required value={code.code} onChange={(e) => setCode({ ...code, code: e.target.value })} /></label>
            <label>Tür<select value={code.type} onChange={(e) => setCode({ ...code, type: e.target.value as 'percent' | 'amount' })}><option value="percent">Yüzde</option><option value="amount">Tutar (TL)</option></select></label>
            <label>Değer<input type="number" min={0.01} step="0.01" value={code.value} onChange={(e) => setCode({ ...code, value: Number(e.target.value) })} /></label>
          </div>
          <button className="primary">Kod oluştur</button>
          {discounts.length === 0 ? <p className="muted">Henüz indirim kodu yok.</p> : <ul className="simple-list">{discounts.map((d) => <li key={d.id}><span>{d.code}<small>{d.type === 'percent' ? `%${d.value}` : `${d.value / 100} TL`} · {d.active ? 'Aktif' : 'Kapalı'}</small></span><span className="form-actions"><button type="button" onClick={() => db.update('discounts', d.id, { active: !d.active })}>{d.active ? 'Kapat' : 'Aç'}</button><button type="button" className="ghost icon" aria-label={`${d.code} kodunu sil`} onClick={async () => { if (await confirm({ title: `${d.code} kodu silinsin mi?`, text: 'Bu işlem geri alınamaz.', ok: 'Evet, sil', danger: true })) await db.remove('discounts', d.id); }}><Trash2 size={16} /></button></span></li>)}</ul>}
        </form>
        <section className="stack">
          <section className="card stack"><h2>Ön kayıt ödeme türleri</h2>
            <p className="muted">Veli ön kayıtta yalnız seçili türlerden birini işaretleyebilir.</p>
            <div className="chips">{METHODS.map((m) => <button type="button" key={m} className={methods.includes(m) ? 'chip on' : 'chip'} aria-pressed={methods.includes(m)} onClick={() => toggleMethod(m)}>{m}</button>)}</div>
          </section>
          <section className="card stack"><h2>Taksit hatırlatması</h2>
            <label className="check"><input type="checkbox" checked={!club.reminderOff} onChange={(e) => db.update('clubs', club.id, { reminderOff: !e.target.checked })} /><span>Veliye her sabah 09:00'da otomatik hatırlat</span></label>
            <p className="muted">Vadeye 3 gün kala, vade günü ve gecikmede birer kez bildirim gider. 30 günden eski gecikmeler için Öğrenciler ekranındaki Hatırlat düğmesini kullanın.</p>
          </section>
        </section>
      </div>
      {confirmDialog}
    </div>
  );
}
