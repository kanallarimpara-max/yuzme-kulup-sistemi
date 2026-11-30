import type { Phase } from './season';
import {instant} from './seasonCycle';

export function mealTime(date:string,time:string,offsetMinutes:number) {
  // Türkiye saati yıl boyunca UTC+3. Gün değiştiğinde saatle birlikte tarihi de döndür.
  const local=new Date(instant(date,time)+offsetMinutes*60000+3*3600000).toISOString();
  return local.slice(0,10)+' '+local.slice(11,16);
}
export const menuChoices=[
  ['Pirinç','Patates','Makarna'],['Bulgur','Yulaf','Tam tahıllı ekmek'],['Yumurta','Tavuk','Balık'],['Mercimek','Nohut','Fasulye'],['Muz','Armut','Elma']
] as const;
export function dailyMeals(date:string,time:string,minutes:number,effort:number,phase:Phase|null,race:boolean,plant:boolean,lowFibre:boolean,second:string,choice=0){
  const protein=plant?'Alışılmış bitkisel yoğurt alternatifi':'Yoğurt';
  const i=Number.isInteger(choice)&&choice>=0&&choice<3?choice:0;
  const grain=menuChoices[lowFibre||race?0:1][i];
  const mainProtein=menuChoices[plant?3:2][i];
  const fruit=menuChoices[4][i];
  const snack=[fruit,protein];
  const feed=(when:string,label:string,foods:string[])=>({when,label,foods});
  const plan=[feed(mealTime(date,time,-180),race?'Yarış öncesi alışılmış ana öğün':'Seans öncesi ana öğün',[grain,mainProtein,'Su'])];
  if(minutes>=60||effort>=7||race)plan.push(feed(mealTime(date,time,-60),'İhtiyaca göre hafif ara öğün',[fruit,'Su']));
  plan.push(feed(mealTime(date,time,0),'Seans boyunca suya erişim',['Su']));
  plan.push(feed(mealTime(date,time,minutes+30),'Seans sonrası ilk ara öğün',snack));
  if(second && second>time){
    const gap=(instant(date,second)-instant(date,time))/60000-minutes;
    if(gap>0)plan.push(feed(mealTime(date,time,minutes+Math.min(30,Math.floor(gap/2))),'İki seans arası · '+second+' seansına hazırlık',gap>=180?[grain,mainProtein,'Su']:[fruit,'Su']));
  }
  plan.push(feed(mealTime(date,time,minutes+120),phase==='recovery'?'Toparlanma öğünü':'Sonraki ana öğün',[grain,mainProtein,'Mevsim sebzesi','Su']));
  return plan.sort((a,b)=>a.when.localeCompare(b.when));
}
