"""Check lossless source pairs without rewriting pixels or metadata."""
import json
import struct
import sys
from pathlib import Path

poses=json.loads(Path(__file__).with_name('cameras.json').read_text())
old,new=map(Path,sys.argv[1:3])
a,b=[json.loads((folder/'data.json').read_text()) for folder in [old,new]]
for field in ['quality','resolution','dpr','gpu','userAgent','homes']:
    assert a['boot'][field]==b['boot'][field],field
for folder,trace in [(old,a),(new,b)]:
    assert not trace['errors']
    for frame in ['boot','bench',*poses]:
        assert trace[frame]['loss']==trace[frame]['glError']==0,(folder,frame)
for key in poses:
    for field in ['xyz','orientation','fov']:
        assert a[key][field]==b[key][field],(key,field)
    for folder in [old,new]:
        with (folder/(key+'.png')).open('rb') as f:
            header=f.read(24)
            assert header.startswith(b'\x89PNG\r\n\x1a\n')
            assert list(struct.unpack('>II',header[16:]))==a['boot']['resolution']
    print(key,'OK',a[key]['fov'],'degrees',a[key]['xyz'])
