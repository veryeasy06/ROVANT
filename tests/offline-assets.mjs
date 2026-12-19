// Validate the actual precache list without making an external request.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const listeners={};
const scope='https://local.invalid/v43/';
let urls;
const sandbox={
  URL,
  self:{
    registration:{scope},
    addEventListener:(type,fn)=>{listeners[type]=fn;},
  },
  caches:{open:async()=>({addAll:files=>{urls=[...files]}})}
};
vm.runInNewContext(fs.readFileSync('offline.js','utf8'),sandbox);
let install;
listeners.install({waitUntil:promise=>{install=promise;}});
await install;
assert.ok(urls.includes('./'));
assert.equal(new Set(urls).size,urls.length);
for(const path of urls){
  if(path==='./')continue;
  assert.ok(fs.statSync(path).size>0,path);
}
for(const path of fs.readdirSync('.').filter(f=>f.endsWith('.js')&&f!=='offline.js')){
  assert.ok(urls.includes(path),'missing module '+path);
}
for(const folder of ['models','vendor/loaders','vendor/utils','textures'])for(const path of fs.readdirSync(folder)){
  assert.ok(urls.includes(folder+'/'+path),'missing texture '+path);
}
console.log('Local service worker precache verified,',urls.length,'entries');
