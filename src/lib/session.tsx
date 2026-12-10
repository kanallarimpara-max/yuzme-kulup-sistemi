import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { db, firebaseEnabled, localStore, newId, useCollection } from './store';
import { demoData } from './seed';
import type { Club, User } from './types';

type Session = {
  user: User | null;
  club: Club | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInDemo: (userId: string) => void;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  /** Giriş e-postası yalnız Auth'tadır, profile yazılmaz. */
  accountEmail: () => Promise<string>;
  /** Mevcut şifre doğrulanır, sonra yeni şifre kaydedilir ve geçici şifre uyarısı kalkar. */
  changePassword: (current: string, next: string) => Promise<void>;
};

const Ctx = createContext<Session | null>(null);
const DEMO_KEY = 'yuzme-kulup:demo-user';

if (localStore?.isEmpty()) localStore.seed(structuredClone(demoData));

export const authSdk = async () => {
  const [{ getApp, getApps, initializeApp }, auth] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const env = import.meta.env;
  const app = getApps().length ? getApp() : initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  });
  // Uygulama paketlerinde açılış, yalnız yönlendirmeli giriş için gereken dış sayfayı beklememeli.
  let instance: ReturnType<typeof auth.getAuth>;
  try {
    instance = auth.initializeAuth(app, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence] });
  } catch {
    instance = auth.getAuth(app);
  }
  if (import.meta.env.DEV && env.VITE_USE_EMULATOR === '1' && !instance.emulatorConfig) {
    auth.connectAuthEmulator(instance, 'http://127.0.0.1:9099', { disableWarnings: true });
  }
  return { auth: instance, ...auth };
};

const makeTag = (name: string) =>
  `@${name.toLocaleLowerCase('tr-TR').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]/g, '').slice(0, 30)}${Math.floor(1000 + Math.random() * 9000)}`;

/** Profil ve benzersiz etiket birlikte yazılır; etiket doluysa yenisi denenir. */
async function saveProfile(uid: string, profile: { clubId: string; name: string; role: string; isPublic: boolean; tempPassword?: boolean }) {
  for (let attempt = 0; ; attempt += 1) {
    const tag = makeTag(profile.name);
    try {
      await db.batch([
        { name: 'users', id: uid, data: { ...profile, tag, createdAt: Date.now() } },
        { name: 'tags', id: tag.slice(1), data: { uid } },
      ], { strict: true });
      return;
    } catch (error) {
      if (attempt >= 3) throw error;
    }
  }
}

/** Şifre veritabanına yazılmaz. Demo modunda hiç saklanmaz, Firebase'de yalnız Auth'a gider. */
export async function createParentAccount(clubId: string, name: string, email: string, password: string, whileSignedIn: (uid: string) => Promise<unknown>) {
  // E-posta profile yazılmaz: profiller tag aramasında görünür, e-posta yalnız Auth'ta kalır.
  const profile = { clubId, name, role: 'parent' as const, isPublic: false };
  if (!firebaseEnabled) {
    const id = newId();
    await saveProfile(id, profile);
    await whileSignedIn(id);
    return id;
  }
  const f = await authSdk();
  const credential = await f.createUserWithEmailAndPassword(f.auth, email, password);
  try {
    await saveProfile(credential.user.uid, profile);
    // Ön kayıt kuralı oturum ister; bu yüzden çıkış kayıt yazıldıktan sonra yapılır.
    await whileSignedIn(credential.user.uid);
  } finally {
    await f.signOut(f.auth);
  }
  return credential.user.uid;
}

/** Yönetici personel açarken kendi oturumu kapanmasın diye Firebase'de ikinci uygulama örneği kullanılır. */
export async function createStaffAccount(clubId: string, name: string, email: string, password: string, role: 'coach' | 'secretary' | 'admin') {
  // Yöneticinin verdiği geçici şifre ilk girişte değiştirmeye davet edilir.
  // Yeni antrenör baş antrenör görevi için yöneticinin terfisini bekler.
  const profile = { clubId, name, role, isPublic: true, tempPassword: true, ...(role === 'coach' ? { headCoach: false } : {}) };
  if (!firebaseEnabled) {
    const id = newId();
    await saveProfile(id, profile);
    return id;
  }
  const [{ deleteApp, getApp, initializeApp }, auth] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const secondary = initializeApp(getApp().options, `staff-${Date.now()}`);
  try {
    if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATOR === '1') {
      auth.connectAuthEmulator(auth.getAuth(secondary), 'http://127.0.0.1:9099', { disableWarnings: true });
    }
    const credential = await auth.createUserWithEmailAndPassword(auth.getAuth(secondary), email, password);
    try {
      await saveProfile(credential.user.uid, profile);
    } catch (error) {
      // Profil yazılamazsa profilsiz giriş hesabı bırakılmaz.
      await credential.user.delete().catch(() => undefined);
      throw error;
    }
    return credential.user.uid;
  } finally {
    await deleteApp(secondary);
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(() => (firebaseEnabled ? null : sessionStorage.getItem(DEMO_KEY)));
  const [ready, setReady] = useState(!firebaseEnabled);
  const [user, setUser] = useState<User | null>(null);
  // Profil gelmeden yönlendirme yapılırsa sayfa yenilemede kullanıcı panele atılır.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const profileReady = ready && (!userId || (loadedFor === userId && user?.id === userId) || (loadedFor === userId && !user));
  const clubs = useCollection<Club>('clubs');

  useEffect(() => {
    if (!firebaseEnabled) return;
    let stop = () => {};
    // Oturum servisi yanıt vermezse kullanıcı sonsuz yükleme ekranında kalmaz.
    const timer = window.setTimeout(() => setReady(true), 10000);
    authSdk().then((f) => {
      stop = f.onAuthStateChanged(f.auth, (u) => {
        window.clearTimeout(timer);
        setUserId(u?.uid ?? null);
        setReady(true);
      });
    }).catch(() => setReady(true));
    return () => {
      window.clearTimeout(timer);
      stop();
    };
  }, []);

  useEffect(() => {
    if (!userId) {
      setUser(null);
      return;
    }
    return db.watch('users', { id: userId }, (rows) => {
      setUser((rows.find((r) => r.id === userId) as User) ?? null);
      setLoadedFor(userId);
    });
  }, [userId]);

  const value = useMemo<Session>(() => ({
    user,
    club: user?.accountPlan ? {id:user.clubId!,name:user.accountPlan==='athlete'?'Bireysel sporcu':'Bireysel antrenör',slug:'',color:'#158897'} : clubs.find((c) => c.id === user?.clubId) ?? null,
    ready: profileReady,
    signIn: async (email, password) => {
      if (!firebaseEnabled) throw new Error('Demo modunda rol kartlarından giriş yapın.');
      const f = await authSdk();
      const credential = await f.signInWithEmailAndPassword(f.auth, email, password);
      // Kulüpten çıkarılan personelin profili yoktur, oturumu açık bırakılmaz.
      if (!(await db.get('users', credential.user.uid))) {
        const order=await db.get('soloOrders',credential.user.uid).catch(()=>null);
        await f.signOut(f.auth);
        if(order) throw new Error('Bireysel paket başvurunuz ödeme onayı bekliyor.');
        throw new Error('Bu hesabın kulüp erişimi kaldırılmış.');
      }
    },
    resetPassword: async (email) => {
      const f = await authSdk();
      await f.sendPasswordResetEmail(f.auth, email);
    },
    accountEmail: async () => {
      if (!firebaseEnabled) return '';
      const f = await authSdk();
      return f.auth.currentUser?.email ?? '';
    },
    changePassword: async (current, next) => {
      if (!firebaseEnabled) throw new Error('Demo modunda şifre yoktur.');
      const f = await authSdk();
      const me = f.auth.currentUser;
      if (!me?.email) throw new Error('Oturum bulunamadı.');
      await f.reauthenticateWithCredential(me, f.EmailAuthProvider.credential(me.email, current));
      await f.updatePassword(me, next);
      await db.update('users', me.uid, { tempPassword: false }).catch(() => undefined);
    },
    signInDemo: (id) => {
      sessionStorage.setItem(DEMO_KEY, id);
      setUserId(id);
    },
    signOut: async () => {
      if (firebaseEnabled) {
        const f = await authSdk();
        // Bildirim kaydı silinirken bağlantı yavaşsa çıkış beklemede kalmasın: en fazla 2 saniye beklenir.
        const cleanup = import('./push').then((p) => p.disablePush()).catch(() => undefined);
        await Promise.race([cleanup, new Promise((r) => setTimeout(r, 2000))]);
        await f.signOut(f.auth);
      } else {
        sessionStorage.removeItem(DEMO_KEY);
        setUserId(null);
      }
    },
  }), [user, clubs, profileReady]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const value = useContext(Ctx);
  if (!value) throw new Error('SessionProvider eksik');
  return value;
}
