import type { Phase } from './season';
import {instant} from './seasonCycle.ts';

export function mealTime(date:string,time:string,offsetMinutes:number) {
  // Türkiye saati yıl boyunca UTC+3. Gün değiştiğinde saatle birlikte tarihi de döndür.
  const local=new Date(instant(date,time)+offsetMinutes*60000+3*3600000).toISOString();
  return local.slice(0,10)+' '+local.slice(11,16);
}
/** Ekranda gösterilen ve yapay zekâya sunulan menü aynı listeden gelir. Yarıştan önce ve yarış günü düşük lifli seçenekler kullanılır. */
export function menuOptions(plant:boolean,easy:boolean){
  const grains=easy?['Pirinç','Patates','Makarna']:['Bulgur','Tam buğday makarnası','Tam tahıllı ekmek'];
  const proteins=plant?(easy?['Tofu','Tofu','Tofu']:['Mercimek','Nohut','Fasulye']):['Yumurta','Tavuk','Balık'];
  const fruits=easy?['Muz','Elma püresi','Muz']:['Muz','Armut','Elma'];
  return grains.map((grain,i)=>({grain,protein:proteins[i],fruit:fruits[i]}));
}
const extras=(plant:boolean,easy:boolean)=>({yogurt:plant?'Alışılmış bitkisel yoğurt alternatifi':'Yoğurt',bread:easy?'Beyaz ekmek':'Tam tahıllı ekmek',vegetable:easy?'Soyulup pişirilmiş havuç':'Renkli mevsim sebzeleri',salty:easy?'Tuzlu kraker':plant?'Domates çorbası':'Ayran'});
/** Ders, kayıtlı yük ve yarış olmayan gün: seans saati yazılmaz, olağan öğünler önerilir. */
export function restMeals(phase:Phase|null,plant:boolean,easy:boolean,choice=0){
  const options=menuOptions(plant,easy);
  const {grain,protein,fruit}=options[choice]??options[0];
  const dinner=options[(options.indexOf(options[choice]??options[0])+1)%3];
  const {yogurt,bread,vegetable}=extras(plant,easy);
  const feed=(label:string,foods:string[])=>({when:'',label,foods:[...new Set(foods)]});
  return [feed('Kahvaltı',[bread,yogurt,fruit,'Su']),feed('Öğle',[grain,protein,vegetable,'Su']),feed('Ara öğün',[fruit,yogurt,...(easy?[bread]:[]),'Su']),
    feed('Akşam',[dinner.grain,dinner.protein,vegetable,...(phase==='recovery'?[dinner.fruit]:[]),'Su'])];
}
export function dailyMeals(date:string,time:string,minutes:number,effort:number,phase:Phase|null,race:boolean,plant:boolean,lowFibre:boolean,second:string,choice=0){
  const easy=lowFibre||race;
  const {grain,protein:mainProtein,fruit}=menuOptions(plant,easy)[choice]??menuOptions(plant,easy)[0];
  const {yogurt,bread,vegetable,salty}=extras(plant,easy);
  const hard=minutes>=60||effort>=7||race;
  // Uzun veya zor seansta tuz, takviye yerine besinden gelir. Yarıştan önceki günlerde her öğünde karbonhidrat kaynağı bulunur.
  const snack=[fruit,yogurt,...(hard||easy?[bread]:[]),...(hard?[salty]:[]),'Su'];
  const feed=(when:string,label:string,foods:string[])=>({when,label,foods});
  const plan=[feed(mealTime(date,time,-180),race?'Yarış öncesi alışılmış ana öğün':'Seans öncesi ana öğün',[grain,mainProtein,'Su'])];
  if(hard)plan.push(feed(mealTime(date,time,-60),'İhtiyaca göre hafif ara öğün',[fruit,'Su']));
  plan.push(feed(mealTime(date,time,0),race?'Yarış günü boyunca suya erişim':'Seans boyunca suya erişim',['Su']));
  plan.push(feed(race?'':mealTime(date,time,minutes+30),race?'Son yarıştan sonra ilk 30–60 dakika · ara öğün':'Seans sonrası ilk ara öğün',snack));
  if(second && second>time){
    const gap=(instant(date,second)-instant(date,time))/60000-minutes;
    if(gap>0)plan.push(feed(mealTime(date,time,minutes+Math.min(30,Math.floor(gap/2))),'İki seans arası · '+second+' seansına hazırlık',gap>=180?[grain,mainProtein,'Su']:[fruit,...(easy?[bread]:[]),'Su']));
  }
  plan.push(feed(race?'':mealTime(date,time,minutes+120),phase==='recovery'?'Toparlanma öğünü':'Sonraki ana öğün',[grain,mainProtein,vegetable,...(phase==='recovery'?[fruit]:[]),'Su']));
  const ordered=plan.sort((a,b)=>(a.when||'z').localeCompare(b.when||'z'));
  if(race) ordered.splice(ordered.findIndex(m=>!m.when),0,feed('', 'Yarış aralarında · uygun molada, ihtiyaca göre alışılmış hafif atıştırmalık', [fruit,bread,'Su']));
  return ordered;
}
