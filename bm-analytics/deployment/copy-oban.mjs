// Run on Malaysia only, from apps/api, with the live source environment loaded.
// Credentials and records remain on the server; output contains counts only.
import mongoose from 'mongoose';
import fs from 'node:fs/promises';
import path from 'node:path';
import {parseEnv} from 'node:util';
const estateId='f7b09538-fd0c-4ac3-b3ba-b6bf90e400ae';
const targetEnv=parseEnv(await fs.readFile('/home/bm_analytics/app/bm.env','utf8'));
const source=await mongoose.createConnection(process.env.MONGODB_URI).asPromise();
const target=await mongoose.createConnection(targetEnv.MONGODB_URI).asPromise();
if(target.name!=='BMAnalytics'||target.host!=='127.0.0.1'||target.port!==27032)throw Error('Unsafe destination');
if((await target.db.listCollections().toArray()).length)throw Error('Destination must be empty');
const counts={};const fileRefs=new Set();
function inspect(v){if(typeof v==='string'){if(v.startsWith('estates/')&&!v.startsWith(`estates/${estateId}/`))throw Error('Cross-estate file reference');if(v.startsWith(`estates/${estateId}/`))fileRefs.add(v);}else if(v&&typeof v==='object')for(const x of Object.values(v))inspect(x);}
for(const {name} of await source.db.listCollections().toArray()){
 if(!name.startsWith('mapping')||name==='mappingsessions')continue;
 const filter=name==='mappingestates'?{_id:estateId}:name==='mappingusers'?{_id:{$in:['Admin','Test']}}:{estateId};
 const docs=await source.db.collection(name).find(filter).toArray();
 for(const doc of docs){if(name==='mappingusers'){doc.estateIds=[estateId];delete doc.updatedBy;}else inspect(doc);}
 if(docs.length){await target.db.collection(name).insertMany(docs);for(const idx of await source.db.collection(name).indexes()){if(idx.name==='_id_')continue;const {key,name:idxName,unique,sparse,expireAfterSeconds,partialFilterExpression}=idx;const opts={name:idxName};for(const [k,v]of Object.entries({unique,sparse,expireAfterSeconds,partialFilterExpression}))if(v!==undefined)opts[k]=v;await target.db.collection(name).createIndex(key,opts);}}
 counts[name]=docs.length;
}
if(counts.mappingestates!==1||counts.mappingusers!==2)throw Error('Estate/user copy mismatch');
const root=targetEnv.DATA_DIR;
await fs.mkdir(path.join(root,'estates'),{recursive:true});
await fs.cp(path.join(process.env.DATA_DIR,'estates',estateId),path.join(root,'estates',estateId),{recursive:true,dereference:false,errorOnExist:true,force:false});
for(const folder of ['hts-analysis','yield-models']){
 await fs.mkdir(path.join(root,folder),{recursive:true});
 for(const name of await fs.readdir(path.join(process.env.DATA_DIR,folder)))if(name===estateId+'.json'||name.startsWith(estateId+'.'))await fs.copyFile(path.join(process.env.DATA_DIR,folder,name),path.join(root,folder,name));
}
for(const ref of fileRefs){try{await fs.access(path.join(root,ref));}catch{throw Error('Missing referenced file');}}
await fs.writeFile('/home/bm_analytics/app/copy-counts.json',JSON.stringify({estateId,counts,referencedFiles:fileRefs.size,copiedAt:new Date().toISOString()},null,2));
console.log(JSON.stringify({counts,referencedFiles:fileRefs.size}));
await source.close();await target.close();
