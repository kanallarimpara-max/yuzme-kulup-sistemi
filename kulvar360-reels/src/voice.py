import asyncio,json,pathlib,sys
sys.path.insert(0,str(pathlib.Path.home()/'.cache/kulvar-reels-python'))
import edge_tts
root=pathlib.Path('kulvar360-reels')
lines=[
 ('opening','Yüzme de ne ya? Alt tarafı bir mayo, bir bone, bir de gözlük. Ucuz spor işte.','+20%','+8Hz'),
 ('solution','Yüzme ekipmanı alışverişinden önce, bir de Kulvar üç yüz altmışa göz at.','+0%','-8Hz'),
 ('signup','Üye ol. Market bölümünü keşfet.','-3%','-8Hz'),
 ('closing','Kulvar üç yüz altmış. Yüzme hayatının her kulvarında.','-2%','-8Hz')]
async def main():
 for code,text,rate,pitch in lines:
  boundaries=[]
  speech=edge_tts.Communicate(text,'tr-TR-AhmetNeural',rate=rate,pitch=pitch,boundary='WordBoundary')
  with (root/'assets/audio'/f'{code}.mp3').open('wb') as f:
   async for event in speech.stream():
    if event['type']=='audio':f.write(event['data'])
    elif event['type']=='WordBoundary':boundaries.append({'text':event['text'],'start':event['offset']/1e7,'duration':event['duration']/1e7})
  (root/'data'/f'{code}-words.json').write_text(json.dumps(boundaries,ensure_ascii=False,indent=2),encoding='utf8')
  print(code,flush=True)
asyncio.run(main())
