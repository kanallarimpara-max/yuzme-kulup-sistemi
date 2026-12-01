// Makale özetlerinin anlam vektörleri. Yalnız sunucunun okuduğu seasonVectors/current belgesinde tutulur.
export const EMBED_MODEL='@cf/baai/bge-m3';
/** Bir istekte işlenen makale sayısı. Bütün dizin tek istekte ücretsiz Worker'ın işlemci sınırını aşabilir. */
export const BATCH=8;

// Vektörler 8 bitlik tamsayıya çevrilir: belge küçük kalır, çözme işi ücretsiz Worker sınırına sığar.
function pack(vector){
  const peak=Math.max(...vector.map(Math.abs))||1;
  return btoa(String.fromCharCode(...vector.map(v=>Math.round(v/peak*127)+128)));
}
const unpack=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
function cosine(a,b){
  let dot=0,x=0,y=0;
  for(let i=0;i<a.length;i++){const p=a[i]-128,q=b[i]-128;dot+=p*q;x+=p*p;y+=q*q;}
  return x&&y?dot/Math.sqrt(x*y):0;
}
async function embed(ai,text){
  const {data}=await ai.run(EMBED_MODEL,{text});
  if(!Array.isArray(data)||data.length!==text.length||!data.every(v=>Array.isArray(v)&&v.length>=256&&v.length===data[0].length&&v.every(Number.isFinite)))throw Error('Vektör yanıtı geçersiz.');
  return data.map(pack);
}
export async function embedStudies(ai,studies){
  const packed=await embed(ai,studies.map(s=>(s.title+'. '+s.abstract).slice(0,2500)));
  return {model:EMBED_MODEL,vectors:Object.fromEntries(studies.map((s,i)=>[s.id,packed[i]]))};
}
/** Her çalışmanın sorguya benzerliği. Vektör eksikse veya model yanıt vermezse undefined döner, kelime araması sürer. */
export async function similarity(ai,stored,studies,text){
  try{
    if(stored?.model!==EMBED_MODEL||!studies.every(s=>Object.hasOwn(stored.vectors,s.id)))return undefined;
    const query=unpack((await embed(ai,[text]))[0]);
    const scores={};
    for(const s of studies){
      const v=unpack(stored.vectors[s.id]);
      if(v.length!==query.length)return undefined;
      scores[s.id]=cosine(query,v);
    }
    return scores;
  }catch(error){
    console.warn('Anlam araması kullanılamadı: '+error.message);
    return undefined;
  }
}
