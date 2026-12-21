import { Link } from 'react-router-dom';
import { ArrowRight, Banknote, ClipboardCheck, Coins, KeyRound, Lock, Mail, MessagesSquare, Plus, ServerCog, ShieldCheck, Trophy, UserPlus, Users } from 'lucide-react';
import { useAppDesign } from '../lib/design';
import { ThemeToggle } from '../lib/theme';

/** Antrenörün havuz başındaki işi: sayfanın ana anlatısı. Örnekler kurgusaldır. */
const COACH = [
  { title: 'Yapay zekâ ile antrenman', text: 'Grubun seviyesine ve hedefine göre set önerisi al, düzenle, kulvarlara dağıt.', sample: '8×100 serbest @1:30' },
  { title: 'Ders analizi', text: 'Bireysel ya da grup dersinin derecelerinden her sporcunun barajına ne kadar uzak olduğunu gör.', sample: 'Baraja 0.26 sn' },
  { title: 'Çok kulvarlı kronometre', text: 'Her kulvara ayrı antrenman ata, başka bir cihazdan başlat, durdur ve seti yönet.', sample: 'Kulvar 3 · Set 2/4' },
  { title: 'Performans analizi', text: 'Mesafe ve stil gelişimini grafiklerle izle, yapay zekâdan öneri al.', sample: '1:08.40 → 1:05.12' },
];

/** Kulübün geri kalan işleri: yan özellikler olarak sonda anlatılır. */
const CLUB = [
  { icon: Trophy, title: 'TYF sonuçları ve barajlar', text: 'Yarış sonuçları sporcuyla eşleşir, doğum yılına uygun barajlar anında görünür.' },
  { icon: UserPlus, title: 'Ön kayıttan kesin kayda', text: 'Kulübüne özel bağlantıyla başvuruları topla, tek dokunuşla kayıt formuna aktar.' },
  { icon: Banknote, title: 'Aidat ve finans', text: 'Taksit, vade, tahsilat, gider, maaş ve kâr tek ekranda, güncel olarak görünür.' },
  { icon: ClipboardCheck, title: 'Yoklama ve raporlar', text: 'Ders saatine göre öğrenciler otomatik gelir. Listeler PDF olarak hazırlanır.' },
  { icon: MessagesSquare, title: 'Kulüp içi iletişim', text: 'Ders grupları, yazılı ve sesli mesaj, sesli arama ve hedefli duyurular.' },
  { icon: Coins, title: 'Antrenman pazarı', text: 'Antrenörler antrenmanlarını paylaşır, kredi ile alır ve kazancını yönetir.' },
];

const ROLES = [
  { title: 'Kulüp yöneticisi', text: 'Şube, ders, personel ve finansı yönetir.' },
  { title: 'Sekreter', text: 'Ön kayıt, kayıt, taksit ve tahsilatı yürütür.' },
  { title: 'Antrenör', text: 'Ders, yoklama, derece ve antrenman girer.' },
  { title: 'Veli', text: 'Yalnız kendi çocuğunun gelişimini ve ödemesini izler.' },
];

const SECURITY = [
  { icon: Users, title: 'Kulüpler birbirinden ayrı', text: 'Her kulübün öğrencisi, ödemesi, duyurusu ve mesajı yalnız o kulübe aittir. Başka bir kulüp bu kayıtları göremez, değiştiremez.' },
  { icon: ShieldCheck, title: 'Rolüne göre yetki', text: 'Veli yalnız kendi çocuğunu, antrenör kendi derslerini görür. Kurallar sunucuda denetlenir; uygulama değiştirilse bile aşılamaz.' },
  { icon: Lock, title: 'Şifreli bağlantı', text: 'Tüm veri şifreli bağlantıyla (HTTPS) taşınır. Sistem Google Firebase altyapısında çalışır.' },
  { icon: KeyRound, title: 'Şifreni kimse görmez', text: 'Giriş şifreleri Google Firebase kimlik sisteminde güvenli biçimde saklanır; Kulvar360 ekibi dahil kimse şifreni göremez.' },
  { icon: ServerCog, title: 'Kart bilgisi tutulmaz', text: 'Uygulama banka kartı bilgisi almaz ve saklamaz. Aidat tahsilatları kulübün kendi kaydı olarak tutulur.' },
];

const FAQ = [
  { q: 'Kulübümüz sistemi ücretsiz deneyebilir mi?', a: 'Evet. Kulüplere 2 haftalık ücretsiz deneme açıyoruz; tüm özellikler açıktır. Denemeyi tamamlayıp görüşlerini paylaşan kulübe ana modelde 2 hafta da hediye ediyoruz.' },
  { q: 'Hangi cihazlarda çalışır?', a: 'Web tarayıcısında, Android telefon ve tablette, Windows bilgisayarda çalışır. Hepsinde aynı hesapla girilir ve veriler aynıdır.' },
  { q: 'Kurulum gerekiyor mu?', a: 'Hayır. Kulübünüzü biz açarız, yönetici hesabınızı veririz. Şube, ders ve personeli birkaç dakikada eklersiniz.' },
  { q: 'Veliler neyi görür?', a: 'Veli yalnız kendi çocuğunun dersini, ödemesini, devamını, derecelerini ve kulübün ona gönderdiği duyuruları görür. Diğer öğrencileri göremez.' },
  { q: 'TYF yarış sonuçları nasıl gelir?', a: 'Canlı sonuçlar federasyon sitesinden dakikada bir alınır. Yarış sonu sonuç dosyaları düzenli taranır; sporcunun adı ve kulübü eşleşen dereceler kendiliğinden işlenir.' },
  { q: 'Verilerimiz güvende mi?', a: 'Her kulübün verisi ayrı tutulur, her kullanıcı yalnız yetkisi olanı görür ve bağlantılar şifrelidir. Ayrıntılar bu sayfadaki Güvenlik bölümündedir.' },
  { q: 'Bir sorun yaşarsam kime ulaşırım?', a: 'Sayfanın altındaki destek e-posta adresine yazabilirsiniz; kulübünüzün adını ve sorunu kısaca yazmanız yeterli.' },
];

/** Duvardaki örnek set (kurgusal). Son satır sıradaki çıkış. */
const SET: Array<[string, string, string]> = [['Isınma', '400 karışık', '6:00'], ['Teknik', '6×50 kol çekişi', '@1:00'], ['Ana set', '8×100 serbest', '@1:30'], ['Çıkış', '200 serbest kolay', '4:00']];
/** Örnek sporcunun splitleri: son split parlar, eskiler söner. */
const SPLITS: Array<[string, string]> = [['50 m', '31.48'], ['100 m', '1:05.12']];
/** Arkada sönük duran baraj süreleri; öne vurulan, sporcunun kendi barajı.
 *  Gerçek değerler: TYF 17-20 Aralık 2026 milli takım seçmesi, 50 m havuz, kadın 100 m serbest. */
const STANDARDS: Array<[string, string, boolean]> = [['Katılım · 13 yaş', '1:04.86', true], ['Harcırah · 13 yaş', '1:02.18', false], ['Katılım · 14 yaş', '1:03.25', false]];

/** Uygulama karma (#) yönlendirme kullandığı için bölüme kaydırma elle yapılır. */
const jump = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };

/** Havuz duvarındaki tempo saati. İbre gerçek saniyeyi gösterir. */
function PaceClock() {
  const delay = `-${new Date().getSeconds() + new Date().getMilliseconds() / 1000}s`;
  return (
    <svg className="pace-clock" viewBox="0 0 120 120" role="img" aria-label="Tempo saati">
      <circle cx="60" cy="60" r="56" className="pace-face" />
      {Array.from({ length: 60 }, (_, i) => (
        <line key={i} x1="60" y1={i % 5 ? 8 : 6} x2="60" y2={i % 5 ? 12 : 16} transform={`rotate(${i * 6} 60 60)`} className={i % 5 ? 'pace-tick' : 'pace-tick major'} />
      ))}
      {[['60', 60, 28], ['15', 93, 64], ['30', 60, 99], ['45', 27, 64]].map(([n, x, y]) => <text key={n} x={x} y={y} className="pace-num">{n}</text>)}
      <g className="pace-hand" style={{ animationDelay: delay }}>
        <line x1="60" y1="70" x2="60" y2="14" />
        <circle cx="60" cy="60" r="4" />
      </g>
    </svg>
  );
}

export default function Landing() {
  const { appName, logoUrl, supportEmail } = useAppDesign();
  const trial = supportEmail ? `mailto:${supportEmail}?subject=${encodeURIComponent('Kulübümüz için ücretsiz deneme')}` : '';
  return (
    <div className="landing">
      <header className="landing-bar">
        <span className="landing-brand">
          <span className={logoUrl ? 'brand-mark' : 'brand-mark logo'}><img src={logoUrl || './icon.svg'} alt="" /></span>
          <strong>{appName}</strong>
        </span>
        <nav className="landing-nav" aria-label="Sayfa bölümleri">
          <a href="#ozellikler" onClick={jump('ozellikler')}>Özellikler</a>
          <a href="#guvenlik" onClick={jump('guvenlik')}>Güvenlik</a>
          <a href="#sss" onClick={jump('sss')}>Sorular</a>
        </nav>
        <span className="landing-actions"><ThemeToggle /><Link className="button plate" to="/giris">Giriş yap</Link></span>
      </header>

      <section className="pool-hero" aria-labelledby="hero-title">
        <div className="pool-water">
          <div className="pl-lane" aria-hidden="true"><span className="pl-no">1</span><span className="pl-line" /></div>
          <h1 id="hero-title" className="pl-title">
            <span className="pl-lane"><span className="pl-no" aria-hidden="true">2</span><span className="pl-text">Havuz başında antrenörün</span><span className="pl-line" aria-hidden="true" /></span>
            <span className="pl-lane"><span className="pl-no" aria-hidden="true">3</span><span className="pl-text">yapay zekâ yardımcısı.</span><span className="pl-line" aria-hidden="true" /></span>
          </h1>
          <div className="pl-lane"><span className="pl-no" aria-hidden="true">4</span>
            <p className="pl-lead">{appName}, yüzme antrenörünün havuz başı aracı: set önerir, dersi analiz eder, kronometreyi kulvar kulvar yönetir. Kulübün kaydı, aidatı ve veli iletişimi de aynı yerde.</p>
            <span className="pl-line" aria-hidden="true" />
          </div>
          <div className="pl-lane"><span className="pl-no" aria-hidden="true">5</span>
            <div className="pl-cta">
              <Link className="button plate" to="/giris">Sisteme giriş yap <ArrowRight size={18} /></Link>
              {trial && <a className="button deck" href={trial}>Kulübün için 2 hafta ücretsiz dene</a>}
              <Link className="button deck" to="/bireysel-paketler">Bireysel paketler</Link>
            </div>
            <span className="pl-line" aria-hidden="true" />
          </div>
          <div className="pl-lane" aria-hidden="true"><span className="pl-no">6</span><span className="pl-line" /></div>
        </div>

        <aside className="pool-wall" aria-label="Örnek ekran: yapay zekâ seti ve baraj">
          <div className="wall-set">
            <header><strong>Bugünün seti</strong><small>Yapay zekâ önerisi</small></header>
            <ol>
              {SET.map(([part, what, time], i) => <li key={part} className={i === 2 ? 'now' : ''}><span>{part}</span><span>{what}</span><b>{time}</b></li>)}
            </ol>
            <div className="wall-clock"><PaceClock /><p><small>Sıradaki çıkış</small><b>@1:30</b><small>8×100 serbest, 3. tekrar</small></p></div>
          </div>
          <div className="wall-standard">
            <header><strong>Ece Y. · 100 m serbest</strong><small>2014 doğumlu · 50 m havuz</small></header>
            <ul className="wall-splits">{SPLITS.map(([d, t]) => <li key={d}><span>{d}</span><b>{t}</b></li>)}</ul>
            <ul className="wall-ghosts" aria-label="Barajlar">{STANDARDS.map(([age, time, mine]) => <li key={age} className={mine ? 'mine' : ''}><span>{age}</span><b>{time}</b></li>)}</ul>
            <p className="wall-gap"><b>0.26 sn</b><span>katılım barajına kaldı</span></p>
          </div>
          <small className="wall-note">Örnek ekran: sporcu kurgusal, barajlar TYF 17-20 Aralık 2026 seçmesinden.</small>
        </aside>
      </section>

      <section className="pool-section" id="ozellikler" aria-labelledby="coach-title">
        <h2 id="coach-title">Antrenörün havuz başındaki işi</h2>
        <div className="pl-rows">
          {COACH.map(({ title, text, sample }, i) => (
            <article key={title} className="pl-row">
              <span className="pl-no" aria-hidden="true">{i + 1}</span>
              <div><h3>{title}</h3><p>{text}</p></div>
              <code className="pl-sample">{sample}</code>
            </article>
          ))}
        </div>
        <small className="pool-note">Kutulardaki değerler örnektir.</small>
      </section>

      <section className="deck-section" aria-labelledby="club-title">
        <h2 id="club-title">Kulübün geri kalan işi de aynı yerde</h2>
        <div className="deck-list">
          {CLUB.map(({ icon: Icon, title, text }) => (
            <article key={title}><Icon size={22} aria-hidden="true" /><div><h3>{title}</h3><p>{text}</p></div></article>
          ))}
        </div>
        <h2 className="deck-sub">Herkes yalnız kendi işini görür</h2>
        <dl className="deck-roles">
          {ROLES.map((r) => <div key={r.title}><dt>{r.title}</dt><dd>{r.text}</dd></div>)}
        </dl>
      </section>

      <section className="pool-section" id="guvenlik" aria-labelledby="security-title">
        <h2 id="security-title">Kulübünün verisi yalnız kulübüne ait</h2>
        <div className="security-list">
          {SECURITY.map(({ icon: Icon, title, text }) => (
            <article key={title}><Icon size={22} aria-hidden="true" /><div><h3>{title}</h3><p>{text}</p></div></article>
          ))}
        </div>
      </section>

      <section className="deck-section" id="hakkimizda" aria-labelledby="about-title">
        <h2 id="about-title">Havuz başında doğan bir fikir</h2>
        <div className="deck-about">
          <p>{appName}, yüzme kulüplerinin kâğıt, Excel tablosu ve mesaj grupları arasında dağılan işlerini tek yerde toplamak için geliştirildi. Antrenman, ders analizi, kronometre, yarış sonucu, kayıt, aidat ve veli iletişimi aynı sistemde buluşur.</p>
          <p>Amacımız antrenörün zamanını havuza, yöneticinin zamanını kulübüne, velinin ilgisini de çocuğunun gelişimine bırakmak. Sistemi kulüplerden gelen görüşlerle sürekli geliştiriyoruz.</p>
        </div>
      </section>

      <section className="deck-section" id="sss" aria-labelledby="faq-title">
        <h2 id="faq-title">Merak edilenler</h2>
        <div className="deck-faq">
          {FAQ.map(({ q, a }) => <details key={q}><summary><span>{q}</span><Plus className="faq-mark" size={22} aria-hidden="true" /></summary><p>{a}</p></details>)}
        </div>
      </section>

      <section className="pool-final" aria-labelledby="final-title">
        <div className="final-water" aria-hidden="true">
          {[1, 2, 3].map((n) => <div className="pl-lane" key={n}><span className="pl-no">{n}</span><span className="pl-line" /></div>)}
        </div>
        <div className="final-wall">
          <h2 id="final-title">Web, Android ve Windows'ta aynı sistem</h2>
          <p>Hangi cihazdan girersen gir, kulübünün verisi seninle gelir.</p>
          <Link className="button plate light" to="/giris">Giriş ekranına geç <ArrowRight size={18} /></Link>
        </div>
      </section>

      <footer className="landing-foot">
        {supportEmail && <a className="landing-support" href={`mailto:${supportEmail}`}><Mail size={16} />Destek: {supportEmail}</a>}
        <nav aria-label="Sayfa sonu bağlantıları"><a href="#guvenlik" onClick={jump('guvenlik')}>Güvenlik</a><a href="#hakkimizda" onClick={jump('hakkimizda')}>Hakkımızda</a><a href="#sss" onClick={jump('sss')}>Sık sorulan sorular</a></nav>
        <span>© {new Date().getFullYear()} {appName}</span>
      </footer>
    </div>
  );
}
