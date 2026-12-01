import type { IndividualPlan } from './types';
export const planNames:Record<IndividualPlan,string>={athlete:'Bireysel sporcu',trainer:'Bireysel antrenör'};
const locked:Record<IndividualPlan,string[]>={
  athlete:['/mesajlar','/duyurular'],
  trainer:['/yoklama','/sezon-plani','/ders-analizi','/musaitlik','/duyurular']
};
export function packageLocked(plan:IndividualPlan|undefined,path:string){return !!plan&&locked[plan].includes(path);}
export const workspaceId=(uid:string)=>'solo-'+uid;
