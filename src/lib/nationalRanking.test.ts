import { it, expect } from 'vitest';
import { nationalRanks, type RaceMark } from './nationalRanking';
import { archiveMarks, liveRankMarks } from './rankingSources';

const base: RaceMark={ name:'Ada Kurgu',club:'Kurgu SK',date:'2026-11-20',year:2014,gender:'K',pool:'25m',distance:50,legs:1,stroke:'serbest',ms:30000 };
it('en iyi dereceyi tek sayar, eşit dereceleri aynı sıraya koyar ve havuzları ayırır',()=>{
  const marks=[base,{...base,ms:31000},{...base,name:'Bir Sporcu'},{...base,name:'Son Sporcu',ms:32000},{...base,pool:'50m' as const}];
  const {boards,personal}=nationalRanks(marks,[{id:'s',clubId:'c',firstName:'Son',lastName:'Sporcu',birthYear:2014,gender:'K'}],{c:'Kurgu SK'});
  expect(boards.map(b=>b.rows.map(r=>r.rank))).toEqual([[1,1,3],[1]]);
  expect(personal.get('s')?.[0].rank).toBe(3);
});
it('doğum yıllarını ve sezonları ayırır, doğum yılı okunamayan dereceyi almaz',()=>{
  const {boards}=nationalRanks([base,{...base,name:'Küçük Sporcu',year:2015,ms:29000},{...base,date:'2025-11-20'},{...base,year:0},{...base,year:NaN}],[],{});
  expect(boards.map(b=>[b.group.year,b.group.ageGroup,b.rows.length])).toEqual([[2026,'2014 doğumlular',1],[2026,'2015 doğumlular',1],[2025,'2014 doğumlular',1]]);
});
it('ilk 100 sırayı ad ve kulüp olmadan saklar, 100. sıradaki eşitliği bölmez',()=>{
  const marks=Array.from({length:103},(_,i)=>({...base,name:'Sporcu N'+i,ms:30000+Math.min(i,i===100?99:i)*10}));
  const {boards,personal}=nationalRanks(marks,[{id:'s',clubId:'c',firstName:'Sporcu',lastName:'N102',birthYear:2014,gender:'K'}],{c:'Kurgu SK'});
  expect(boards[0].rows).toHaveLength(101);
  expect(boards[0].rows.slice(-2).map(r=>r.rank)).toEqual([100,100]);
  expect(Object.keys(boards[0].rows[0])).toEqual(['rank','ms']);
  expect(personal.get('s')?.[0]).toMatchObject({rank:103,ms:31020});
});
it('tekil olmayan kayıtlı sporcuya rozet vermez',()=>{
  const a={id:'s',clubId:'c',firstName:'Ada',lastName:'Kurgu',birthYear:2014,gender:'K' as const};
  expect(nationalRanks([{...base,name:'A** K***u'}],[a,{...a,id:'t'}],{c:'Kurgu SK'}).personal.size).toBe(0);
});
it('iki tam ada uyan maskeli sonucu üçüncü sporcu saymaz ve kimseye atamaz',()=>{
  const a={id:'s',clubId:'c',firstName:'Ada',lastName:'Kurgu',birthYear:2014,gender:'K' as const};
  const {boards,personal}=nationalRanks([base,{...base,name:'Ala Kurgu',ms:28000},{...base,name:'A** K***u',ms:25000}],[a],{c:'Kurgu SK'});
  expect(boards[0].rows).toHaveLength(2);
  expect(personal.get('s')?.[0].rank).toBe(2);
});
it('canlı bayrakta takım derecesini alır, bireysel ara süreyi almaz',()=>{
  const p=[[{x:220,y:800,text:'26.11.2026'},{x:42,y:679,text:'1'},{x:119,y:683,text:'Kurgu SK'},{x:454,y:679,text:'2:14.48'},{x:454,y:655,text:'33.22'}]];
  expect(liveRankMarks(p,{gender:'Karma',name:'4 x 50m Karışık',no:'1',age:'Açık',round:'Final',startUrl:'',resultUrl:''},'50m')).toEqual([expect.objectContaining({name:'Kurgu SK',ms:134480,legs:4,gender:'Karma'})]);
});
it('derece sütunu solda olan bayrakta kısaltmasız takım adını okur',()=>{
  const p=[[{x:299,y:786,text:'24.11.2026'},{x:415,y:716,text:'Derece'},{x:119,y:700,text:'(Tk) Kurgu SK'},{x:47,y:696,text:'1'},{x:89,y:696,text:'4'},{x:413,y:696,text:'4:34.89'},{x:119,y:691,text:'A** K***u (1:08.35)'}]];
  expect(liveRankMarks(p,{gender:'Kadınlar',name:'4 x 100m Karışık',no:'1',age:'Açık',round:'Final',startUrl:'',resultUrl:''},'50m')).toEqual([expect.objectContaining({name:'Kurgu SK',club:'Kurgu SK',ms:274890,legs:4,gender:'K'})]);
});
it('kulüpsüz tek sporcuyu ferdi sayar, kulübü hiç basılmayan dosyayı almaz',()=>{
  const event={gender:'Kadınlar',name:'50m Serbest',no:'1',age:'Açık',round:'Final',startUrl:'',resultUrl:''};
  const row=(y:number,rank:string,name:string,club:string)=>[{x:119,y:y+2,text:name},{x:452,y:y+2,text:'30.0'+rank},{x:42,y,text:rank},{x:381,y,text:'2014'},...(club?[{x:119,y:y-8,text:club}]:[])];
  const head=[{x:220,y:740,text:'Kadınlar 50m Serbest'},{x:299,y:786,text:'24.11.2026'},{x:35,y:716,text:'Sıra'},{x:381,y:716,text:'D.Yılı'}];
  const read=(clubs:string[])=>liveRankMarks([[...head,...clubs.flatMap((c,i)=>row(698-i*24,String(i+1),'A** K***u',c))]],event,'50m').map(m=>m.club);
  expect(read(['Kurgu SK','Deneme SK',''])).toEqual(['Kurgu SK','Deneme SK','Ferdi']);
  expect(read(['','','(Hatalı çıkış)'])).toEqual([]);
});
it('toplu dosyada ada yapışan sıra numarasını atar',()=>{
  const p=[[{x:40,y:750,text:'Yarış 1, Kadınlar, 100m Serbest'},{x:40,y:730,text:'27.06.2026'},{x:175,y:700,text:'YB'},{x:319,y:700,text:'Zaman'},{x:56,y:680,text:'1. Ada KURGU'},{x:175,y:680,text:'12'},{x:201,y:680,text:'Kurgu SK'},{x:313,y:680,text:'1:10.07'}]];
  expect(archiveMarks(p)).toEqual([expect.objectContaining({name:'Ada KURGU',year:2012,ms:70070})]);
});
it('toplu dosyada süresi basılmış diskalifiye sporcuyu ve takımı almaz',()=>{
  const row=(y:number,name:string,time:string,extra:{x:number;y:number;text:string}[]=[])=>[{x:76,y,text:name},{x:249,y,text:'14'},{x:275,y,text:'Kurgu SK'},{x:452,y,text:time},...extra];
  const head=[{x:40,y:750,text:'Yarış 1, Kadınlar, 100m Serbest'},{x:40,y:730,text:'03.07.2026'},{x:249,y:700,text:'YB'},{x:459,y:700,text:'Zaman'}];
  const penalty=(y:number)=>({x:76,y,text:'SW 4.4 - Başlama işareti verilmeden (çıkış) yapılması'});
  const p=[[...head,...row(680,'Ada KURGU','1:10.07'),...row(660,'Ece KURGU','1:11.00'),penalty(650),...row(640,'Su KURGU','1:12.00',[{x:44,y:640,text:'disk.'}]),...row(620,'Ela KURGU','1:13.00',[{x:522,y:620,text:'SW8.3'}]),...row(600,'Naz KURGU','1:14.00')]];
  expect(archiveMarks(p).map(m=>m.name)).toEqual(['Ada KURGU','Naz KURGU']);
  const team=(y:number,name:string,time?:string)=>[{x:76,y,text:name},{x:275,y,text:name},...(time?[{x:452,y,text:time}]:[])];
  const relay=[[{x:40,y:750,text:'Yarış 2, Kadınlar 4 x 50m Serbest'},{x:40,y:730,text:'03.07.2026'},...team(700,'Kurgu SK','2:11.15'),...team(680,'Deneme SK'),penalty(670),...team(650,'Örnek SK','2:20.00'),penalty(640),...team(620,'Son SK','2:30.00')]];
  expect(archiveMarks(relay).map(m=>m.name)).toEqual(['Kurgu SK','Son SK']);
});
it('toplu dosyada bayrak takımını okur',()=>{
  const p=[[{x:40,y:750,text:'Yarış 2, Erkekler 4 x 50m Serbest'},{x:40,y:730,text:'5.07.2026'},{x:40,y:690,text:'1.'},{x:75,y:690,text:'Kurgu 1'},{x:270,y:690,text:'Kurgu'},{x:450,y:690,text:'2:11.15'}]];
  for (const pages of [p,[p[0].filter(c=>c.text!=='1.')]]) {
    expect(archiveMarks(pages)).toEqual([expect.objectContaining({name:'Kurgu 1',ms:131150,legs:4,stroke:'serbest'})]);
  }
});
