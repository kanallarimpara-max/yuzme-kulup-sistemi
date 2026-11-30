// Yerel Firestore emülatöründe gerçek REST commit ve yeniden eşitleme denemesi.
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {setDoc,doc,getDocs,collection,updateDoc} from 'firebase/firestore';
import {seasonSync} from '../worker/seasonSync.js';
const id='demo-sezon-integrasyon',host=process.env.FIRESTORE_EMULATOR_HOST;
if(!host||!/^127\.0\.0\.1:\d+$/.test(host))throw Error('Yerel Firestore emülatörü gerekli.');
const test=await initializeTestEnvironment({projectId:id,firestore:{host:'127.0.0.1',port:Number(host.split(':')[1])}});
const from='2035-01-01',end='2035-01-20';
const key=generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'});
const env={FIREBASE_PROJECT_ID:id,FIREBASE_SERVICE_ACCOUNT:JSON.stringify({client_email:'test@example.invalid',private_key:key})};
const original=globalThis.fetch;
try{
  await test.clearFirestore();
  await test.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore(), lesson='ders',coach='koc',club='kulup';
    const put=(name,key,data)=>setDoc(doc(db,name,key),data);
    await put('lessons',lesson,{clubId:club,coachIds:[coach],startTime:'08:00',endTime:'10:00',startDate:from,endDate:end,weekdays:[0,1,2,3,4,5,6]});
    await put('users',coach,{clubId:club,role:'coach'});
    await put('seasonPlans',lesson,{clubId:club,lessonId:lesson,coachId:coach,active:true,from,base:1000,css:90,race:75,pool:25,sprint50:0,sprint25:0,stroke:'Serbest'});
    await put('seasonTargets','hedef',{clubId:club,lessonId:lesson,source:'tyf',eventId:'official',priority:'A',start:'2035-01-16',end:'2035-01-16',finish:'15:00',time:'10:00',title:'Hedef'});
    await put('workouts','elle',{clubId:club,lessonId:lesson,coachId:coach,title:'Elle yazılan',date:from,sets:[]});
    await put('seasonLoads',lesson+'_2035-01-02',{clubId:club,lessonId:lesson,date:'2035-01-02',minutes:89,effort:8});
    globalThis.fetch=async(url,opts={})=>{
      const u=String(url);
      if(u==='https://oauth2.googleapis.com/token')return Response.json({access_token:'test',expires_in:3600});
      const base='https://firestore.googleapis.com/v1/projects/'+id+'/';
      if(u.startsWith(base))return original(u.replace('https://firestore.googleapis.com','http://'+host),{...opts,headers:{...opts.headers,Authorization:'Bearer owner'}});
      if(u.startsWith('http://'+host))return original(url,opts);
      throw Error('Beklenmeyen bağlantı');
    };
    const sync=uid=>seasonSync(new Request('http://local/season/sync',{method:'POST',body:JSON.stringify({lessonId:lesson})}),env,(body,status=200)=>({body,status}),uid);
    assert.equal((await sync('other')).status,403);
    const first=await sync(coach);assert.equal(first.status,200);assert.equal(first.body.count,14); // 15 günlük pencerede bir gün elle girilmiş
    assert.equal((await sync(coach)).body.changed,0);
    const all=async name=>(await getDocs(collection(db,name))).docs.map(d=>d.data());
    assert.equal((await all('workouts')).map(w=>w.date).sort().at(-1),'2035-01-15');
    assert.ok((await all('workouts')).filter(w=>w.seasonPlan).every(w=>w.sets.length>0&&w.revision));
    assert.equal((await all('workouts')).filter(w=>w.date===from).length,1);
    assert.equal((await all('seasonLoads')).find(l=>l.date==='2035-01-02').minutes,89);
    // Pencere ilerleyince yeni günler eklenir, önceki günler ve elle girilen antrenman kalır.
    await updateDoc(doc(db,'seasonPlans',lesson),{from:'2035-01-03'});
    assert.ok((await sync(coach)).body.changed>0);
    assert.equal((await all('workouts')).map(w=>w.date).sort().at(-1),'2035-01-17');
    assert.ok((await all('workouts')).some(w=>w.title==='Elle yazılan'));
    assert.ok((await all('workouts')).some(w=>w.date==='2035-01-02'));
    assert.equal((await sync(coach)).body.changed,0);
    await put('tyfCalendar','current',{payload:JSON.stringify([{id:'official',title:'Yeni tarih',startDate:'2035-01-10',endDate:'2035-01-10'}])});
    assert.ok((await sync(coach)).body.changed>0);
    assert.ok((await all('workouts')).every(w=>w.date<='2035-01-12'));
    assert.ok((await all('workouts')).some(w=>w.title.includes('Yeni tarih')));
    await updateDoc(doc(db,'seasonPlans',lesson),{active:false});assert.equal((await sync(coach)).body.count,0);
  });
  console.log('Sezon eşitlemesi, tekrar çalıştırma, 14 günlük pencere, resmi tarih değişikliği, elle girilen kayıt ve durdurma geçti.');
}finally{globalThis.fetch=original;await test.cleanup();}
