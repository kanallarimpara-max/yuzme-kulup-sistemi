import type { Row } from './store';
export type { Standard } from './rules';
import type { LaneClock, WorkoutSet } from './timer';
import type { PaidInstallment, Stroke } from './rules';

export type Role = 'super' | 'admin' | 'secretary' | 'coach' | 'parent';

export const ROLE_LABEL: Record<Role, string> = {
  super: 'Süper Admin',
  admin: 'Kulüp Yöneticisi',
  secretary: 'Sekreter',
  coach: 'Antrenör',
  parent: 'Veli',
};

export type IndividualPlan = 'athlete' | 'trainer';
export type User = Row & { accountPlan?: IndividualPlan; name: string; role: Role; tag: string; isPublic: boolean; branchIds?: string[]; bio?: string; avatarUrl?: string; tempPassword?: boolean;
  /** Baş antrenör görevi için yönetici terfisi. Alan yoksa (eski antrenör) baş antrenör sayılır. Bkz. src/lib/lessonRoles.ts */
  headCoach?: boolean };
export type Contact = Row & { fromId: string; toId: string; memberIds: string[]; status: 'bekliyor' | 'kabul' };
export type Message = Row & { chatId: string; memberIds: string[]; senderId: string; kind: 'text' | 'image' | 'audio'; text?: string; url?: string };
export type CallDoc = Row & {
  chatId: string; memberIds: string[]; callerId: string; calleeId: string; status: 'caliyor' | 'bagli' | 'bitti';
  offer: string; answer?: string;
};
export type Post = Row & {
  authorId: string; imageUrl: string; caption: string; kind: 'foto' | 'derece' | 'madalya'; isPublic: boolean; audience: string[];
  likes: string[]; comments: Array<{ userId: string; text: string; at: number }>;
};
export type PreRegLook = { eyebrow: string; color: string; title: string; description: string; logoUrl: string; videoUrl: string };
export type Club = Row & {
  name: string; logoUrl?: string; color: string; slug: string; paymentMethods?: string[]; preRegLook?: Partial<PreRegLook>;
  /** true ise Worker veliye taksit hatırlatması göndermez. */
  reminderOff?: boolean;
  /** Hatırlatma saati (Türkiye, 0-23; yoksa 9) ve vadeden kaç gün önce (0-14; yoksa 3). */
  reminderHour?: number; reminderDaysBefore?: number;
};
/** Antrenör maaşı herkese açık ders kaydından ayrı tutulur. */
/** Kişi başı kayıt `lessonId_uid` (lessonId, coachId dolu); eski kayıt `lessonId` ve bütün görevliler. */
export type LessonPay = Row & { clubId: string; coachIds: string[]; coachPayKurus: number; lessonId?: string; coachId?: string };
export type DiscountCode = Row & { clubId: string; code: string; type: 'percent' | 'amount'; value: number; active: boolean };
export type PreReg = Row & {
  clubId: string; modelId: string; branchId: string; firstName: string; lastName: string; birthYear: number; gender: 'K' | 'E';
  studentPhone: string; parentName: string; parentEmail: string; parentPhone: string; address: string; paymentMethod: string;
  parentId: string; status: 'yeni' | 'kayitli';
};
export type Enrollment = Row & {
  clubId: string; studentId: string; parentId: string; lessonId: string; coachId: string; listKurus: number; netKurus: number; totalKurus: number;
  discountCode?: string; installments: PaidInstallment[];
  /** Tahsilat ve düzeltme geçmişi; yalnız sona eklenir, silinmez. */
  history?: PaymentLog[];
};
export type PaymentLog = {
  at: number; byId: string; byName: string; no: number; action: 'tahsilat' | 'duzeltme' | 'iptal'; reason?: string;
  before?: { paidAt?: string; method?: string }; after?: { paidAt?: string; method?: string };
};
/** Velinin (veya sekreterin) gelecek dönem için verdiği devam yanıtı. Belge kimliği öğrenci kimliğidir. */
export type Renewal = Row & { clubId: string; studentId: string; parentId: string; lessonId: string; status: 'devam' | 'ayrilacak'; updatedAt: number; updatedBy: string };
export type Chat = Row & { clubId?: string; name: string; lessonId?: string; memberIds: string[]; direct?: boolean; pinnedId?: string | null; createdBy?: string };
export type Branch = Row & { clubId: string; name: string };
export type Lesson = Row & {
  clubId: string; branchId: string; coachIds: string[];
  /** Derste her antrenörün görevi; yoksa coachIds herkesi baş antrenördür. Bkz. src/lib/lessonRoles.ts */
  staff?: Partial<Record<string, import('./lessonRoles').StaffRole>>;
  /** Seanslar (gün + saat). Yoksa her gün startTime-endTime. weekdays/startTime/endTime seanslardan türetilir. Bkz. src/lib/lessonSlots.ts */
  slots?: import('./lessonSlots').LessonSlot[];
  name: string; weekdays: number[]; startTime: string;
  endTime: string; startDate: string; endDate: string; capacity: number; feeKurus: number;
  modelId?: string; sessionCount?: number; maxInstallments?: number; interestPercent?: number;
};
export type Student = Row & {
  clubId: string; parentId: string; lessonId: string; coachId: string; firstName: string; lastName: string;
  birthYear: number; gender: 'K' | 'E'; federationClub?:string;
  /** Dersin bütün antrenörleri (lessons.coachIds kopyası); yardımcı ve stajyer öğrenciyi bununla okur. */
  staffIds?: string[];
};
export type TrainingModel = Row & { clubId: string; name: string; kind: 'grup' | 'altgrup' | 'performans' | 'sporcu' | 'ozel' | 'yetiskin' | 'minik'; perCoach: number };
export type Availability = Row & { clubId: string; coachId: string; branchId: string; weekday: number; hour: number };
export type Notice = Row & {
  clubId: string; senderId: string; kind: 'duyuru' | 'yaris' | 'ders' | 'odeme'; title: string; body: string; date?: string;
  recipientIds: string[]; readBy: string[]; raceDayId?: string;
};
/** TYF start listesinden oluşturulan yarış günü programı (antrenör veya yönetici başına bir tane). */
export type RaceDay = Row & {
  clubId: string; coachId: string; meetId: string; meetUrl: string; title: string; info: string; startDate: string; endDate: string;
  meetTime: string; meetPlace: string; scannedAt: number; createdAt: number;
};
export type RaceEvent = { no: string; name: string; heat: number; heats: number; lane: number | null; entryTime: string; date: string };
/** Sporcunun yarış programı: yalnız kendi velisi ve kulüp personeli görür. TYF listesi ve veli onayı ayrı alanlardır. */
export type RaceEntry = Row & {
  clubId: string; raceDayId: string; coachId: string; studentId: string; parentId: string; studentName: string; meetTitle: string;
  startDate: string; endDate: string; meetTime: string; meetPlace: string; events: RaceEvent[]; rsvp: 'bekliyor' | 'katiliyor' | 'katilmiyor'; rsvpAt?: number;
};
export type Workout = Row & {
  clubId: string; coachId: string; title: string; sets: WorkoutSet[]; lessonId?: string; date?: string; description?: string;
  /** Velilerden gizli antrenmanın dersi (lessonId yerine). Bkz. src/lib/aiWorkout.ts */
  privateLessonId?: string;
};
/** Velinin yüklediği saat PDF'inden okunan, velinin onayladığı değerler. PDF saklanmaz. Bkz. src/lib/watch.ts */
export type WatchLap = { distanceM: number; durationSec: number; avgHr?: number; stroke?: string };
export type WatchMetrics = Partial<Record<'durationSec' | 'distanceM' | 'avgHr' | 'maxHr' | 'minHr' | 'avgSpo2' | 'minSpo2' | 'calories' | 'avgStrokeRate' | 'swolf' | 'poolLengthM', number>> & { laps?: WatchLap[]; device?: string };
export type WatchSession = Row & {
  clubId: string; studentId: string; parentId: string; coachId: string; lessonId: string; date: string;
  workoutId?: string; metrics: WatchMetrics; source: 'metin' | 'resim'; edited: boolean;
};
export type Expense = Row & { clubId: string; title: string; category: string; date: string; amountKurus: number; debtId?: string };
/** Elle girilen borç; ödemeleri debtId ile gider olarak yazılır. */
export type Debt = Row & { clubId: string; title: string; creditor: string; amountKurus: number; dueDate: string };
export type SalaryPayment = Row & { clubId: string; coachId: string; date: string; amountKurus: number; note?: string; lessonId?: string };
export type AttendanceMark ='geldi' | 'gelmedi' | 'izinli';
/** startTime: aynı gün birden çok seansı olan derste seansın saati; eski kayıtlarda yok. */
export type AttendanceDoc = Row & { clubId: string; lessonId: string; coachId: string; date: string; startTime?: string; marks: Record<string, AttendanceMark> };
export type SwimResult = Row & {
  clubId: string; studentId: string; parentId?: string; stroke: Stroke; distance: number; timeMs: number; date: string;
  source: 'manuel' | 'tyf'; kind?: 'yaris' | 'antrenman'; meet?: string; lapsMs?: number[]; lapEvery?: number; pool?: '25m' | '50m';
};
/** Eski kayıtlarda tür yoktur, onlar yarış derecesi sayılır. Baraj yalnız yarış derecesiyle geçilir. */
export const isRaceResult = (r: Pick<SwimResult, 'kind'>) => r.kind !== 'antrenman';
export type TyfMeet = Row & { url: string; title: string; info: string; startDate: string; endDate?: string; version?: string; updatedAt?: string };
/** Yönetici veya antrenörün TYF takviminden kulüp takvimine eklediği yarış. Veliler kendi kulübününkileri görür. */
export type ClubRace = Row & { clubId: string; eventId: string; title: string; dateText: string; startDate: string; endDate: string; pool: string; category: string; place: string; note?: string; approvedBy: string; createdAt: number;
  /** Federasyon yalnız aralık verdiyse (ör. il vizesi) seçilen yarış günleri; startDate/endDate bunların ilk ve son günüdür. */
  days?: string[]; windowStart?: string; windowEnd?: string };
export const isMeetLive = (m: Pick<TyfMeet, 'startDate' | 'endDate'>, today: string) => Boolean(m.startDate) && m.startDate <= today && (m.endDate || m.startDate) >= today;
export type CoachComment = Row & { clubId: string; studentId: string; parentId?: string; coachId: string; text: string; date: string };
export type TimerLane = { id: string; name: string; workoutId: string | null; clock: LaneClock; muted?: boolean };
export type TimerDoc = Row & { clubId: string; lanes: TimerLane[]; touchLocked?: boolean };
