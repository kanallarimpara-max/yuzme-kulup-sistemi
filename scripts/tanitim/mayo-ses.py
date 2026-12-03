# "Yüzme ucuz spor" Reels'inin seslendirmesi: Microsoft Edge Türkçe sentetik sesleri (edge-tts, ücretsiz, anahtar gerektirmez).
# Kullanım: <python> scripts/tanitim/mayo-ses.py   → tanitim-videolari/kaynak/mayo-ses/<ad>.mp3
# edge-tts paketi ~/.cache/kulvar-reels-python klasöründen yüklenir.
import asyncio, pathlib, sys
sys.path.insert(0, str(pathlib.Path.home() / '.cache' / 'kulvar-reels-python'))
import edge_tts

OUT = pathlib.Path('tanitim-videolari/kaynak/mayo-ses')
OUT.mkdir(parents=True, exist_ok=True)
# [dosya, metin, ses, hız, perde]  Arkadaş ve diğer veli erkek sesi (perdeyle ayrılır), yüzücü velisi kadın sesi.
LINES = [
    ('arkadas-1', 'Yüzme ne ya? Alt tarafı bir mayo, bir bone, bir gözlük.', 'tr-TR-AhmetNeural', '+14%', '+6Hz'),
    ('arkadas-2', 'Ucuz spor!', 'tr-TR-AhmetNeural', '+0%', '+10Hz'),
    ('yanki', 'Alt tarafı...', 'tr-TR-AhmetNeural', '-10%', '+6Hz'),
    ('veli-1', 'Evet... Bir mayo.', 'tr-TR-EmelNeural', '-12%', '-4Hz'),
    ('diger', 'Sen bir de Kulvar üç yüz altmışın marketine bak.', 'tr-TR-AhmetNeural', '+8%', '-14Hz'),
    ('veli-2', 'Göstersene.', 'tr-TR-EmelNeural', '+6%', '+0Hz'),
]

async def main():
    for name, text, voice, rate, pitch in LINES:
        await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(OUT / f'{name}.mp3'))
        print(name)

asyncio.run(main())
