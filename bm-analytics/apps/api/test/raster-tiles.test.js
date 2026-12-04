import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';import sharp from 'sharp';import express from 'express';import request from 'supertest';
import {readGeoPackageTile,installRasterTiles} from '../src/service/raster-tiles.js';
test('GeoPackage tiles preserve top-down positions, zero no-data and sparse transparency without opening a writable source',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'bm-raster-'));try{
 const filename=path.join(root,'source.gpkg');const db=new DatabaseSync(filename);db.exec('CREATE TABLE "Raster group A" (zoom_level INTEGER,tile_column INTEGER,tile_row INTEGER,tile_data BLOB)');
 const raw=Buffer.alloc(256*256*3,60);raw[0]=raw[1]=raw[2]=0;const png=await sharp(raw,{raw:{width:256,height:256,channels:3}}).png().toBuffer();db.prepare('INSERT INTO "Raster group A" VALUES (6,1,0,?)').run(png);db.close();
 const pyramid={path:'source.gpkg',table:'Raster group A',levels:[{zoom:6,cols:2,rows:2}]};
 const tile=await readGeoPackageTile(root,pyramid,0,1,0);const rgba=await sharp(tile).raw().toBuffer();assert.equal(rgba[3],0);assert.equal(rgba[7],255);assert.equal(rgba[4],60);
 const empty=await readGeoPackageTile(root,pyramid,0,0,1);assert.equal((await sharp(empty).metadata()).width,1);assert.equal((await sharp(empty).raw().toBuffer())[3],0);
 assert.equal(await readGeoPackageTile(root,pyramid,0,-1,0),null);assert.equal(await readGeoPackageTile(root,pyramid,1,0,0),null);
 await assert.rejects(()=>readGeoPackageTile(root,{...pyramid,path:'../outside'},0,1,0),/Invalid|Unsafe/);
 await fs.symlink(filename,path.join(root,'linked.gpkg'));await assert.rejects(()=>readGeoPackageTile(root,{...pyramid,path:'linked.gpkg'},0,1,0),/Symbolic/);
 const app=express();let access=['other'];app.use((req,res,next)=>{req.access={estateIds:access,role:'viewer'};next()});installRasterTiles(app,{Asset:{findById:()=>({lean:async()=>({_id:'a',estateId:'estate',storageState:'active',rasterPyramid:{...pyramid,sha256:'abc'}})})}},{dataDir:root});
 await request(app).get('/assets/a/raster-tiles/0/1/0').expect(403);access=['estate'];const response=await request(app).get('/assets/a/raster-tiles/0/1/0').expect(200);assert.match(response.headers['content-type'],/image\/png/);assert.match(response.headers['cache-control'],/private/);assert.equal(response.headers.vary.includes('Cookie'),true);
 await request(app).get('/assets/a/raster-tiles/0/1/0').set('If-None-Match',response.headers.etag).expect(304);
 }finally{await fs.rm(root,{recursive:true,force:true})}
});
test('generated low-zoom display tiles use the same north-up imagery grid',async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'bm-overview-'));try{const left=await sharp({create:{width:256,height:512,channels:4,background:{r:200,g:0,b:0,alpha:1}}}).png().toBuffer();await sharp({create:{width:512,height:512,channels:4,background:{r:0,g:100,b:0,alpha:1}}}).composite([{input:left,left:0,top:0}]).webp({lossless:true}).toFile(path.join(root,'overview.webp'));const pyramid={overviewPath:'overview.webp',levels:[{zoom:1,cols:2,rows:2,synthetic:true}]};const tile=await readGeoPackageTile(root,pyramid,0,1,0);const a=await sharp(tile).raw().toBuffer();assert.equal(a[0],0);assert.equal(a[1],100)}finally{await fs.rm(root,{recursive:true,force:true})}});
