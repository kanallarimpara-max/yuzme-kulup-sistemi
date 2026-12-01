import { normalizeName, clubMatchScore, classifyMatch, type Stroke } from './rules.ts';
import { maskedNameMatches } from './tyf.ts';
import { uniquePerWorkspace, type TopluAthlete } from './tyfToplu.ts';

export type RaceMark = { name: string; club: string; year: number; gender: 'K' | 'E' | 'Karma'; legs: number; distance: number; stroke: Stroke; pool: '25m' | '50m'; date: string; ms: number; ageGroup?: string };
export type RankGroup = Pick<RaceMark, 'gender' | 'legs' | 'distance' | 'stroke' | 'pool'> & { year: number; ageGroup: string };
/** Yayımlanan satırda sporcu adı ve kulübü yoktur; yalnız bayrakta takım adı bulunur. */
export type RankLine = { rank: number; ms: number; team?: string };
export type AgeBoard = { ageGroup: string; rows: RankLine[] };
export type PersonalPlace = { group: RankGroup; rank: number; ms?: number };
export const TOP = 100;
const tokens = (s: string) => normalizeName(s).split(' ').sort().join(' ');
const clubKey = (s: string) => normalizeName(s).replace(/\bs k\b|\bspor kulubu\b/g, 'sk');
const personKey = (r: RaceMark) => [r.gender, r.year, clubKey(r.club)].join('|');

export function nationalRanks(marks: RaceMark[], athletes: TopluAthlete[], clubs: Record<string, string>) {
  const known = new Map<string, Set<string>>();
  const buckets = new Map<string, { group: RankGroup; best: Map<string, RaceMark> }>();
  const personal = new Map<string, PersonalPlace[]>();
  for (const r of marks) {
    if (r.legs !== 1 || r.name.includes('*')) continue;
    const k = personKey(r);
    if (!known.has(k)) known.set(k, new Set());
    known.get(k)!.add(r.name);
  }
  for (const r of marks) {
    if (!r.name || !r.club || !Number.isFinite(r.ms) || r.ms <= 0) continue;
    let name = r.name;
    if (r.legs === 1 && name.includes('*')) {
      const matches = [...(known.get(personKey(r)) ?? [])].filter(n => maskedNameMatches(name, n));
      if (matches.length > 1) continue;
      if (matches.length === 1) name = matches[0];
    }
    const season = Number(r.date.slice(0, 4));
    // Doğum yılı okunamayan bireysel derece hiçbir yaş grubuna konmaz.
    if (!(season > 2000) || (r.legs === 1 && !(Number.isInteger(r.year) && r.year > 1900 && r.year < season))) continue;
    const group: RankGroup = { year: season, gender: r.gender, pool: r.pool, legs: r.legs, distance: r.distance, stroke: r.stroke, ageGroup: r.legs === 1 ? r.year+' doğumlular' : r.ageGroup ?? '' };
    const key = JSON.stringify(group);
    if (!buckets.has(key)) buckets.set(key, { group, best: new Map() });
    const best = buckets.get(key)!.best;
    const identity = [personKey(r), name.includes('*') ? name.toLocaleLowerCase('tr') : tokens(name)].join('|');
    if (!best.has(identity) || best.get(identity)!.ms > r.ms) best.set(identity, { ...r, name });
  }
  const boards = [...buckets.values()].map(({group,best}) => {
    const ordered = [...best.values()].sort((a,b) => a.ms-b.ms || a.name.localeCompare(b.name,'tr'));
    let rank = 0;
    const rows = ordered.map((r, i) => {
      if (i === 0 || ordered[i-1].ms !== r.ms) rank = i+1;
      if (r.legs === 1) {
        const matching = athletes.filter(a => a.gender === r.gender && a.birthYear === r.year &&
          classifyMatch(clubMatchScore(r.club, clubs[a.clubId] || a.federationClub || '')) === 'auto' &&
          (r.name.includes('*') ? maskedNameMatches(r.name, a.firstName+' '+a.lastName) : tokens(r.name) === tokens(a.firstName+' '+a.lastName)));
        for (const athlete of uniquePerWorkspace(matching)) {
          const id = athlete.id;
          const places = personal.get(id) ?? [];
          if (!places.some(p => p.group === group)) places.push({ group, rank, ms: r.ms });
          personal.set(id, places);
        }
      }
      const line: RankLine = r.legs === 1 ? {rank, ms:r.ms} : {rank, ms:r.ms, team:r.name};
      return line;
    });
    // 100. sırada eşitlik varsa eşit derecelerin hepsi kalır.
    return {group, rows: rows.filter(r => r.rank <= TOP)};
  });
  return {boards, personal};
}

