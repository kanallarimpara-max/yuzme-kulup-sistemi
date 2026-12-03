import {mkdirSync,writeFileSync} from 'node:fs';
const dir='tanitim-videolari/kaynak/animasyon-market';mkdirSync(dir,{recursive:true});
const specs=[
['bone','HD Cap Animalier','BONE','hd-cap-animalier-bone-005572274'],
['antrenman','Sun Swim Jammer','ANTRENMAN MAYOSU','m-sun-swim-jammer-black-white-multi-erkek-mayo-011882550'],
['canta','All Set Backpack 45L','ÇANTA','all-set-backpack-45l-ao-sirt-cantasi-1'],
['gozluk','Cobra Edge Swipe Mirror','GÖZLÜK','cobra-edge-swipe-mirror-yuzucu-gozlugu'],
['yaris','Powerskin Primo LE','YARIŞ MAYOSU','powerskin-primo-le-jammer-midnight-blue-erkek-yaris-mayosu']];
const data=[];
for(const [id,name,label,slug] of specs){
 const url='https://www.yuzucumarketi.com/urun/'+slug;
 const html=await (await fetch(url)).text();
 const image=html.match(/property=['"]og:image['"]\s+content=['"]([^'"]+)/)?.[1];
 const price=html.match(/itemprop=['"]price['"]\s+content=['"]([^'"]+)/)?.[1];
 if(!image||!price)throw Error('Eksik ürün: '+id);
 const response=await fetch(image);if(!response.ok)throw Error('Fotoğraf alınamadı');
 writeFileSync(`${dir}/${id}.jpg`,Buffer.from(await response.arrayBuffer()));
 data.push({id,name,label,url,image,priceKurus:Math.round(Number(price)*100),checkedAt:new Date().toISOString()});
}
writeFileSync(`${dir}/urunler.json`,JSON.stringify(data,null,2));console.log(data.map(x=>({id:x.id,price:x.priceKurus/100})));
