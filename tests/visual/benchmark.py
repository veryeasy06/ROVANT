"""A synchronized frame-time sample independent of the ten still views."""
import math
import os
from measure import open_game,sync_playwright,errors,json,out,boot,bench

with sync_playwright() as pw:
    browser,page=open_game(pw)
    result={'boot':page.evaluate(boot),'errors':errors}
    print(result)
    count=int(os.getenv('COUNT','100'))
    trace=page.evaluate(bench,count)
    result['bench']=trace
    trace['averageFps']=1000/trace['ms']
    if count>=100:
        slow=sorted(trace['frames'],reverse=True)[:math.ceil(count/100)]
        trace['onePercentLow']=1000*len(slow)/sum(slow)
    print({k:v for k,v in trace.items() if k!='frames'})
    (out/'benchmark.json').write_text(json.dumps(result,indent=2))
    assert not errors and not trace['loss'] and not trace['glError']
    browser.close()
