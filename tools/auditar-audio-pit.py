#!/usr/bin/env python3
"""Valida cada edição sem modificá-lo: hash, ffprobe e decodificação completa FFmpeg.
Uso: python3 tools/auditar-audio-pit.py
Requer ffmpeg/ffprobe. Não equivale a escuta ou teste em navegador/dispositivo.
"""
import hashlib,json,subprocess
from pathlib import Path
root=Path(__file__).resolve().parent.parent
catalogo=json.loads((root/'docs/audio/catalogo-pit.json').read_text())
assert [m['id'] for m in catalogo]==list(range(1,34))
resultados=[]
for m in catalogo:
    p=root/m['arquivo'];b=p.read_bytes()
    assert len(b)==m['bytes'] and hashlib.sha256(b).hexdigest()==m['sha256'],m['nomeReal']
    r=subprocess.run(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(p)],capture_output=True,text=True,check=True)
    info=json.loads(r.stdout);s=next(s for s in info['streams'] if s['codec_type']=='audio')
    assert info['format']['format_name']==m['formato'] and s['codec_name']==m['codec'],m['nomeReal']
    assert int(s['sample_rate'])==m['sampleRate'] and s['channels']==m['canais'],m['nomeReal']
    r=subprocess.run(['ffmpeg','-v','error','-i',str(p),'-map','0:a:0','-f','s16le','pipe:1'],capture_output=True,check=True)
    assert not r.stderr.strip(),m['nomeReal']+': '+r.stderr.decode()
    amostras = len(r.stdout) // (2 * m['canais'])
    assert amostras == round(m['duracao'] * m['sampleRate']), m['nomeReal']
    resultados.append({'id':m['id'],'arquivo':m['nomeReal'],'formato':m['formato'],'duracao':m['duracao'],'sha256':'ok','decodificacao':'ok'})
print(json.dumps({'verificados':len(resultados),'bytes':sum(m['bytes'] for m in catalogo),'arquivos':resultados},ensure_ascii=False,indent=2))
