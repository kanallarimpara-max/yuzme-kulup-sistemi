import { useState } from 'react';
import { SOURCES } from '../lib/season';

function protocol(event:string) {
  const text=event.toLocaleLowerCase('tr');
  const distance=Number(text.match(/(\d+)\s*m/i)?.[1]);
  const skill=text.includes('sırt')?'Sırtüstü çıkışı, bayraklardan duvara yaklaşma ve sırtüstü dönüş.':
    text.includes('kurba')?'Kurbağalama ayak zamanlaması, çift el dokunuşu ve çıkış.':
    text.includes('kelebek')?'Kelebekte kol ve ayak ritmi, çift el dokunuşu ve dönüş.':
    text.includes('karışık')?'Stil sırasını ve stiller arası geçişleri prova et.':'Serbestte nefes ritmi, çıkış ve dönüşü prova et.';
  const pace=distance&&distance<=100?'Kısa yarış hızlanmalarından sonra dinlen.':distance>=400?'Açılış ritmini kontrollü dene ve havuzdan dinç çık.':'İlk uzunluğun temposunu ve dönüş çıkışını dene.';
  return [skill,pace];
}
export function SeasonRaceGuide({events}:{events:string[]}) {
  const [manual,setManual]=useState('Serbest'),[meters,setMeters]=useState(100);
  const races=events.length?events:[meters+' m '+manual];
  return <section className="card stack"><h2>Yarış ısınması</h2>{!events.length&&<div className="form-grid">
    <label>Start listesi bulunmayan yarışın stili<select value={manual} onChange={e=>setManual(e.target.value)}>{['Serbest','Sırt','Kurbağalama','Kelebek','Karışık'].map(s=><option key={s}>{s}</option>)}</select></label>
    <label>Mesafe<select value={meters} onChange={e=>setMeters(+e.target.value)}>{[50,100,200,400,800,1500].map(m=><option key={m} value={m}>{m} m</option>)}</select></label></div>}
    {races.map(name=><article key={name}><h3>{name}</h3><ol><li>Karada alışılmış hafif dinamik hareketlerle omuz, gövde ve kalçayı hazırla.</li><li>Havuzda rahat yüzüşle başlayıp yarış stiline geç. {protocol(name)[0]}</li><li>{protocol(name)[1]} Çağrı saatini kontrol et.</li></ol></article>)}
    <small>Mesafe ve stil uyarlamalarını antrenör sporcunun alıştığı rutine göre seçer. <a href={SOURCES.warm} target="_blank" rel="noreferrer">100 m serbest ısınma araştırması</a></small></section>;
}
