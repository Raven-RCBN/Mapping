import {DatabaseSync} from 'node:sqlite';
import sharp from 'sharp';
import {secureStoredFile} from './files.js';
import {canAccess} from './auth.js';
const connections=new Map();
const transparent=sharp({create:{width:1,height:1,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).png().toBuffer();
export async function readGeoPackageTile(root,pyramid,z,x,y){
 if(![z,x,y].every(Number.isSafeInteger))return null;
 const level=pyramid.levels[z];if(!level||x<0||y<0||x>=level.cols||y>=level.rows)return null;
 if(level.synthetic){
  const overview=await secureStoredFile(root,pyramid.overviewPath);
  const meta=await sharp(overview).metadata(),width=meta.width/level.cols,height=meta.height/level.rows;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)throw Error('Invalid overview grid');
  return sharp(overview).extract({left:x*width,top:y*height,width,height}).resize(256,256).png().toBuffer();
 }
 const filename=await secureStoredFile(root,pyramid.path);
 let db=connections.get(filename);if(!db){if(connections.size>=16){const [name,old]=connections.entries().next().value;old.close();connections.delete(name);}db=new DatabaseSync(filename,{readOnly:true});connections.set(filename,db);}
 const table='"'+pyramid.table.replaceAll('"','""')+'"';
 const row=db.prepare(`SELECT tile_data FROM ${table} WHERE zoom_level=? AND tile_column=? AND tile_row=?`).get(level.zoom,x,y);
 if(!row)return transparent;
 const input=Buffer.from(row.tile_data);if(input.length>5*1024*1024)throw Error('Raster tile exceeds limit');
 const {data,info}=await sharp(input,{limitInputPixels:256*256}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(info.width!==256||info.height!==256)throw Error('Invalid raster tile dimensions');
 // GDAL source metadata specifies RGB zero as no-data. Preserve actual alpha.
 for(let i=0;i<data.length;i+=4)if(data[i]===0&&data[i+1]===0&&data[i+2]===0)data[i+3]=0;
 return sharp(data,{raw:{width:256,height:256,channels:4}}).png().toBuffer();
}
export function installRasterTiles(api,{Asset},config){
 api.get('/assets/:id/raster-tiles/:z/:x/:y',async(req,res)=>{
  if(!/^[a-zA-Z0-9-]{1,100}$/.test(req.params.id)||![req.params.z,req.params.x,req.params.y].every(v=>/^\d{1,6}$/.test(v)))return res.sendStatus(400);
  const asset=await Asset.findById(req.params.id).lean();if(!asset?.rasterPyramid?.levels?.length)return res.sendStatus(404);
  if(!canAccess(req,asset.estateId))return res.sendStatus(403);
  if(['retired','purging','purged','restoring'].includes(asset.storageState))return res.sendStatus(410);
  res.set('Cache-Control','private, max-age=300').set('ETag',`"${asset.rasterPyramid.sha256}-${req.params.z}-${req.params.x}-${req.params.y}-nodata1"`).vary('Cookie').vary('Authorization');if(req.fresh)return res.sendStatus(304);
  const bytes=await readGeoPackageTile(config.dataDir,asset.rasterPyramid,...[req.params.z,req.params.x,req.params.y].map(Number));if(!bytes)return res.sendStatus(404);res.type('png').send(bytes);
 });
}
