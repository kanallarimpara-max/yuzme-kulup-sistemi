import sys,asyncio,pathlib
sys.path.insert(0,str(pathlib.Path.home()/'.cache/kulvar-reels-python'))
import edge_tts
out=pathlib.Path('tanitim-videolari/kaynak/animasyon-market')
lines=[('arkadas','Yüzme ne ya? Alt tarafı bir mayo, bir bone, bir gözlük. Ucuz spor!','tr-TR-AhmetNeural','+18%','+8Hz'),('veli','Evet... Bir mayo.','tr-TR-EmelNeural','-8%','-5Hz'),('diger','Sen bir de Kulvar üç yüz altmışın marketine bak.','tr-TR-AhmetNeural','+12%','-12Hz'),('goster','Göstersene.','tr-TR-EmelNeural','+5%','+0Hz')]
async def main():
 for code,text,voice,rate,pitch in lines:
  await edge_tts.Communicate(text,voice,rate=rate,pitch=pitch).save(str(out/(code+'.mp3')))
  print(code,flush=True)
asyncio.run(main())
