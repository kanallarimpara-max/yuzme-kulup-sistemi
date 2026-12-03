import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve('kulvar360-reels');
for(const d of ['assets/products','assets/logo','assets/app','assets/audio','assets/fonts','data','output','renders','qa/frames'])mkdirSync(resolve(root,d),{recursive:true});
const specs=[
 ['yaris','Yarış mayosu','Powerskin Primo LE','powerskin-primo-le-jammer-midnight-blue-erkek-yaris-mayosu'],
 ['gozluk','Yarış gözlüğü','Cobra Edge Swipe Mirror','cobra-edge-swipe-mirror-yuzucu-gozlugu'],
 ['bone','Bone','HD Cap Animalier','hd-cap-animalier-bone-005572274'],
 ['canta','Yüzücü çantası','All Set Backpack 45L AO','all-set-backpack-45l-ao-sirt-cantasi-1'],
 ['antrenman','Antrenman mayosu','M Sun Swim Jammer','m-sun-swim-jammer-black-white-multi-erkek-mayo-011882550']
];
const products=[];
for(const [id,label,shortName,slug] of specs){
 const url='https://www.yuzucumarketi.com/urun/'+slug;
 const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error(`${id}: HTTP ${response.status}`);
 const html=await response.text();
 const image=html.match(/property=['"]og:image['"]\s+content=['"]([^'"]+)/)?.[1];
 const decimal=html.match(/itemprop=['"]price['"]\s+content=['"]([^'"]+)/)?.[1];
 const name=html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1].replace(/<[^>]*>/g,'').trim();
 if(!image||!decimal||!name||!/^\d+\.\d{2}$/.test(decimal))throw Error(`${id}: eksik veya belirsiz ürün verisi`);
 const [lira,kurus]=decimal.split('.');const priceKurus=Number(lira)*100+Number(kurus);
 if(!Number.isSafeInteger(priceKurus)||priceKurus<=0)throw Error('Geçersiz fiyat');
 const r=await fetch(image);if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))throw Error('Ürün fotoğrafı yok');
 const bytes=Buffer.from(await r.arrayBuffer());const localImage=`assets/products/${id}.jpg`;writeFileSync(resolve(root,localImage),bytes);
 products.push({id,name,shortName,label,url,image,localImage,price:decimal,priceKurus,currency:'TRY',pageFound:true,httpStatus:response.status,checkedAt:new Date().toISOString(),imageSha256:createHash('sha256').update(bytes).digest('hex')});
}
writeFileSync(resolve(root,'data/products.json'),JSON.stringify(products,null,2)+'\n');
copyFileSync('public/icon.svg',resolve(root,'assets/logo/kulvar360.svg'));
copyFileSync('tanitim-videolari/kaynak/ekran/film-veli-market.png',resolve(root,'assets/app/reference-only-market.png'));
writeFileSync(resolve(root,'assets/app/README.txt'),'Mevcut projeden alınan gerçek arayüz görüntüsü demo ürünler içeriyor. Fiyat karşılaştırmasına kanıt değildir. Final videoda kullanılmadı. Sahte Market arayüzü üretilmedi.');
for(const w of [400,500,600])for(const subset of ['latin','latin-ext'])copyFileSync(`src/assets/fonts/plex-sans-${subset}-${w}.woff2`,resolve(root,`assets/fonts/plex-sans-${subset}-${w}.woff2`));
// Reuse the existing original vector actors without altering the previous film.
const old=readFileSync('scripts/tanitim/animasyon-reels.mjs','utf8');
const rig=old.slice(old.indexOf('const person='),old.indexOf('const html='));
writeFileSync(resolve(root,'src/characters.mjs'),rig.replace('const person=','export const person=').replace('const background=','export const background=').replace('8+Math.abs(Math.sin(t*18))*16','3+Math.min(1,Number(talk))*23'));
console.log(JSON.stringify({products:products.map(p=>({name:p.name,price:p.price})),totalKurus:products.reduce((s,p)=>s+p.priceKurus,0)},null,2));
