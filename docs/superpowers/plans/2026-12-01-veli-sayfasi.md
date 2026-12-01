# Veli Sayfası ve Onaylı Menü Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Veli yalnızca bilmesi gerekeni görsün; menü antrenman kaydedilince otomatik hazırlanıp antrenör onayından sonra veliye çıksın.

**Architecture:** Alerjen ve menü kuralları saf TypeScript modülündedir. Worker güncel girdileri Firestore'dan okur, menüyü hazırlar, onaylar ve veliye verir. İstemciler `seasonMenus` koleksiyonuna erişemez. Güncellik, çocuğun girdilerinden hesaplanan SHA-256 özetiyle her okumada denetlenir.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Firebase Auth/Firestore, Cloudflare Workers AI (Mistral Small 3.1).

**Spec:** `docs/superpowers/specs/2026-12-01-veli-sayfasi-design.md`

## Global Constraints

- Yalnızca ücretsiz, kart gerektirmeyen servisler. Yeni bağımlılık eklenmez. Arayüz Türkçedir.
- Uygulama yerel `veli-sayfasi` dalında yapılır. Günlük Instagram görevi ana klasörde `yedekle.mjs` çalıştırıp `main`i gönderir. Yarım kod `main`de durmaz. Dalda `yedekle.mjs` kullanılmaz, commit atılır. Görev saatinde (yaklaşık 19.07) klasör temiz ve `main`de olmalıdır.
- Yayın, push ve canlı veri ayrı onay ister.
- Yapay zekâya ad, kimlik, alerji, bitkisel beslenme bilgisi, diyetisyen planı, antrenman adı, set adı veya serbest metin gitmez.
- Kalori, kilo hedefi, karbonhidrat yüklemesi, takviye dozu ve sıvı miktarı önerilmez.
- Eski kayıtlar silinmez. Veli yalnızca bugünün (Europe/Istanbul) onaylı ve güncel menüsünü görür.
- Dosyaların CRLF/LF biçimi korunur. Türkçe dosyalar PowerShell ile yeniden yazılmaz.
- Commit iletileri `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` satırıyla biter.

## Review Focus

1. Aynı güne ikinci antrenman eklenir veya biri silinir: iki antrenman birlikte değerlendirilir, önceki onay düşer. (Görev 3)
2. Çocuk onaydan sonra ders veya antrenör değiştirir: eski menü görünmez. (Görev 3)
3. Antrenör iki cihazdan işlem yapar: eski sürümün onayı 409 alır, yeni menüyü ezmez. (Görev 3)
4. Uygulama gece yarısı açık kalır veya çocuk değiştirilir: önceki günün ya da diğer çocuğun menüsü ekranda kalmaz. (Görev 6)
5. Setler çok uzun veya bozuktur: yapay zekâ girdisi sınırlanır, kurallı menü hazırlanır ve antrenman kaydı korunur. (Görev 3 ve 4)

## Dosya yapısı

| Dosya | Sorumluluk |
| --- | --- |
| `src/lib/nutrition.ts` (yeni) | Beslenme kaydı, alerjenler, yiyecek değişimi |
| `src/lib/seasonMotivation.ts` (yeni) | Denetlenmiş motivasyon metinleri |
| `worker/seasonData.js` (yeni) | Sezon ve menü için ortak Firestore okumaları |
| `worker/seasonMenu.js` (yeni) | Menü hazırlama, onay, veli okuması |
| `worker/season-menu-testi.mjs` (yeni) | Menü uç noktalarının bellek içi Firestore testleri |
| `src/pages/SeasonMenuReview.tsx` (yeni) | Antrenörün gerekçe ve onay ekranı |
| `src/pages/SeasonStaffAthlete.tsx` (yeni) | Beslenme, yük, lisans ve evrak girişi |
| `src/pages/SeasonDocuments.tsx` (yeni) | Yaklaşan lisans ve evrak listesi |
| `src/pages/SeasonParent.tsx` (yeni) | Sade veli görünümü |
| `src/pages/SeasonDaily.tsx`, `SeasonMakeup.tsx` | Son kullanım kalkınca silinir |
| `src/pages/SeasonPlan.tsx`, `SeasonAthlete.tsx` | Role göre yeni ekranları bağlar |

---

### Task 1: Firestore yetkileri

**Files:**
- Modify: `firestore.rules` (`seasonMakeupSlots` ve `seasonFamily` blokları, yeni `athleteNutrition` bloğu)
- Test: `scripts/kural-testi.mjs`

**Interfaces:**
- Produces: `athleteNutrition/{studentId}` = `{clubId:string, allergens:string[], plant:boolean, general:string, heavy:string, taper:string, preRace:string, afterRace:string, checkedAt:string, consentAt:string}`. Tarihler `YYYY-MM-DD`; `consentAt` boş olabilir. Metinler en çok 1000 karakterdir. Alerjenler `sut, yumurta, balik, gluten, soya, baklagil, diger` değerlerinden oluşur.
- Produces: `seasonFamily` alan yetkileri. Veli: `kit, schoolStart, school`. Antrenör ve yönetici: `license, paper`. `createdAt` oluştururken yazılabilir. Korunan eski alanlar değişmez.

- [ ] **Step 1: Eski izinleri bekleyen testleri kaldır, yeni testleri yaz.** 127–179. satırlardaki telafi yazma senaryolarını ret beklentisine çevir. Mevcut `ok/no`, `A/C/M/S/X`, `as()` yardımcılarıyla ekle:

```js
const N={clubId:'c1',allergens:['sut'],plant:false,general:'',heavy:'',taper:'',preRace:'',afterRace:'',checkedAt:'2026-12-01',consentAt:'2026-12-01'};
const nutrition=f=>doc(f,'athleteNutrition','s1');
ok('Sporcunun antrenörü beslenme bilgisini yazar',()=>setDoc(nutrition(C),N)),
ok('Yönetici beslenme bilgisini okur',()=>getDoc(nutrition(M))),
no('Veli beslenme bilgisini okuyamaz',()=>getDoc(nutrition(A))),
no('Sekreter beslenme bilgisini okuyamaz',()=>getDoc(nutrition(S))),
no('Başka antrenör beslenme bilgisini okuyamaz',()=>getDoc(nutrition(as('coach2')))),
no('Başka kulüp beslenme bilgisini okuyamaz',()=>getDoc(nutrition(X))),
no('Rızasız alerji kaydedilemez',()=>setDoc(nutrition(C),{...N,consentAt:''})),
no('Bilinmeyen alerjen kaydedilemez',()=>setDoc(nutrition(C),{...N,allergens:['cilek']})),
ok('Rıza geri alınınca boş sağlık bilgisi kaydedilir',()=>setDoc(nutrition(C),{...N,allergens:[],consentAt:''})),
ok('Veli okul saatlerini yazar',()=>setDoc(doc(A,'seasonFamily','s1'),{schoolStart:'08:30',school:'15:30'},{merge:true})),
no('Veli lisans tarihini yazamaz',()=>setDoc(doc(A,'seasonFamily','s1'),{license:'2027-01-01'},{merge:true})),
no('Antrenör okul saatini değiştiremez',()=>setDoc(doc(C,'seasonFamily','s1'),{school:'16:00'},{merge:true})),
ok('Yönetici evrak tarihini yazar',()=>setDoc(doc(M,'seasonFamily','s1'),{paper:'2027-01-01'},{merge:true})),
ok('Veli hedefi okur',()=>getDoc(doc(A,'seasonFamily','s1','goals','serbest_50_25m'))),
no('Veli hedefi yazamaz',()=>setDoc(doc(A,'seasonFamily','s1','goals','serbest_50_25m'),{time:'30.00'})),
no('Veli yük kaydını okuyamaz',()=>getDocs(collection(A,'seasonFamily','s1','diary'))),
no('Veli eski beslenme tercihlerini okuyamaz',()=>getDoc(doc(A,'seasonFamily','s1','settings','meals'))),
ok('Antrenör eski beslenme tercihlerini okur',()=>getDoc(doc(C,'seasonFamily','s1','settings','meals'))),
no('Antrenör eski beslenme tercihini değiştiremez',()=>setDoc(doc(C,'seasonFamily','s1','settings','meals'),{plant:true,special:''})),
no('Antrenör yeni telafi açamaz',()=>setDoc(doc(C,'seasonFamily','s1','makeups','2027-03-01'),{date:'2027-03-01',time:'10:00',clubId:'c1',coachId:'coach1',status:'talep'})),
no('Yönetici telafi saati açamaz',()=>setDoc(doc(M,'seasonMakeupSlots','yeni'),{clubId:'c1'})),
no('Antrenör menü kaydını doğrudan okuyamaz',()=>getDoc(doc(C,'seasonMenus','m1'))),
no('Veli menü kaydını doğrudan yazamaz',()=>setDoc(doc(A,'seasonMenus','m1'),{payload:'{}'})),
```

  Kural tablosunun her satırı için tabloda yazan her rol bu listede veya kalan mevcut senaryolarda bulunmalıdır. Eksik hücreye, adı rolü ve kaydı açıkça söyleyen tek `ok/no` senaryosu ekle. `s1` hedefi ve eski öğün kaydı test tohumunda bulunur.
- [ ] **Step 2: Kırmızı sonucu gör.** `npm run test:rules` (JAVA_HOME, JDK 21 klasörüdür). Beklenen: yeni yetki senaryoları başarısız.
- [ ] **Step 3: Kuralları uygula.** Güncellemede `diff(resource.data).affectedKeys()` kullan; böylece eski `goal`, `goalEvent`, `makeup` alanları korunur. `settings`, `makeups` ve `seasonMakeupSlots` yazımı herkese kapalıdır. `athleteNutrition` silinemez; rıza boşken `allergens=[]`, `plant=false` ve bütün plan metinleri boş olmalıdır.
- [ ] **Step 4: Yeşil sonucu gör.** `npm run test:rules` → çıkış kodu 0.
- [ ] **Step 5: Commit.** `git add firestore.rules scripts/kural-testi.mjs` ve `git commit -m "Veli ve antrenör sezon yetkileri ayrıldı"`.

### Task 2: Alerjen ve menü kuralları

**Files:**
- Create: `src/lib/nutrition.ts`
- Modify: `src/lib/seasonMeals.ts` (`menuOptions`, `restMeals`, `dailyMeals` dışa aktarımları korunur)
- Test: `src/lib/nutrition.test.ts`

**Interfaces:**
- Consumes: Task 1 kayıt şekli; `menuOptions(plant,easy)`, `restMeals(...)`, `dailyMeals(...)`.
- Produces:

```ts
export const MENU_RULES=1;
export type Allergen='sut'|'yumurta'|'balik'|'gluten'|'soya'|'baklagil'|'diger';
export type Nutrition={clubId:string;allergens:Allergen[];plant:boolean;general:string;heavy:string;taper:string;preRace:string;afterRace:string;checkedAt:string;consentAt:string};
export type Meal={when:string;label:string;foods:string[]};
export const FOOD_ALLERGENS:Record<string,readonly Allergen[]>;
export function blockReason(n?:Nutrition):string|null;
export function adaptMeals(meals:Meal[],n:Nutrition,easy:boolean):{meals:Meal[];changes:string[]}|null;
export function dietPlan(n:Nutrition,phase:Phase|null,preRace:boolean,hard:boolean):string;
```

Sabit alerjenler (etiket belirsizliğinde güvenli taraf seçilir):

| Yiyecek | Alerjen |
| --- | --- |
| Bulgur | gluten |
| Tam buğday makarnası, Makarna | gluten, yumurta |
| Tam tahıllı ekmek, Beyaz ekmek, Tuzlu kraker, Domates çorbası | gluten, sut, soya |
| Yoğurt, Ayran | sut |
| Alışılmış bitkisel yoğurt alternatifi | soya, gluten, baklagil |
| Yumurta / Balık | yumurta / balik |
| Tofu | soya, baklagil |
| Mercimek, Nohut, Fasulye | baklagil |
| Pirinç, Patates, Tavuk, meyveler, sebzeler, Pirinç patlağı, Zeytin, Tuzlu haşlanmış patates, Su | yok |

Değişim sırası: tahıl → Pirinç, Patates. Ekmek → Pirinç patlağı. Yoğurt türleri → Muz. Tuzlu yiyecek → olağan günde Zeytin, düşük lifli günde Tuzlu haşlanmış patates. Et yiyen çocukta protein → Tavuk, Yumurta, Balık. Bitkisel menüde olağan gün → Mercimek, Nohut, Fasulye, Tofu; düşük lifli gün → yalnızca Tofu. Aynı öğünde tekrar eden yiyecek bir kez yazılır.

- [ ] **Step 1: Testi yaz.**

```ts
const n=(x:Partial<Nutrition>={}):Nutrition=>({clubId:'c1',allergens:[],plant:false,general:'',heavy:'',taper:'',preRace:'',afterRace:'',checkedAt:'2026-12-01',consentAt:'2026-12-01',...x});
const ALL:Allergen[]=['sut','yumurta','balik','gluten','soya','baklagil'];
const subsets=Array.from({length:64},(_,m)=>ALL.filter((_,i)=>m>>i&1));
it('kontrol, rıza ve diğer alerji eksikliğini ayırır',()=>{
  expect(blockReason()).toBe('Beslenme bilgisi kontrol edilmedi.');
  expect(blockReason(n({consentAt:''}))).toBe('Veli rızası kaydedilmedi.');
  expect(blockReason(n({allergens:['diger']}))).toBe('Diğer alerji için diyetisyen planı gerekli.');
  expect(blockReason(n())).toBeNull();
});
it('her alerjen birleşiminde yalnız güvenli yiyecek bırakır',()=>{
  for(const allergens of subsets)for(const plant of [false,true])for(const easy of [false,true])for(const choice of [0,1,2])for(const phase of ['base','recovery'] as const)for(const hard of [false,true]){
    const all=[restMeals(phase,plant,easy,choice),dailyMeals('2026-12-01','17:00',hard?90:45,hard?8:4,phase,false,plant,easy,'',choice)];
    for(const meals of all){const out=adaptMeals(meals,n({allergens,plant}),easy);
      for(const food of out?.meals.flatMap(m=>m.foods)??[]){expect(FOOD_ALLERGENS).toHaveProperty(food);expect(FOOD_ALLERGENS[food].some(a=>allergens.includes(a))).toBe(false);if(plant)expect(['Yumurta','Tavuk','Balık','Yoğurt','Ayran']).not.toContain(food);}}
  }
});
it('güvenli karşılık yoksa menü vermez',()=>expect(adaptMeals(restMeals('race',true,true),n({plant:true,allergens:['soya']}),true)).toBeNull());
it('dönem planını genel plana tercih eder',()=>{
  expect(dietPlan(n({general:'genel',taper:'taper'}),'taper',false,false)).toBe('taper');
  expect(dietPlan(n({general:'genel'}),'taper',false,false)).toBe('genel');
});
```

- [ ] **Step 2:** `npx vitest run src/lib/nutrition.test.ts` → modül bulunamadığı için FAIL.
- [ ] **Step 3: Modülü uygula.** `dietPlan` sırası mevcut ekranla aynıdır: `recovery`→`afterRace`, yarış öncesi→`preRace`, `taper`→`taper`, yoğun→`heavy`; boşsa `general`. `adaptMeals` tabloda olmayan yiyecekte `null` döner. `blockReason` yalnızca otomatik menü içindir; "diger" alerjisi olan çocukta geçerli diyetisyen planı kullanılabilir, rıza ve kontrol yine zorunludur.
- [ ] **Step 4:** `npx vitest run` ve `npx tsc --noEmit -p .` → PASS.
- [ ] **Step 5: Commit.** `git add src/lib/nutrition.ts src/lib/nutrition.test.ts src/lib/seasonMeals.ts` ve `git commit -m "Menüler alerjiye göre değişir"`.

### Task 3: Worker menü hazırlama, onay ve veli okuması

**Files:**
- Create: `worker/seasonData.js`, `worker/seasonMenu.js`, `worker/season-menu-testi.mjs`
- Modify: `worker/seasonSync.js`, `worker/season.js` (`mealEvidence` rol denetimi ve ortak makale seçimi), `worker/index.js`, `worker/worker-testi.mjs`, `package.json` (`test:worker` iki dosyayı da çalıştırır)

**Interfaces:**
- Consumes: Task 2 dışa aktarımları; `phaseTarget`, `sessionPhase`, `planHour`, `totalMs`, `consumeAiQuota`, `trToday`.
- Produces: `seasonData.js` → `seasonStore(env)` = `{get(path), many(paths), rows(collection,field,value|value[]), commit(writes)}` (`many` tek `batchGet` kullanır; dizi değeri en çok 30'luk `IN` sorgularına bölünür) ve `linkedTargets(targets,clubRaces,official)`. `seasonSync.js` aynı ortak kodu kullanır, davranışı değişmez.
- Produces: `seasonMenu.js` → `prepareMenu`, `approveMenu`, `todayMenu`; imza `(request,env,uid,json,model)`.

| POST yolu | Girdi | Başarılı yanıt |
| --- | --- | --- |
| `/season/menu/prepare` | `{lessonId,date,choice?:0\|1\|2,retry?:boolean}` | `MenuReview` |
| `/season/menu/approve` | `{lessonId,date,versions:Record<string,string>}` | `MenuReview` |
| `/season/menu/today` | `{studentId}` | `{date:string,menu:null\|{meals:Meal[],plan:string}}` |

```ts
type MenuReview={date:string;needed:boolean;choice:number;reason:string;ai:boolean;note:string;quote?:string;
  source?:{id:string;title:string;authors:string;license:string;notice:string};
  children:{studentId:string;version:string;approved:boolean;meals:Meal[];plan:string;changes:string[];blocked:string}[]};
```

Kararlar:
- Belge kimliği `seasonMenus/{lessonId}_{coachId}_{date}`. İçerik tek JSON `payload` alanıdır. Yazımlar `updateTime` veya `exists:false` koşulu taşır; çakışma 409 döner.
- Hazırlama yalnızca `lesson.coachIds` içindeki, aynı kulüpteki antrenöre açıktır. Çocuklar `lessonId`, `coachId=uid` ve `clubId` ile seçilir. Tarih bugünden en çok 60 gün sonrası olabilir.
- Menü, o gün ders antrenmanı varsa veya gün herhangi bir hedefin başlangıcından 2 gün önce ile bitişinden 2 gün sonrası arasındaysa gerekir (`needed`). Antrenman yoksa yapay zekâ çağrılmaz.
- Dönem için `phaseTarget` ve `sessionPhase` kullanılır. Saat, yarış gününde hedefin `time` değeri, diğer günlerde dersin `startTime` değeridir. Şimdiki saat özeti değiştirmez.
- Süre: `seasonLoads.minutes`, yoksa bütün setlerin `totalMs` toplamı (en az 1, en çok 240 dk). Zorluk yoksa yapay zekâya `null` gider; hazır menü saat hesabı için 4 kullanır ve `note` "Zorluk kaydı yok." metnini içerir.
- Analiz özeti: kural sürümü, ders, bütün setlerin sayısal alanları ve stili, yük, dönem, yarış hedefi. Aynı özet varsa yapay zekâ yeniden çağrılmaz. Önceki sonuç `ai:false` ve `retry:true` ise bir kez daha denenir.
- Çocuk sürümü: SHA-256(analiz özeti, seçili menü, çocuğun ders ve antrenörü, beslenme kaydı, yarış programı). Anahtarlar ve sorgu sonuçları sıralandıktan sonra hesaplanır. Veli okumasında aynı kod yeniden çalışır.
- Yapay zekâya arka arkaya aynı setler birleştirilerek en çok 40 grup gider. Daha uzunsa veya sayılar geçersizse yapay zekâ çağrılmaz. `stroke` bilinen yüzme stillerinden biri değilse "diğer" olarak gider. Seçim, mevcut üç menüden biridir. Gerekçe 8–1400 karakter olmalıdır. Kaynak varsa kimliği ve cümlesi `mealEvidence` ile aynı yöntemle doğrulanır. Bütün çocuklar 18 yaş ve altında kabul edilir; bu yüzden yalnızca çocuk veya ergen çalışması kullanılır. Kaynak yoksa `note` "Bu seçim için araştırma kaynağı yok." metnini içerir.
- Yapay zekâ kullanılmazsa olağan günün menüsü tarihe göre, yarış menüsü 0 numaralı seçenekle belirlenir. Antrenman varken `note` "Yapay zekâ kullanılmadı." metnini içerir. Antrenmansız yarış gününde bunun yerine "Yarış dönemi kurallı menüsü." yazar.
- `choice` gönderilirse yapay zekânın seçimini değiştirir, bütün onaylar düşer, gerekçe "Menü seçeneğini antrenör değiştirdi." olur ve kaynak kaldırılır.
- Önce rıza ve kontrol denetlenir. Geçerli diyetisyen planı varsa `plan` dolu, `meals` boştur; "diger" alerjisi planı engellemez. Yoksa önce `blockReason`, ardından `adaptMeals` uygulanır. `adaptMeals` sonucu `null` ise `blocked` "Alerjiye uygun güvenli karşılık bulunamadı." olur.
- Onayda istekteki ve saklanan sürümler yeniden hesaplanan sürümle aynı olmalıdır; değilse 409 "Bilgiler değişti. Menüyü yeniden hazırlayın." döner. Boş `versions` 400 alır. Engellenen çocuk onaylanamaz, hazır çocukları engellemez.
- `todayMenu` yalnızca `student.parentId=uid` ve aynı kulüp için çalışır; diğerlerine 403 döner. Tarih istemciden alınmaz, `trToday(Date.now())` kullanılır. Onay yoksa veya sürüm eskiyse `menu:null` döner. Sağlık bilgisi, gerekçe, değişiklik ve kaynak dönmez.
- Sunucu hataları mevcut 502 yanıtını kullanır. `/season/meal` yalnızca antrenör ve yöneticiye açık kalır.

- [ ] **Step 1: Bellek içi Firestore testini yaz.** Sahte `fetch`; belge okuma, `runQuery` eşitliği, koşullu `commit`, oturum anahtarı ve `env.AI.run` çağrılarını destekler. `fixture()` bir ders, iki çocuk (`s1/p1/c1`, `s2/p2/c1`), beslenme kayıtları, bir antrenman ve yük kurar; her test yeni veriyle başlar. Uç noktalar dışa aktarılan Worker `fetch` yolundan çağrılır. Testlerin adları ve beklentileri:

```js
test('tek analiz yapar ve kişisel veri göndermez',async f=>{
  f.set('students/s1',{firstName:'GIZLI'});f.set('workouts/w1',{title:'GIZLI',sets:[{...SET,name:'GIZLI'}]});f.set('athleteNutrition/s1',{allergens:['sut'],general:''});
  await f.prepare();await f.prepare();
  assert.equal(f.ai.length,1);for(const secret of ['GIZLI','s1','p1','c1','l1','sut'])assert.ok(!f.ai[0].includes('"'+secret+'"'));
  assert.equal(f.ai[0].includes('GIZLI'),false);
});
test('onaydan önce menü yok, sonra yalnız öğün ve plan var',async f=>{
  assert.equal((await f.today()).body.menu,null);const r=(await f.prepare()).body;await f.approve(r);
  const menu=(await f.today()).body.menu;assert.deepEqual(Object.keys(menu).sort(),['meals','plan']);assert.ok(menu.meals.length);
});
for(const [name,change] of WORKOUT_LOAD_TARGET_CHANGES)test(name+' bütün onayları düşürür',async f=>{await f.approveAll();change(f);assert.equal((await f.today('s1')).body.menu,null);assert.equal((await f.today('s2')).body.menu,null);});
for(const [name,change] of CHILD_CHANGES)test(name+' yalnız ilgili onayı düşürür',async f=>{await f.approveAll();change(f);assert.equal((await f.today('s1')).body.menu,null);assert.ok((await f.today('s2')).body.menu);});
test('eski sürüm ve eşzamanlı onay 409 alır',async f=>{const r=(await f.prepare()).body;f.set('workouts/w1',{sets:[{...SET,reps:9}]});assert.equal((await f.approve(r)).status,409);f.reset();const q=(await f.prepare()).body;f.conflictNextCommit();assert.equal((await f.approve(q)).status,409);});
test('seçenek değişince onay düşer',async f=>{await f.approveAll();const r=(await f.prepare({choice:2})).body;assert.equal(r.choice,2);assert.equal((await f.today()).body.menu,null);});
test('yapay zekâ hatası, bozuk yanıt, dolu hak ve uzun set kurallı menü verir',async f=>{for(const fault of ['error','invalid','quota','long']){f.reset();f.fault(fault);const r=(await f.prepare()).body;assert.equal(r.ai,false);assert.match(r.note,/Yapay zekâ kullanılmadı/);assert.ok(r.children[0].meals.length);}});
test('yarış çevresi yapay zekâsız, olağan boş gün menüsüz',async f=>{f.remove('workouts/w1');assert.equal((await f.prepare()).body.needed,false);for(const [start,end] of [[2,3],[-3,-2],[0,0]]){f.reset();f.remove('workouts/w1');f.raceAround(start,end);const r=(await f.prepare()).body;assert.equal(r.needed,true);assert.equal(f.ai.length,0);}});
test('diğer alerjide plan kullanılır, plansız çocuk onayı engellemez',async f=>{f.set('athleteNutrition/s1',{allergens:['diger'],general:'Uzman planı'});f.set('athleteNutrition/s2',{allergens:['diger']});const r=(await f.prepare()).body;assert.equal(r.children[0].plan,'Uzman planı');assert.ok(r.children[1].blocked);await f.approve(r);assert.equal((await f.today('s1')).body.menu.plan,'Uzman planı');assert.equal((await f.today('s2')).body.menu,null);});
test('yetişkin çalışması kaynak olmaz',async f=>{f.library([ADULT_STUDY]);const r=(await f.prepare()).body;assert.equal(r.source,undefined);assert.match(r.note,/araştırma kaynağı yok/);});
test('yetkisiz kişiler reddedilir',async f=>{for(const uid of ['p1','admin1','c2'])assert.equal((await f.as(uid).prepare()).status,403);assert.equal((await f.as('p2').today('s1')).status,403);assert.equal((await f.as(null).today('s1')).status,401);});
test('elle, kaynaklı ve otomatik antrenman aynı akışı kullanır',async f=>{for(const id of ['manual','draft','season_l1_c1_'+f.date]){f.reset();f.onlyWorkout(id);assert.equal((await f.prepare()).body.needed,true);}});
```

  `WORKOUT_LOAD_TARGET_CHANGES`: antrenman seti değişir, ikinci antrenman eklenir, antrenman silinir, yük değişir, `seasonTargets` hedefi eklenir, bağlı `clubRaces` tarihi değişir, dersin saati değişir. `CHILD_CHANGES`: alerji, plan ve rıza değişir; `raceEntries` etkinliği değişir; çocuk başka derse veya antrenöre geçer. Hedef değişimi testinde `raceAround(0,0)` kullanılır; yalnızca uzaktaki bir hedef eklemek dönemi değiştirmeyebilir.
- [ ] **Step 2:** `node worker/season-menu-testi.mjs` → yeni yollar 404 verdiği için FAIL.
- [ ] **Step 3: Uç noktaları uygula.** Önce ortak okumaları çıkar, ardından tabloda yazılı üç yolu ekle. Beslenme kayıtları `many` ile, yarış programları `rows('raceEntries','studentId',ids)` ile okunur; çocuk başına ayrı istek gönderilmez. Bir istekte en çok 25 alt istek kullanılır.
- [ ] **Step 4: 25 çocukla alt istek sınırını test et.** Testte `assert.ok(f.requests<=25)`.
- [ ] **Step 5: Mevcut testleri güncelle.** Veli `/season/meal` için 403 alır; mevcut öğün testi antrenör rolüyle çalışır. `/season/menu/prepare`, `/approve` ve `/today` girişsiz istekleri reddeder.
- [ ] **Step 6:** `npm run test:worker`; sezon eşitleme emülatör testi (`npx firebase emulators:exec --only firestore --project demo-sezon-integrasyon "node scripts/sezon-esitle-testi.mjs"`); `worker/` içinde `npx wrangler deploy --dry-run` → hepsi PASS.
- [ ] **Step 7: Commit.** Görev dosyalarını ekle ve `git commit -m "Onaylı menü sunucu akışı eklendi"`.

### Task 4: Antrenman kaydı ve antrenör onayı

**Files:**
- Create: `src/pages/SeasonMenuReview.tsx`
- Modify: `src/lib/worker.ts`, `src/pages/coach/WorkoutBuilder.tsx`, `src/pages/SeasonTraining.tsx`, `src/pages/SeasonCycle.tsx`, `src/pages/SeasonPlan.tsx`, `src/styles.css` (yalnızca gerekirse)
- Test: `src/lib/worker.test.ts`

**Interfaces:**
- Consumes: Task 3 yolları ve `MenuReview`.
- Produces: `prepareSeasonMenu(input):Promise<MenuReview>`, `approveSeasonMenu(input):Promise<MenuReview>`, `todaySeasonMenu(studentId:string):Promise<TodayMenu>`, `prepareAfterSave(lessonId:string,dates:string[],run?:typeof prepareSeasonMenu):Promise<string>`.
- Produces: `<SeasonMenuReview lesson date students refresh />`; `refresh:string` antrenman, yük ve hedef değişiminde değişir.

- [ ] **Step 1: Testi yaz.**

```ts
it('menü hatası kayıt sonucunu bozmaz',async()=>{
  await expect(prepareAfterSave('l1',['2026-12-01'],async()=>{throw Error('kapalı')})).resolves.toBe('Antrenman kaydedildi. Menü hazırlanamadı; sezon sayfasında yeniden deneyin.');
});
it('aynı günü bir kez hazırlar',async()=>{const days:string[]=[];await prepareAfterSave('l1',['2026-12-01','2026-12-01'],async x=>{days.push(x.date);return {} as MenuReview});expect(days).toEqual(['2026-12-01']);});
```

- [ ] **Step 2:** `npx vitest run src/lib/worker.test.ts` → FAIL.
- [ ] **Step 3: İstemci fonksiyonlarını yaz, üç kayıt yolunu bağla.** Elle kayıtta kaydedilen günü hazırla. Sezon planı kaydedilince bugün ve yarını hazırla (sunucu `needed:false` dönebilir). Dersi olmayan antrenmanda istek gönderme. Antrenman kaydı her zaman menü isteğinden önce biter ve menü hatasında geri alınmaz.
- [ ] **Step 4: Onay ekranını yaz.** Antrenör sezon sayfasını açınca bugün ve yarın hazırlanır; seçili gün bunların dışındaysa seçili gün de hazırlanır. Veri değişince yeniden hazırlanır. Ekranda gerekçe, `note`, kaynak, çocuk adı (yerel öğrenci listesinden), öğünler veya plan, yapılan değişiklik ve `blocked` gösterilir. Düğmeler: `Hazır menüleri onayla`, `Yeniden dene` (`retry:true`), üç menü seçeneği. 409 alınırsa yeniden hazırlanır ve hata gösterilir. Geç gelen eski yanıt yeni günün ekranını değiştirmez. Yönetici onay ekranını görmez.
- [ ] **Step 5:** `npx vitest run`, `npx tsc --noEmit -p .`, `npm run build` → PASS.
- [ ] **Step 6: Commit.** Görev dosyalarını ekle ve `git commit -m "Antrenman kaydı menüyü hazırlar, antrenör onaylar"`.

### Task 5: Antrenör ve yönetici takibi

**Files:**
- Create: `src/pages/SeasonStaffAthlete.tsx`, `src/pages/SeasonDocuments.tsx`
- Modify: `src/pages/SeasonAthlete.tsx`, `src/pages/SeasonPlan.tsx`, `src/pages/SeasonDaily.tsx`
- Delete: `src/pages/SeasonMakeup.tsx`
- Test: `src/lib/nutrition.test.ts`

**Interfaces:**
- Consumes: Task 1 alan yetkileri, Task 2 `Nutrition`, mevcut `studentScope`.
- Produces: `expiring(dates:{license?:string;paper?:string},today:string):{kind:'license'|'paper';date:string;left:number}[]` (`src/lib/nutrition.ts`), `<StaffAthlete child date />`, `<SeasonDocuments students />`.

- [ ] **Step 1: Testi yaz.**

```ts
it('bitmiş ve 30 gün içindeki belgeleri listeler',()=>{
  expect(expiring({license:'2026-11-30',paper:'2026-12-31'},'2026-12-01')).toEqual([{kind:'license',date:'2026-11-30',left:-1},{kind:'paper',date:'2026-12-31',left:30}]);
  expect(expiring({license:'2027-01-01'},'2026-12-01')).toEqual([]);
});
```

- [ ] **Step 2:** `npx vitest run src/lib/nutrition.test.ts` → FAIL.
- [ ] **Step 3: `expiring` fonksiyonunu ve ekranları uygula.** `StaffAthlete`; mevcut `AthleteLoad`, beslenme formu, lisans ve evrak tarihlerini içerir. Formda "Kontrol edildi, alerji yok" durumu boş alerji listesinden ayrı bir onay kutusudur. Rıza tarihi olmadan sağlık alanları açılmaz. "Rıza geri alındı" işlemi onay sorar, sonra sağlık alanlarını boşaltır. Eski `settings/meals` bilgisi yalnızca okunur ve "Eski kayıt, veliyle teyit edin" notuyla görünür. KVKK metnini kulübün hazırlaması gerektiği yazılır.
- [ ] **Step 4: Hedef ve takip listesini bağla.** `SeasonPerformance` hedef formunu yalnızca `staff` için gösterir. Kayıt yoksa, veli dahil, eski `goal` değeri görünür. `SeasonDocuments` her öğrencinin `seasonFamily` kaydını ayrı satır bileşeninde okur. Yönetici kulübün bütün öğrencilerini, antrenör yalnızca kendi sporcularını görür. Yönetici ders seçiminden bağımsız olarak bütün listeyi görür. Telafi bileşenini ve bütün kullanımlarını kaldır. `FamilySeason` bu görevden sonra yalnızca veliye gösterilir; Görev 6'da `SeasonParent` ile değişir ve silinir.
- [ ] **Step 5:** `npx vitest run`, `npx tsc --noEmit -p .`, `npm run build` → PASS; `rg "SeasonMakeup|seasonMakeupSlots" src` sonuç vermez.
- [ ] **Step 6: Commit.** Görev dosyalarını ekle ve `git commit -m "Sporcu takibi antrenör ve yöneticiye taşındı"`.

### Task 6: Sade veli ekranı ve motivasyon

**Files:**
- Create: `src/lib/seasonMotivation.ts`, `src/lib/seasonMotivation.test.ts`, `src/pages/SeasonParent.tsx`
- Modify: `src/pages/SeasonPlan.tsx`, `src/pages/SeasonAthlete.tsx`, `src/pages/SeasonRaceGuide.tsx`
- Delete: `src/pages/SeasonDaily.tsx` (`AthleteLoad` önce `SeasonStaffAthlete.tsx` dosyasına taşınır)

**Interfaces:**
- Consumes: `todaySeasonMenu(studentId)`, mevcut hedef, devam ve derece verileri.
- Produces: `motivation(input:{name:string;phase:Phase|null;date:string;streak:number;pb:boolean}):string`, `raceSummary(phase:Phase|null,daysLeft:number|null):string`, `<SeasonParent child lesson date phase target events students />`.

- [ ] **Step 1: Testi yaz.**

```ts
it('mesaj güne göre değişir, baskı dili içermez',()=>{
  const bad=/kilo|zayıfla|yenmelisin|mecbursun|başarısız|hayal kırıklığı|diğer sporcu|rakibinden|depresyon/i;
  for(const phase of [null,'base','specific','taper','race','recovery','past'] as const){
    const text=['2026-12-01','2026-12-02','2026-12-03'].map(date=>motivation({name:'Ada',phase,date,streak:0,pb:false}));
    expect(new Set(text).size).toBe(3);for(const t of text){expect(t).toContain('Ada');expect(t).not.toMatch(bad);}
  }
  for(const phase of ['base','race'] as const)for(const extra of [{streak:3,pb:false},{streak:0,pb:true}])expect(motivation({name:'Ada',phase,date:'2026-12-01',...extra})).not.toMatch(bad);
});
it('gelişim ve devam mesajını kullanır',()=>{
  expect(motivation({name:'Ada',phase:'base',date:'2026-12-01',streak:0,pb:true})).toContain('yeni kişisel rekor');
  expect(motivation({name:'Ada',phase:'base',date:'2026-12-01',streak:3,pb:false})).toContain('3 derse');
});
it('yarış hazırlığını tek cümleyle anlatır',()=>{
  expect(raceSummary('taper',11)).toBe('Yarışa 11 gün var. Antrenman azalıyor, dinlenme artıyor.');
  expect(raceSummary(null,null)).toBe('Henüz yarış hedefi yok.');
});
```

- [ ] **Step 2:** `npx vitest run src/lib/seasonMotivation.test.ts` → FAIL.
- [ ] **Step 3: Metinleri uygula.** Her dönem için üç genel mesaj yaz. Yeni rekor, sonra en az üç derslik seri, genel mesajdan önceliklidir. Mesaj çaba, rutin veya kontrol edilebilen bir harekete odaklanır. Yarış başlamışsa veya bitmişse özet "gün var" demez.
- [ ] **Step 4: Veli görünümünü uygula.** Veride gün ve saat bugüne (Europe/Istanbul) sabittir. Yarış özeti, yalnızca bağlı programdaki branşlar için ısınma, motivasyon ve kaygı notu, salt okunur hedef ve aylık gelişim, onaylı menü, çanta ve okul saatleri görünür. Çocuk seçimi yalnızca birden çok çocuk varsa çıkar; veli ders seçmez. Aidat bilgisi `Sporcularım` sayfasında kalır.
- [ ] **Step 5: Menü yenilemeyi uygula.** Çocuk veya Türkiye tarihi değiştiğinde, sayfa açıldığında ve uygulama yeniden görünür olduğunda önce eski menüyü temizle, sonra iste. Yalnızca son isteğin yanıtını ve bugünün tarihini kabul et. Onay yoksa "Bugün için onaylı menü yok.", bağlantı yoksa "Menü yüklenemedi." yaz. Menünün altına "Etiketleri kontrol edin. Alerji planınız varsa ona uyun." ekle.
- [ ] **Step 6:** `npx vitest run`, `npx tsc --noEmit -p .`, `npm run build` → PASS.
- [ ] **Step 7: Commit.** Görev dosyalarını ekle ve `git commit -m "Veli sezon sayfası sadeleşti"`.

### Task 7: Demo aracı, uçtan uca kontrol ve notlar

**Files:**
- Modify: `scripts/demo-ozellikler.mjs`, `docs/HARITA.md`, `docs/DURUM.md`
- Test: yerel Auth ve Firestore emülatörü, tarayıcı

**Interfaces:**
- Consumes: Task 1–6.
- Produces: yalnızca eksik kayıtları ekleyen, yeni yetkilerle çalışan demo aracı.

- [ ] **Step 1: Yeni kurallarda eski aracın reddini gör.** Demo kulübü emülatörde kur, eski aracı çalıştır. Beklenen: velinin lisans, hedef veya yük kaydı reddedilir.
- [ ] **Step 2: Aracı değiştir.** Telafi bölümünü kaldır. Hedef ve yükü antrenör, `athleteNutrition` ile lisans ve evrakı yönetici yazar. Veli yalnızca çanta, okul giriş ve çıkış saatlerini yazar. Aynı `seasonFamily` belgesinde iki rolün alanları vardır; yönetici tarihleri yalnızca belge bu çalıştırmada açıldıysa ekler. Beslenme kayıtları kurgusaldır: bir çocukta süt, bir çocukta gluten alerjisi, bir çocukta bitkisel menü, birinde kontrol edilmemiş kayıt bulunur. Menü veya onay eklenmez.
- [ ] **Step 3: Aracı emülatörde iki kez çalıştır.** Beklenen: ilk çalıştırma çıkış kodu 0; ikinci çalıştırmada `Eklenen kayıtlar: 0` ve tüm veritabanının özeti değişmez. Yanlış kulüpteki hesapla hiçbir kayıt yazılmaz.
- [ ] **Step 4: 375 piksel genişlikte dene.** Veli, antrenör, yönetici ve sekreter hesapları; açık ve koyu tema. Worker gerekiyorsa yalnızca yerel taklit yanıt kullanılır ve bunun gerçek yapay zekâ olmadığı raporlanır. Beklenen: yatay taşma ve beklenmeyen konsol hatası yok; gece yarısı ve çocuk değişiminde eski menü kalmıyor; menü hatasında antrenman kayıtlı kalıyor; veli onaysız menüyü ve yasak girişleri görmüyor.
- [ ] **Step 5: Bütün kontrolleri taze çalıştır.** `npx tsc --noEmit -p .`, `npx vitest run`, `npm run test:worker`, `npm run test:rules`, sezon eşitleme testi, `npm run build`, Worker `--dry-run`. Hepsi çıkış kodu 0 olmalıdır.
- [ ] **Step 6: Notları güncelle ve commit at.** `HARITA.md` yeni dosyaları, `DURUM.md` test sonuçlarını, denenmeyenleri ve yayının ayrı onay istediğini yazar. `git commit -m "Demo aracı ve sezon notları yeni düzene geçti"`.

## Yayın sınırı

Bu plan yayınla bitmez. Kullanıcı ayrıca onaylarsa önce etkin telafi randevularının kontrol edildiği ve velilere haber verildiği doğrulanır. Kurallar, Worker ve web arka arkaya yayınlanır; ardından kod gönderilir, APK ve exe üretilir. Gerçek yapay zekâ ve işlem sınırı canlıda denenir. Eski APK ve exe'nin güncellemeye kadar onaysız menü gösterdiği velilere bildirilir. Güncel demo aracı ancak bundan sonra çalıştırılır; şifreyi kullanıcı girer.
