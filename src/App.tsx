import { Camera, FileUp, MessagesSquare, Target, Baby, BadgePlus, Banknote, BookOpen, Building2, CalendarCheck, CalendarDays, ClipboardCheck, Coins, Dumbbell, ShoppingBag, Store, Wallet as Wallet2, LayoutDashboard, LineChart as LineChartIcon, Medal, Palette, Settings, Timer, UserPlus, Users, Waves } from 'lucide-react';
import { Award, Bell, ChevronDown, Flag, Gauge, Menu, Phone, Radio, ReceiptText, TicketPercent, Settings2, Sparkles, Watch, X } from 'lucide-react';
import { buildMenu, groupOf } from './lib/navGroups';
import { groupBadge } from './lib/menuBadges';
import { useMenuBadges } from './lib/useMenuBadges';
import { lazy, Suspense, useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { isRinging } from './lib/call';
import { useSession } from './lib/session';
import { useLiveImport } from './lib/useLiveImport';
import { useRankRefresh } from './lib/rankRefresh';
import { useCollection } from './lib/store';
import { useOffline } from './lib/useOffline';
import { coachPowers } from './lib/lessonRoles';
import type { Lesson } from './lib/types';
import { AdSlot, useAppDesign } from './lib/design';
import { ROLE_LABEL, type CallDoc, type Role } from './lib/types';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TimerDisplay from './pages/TimerDisplay';
import TimerControl from './pages/TimerControl';
import Lessons from './pages/admin/Lessons';
import ClubSetup from './pages/admin/ClubSetup';
import AvailabilityPage from './pages/coach/AvailabilityPage';
import Notices from './pages/Notices';
import Attendance from './pages/coach/Attendance';
import MyStudents from './pages/coach/MyStudents';
import ResultsEntry from './pages/coach/ResultsEntry';
import WorkoutBuilder from './pages/coach/WorkoutBuilder';
import Performance from './pages/Performance';
import SessionAnalysis from './pages/coach/SessionAnalysis';
import Chat from './pages/Chat';
import Standards from './pages/Standards';
import LiveResults from './pages/LiveResults';
import RaceCalendar from './pages/RaceCalendar';
const NutritionPage = lazy(() => import('./pages/NutritionPage'));
const SeasonPlan = lazy(() => import('./pages/SeasonPlan'));
import Capacity from './pages/admin/Capacity';
import SkillCards from './pages/coach/SkillCards';
import RaceDayPage from './pages/coach/RaceDay';
import SettingsPage from './pages/Settings';
import TempPasswordNotice from './pages/TempPasswordNotice';
import Social from './pages/Social';
import Finance from './pages/admin/Finance';
import Debts from './pages/admin/Debts';
import Staff from './pages/admin/Staff';
import RegistrationSettings from './pages/admin/RegistrationSettings';
import ParentHome from './pages/parent/ParentHome';
import WorkoutValues from './pages/parent/WorkoutValues';
import NationalRanks from './pages/NationalRanks';
import Platform from './pages/super/Platform';
import ResultUpload from './pages/super/ResultUpload';
import CreditAdmin from './pages/super/CreditAdmin';
import Market from './pages/Market';
import Wallet from './pages/coach/Wallet';
import WorkoutStore from './pages/coach/WorkoutStore';
import PreRegister from './pages/PreRegister';
import PreRegDesign from './pages/secretary/PreRegDesign';
import Registrations from './pages/secretary/Registrations';
import StudentsPayments from './pages/secretary/StudentsPayments';

import { IndividualPurchase } from './pages/IndividualSales';
import { SoloDashboard, SoloCoachStudents, AthleteSeason } from './pages/IndividualPanel';
import { packageLocked, planNames } from './lib/individual';
import { DEV_LOCK_TEXT, devLocked } from './lib/devLock';

type NavItem = { to: string; label: string; icon: typeof Waves; roles: Role[] };

const NAV: NavItem[] = [
  { to: '/panel', label: 'Panel', icon: LayoutDashboard, roles: ['super', 'admin', 'secretary', 'coach', 'parent'] },
  { to: '/dersler', label: 'Ders saatleri', icon: BookOpen, roles: ['admin'] },
  { to: '/finans', label: 'Gelir gider', icon: Banknote, roles: ['admin'] },
  { to: '/borclar', label: 'Borçlar', icon: ReceiptText, roles: ['admin'] },
  { to: '/doluluk', label: 'Dönem doluluğu', icon: Gauge, roles: ['admin', 'secretary'] },
  { to: '/personel', label: 'Personel', icon: BadgePlus, roles: ['admin'] },
  { to: '/kayit-ayarlari', label: 'Kayıt ve ödeme ayarları', icon: TicketPercent, roles: ['admin'] },
  { to: '/sporcularim', label: 'Sporcularım', icon: Baby, roles: ['parent'] },
  { to: '/kulup', label: 'Kulüp ayarları', icon: Settings, roles: ['admin'] },
  { to: '/kayit', label: 'Kayıt', icon: UserPlus, roles: ['secretary'] },
  { to: '/ogrenciler', label: 'Öğrenciler', icon: Users, roles: ['secretary', 'admin'] },
  { to: '/on-kayit-ayar', label: 'Ön kayıt', icon: Palette, roles: ['secretary'] },
  { to: '/yoklama', label: 'Yoklama', icon: ClipboardCheck, roles: ['coach'] },
  { to: '/ogrencilerim', label: 'Öğrencilerim', icon: Users, roles: ['coach'] },
  { to: '/derece', label: 'Antrenman derecesi', icon: Medal, roles: ['coach'] },
  { to: '/yaris-gunu', label: 'Yarış günü', icon: Flag, roles: ['coach', 'admin'] },
  { to: '/beceri', label: 'Beceri karnesi', icon: Award, roles: ['coach'] },
  { to: '/takvim', label: 'Yarış takvimi', icon: CalendarDays, roles: ['admin', 'coach', 'parent'] },
  { to: '/antrenman-degerleri', label: 'Antrenman değerleri', icon: Watch, roles: ['parent'] },
  { to: '/beslenme', label: 'Beslenme', icon: CalendarDays, roles: ['coach', 'parent'] },
  { to: '/sezon-plani', label: 'Sezon planı', icon: CalendarDays, roles: ['admin', 'coach', 'parent'] },
  { to: '/canli-sonuclar', label: 'Canlı sonuçlar', icon: Radio, roles: ['admin', 'secretary', 'coach', 'parent'] },
  { to: '/performans', label: 'Performans', icon: LineChartIcon, roles: ['coach', 'admin', 'parent'] },
  { to: '/ders-analizi', label: 'Ders analizi', icon: Sparkles, roles: ['coach'] },
  { to: '/barajlar', label: 'Barajlar', icon: Target, roles: ['admin', 'coach', 'parent'] },
  { to: '/antrenman', label: 'Antrenman', icon: Dumbbell, roles: ['coach'] },
  { to: '/musaitlik', label: 'Dersler ve müsaitlik', icon: CalendarCheck, roles: ['coach'] },
  { to: '/kronometre/kontrol', label: 'Kronometre', icon: Timer, roles: ['coach'] },
  { to: '/mesajlar', label: 'Mesajlar', icon: MessagesSquare, roles: ['super', 'admin', 'secretary', 'coach', 'parent'] },
  { to: '/sosyal', label: 'Sosyal', icon: Camera, roles: ['super', 'admin', 'secretary', 'coach', 'parent'] },
  { to: '/duyurular', label: 'Duyurular', icon: Bell, roles: ['admin', 'secretary', 'coach', 'parent'] },
  { to: '/turkiye-siralamasi', label: 'Türkiye sıralamaları', icon: Medal, roles: ['super','admin','coach','parent'] },
  { to: '/platform', label: 'Platform', icon: Building2, roles: ['super'] },
  { to: '/sonuc-yukle', label: 'Sonuç yükle', icon: FileUp, roles: ['super'] },
  { to: '/kredi-yonetimi', label: 'Kredi yönetimi', icon: Coins, roles: ['super'] },
  { to: '/kredilerim', label: 'Kredilerim', icon: Wallet2, roles: ['coach'] },
  { to: '/antrenman-pazari', label: 'Antrenman pazarı', icon: Store, roles: ['coach'] },
  { to: '/market', label: 'Market', icon: ShoppingBag, roles: ['super', 'admin', 'secretary', 'coach', 'parent'] },
  { to: '/ayarlar', label: 'Ayarlar', icon: Settings2, roles: ['super', 'admin', 'secretary', 'coach', 'parent'] },
];

/** Yalnız baş antrenörün kullandığı sayfalar. */
const HEAD_ONLY = ['/beceri', '/derece', '/antrenman-pazari'];

const GROUP_ICON: Record<string, typeof Waves> = {
  dersler: Users, antrenman: Dumbbell, yaris: Flag, kulup: Settings, iletisim: MessagesSquare, platform: Building2, hesap: Settings2,
};
/** Telefonda alt çubukta her zaman görünen kısa yollar. Gerisi "Menü" düğmesinde. */
const QUICK = ['/panel', '/mesajlar'];

const AD_SLOT: Record<string, string> = { '/panel': 'panel', '/market': 'market', '/sosyal': 'sosyal' };

/** Kullanıcı başka ekrandayken de gelen aramayı görür. */
function IncomingCall({ uid }: { uid: string }) {
  const calls = useCollection<CallDoc>('calls', { contains: ['memberIds', uid] });
  if (!calls.some((c) => isRinging(c, uid))) return null;
  return <NavLink className="call-alert" to="/mesajlar"><Phone size={17} />Gelen arama var, açmak için dokun</NavLink>;
}

/** İnternet yokken kayıtlar cihazda bekler; antrenör bunu ve sonradan reddedilen kaydı görür. */
function OfflineBar() {
  const { online, pending, lastError, clearError } = useOffline();
  if (lastError) return <p className="offline-bar error" role="alert">Bekleyen bir kayıt sunucuda reddedildi: {lastError}<button className="ghost" onClick={clearError}>Kapat</button></p>;
  if (!online) return <p className="offline-bar" role="status">İnternet yok. Kayıtlar cihazda tutuluyor{pending > 0 ? ` · ${pending} kayıt gönderilmeyi bekliyor` : ''}.</p>;
  if (pending > 0) return <p className="offline-bar" role="status">{pending} kayıt gönderiliyor…</p>;
  return null;
}

/** Kaydedilemeyen işlem sessizce kaybolmasın. */
function ErrorToast() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let timer = 0;
    const onError = () => {
      setShown(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setShown(false), 5000);
    };
    window.addEventListener('unhandledrejection', onError);
    return () => {
      window.removeEventListener('unhandledrejection', onError);
      window.clearTimeout(timer);
    };
  }, []);
  return shown ? <p className="error-toast" role="alert">İşlem kaydedilemedi. Bağlantını kontrol edip tekrar dene.</p> : null;
}

function Shell() {
  const { user, club } = useSession();
  useLiveImport();
  const { pathname } = useLocation();
  const design = useAppDesign();
  const [menuOpen, setMenuOpen] = useState(false);
  // Kullanıcının elle açıp kapadığı grup, yalnız o sayfadayken geçerli. Sayfa değişince açık sayfanın grubu açılır.
  const [toggled, setToggled] = useState<{ at: string; id: string | null } | null>(null);
  useEffect(() => setMenuOpen(false), [pathname]);
  if (!user) return <Navigate to="/giris" replace />;
  return <ShellBody user={user} club={club} pathname={pathname} design={design} menuOpen={menuOpen} setMenuOpen={setMenuOpen} toggled={toggled} setToggled={setToggled} />;
}

const Dot = () => <span className="nav-dot" role="img" aria-label="yeni" />;

type ShellProps = {
  user: NonNullable<ReturnType<typeof useSession>['user']>; club: ReturnType<typeof useSession>['club']; pathname: string; design: ReturnType<typeof useAppDesign>;
  menuOpen: boolean; setMenuOpen: (f: (o: boolean) => boolean) => void;
  toggled: { at: string; id: string | null } | null; setToggled: (t: { at: string; id: string | null } | null) => void;
};

function ShellBody({ user, club, pathname, design, menuOpen, setMenuOpen, toggled, setToggled }: ShellProps) {
  const items = NAV.filter((n) => n.roles.includes(user.role) && !(user.accountPlan === 'athlete' && n.to === '/sporcularim') && !(user.accountPlan && n.to === '/antrenman-degerleri'));
  // Menüde olmayan sayfa adres çubuğundan da açılamaz. Asıl veri yetkisi Firestore kurallarındadır.
  // Yardımcı ve stajyere yalnız görevinin sayfaları gösterilir; sayfalar ayrıca kendi içinde de kısıtlıdır.
  const coachLessons = useCollection<Lesson>('lessons', user.role === 'coach' && user.clubId ? { clubId: user.clubId } : { skip: true });
  const powers = user.role === 'coach' ? coachPowers(coachLessons.filter((l) => l.coachIds.includes(user.id)), user.id, user.headCoach !== false) : null;
  const shown = items.filter((n) => !powers || ((powers.head || !HEAD_ONLY.includes(n.to)) && (powers.lane || n.to !== '/kronometre/kontrol')));
  const badges = useMenuBadges(user, shown.map((n) => n.to), pathname);
  if (!items.some((n) => n.to === pathname)) return <Navigate to="/panel" replace />;
  const menu = buildMenu(shown);
  const activeGroup = groupOf(menu, pathname);
  const openGroup = toggled?.at === pathname ? toggled.id : activeGroup;
  const link = ({ to, label, icon: Icon }: NavItem) => (
    <NavLink key={`${to}-${label}`} to={to}><Icon size={18} /><span>{packageLocked(user.accountPlan, to) ? '🔒 ' : ''}{label}</span>{badges.has(to) && <Dot />}</NavLink>
  );
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className={club?.logoUrl || design.logoUrl ? 'brand-mark' : 'brand-mark logo'}><img src={club?.logoUrl || design.logoUrl || './icon.svg'} alt="" /></span>
          <span><strong>{club?.name ?? design.appName}</strong><small>{user.accountPlan ? planNames[user.accountPlan] : ROLE_LABEL[user.role]}</small></span>
        </div>
        <nav className="quick" aria-label="Kısa yollar">{shown.filter((n) => QUICK.includes(n.to)).map(link)}</nav>
        <nav className={menuOpen ? 'groups open' : 'groups'} aria-label="Menü">
          {menu.map((e) => {
            if (e.kind === 'link') return link(e.item);
            const Icon = GROUP_ICON[e.id] ?? Waves;
            const open = openGroup === e.id;
            return (
              <div key={e.id} className={`nav-group${open ? ' open' : ''}${activeGroup === e.id ? ' has-active' : ''}`}>
                <button type="button" className="nav-group-head" aria-expanded={open} onClick={() => setToggled({ at: pathname, id: open ? null : e.id })}>
                  <Icon size={18} /><span>{e.label}</span>{!open && groupBadge(e.items, badges) && <Dot />}<ChevronDown size={16} className="chev" />
                </button>
                {open && <div className="nav-group-items">{e.items.map(link)}</div>}
              </div>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <button className="ghost icon menu-toggle" aria-expanded={menuOpen} aria-label={menuOpen ? 'Menüyü kapat' : 'Tüm menü'} onClick={() => { setToggled(null); setMenuOpen((o) => !o); }}>{menuOpen ? <X size={20} /> : <Menu size={20} />}<span>{menuOpen ? 'Kapat' : 'Menü'}</span>{!menuOpen && items.some((n) => !QUICK.includes(n.to) && badges.has(n.to)) && <Dot />}</button>
        </div>
      </aside>
      <ErrorToast />
      {user.tempPassword && pathname !== '/ayarlar' && <TempPasswordNotice uid={user.id} />}
      {user.accountPlan !== 'athlete' && pathname !== '/mesajlar' && <IncomingCall uid={user.id} />}
      <main className="content"><OfflineBar />{devLocked(user.role, pathname)
        ? <section className="dev-lock" role="status"><h1>{items.find(n=>n.to===pathname)?.label}</h1><p>{DEV_LOCK_TEXT}</p></section>
        : <>{user.role !== 'super' && AD_SLOT[pathname] && <AdSlot slot={AD_SLOT[pathname]} />}{packageLocked(user.accountPlan,pathname) ? <section className="card"><h1>{items.find(n=>n.to===pathname)?.label}</h1><p>🔒 Bu özellik kulüp paketinde açılır.</p></section> : <Outlet />}</>}</main>
    </div>
  );
}

export default function App() {
  const { ready, user } = useSession();
  useAppDesign();
  useRankRefresh(user?.id);
  const { pathname } = useLocation();
  // Ön kayıt sırasında hesap açılıp kapanır; form yeniden yüklenirse başarı mesajı kaybolur.
  if (!ready && pathname !== '/bireysel-paketler' && !pathname.startsWith('/on-kayit/')) return <div className="center-screen">Yükleniyor…</div>;
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/panel" replace /> : <Landing />} />
      <Route path="/bireysel-paketler" element={user ? <Navigate to="/panel" replace /> : <IndividualPurchase />} />
      <Route path="/giris" element={user ? <Navigate to="/panel" replace /> : <Login />} />
      <Route path="/on-kayit/:slug" element={<PreRegister />} />
      <Route path="/kronometre/ekran" element={user?.role === 'coach' || user?.role === 'admin' ? <TimerDisplay /> : <Navigate to="/giris" replace />} />
      <Route element={<Shell />}>
        <Route path="/panel" element={user?.accountPlan ? <SoloDashboard /> : <Dashboard />} />
        <Route path="/kronometre/kontrol" element={<TimerControl />} />
        <Route path="/dersler" element={<Lessons />} />
        <Route path="/kulup" element={<ClubSetup />} />
        <Route path="/musaitlik" element={<AvailabilityPage />} />
        <Route path="/duyurular" element={<Notices />} />
        <Route path="/barajlar" element={<Standards />} />
        <Route path="/canli-sonuclar" element={<LiveResults />} />
        <Route path="/takvim" element={<RaceCalendar />} />
        <Route path="/beslenme" element={user && !user.accountPlan && ["coach", "parent"].includes(user.role) ? <Suspense fallback={<p>Beslenme yükleniyor…</p>}><NutritionPage /></Suspense> : <Navigate to="/panel" replace />} />
        <Route path="/sezon-plani" element={user?.accountPlan === "athlete" ? <AthleteSeason user={user}/> : user && ['coach','admin','parent'].includes(user.role)
          ? <Suspense fallback={<p>Sezon planı yükleniyor…</p>}><SeasonPlan /></Suspense> : <Navigate to="/panel" replace />} />
        <Route path="/doluluk" element={<Capacity />} />
        <Route path="/beceri" element={<SkillCards />} />
        <Route path="/yaris-gunu" element={<RaceDayPage />} />
        <Route path="/ayarlar" element={<SettingsPage />} />
        <Route path="/mesajlar" element={<Chat />} />
        <Route path="/sosyal" element={<Social />} />
        <Route path="/finans" element={<Finance />} />
        <Route path="/borclar" element={<Debts />} />
        <Route path="/personel" element={<Staff />} />
        <Route path="/kayit-ayarlari" element={<RegistrationSettings />} />
        <Route path="/sporcularim" element={<ParentHome />} />
        <Route path="/antrenman-degerleri" element={<WorkoutValues />} />
        <Route path="/turkiye-siralamasi" element={<NationalRanks />} />
        <Route path="/platform" element={<Platform />} />
        <Route path="/sonuc-yukle" element={<ResultUpload />} />
        <Route path="/kredi-yonetimi" element={<CreditAdmin />} />
        <Route path="/kredilerim" element={<Wallet />} />
        <Route path="/antrenman-pazari" element={<WorkoutStore />} />
        <Route path="/market" element={<Market />} />
        <Route path="/yoklama" element={<Attendance />} />
        <Route path="/ogrencilerim" element={user?.accountPlan === "trainer" ? <SoloCoachStudents /> : <MyStudents />} />
        <Route path="/derece" element={<ResultsEntry />} />
        <Route path="/performans" element={<Performance />} />
        <Route path="/ders-analizi" element={<SessionAnalysis />} />
        <Route path="/antrenman" element={<WorkoutBuilder />} />
        <Route path="/kayit" element={<Registrations />} />
        <Route path="/ogrenciler" element={<StudentsPayments />} />
        <Route path="/on-kayit-ayar" element={<PreRegDesign />} />
      </Route>
      <Route path="*" element={<Navigate to={user ? '/panel' : '/'} replace />} />
    </Routes>
  );
}
