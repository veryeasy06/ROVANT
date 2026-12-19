"""Check the supplemental vehicle, junction and equipment captures."""
import json
import struct
import sys
from pathlib import Path

a,b=map(Path,sys.argv[1:3])
traces=[json.loads((folder/'data.json').read_text()) for folder in [a,b]]
for row in traces:
    assert not row['errors']
    assert row['boot']['quality']=='medium' and row['boot']['resolution']==[960,540]
for key in ['intersection','motor','pistol','rifle']:
    for field in ['xyz','orientation','fov']:
        assert traces[0][key][field]==traces[1][key][field],(key,field)
    for folder,trace in zip([a,b],traces):
        assert trace[key]['loss']==trace[key]['glError']==0
        with (folder/(key+'.png')).open('rb') as f:
            assert struct.unpack('>II',f.read(24)[16:])==(960,540)
    print(key,'OK',traces[0][key]['xyz'])
