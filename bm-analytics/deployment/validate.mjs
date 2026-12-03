import mongoose from 'mongoose';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {parseEnv} from 'node:util';
const env=parseEnv(await fs.readFile('/home/bm_analytics/app/bm.env','utf8'));
const db=await mongoose.createConnection(env.MONGODB_URI).asPromise();
const source=await mongoose.createConnection(process.env.MONGODB_URI).asPromise();
const id='f7b09538-fd0c-4ac3-b3ba-b6bf90e400ae',origin=env.PUBLIC_ORIGIN;
for(let i=0;i<20;i++){try{const r=await fetch(origin+'/api/EstateAtlas/health');if(r.ok)break;}catch{}await new Promise(r=>setTimeout(r,500));}
const results=[];
function check(name,ok){results.push({name,ok});if(!ok)console.error('FAILED',name);}
const counts=JSON.parse(await fs.readFile('/home/bm_analytics/app/copy-counts.json','utf8'));
for(const [name,count]of Object.entries(counts.counts)){
 check(name+' count',await db.db.collection(name).countDocuments()===count);
 if(!['mappingusers','mappingestates'].includes(name))check(name+' estate isolation',await db.db.collection(name).countDocuments({estateId:{$ne:id}})===0);
}
check('Only Admin and Test',JSON.stringify((await db.db.collection('mappingusers').distinct('_id')).sort())==='["Admin","Test"]');
for(const user of ['Admin','Test']){const a=await source.db.collection('mappingusers').findOne({_id:user}),b=await db.db.collection('mappingusers').findOne({_id:user});check(user+' password preserved',a.passwordHash===b.passwordHash);check(user+' estate scope',b.estateIds.length===1&&b.estateIds[0]===id);}
check('One estate folder',JSON.stringify(await fs.readdir(env.DATA_DIR+'/estates'))===JSON.stringify([id]));
const unauth=await fetch(origin+'/api/EstateAtlas/bootstrap');check('Unauthenticated denied',unauth.status===401);
for(const subject of ['Admin','Test']){
 const raw=randomBytes(32).toString('hex'),sessionId=createHash('sha256').update(raw).digest('hex');
 await db.db.collection('mappingsessions').insertOne({_id:sessionId,subject,expiresAt:new Date(Date.now()+120000)});
 try{
 const headers={cookie:'__Host-bm-analytics-session='+raw,origin,'x-mapping-client':'1'};
 for(const endpoint of ['/bootstrap','/workspace?estateId='+id,'/map-assets?estateId='+id+'&at=2026-12-03','/production/meta?estateId='+id,'/production/recorded?estateId='+id,'/wages/meta?estateId='+id,'/hts-analysis?estateId='+id,'/trial-balance/meta?estateId='+id]){
 const r=await fetch(origin+'/api/EstateAtlas'+endpoint,{headers});check(subject+' '+endpoint.split('?')[0],r.status===200);if(r.ok){const j=await r.json();if(endpoint==='/bootstrap')check(subject+' sees one estate',j.estates?.length===1&&j.estates[0].id===id||j.estates?.length===1&&j.estates[0]._id===id);}
 }
 for(const other of ['sg-gumut','opsl-sierra-leone','673eebaf-1532-4590-9957-537373f1928d']){const r=await fetch(origin+'/api/EstateAtlas/workspace?estateId='+other,{headers});check(subject+' cannot access '+other,[403,404].includes(r.status));}
 const originalCookie=await fetch(origin+'/api/EstateAtlas/bootstrap',{headers:{cookie:'__Host-mapping-session='+raw}});check(subject+' rejects MapIntel cookie',originalCookie.status===401);
 const assets=await db.db.collection('mappingassets').find({}).toArray();
 for(const a of assets.filter(a=>a.file?.path&&/vector|imagery/.test(a.kind))){const r=await fetch(origin+'/api/EstateAtlas/assets/'+encodeURIComponent(a._id)+'/file',{headers});check(subject+' asset '+a._id,r.status===200);await r.arrayBuffer();}
 const mosaic=assets.find(a=>a.mosaic?.levels?.length);
 if(mosaic){const l=mosaic.mosaic.levels[0];let r=await fetch(origin+'/api/EstateAtlas/assets/'+mosaic._id+'/tiles/0/0/0',{headers});check(subject+' mosaic tile',r.status===200&&r.headers.get('content-type').includes('image/png'));await r.arrayBuffer();}
 const q=await fetch(origin+'/api/EstateAtlas/estates/'+id+'/qgis?LAYERS=terrain&BBOX=910000,590000,940000,620000&WIDTH=128&HEIGHT=128',{headers});check(subject+' QGIS terrain',q.status===200&&q.headers.get('content-type').includes('image/png'));await q.arrayBuffer();
 }finally{await db.db.collection('mappingsessions').deleteOne({_id:sessionId});}
}
await fs.writeFile('/home/bm_analytics/app/validation.json',JSON.stringify({at:new Date().toISOString(),results},null,2));
console.log(JSON.stringify({passed:results.filter(r=>r.ok).length,failed:results.filter(r=>!r.ok)}));
await db.close();await source.close();
