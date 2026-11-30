import {jobClient} from './tyf-is.mjs';
const call=await jobClient();
let page='',changed=0,failed=0;
do{
  const batch=await call('/season/job-sync',{page});
  for(const lessonId of batch.ids){
    try{changed+=(await call('/season/job-sync',{lessonId})).changed??0;}
    catch{failed++;}
  }
  page=batch.page;
}while(page);
console.log(changed+' sezon kaydı güncellendi.');
if(failed)throw Error(failed+' dersin eşitlemesi yeniden denenmeli.');
