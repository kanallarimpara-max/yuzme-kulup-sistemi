import { useEffect, useState, type FormEvent } from 'react';
import { db, useCollection, type Row } from '../lib/store';
import type { Student } from '../lib/types';
import { instant, weeklyLoad } from '../lib/seasonCycle';
import { SOURCES } from '../lib/season';
import { emptyNutrition, expiring, type Allergen, type Nutrition } from '../lib/nutrition';
import { dateTr, istanbulDate } from '../lib/format';
import { RefLink } from './SeasonPlan';

type Files = Row & { license?: string; paper?: string };
type OldMeals = Row & { plant?: boolean; special?: string; heavy?: string; taper?: string; preRace?: string; afterRace?: string };

const ALLERGENS: Array<[Allergen, string]> = [['sut', 'Süt'], ['yumurta', 'Yumurta'], ['balik', 'Balık'], ['gluten', 'Gluten'], ['soya', 'Soya'], ['baklagil', 'Baklagil'], ['diger', 'Diğer']];
const PLANS: Array<[keyof Nutrition & ('general' | 'heavy' | 'taper' | 'preRace' | 'afterRace'), string]> = [
  ['general', 'Genel diyetisyen planı'], ['heavy', 'Yoğun antrenman günü'], ['taper', 'Hacim azaltma dönemi'], ['preRace', 'Yarış öncesi ve yarış günü'], ['afterRace', 'Yarış sonrası toparlanma'],
];

/** Çocuğun antrenörü ve kulüp yöneticisinin takip ettiği bilgiler. Veli bu bölümü görmez. */
export function StaffAthlete({ child, date, onSaved }: { child: Student; date: string; onSaved: () => void }) {
  return <>
    <NutritionForm child={child} onSaved={onSaved} />
    <AthleteLoad child={child} date={date} />
    <FileDates child={child} />
  </>;
}

export function NutritionForm({ child, onSaved }: { child: Student; onSaved: () => void }) {
  // undefined: yükleniyor. Yüklenmeden kaydetmek var olan alerjiyi silebileceği için form kapalı kalır.
  const [stored, setStored] = useState<Nutrition | null | undefined>(undefined);
  const [form, setForm] = useState<Nutrition>(() => emptyNutrition(child.clubId, ''));
  const [none, setNone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const old = useCollection<OldMeals>(`seasonFamily/${child.id}/settings`, { id: 'meals' })[0];
  const today = istanbulDate();

  const show = (record: Nutrition | null) => {
    setStored(record);
    setForm(record ?? emptyNutrition(child.clubId, ''));
    setNone(Boolean(record?.consentAt && !record.allergens.length));
  };
  useEffect(() => {
    let live = true;
    db.get<Nutrition & Row>('athleteNutrition', child.id).then((found) => {
      if (!live) return;
      if (!found) return show(null);
      const { clubId, allergens, plant, general, heavy, taper, preRace, afterRace, checkedAt, consentAt } = found;
      show({ clubId, allergens, plant, general, heavy, taper, preRace, afterRace, checkedAt, consentAt });
    }, () => { if (live) setMessage('Beslenme bilgisi yüklenemedi. Sayfayı yenileyin.'); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [child.id]);

  const patch = (change: Partial<Nutrition>) => setForm((f) => ({ ...f, ...change }));
  const locked = stored === undefined || busy;
  const valid = Boolean(form.consentAt) && (form.allergens.length > 0 || none);
  async function write(data: Nutrition, done: string) {
    setBusy(true);
    try {
      if (stored) {
        const changes = Object.fromEntries(Object.entries(data).filter(([key,value]) => JSON.stringify(value) !== JSON.stringify(stored[key as keyof Nutrition])));
        if (Object.keys(changes).length) await db.update('athleteNutrition', child.id, changes);
      } else await db.put('athleteNutrition', child.id, data);
      show(data);
      setMessage(done);
      onSaved();
    } catch {
      setMessage('Beslenme bilgisi kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  }
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (valid && !locked) void write({ ...form, checkedAt: today }, 'Beslenme bilgisi kaydedildi. Değişen menüler yeniden onay ister.');
  };
  const withdraw = () => {
    if (window.confirm(`${child.firstName} için rıza geri alındı mı? Alerji, bitkisel beslenme ve diyetisyen planları bu kayıttan kalıcı olarak silinecek. Geri alınamaz.`)) {
      void write(emptyNutrition(child.clubId, today), 'Rıza geri alındı, bu kayıttaki sağlık bilgileri silindi. Menü artık gösterilmez.');
    }
  };
  const oldNotes = old ? [old.special, old.heavy, old.taper, old.preRace, old.afterRace].filter(Boolean) : [];
  const state = stored === undefined ? 'Yükleniyor…' : !stored ? 'Henüz sorulmadı' : !stored.consentAt ? 'Rıza yok' : stored.allergens.length ? 'Alerji var' : 'Kontrol edildi, alerji yok';

  return <details className="card"><summary>Beslenme ve alerji bilgisi · <em className={`badge ${stored?.consentAt ? (stored.allergens.length ? 'warn' : 'good') : 'bad'}`}>{state}</em></summary>
    <p>Veli, Beslenme ekranından kendi çocuğunun alerjilerini kaydedebilir. Bilgileri veli, çocuğun antrenörü ve kulüp yöneticisi görür. Yapay zekâya gönderilmez.</p>
    {old && <div className="notice"><strong>Eski kayıt, veliyle teyit edin.</strong> {old.plant ? 'Bitkisel menü seçilmiş. ' : 'Bitkisel menü seçilmemiş. '}{oldNotes.map((note, i) => <span key={i} style={{ display: 'block', whiteSpace: 'pre-line' }}>{note}</span>)}</div>}
    <form className="stack" onSubmit={save}>
      <label>Velinin açık rıza tarihi<input type="date" required max={today} disabled={locked} value={form.consentAt} onChange={(e) => patch({ consentAt: e.target.value })} /></label>
      <small>Bu tarih, kulübün veliden ayrıca aldığı rızayı kaydeder ve hukuki metnin yerine geçmez. KVKK aydınlatma ve açık rıza metnini kulüp hazırlamalıdır.</small>
      <fieldset className="stack" disabled={locked || !form.consentAt}>
        <legend>Alerjiler</legend>
        <div className="form-grid">
          <label className="check"><input type="checkbox" checked={none} disabled={form.allergens.length > 0} onChange={(e) => setNone(e.target.checked)} />Kontrol edildi, alerji yok</label>
          {ALLERGENS.map(([id, label]) => <label className="check" key={id}><input type="checkbox" checked={form.allergens.includes(id)} onChange={(e) => {
            setNone(false);
            patch({ allergens: e.target.checked ? [...form.allergens, id] : form.allergens.filter((a) => a !== id) });
          }} />{label}</label>)}
        </div>
        {form.allergens.includes('diger') && <p role="status">Diğer alerjide otomatik menü hazırlanmaz. Diyetisyen planı gerekir.</p>}
        <label className="check"><input type="checkbox" checked={form.plant} onChange={(e) => patch({ plant: e.target.checked })} />Bitkisel beslenme</label>
        {PLANS.map(([key, label]) => <label key={key}>{label}<textarea rows={2} maxLength={1000} value={form[key]} onChange={(e) => patch({ [key]: e.target.value })} /></label>)}
        <small>Diyetisyen planı o dönemde otomatik menünün yerine geçer. Onaylamadan önce planı alerji bilgisiyle karşılaştırın.</small>
      </fieldset>
      <div className="form-actions"><button className="primary" disabled={locked || !valid}>Beslenme bilgisini kaydet</button>
        {stored?.consentAt && <button type="button" disabled={locked} onClick={withdraw}>Rıza geri alındı</button>}</div>
      {message && <p role="status">{message}</p>}
    </form></details>;
}

function FileDates({ child }: { child: Student }) {
  const record = useCollection<Files>('seasonFamily', { id: child.id })[0];
  const [change, setChange] = useState<Partial<Pick<Files, 'license' | 'paper'>>>({});
  const [message, setMessage] = useState('');
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await db.batch([{ name: 'seasonFamily', id: child.id, data: change }]);
      setChange({});
      setMessage('Tarihler kaydedildi.');
    } catch {
      setMessage('Tarihler kaydedilemedi.');
    }
  }
  return <details className="card"><summary>Lisans ve evrak tarihleri</summary><form className="stack" onSubmit={save}>
    <div className="form-grid">
      <label>Lisans bitişi<input type="date" value={change.license ?? record?.license ?? ''} onChange={(e) => setChange({ ...change, license: e.target.value })} /></label>
      <label>Evrak yenileme günü<input type="date" value={change.paper ?? record?.paper ?? ''} onChange={(e) => setChange({ ...change, paper: e.target.value })} /></label>
    </div>
    <button disabled={!Object.keys(change).length}>Tarihleri kaydet</button>{message && <p role="status">{message}</p>}
  </form></details>;
}

type Diary = Row & { date: string; minutes: number; effort: number; recovery: string };
function AthleteLoad({ child, date }: { child: Student; date: string }) {
  const path = `seasonFamily/${child.id}/diary`;
  const history = useCollection<Diary>(path);
  const current = history.find((r) => r.date === date);
  const [edits, setEdits] = useState<Partial<Diary>>({});
  const [message, setMessage] = useState('');
  const values = { minutes: 45, effort: 4, recovery: 'iyi', ...current, ...edits };
  const trend = weeklyLoad(history, date);
  const fatigue = history.filter((r) => r.date <= date && instant(date, '12:00') - instant(r.date, '12:00') < 7 * 86400000 && r.recovery === 'yorgun').length;
  const heavier = trend.baseline !== null && trend.recent > trend.baseline;
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await db.put(path, date, { date, minutes: values.minutes, effort: values.effort, recovery: values.recovery });
      setEdits({});
      setMessage('Seans kaydedildi.');
    } catch {
      setMessage('Seans kaydedilemedi.');
    }
  }
  return <details className="card"><summary>Sporcunun gerçekleşen yükü ve toparlanması</summary>
    <p>Son 7 gün {trend.recent} birim · {trend.baseline === null ? 'Üç geçmiş haftada kayıt bekleniyor.' : `Önceki üç haftanın ortalaması ${Math.round(trend.baseline)} birim.`}</p>
    {(current?.recovery === 'agri' || fatigue >= 2 || heavier) && <p role="status">{current?.recovery === 'agri' ? 'Bugün ağrı bildirildi. Ağrılı hareketi durdurun ve sağlık ekibine danışın.' : fatigue >= 2 ? 'Son yedi günde tekrarlayan yorgunluk bildirildi. Planı sporcuyla değerlendirin.' : 'Kayıtlı haftalık yük sporcunun önceki ortalamasını aştı.'}</p>}
    <small>Yük, tamamlanan dakika × sporcunun söylediği zorluktur. Eksik kayıtlar toplamı etkiler. <RefLink url={SOURCES.load}>Yüzücülerde yük izlemi</RefLink></small>
    <form className="stack" onSubmit={save}>
      <label>Günün toplam antrenmanı (dk)<input type="number" min={1} max={360} required value={values.minutes} onChange={(e) => setEdits({ ...edits, minutes: +e.target.value })} /></label>
      <label>Sporcunun söylediği zorluk (1–10)<input required type="number" min={1} max={10} value={values.effort} onChange={(e) => setEdits({ ...edits, effort: +e.target.value })} /></label>
      <label>Toparlanma<select value={values.recovery} onChange={(e) => setEdits({ ...edits, recovery: e.target.value })}><option value="iyi">İyi</option><option value="yorgun">Yorgunluk var</option><option value="agri">Ağrı var</option></select></label>
      <button disabled={date > istanbulDate()}>Gerçekleşen yükü kaydet</button></form>{message && <p role="status">{message}</p>}</details>;
}

/** Bitmiş ve 30 gün içinde bitecek lisans ve evraklar. */
export function SeasonDocuments({ students }: { students: Student[] }) {
  const sorted = [...students].sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, 'tr'));
  return <section className="card stack"><h2>Lisans ve evrak takibi</h2>
    <p className="muted">Süresi dolan veya 30 gün içinde dolacak kayıtlar burada görünür.</p>
    <ul className="simple-list">{sorted.map((s) => <DocumentRows key={s.id} student={s} />)}</ul></section>;
}
function DocumentRows({ student }: { student: Student }) {
  const record = useCollection<Files>('seasonFamily', { id: student.id })[0];
  return <>{expiring(record ?? {}, istanbulDate()).map((d) => <li key={d.kind}>
    <span>{student.firstName} {student.lastName}<small>{d.kind === 'license' ? 'Lisans' : 'Evrak'} · {dateTr(d.date)}</small></span>
    <em className={`badge ${d.left < 0 ? 'bad' : 'warn'}`}>{d.left < 0 ? 'Süresi doldu' : d.left === 0 ? 'Son gün bugün' : `${d.left} gün kaldı`}</em>
  </li>)}</>;
}
