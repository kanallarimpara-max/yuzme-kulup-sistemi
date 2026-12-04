import { useEffect, useState, type FormEvent } from 'react';
import { db, type Row } from '../lib/store';
import { emptyNutrition, type Allergen, type Nutrition } from '../lib/nutrition';
import { istanbulDate } from '../lib/format';
import type { Student } from '../lib/types';

const OPTIONS: [Allergen, string][] = [['sut','Süt'],['yumurta','Yumurta'],['balik','Balık'],['gluten','Gluten'],['soya','Soya'],['baklagil','Baklagil'],['diger','Diğer (ör. yer fıstığı, sert kabuklu yemiş, susam)']];

export function ParentAllergens({ child, onSaved }: { child: Student; onSaved: () => void }) {
  const [record, setRecord] = useState<Nutrition | null | undefined>();
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  const [none, setNone] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let live = true;
    db.get<Nutrition & Row>('athleteNutrition', child.id).then(found => {
      if (!live) return;
      setRecord(found ?? null); setAllergens(found?.allergens ?? []);
      setConsent(Boolean(found?.consentAt)); setNone(Boolean(found?.checkedAt && found?.consentAt && !found.allergens.length));
    }).catch(() => { if (live) setMessage('Alerji bilgileri yüklenemedi. Sayfayı yenileyin.'); });
    return () => { live = false; };
  }, [child.id]);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (record === undefined || busy || !consent || (!none && !allergens.length)) return;
    setBusy(true); setMessage('');
    const changes = { allergens, checkedAt: istanbulDate(), consentAt: record?.consentAt || istanbulDate() };
    try {
      // Var olan diyetisyen planını ve antrenörün diğer alanlarını değiştirme.
      if (record) await db.update('athleteNutrition', child.id, changes);
      else await db.put('athleteNutrition', child.id, { ...emptyNutrition(child.clubId, ''), ...changes });
      setRecord({ ...(record ?? emptyNutrition(child.clubId, '')), ...changes });
      onSaved(); setMessage('Alerji bilgileri bu sporcu için kaydedildi. Değişen menü antrenörünüzün yeniden onayını bekler.');
    } catch { setMessage('Kaydedilemedi. Sayfayı yenileyip tekrar deneyin.'); }
    finally { setBusy(false); }
  }
  return <section className="card stack"><h2>{child.firstName} {child.lastName} · Alerji bilgileri</h2>
    <p>Bu bilgiler yalnızca seçili sporcuya aittir. Menüler bu kayda göre uyarlanır; diğer çocuğunuzun bilgileri değişmez.</p>
    <form className="stack" onSubmit={save}><fieldset disabled={busy || record === undefined}>
      <legend>Bilinen gıda alerjileri</legend>
      <label className="check"><input type="checkbox" checked={none} onChange={e => { setNone(e.target.checked); if (e.target.checked) setAllergens([]); }} />Bilinen gıda alerjisi yok</label>
      {OPTIONS.map(([id,label]) => <label className="check" key={id}><input type="checkbox" checked={allergens.includes(id)} onChange={e => { setNone(false); setAllergens(a => e.target.checked ? [...a,id] : a.filter(x => x !== id)); }} />{label}</label>)}
      {allergens.includes('diger') && <p>Diğer alerjiyi antrenörünüze bildirin. Uygun diyetisyen planı olmadan otomatik menü verilmez.</p>}
      <label className="check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />Bu alerji bilgilerinin çocuğumun menüsünü uyarlamak için kaydedilmesine ve antrenörü ile kulüp yöneticisinin görmesine izin veriyorum.</label>
      <small>Alerji bilgileri yapay zekâya gönderilmez. Rızanızı geri almak için kulüp yöneticinizle iletişime geçebilirsiniz.</small>
    </fieldset><button className="primary" disabled={busy || record === undefined || !consent || (!none && !allergens.length)}>Alerji bilgilerini kaydet</button>
    {message && <p role="status">{message}</p>}</form>
  </section>;
}
