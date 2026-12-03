import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {createScene} from './design-v2.mjs';
import {compose} from '../../scripts/tanitim/muzik.mjs';
const root=resolve('kulvar360-reels'),FPS=30,DURATION=44;
const file=p=>resolve(root,p), data=JSON.parse(readFileSync(file('data/products.json'),'utf8'));
const money=k=>`${Math.floor(k/100).toLocaleString('tr-TR')},${String(k%100).padStart(2,'0')}`;
const products=data.map(p=>({...p,photo:'data:image/jpeg;base64,'+readFileSync(file(p.localImage)).toString('base64')}));
const total=products.reduce((s,p)=>s+p.priceKurus,0);
assert.equal(products.length,5);assert(products.every(p=>p.pageFound&&Number.isSafeInteger(p.priceKurus)));
const displayPrices=products.map(p=>money(p.priceKurus));
assert.equal(displayPrices.reduce((s,v)=>s+Number(v.replaceAll('.','').replace(',','')),0),total);
const logo='data:image/svg+xml;base64,'+readFileSync(file('assets/logo/kulvar360.svg')).toString('base64');
const fonts=[400,500,600].flatMap(w=>['latin','latin-ext'].map(sub=>`@font-face{font-family:Plex;font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(file(`assets/fonts/plex-sans-${sub}-${w}.woff2`)).toString('base64')});unicode-range:${sub==='latin'?'U+0000-00FF,U+2000-206F,U+20AC':'U+0100-024F,U+1E00-1EFF'};}`)).join('');
const timing=[{id:'opening',start:.2,tempo:1},{id:'solution',start:29.15,tempo:1.05},{id:'signup',start:35,tempo:1.18},{id:'closing',start:39.05,tempo:1.27}];
const tracks=timing.map(track=>{
 const path=file(`assets/audio/${track.id}.wav`);
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',file(`assets/audio/${track.id}.mp3`),'-af',`atempo=${track.tempo}`,'-ar','48000','-ac','1',path]);
 const raw=execFileSync('ffmpeg',['-v','error','-i',path,'-f','f32le','-ar','8000','-ac','1','-'],{maxBuffer:20e6});
 const samples=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4),envelope=[];
 for(let i=0;i<samples.length;i+=8000/FPS){let sum=0,n=0;for(let j=Math.floor(i);j<Math.min(samples.length,i+8000/FPS);j++){sum+=samples[j]**2;n++;}envelope.push(Math.min(1,Math.sqrt(sum/n)*7));}
 const duration=samples.length/8000;return {...track,path,envelope,duration};
});
for(let i=0;i<tracks.length;i++)assert(tracks[i].start+tracks[i].duration<=(tracks[i+1]?.start??DURATION),`Ses taşması: ${tracks[i].id}`);
const groups={opening:[[0,3,'Yüzme de ne ya?'],[4,7,'Alt tarafı bir mayo,'],[8,12,'bir bone, bir de gözlük.'],[13,15,'Ucuz spor işte.']],solution:[[0,3,'Yüzme ekipmanı alışverişinden önce,'],[4,9,'bir de Kulvar360’a'],[10,11,'göz at.']],signup:[[0,1,'Üye ol.'],[2,4,'Market bölümünü keşfet.']],closing:[[0,3,'Kulvar360.'],[4,7,'Yüzme hayatının her kulvarında.']]};
const subtitles=tracks.flatMap(tr=>{const words=JSON.parse(readFileSync(file(`data/${tr.id}-words.json`),'utf8'));return groups[tr.id].map(([a,b,text])=>({start:tr.start+words[a].start/tr.tempo,end:tr.start+(words[b].start+words[b].duration)/tr.tempo+.07,text}));});
writeFileSync(file('data/timeline.json'),JSON.stringify({fps:FPS,duration:DURATION,totalKurus:total,displayPrices,subtitles,tracks:tracks.map(({envelope,path,...t})=>t),productWindows:products.map((p,i)=>({id:p.id,start:9+i*3,end:12+i*3,displayPrice:money(p.priceKurus)}))},null,2));
const stamp=t=>{const ms=Math.round(t*1000);return `${String(Math.floor(ms/3600000)).padStart(2,'0')}:${String(Math.floor(ms/60000)%60).padStart(2,'0')}:${String(Math.floor(ms/1000)%60).padStart(2,'0')},${String(ms%1000).padStart(3,'0')}`;};
writeFileSync(file('output/Final_Reels_Kulvar360.srt'),subtitles.map((s,i)=>`${i+1}\n${stamp(s.start)} --> ${stamp(s.end)}\n${s.text}\n`).join('\n'));
const style=`${fonts}*{box-sizing:border-box}body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#0f1d29;color:#eef5f8;font-family:Plex,Arial,sans-serif;-webkit-font-smoothing:antialiased}#frame{position:absolute;inset:0}.safe{position:absolute;left:80px;width:850px}.eyebrow{font-size:25px;letter-spacing:4px;font-weight:500;text-transform:uppercase}.headline{font-size:89px;line-height:1.05;font-weight:600;letter-spacing:-3px}.subtitle{position:absolute;top:1380px;left:85px;width:845px;text-align:center;font-weight:600;font-size:40px;line-height:1.2}.subtitle span{background:#0f1d29eb;border-radius:9px;padding:9px 16px;display:inline-block}.safe-label{font-size:23px;color:#adbec8;line-height:1.3}.plate{position:absolute;left:80px;top:390px;width:850px;height:720px;background:#f7f7f2;border-radius:32px;overflow:hidden;box-shadow:0 25px 80px #0003}.plate img{position:absolute;inset:34px;width:782px;height:652px;object-fit:contain;mix-blend-mode:multiply}.price{font-size:104px;letter-spacing:-5px;font-weight:600;line-height:1}.price small{font-size:36px;letter-spacing:0}.product-name{font-size:34px;line-height:1.1;font-weight:500}.footnote{font-size:21px;line-height:1.45;color:#adc2cb}.brandline{display:flex;align-items:center;gap:20px;font-size:43px;font-weight:600}.brandline img{width:84px;height:84px}.rule{height:3px;background:#2fd0e3}.cta{background:#2fd0e3;color:#0f1d29;border-radius:50px;padding:25px 40px;display:inline-block;font-size:38px;font-weight:600}.mini-product{background:#f4f5ef;border-radius:18px;width:154px;height:180px;padding:12px;object-fit:contain}.center{text-align:center}`;
const html=`<!doctype html><html lang="tr"><meta charset="utf-8"><style>${style}</style><body><div id="frame"></div></body></html>`;
writeFileSync(file('renders/base.html'),html);
const ease=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3);
const speech=t=>{const tr=tracks[0],i=Math.floor((t-tr.start)*FPS);return tr.envelope[i]??0;};
const subtitle=t=>{const s=subtitles.find(s=>s.start<=t&&t<s.end);return s?`<div class="subtitle" data-safe><span>${s.text}</span></div>`:'';};
const portrait='data:image/png;base64,'+readFileSync(file('assets/scenes/portraits.png')).toString('base64');
const scene=createScene({products,total,money,logo,portrait,subtitle});
const browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});await page.setContent(html);await page.evaluate(()=>document.fonts.ready);
const checks=[];
async function render(t,check=false){await page.locator('#frame').evaluate((el,s)=>el.innerHTML=s,scene(t));await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));if(check){const result=await page.evaluate(()=>({text:document.body.innerText,images:[...document.images].map(i=>({width:i.naturalWidth,height:i.naturalHeight,loaded:i.complete})),bounds:[...document.querySelectorAll('[data-safe]')].map(e=>({text:e.textContent?.trim(),x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,right:e.getBoundingClientRect().right,bottom:e.getBoundingClientRect().bottom,scroll:e.scrollWidth>e.clientWidth+2})),prices:[...document.querySelectorAll('[data-price]')].map(e=>Number(e.dataset.price)),total:document.querySelector('[data-total]')?.getAttribute('data-total')}));assert(!result.text.includes('\ufffd'),'Bozuk Türkçe karakter');assert(result.images.every(i=>i.loaded&&i.width>0&&i.height>0),'Yüklenmeyen görsel');for(const b of result.bounds)assert(b.x>=65&&b.right<=955&&b.y>=210&&b.bottom<=1535&&!b.scroll,`Güvenli alan taşması ${t}: ${JSON.stringify(b)}`);checks.push({time:t,...result});}}
const previews=[.8,5.9,8.1,10.3,13.3,16.3,19.3,22.3,25.5,28.1,31,36.5,41.5];
for(const t of previews){await render(t,true);await page.screenshot({path:file(`qa/frames/${String(t).replace('.','-')}.png`)});}
writeFileSync(file('qa/layout.json'),JSON.stringify(checks,null,2));
if(process.argv.includes('--preview')){await browser.close();console.log('Önizlemeler ve yerleşim kontrolleri tamamlandı.');process.exit(0);}
const silent=file('renders/picture-master.mp4');const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',silent],{stdio:['pipe','inherit','inherit']});const done=new Promise((ok,no)=>ff.on('close',c=>c===0?ok():no(Error(`ffmpeg ${c}`))));
for(let f=0;f<FPS*DURATION;f++){await render(f/FPS);if(!ff.stdin.write(await page.screenshot({type:'jpeg',quality:97})))await new Promise(r=>ff.stdin.once('drain',r));if(f%(FPS*5)===0)console.log(`Render ${f/FPS}/${DURATION} sn`);}ff.stdin.end();await done;await browser.close();
compose(file('assets/audio/music.wav'),{bpm:112,energies:Array(24).fill(1),seed:72,transpose:0,tail:2});
const filters=["[1:a]atrim=0:44,volume='if(between(t,7.45,9)+between(t,24.65,29),0,if(between(t,9,24),0.18,0.045))':eval=frame,afade=t=in:st=0:d=0.4,afade=t=out:st=42:d=2[m]",...tracks.map((tr,i)=>`[${i+2}:a]adelay=${Math.round(tr.start*1000)}:all=1[v${i}]`),...[9,12,15,18,21].map((t,i)=>`aevalsrc=0.16*sin(2*PI*${1900+i*150}*t)*exp(-15*t):s=48000:d=0.35,adelay=${t*1000}:all=1[s${i}]`),"aevalsrc=0.5*sin(2*PI*(90*t-22*t*t))*exp(-8*t):s=48000:d=0.65,adelay=24000:all=1[hit]",'[m][v0][v1][v2][v3][s0][s1][s2][s3][s4][hit]amix=inputs=11:normalize=0,apad,atrim=0:44,loudnorm=I=-14:TP=-1.5:LRA=9[a]'].join(';');
const hq=file('output/Final_Reels_Kulvar360_HQ.mp4');
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',silent,'-i',file('assets/audio/music.wav'),...tracks.flatMap(t=>['-i',t.path]),'-filter_complex',filters,'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','256k','-ar','48000','-t','44','-movflags','+faststart',hq],{stdio:'inherit'});
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',hq,'-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',file('output/Final_Reels_Kulvar360.mp4')],{stdio:'inherit'});
console.log('Render tamamlandı. Final kabulü için QA gerekli.');
