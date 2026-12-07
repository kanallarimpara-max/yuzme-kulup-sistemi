# Menü grupları uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Yan menü ve telefon menüsü gruplu, aşağı açılır listeye dönsün.

**Architecture:** Gruplama `src/lib/navGroups.ts` içindeki saf fonksiyonla yapılır. `App.tsx` içindeki `Shell` bu fonksiyonun çıktısını çizer.

**Tech Stack:** React, TypeScript, Vitest, CSS (`src/styles.css`).

**Spec:** `docs/superpowers/specs/2026-12-07-menu-gruplari-design.md`

## Global Constraints

- Arayüz dili Türkçe olmalı.
- Adresler, rol filtreleri, `devLocked` ve `packageLocked` davranışı değişmez.
- Üç platform da aynı koddan güncellenir.

## Review Focus

- Rolde tek maddesi kalan grup düz bağlantı olmalı.
- Grupsuz bir yol (gelecekte eklenecek sayfa) kaybolmamalı, düz bağlantı olarak görünmeli.
- Etkin sayfanın grubu açık gelmeli; açılan grup sayfa değişince doğru gruba geçmeli.
- Klavye ile kullanılabilmeli: grup başlığı `button`, `aria-expanded` taşımalı.
- Telefonda açık menü alt çubuğun üstünde kalmalı.

### Task 1: Gruplama fonksiyonu

**Files:** Create `src/lib/navGroups.ts`, `src/lib/navGroups.test.ts`.

**Produces:**
- `NAV_GROUPS: { id: string; label: string; paths: string[] }[]`
- `buildMenu<T extends { to: string }>(items: T[]): MenuEntry<T>[]`
- `MenuEntry<T> = { kind: 'link'; item: T } | { kind: 'group'; id: string; label: string; items: T[] }`
- `groupOf(entries, pathname): string | null`

Davranış kuralları:
- Grupsuz maddeler, listedeki ilk konumlarında düz bağlantı olur.
- Gruplar `NAV_GROUPS` sırasıyla, ilk maddelerinin konumunda yer alır.
- Grup içindeki sıra `paths` dizisindeki sıradır.
- Tek maddesi kalan grup düz bağlantı olur.

- [ ] Test yaz: antrenör maddelerinden gruplar, tek maddelik grubun bağlantıya dönmesi, grupsuz yolun korunması, `groupOf`.
- [ ] `npx vitest run src/lib/navGroups.test.ts`: modül yok diye FAIL vermeli.
- [ ] Uygula.
- [ ] Testi tekrar çalıştır: PASS vermeli.

### Task 2: Menü arayüzü

**Files:** Modify `src/App.tsx` (Shell nav), `src/styles.css`.

- Masaüstü: grup başlığı düğme olur ve altında maddeler açılır. Aynı anda tek grup açık durur. Açık sayfanın grubu açık gelir.
- Telefon: alt çubukta Panel, Mesajlar ve Menü düğmesi kalır. Menü, gruplu listeyi açar.
- Doğrulama:
  - `npm run build` hatasız bitmeli.
  - `npm test` hepsi geçmeli.
  - Tarayıcıda antrenör ve yönetici menüsü masaüstünde ve telefon boyutunda denenmeli.

### Task 3: Yayın

- `docs/MIMARI.md` rol-menü bölümü güncellenir.
- Yedek alınır (`yedekle`).
- `firebase deploy --only hosting` çalıştırılır.
- Android ve Windows derlemesi tetiklenir.
