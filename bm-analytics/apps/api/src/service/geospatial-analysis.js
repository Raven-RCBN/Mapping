import {csvCell} from './map-surveys.js';
import {access} from 'node:fs/promises';
import {canAccess} from './auth.js';
import {QueryError} from './performance.js';
import {secureStoredFile} from './files.js';
export function installGeospatialAnalysis(api,models,config){
  async function scope(req){
    const estateId=String(req.query.estateId||'');
    if(!/^[a-zA-Z0-9-]{1,80}$/.test(estateId))throw new QueryError('Select a location.',400);
    if(!canAccess(req,estateId))throw new QueryError('Location access denied.',403);
    return estateId;
  }
  api.get('/geospatial-analysis',async(req,res)=>{
    const estateId=await scope(req);
    const reports=await models.GeospatialReport.find({estateId}).select('-files').sort({surveyDate:-1,_id:1}).limit(101).lean();
    if(reports.length>100)throw new QueryError('Too many survey reports; narrow the survey archive.',413);
    res.set('Cache-Control','private, no-store').json({reports});
  });
  api.get('/geospatial-analysis/rows',async(req,res)=>{
    const estateId=await scope(req),reportId=String(req.query.reportId||''),page=Number(req.query.page||1),pageSize=Number(req.query.pageSize||25);
    if(!Number.isInteger(page)||page<1||page>10000||![25,50,100].includes(pageSize))throw new QueryError('Invalid page.',400);
    const filter={estateId,reportId};
    const section=String(req.query.section||'inventory');
    if(!['inventory','density','growth','priority','highlight'].includes(section))throw new QueryError('Invalid analysis section.',400);
    if(section==='priority')filter.priority=true;
    if(section==='highlight')filter.highlight=true;
    if(section==='inventory')filter.recordType={$ne:'growth'};
    if(section==='density'){filter.recordType={$ne:'growth'};filter.totalPalms={$ne:null};}
    if(section==='growth')filter.growth={$ne:null};
    const block=String(req.query.blockCode||'');if(block){if(!/^[a-zA-Z0-9-]{1,100}$/.test(block))throw new QueryError('Invalid block filter.',400);filter.$or=[{sourceBlockCode:block},{relatedBlockCodes:block}];}
    const format=String(req.query.format||'json');if(!['json','csv'].includes(format))throw new QueryError('Invalid format.',400);
    if(format==='csv'){const rows=await models.GeospatialRow.find(filter).sort({sourceRow:1,_id:1}).limit(5001).lean();if(rows.length>5000)throw new QueryError('Filter exports to 5,000 rows.',413);const columns=[...new Set(rows.flatMap(r=>Object.keys(r).filter(k=>!['_id','__v'].includes(k))))];return res.type('text/csv').set('Cache-Control','private, no-store').set('Content-Disposition','attachment; filename="geospatial-'+estateId+'.csv"').send([columns.map(csvCell).join(','),...rows.map(r=>columns.map(k=>csvCell(r[k])).join(','))].join('\r\n'));}


    const [items,total]=await Promise.all([models.GeospatialRow.find(filter).sort({sourceRow:1,_id:1}).skip((page-1)*pageSize).limit(pageSize).lean(),models.GeospatialRow.countDocuments(filter)]);
    res.set('Cache-Control','private, no-store').json({items,total,page,pageSize});
  });
  api.get('/geospatial-analysis/documents',async(req,res)=>{
    const estateId=await scope(req),page=Number(req.query.page||1);if(!Number.isSafeInteger(page)||page<1||page>10000)throw new QueryError('Invalid document page.',400);
    const filter={estateId,geospatialSource:true};const [items,total]=await Promise.all([models.DocumentImport.find(filter).select('title originalName extension bytes sha256 surveyDate uploadedAt uploadedBy status').sort({uploadedAt:-1,_id:1}).skip((page-1)*25).limit(25).lean(),models.DocumentImport.countDocuments(filter)]);res.set('Cache-Control','private, no-store').json({items,total,page});
  });
  api.get('/geospatial-analysis/documents/:id/download',async(req,res)=>{
    const estateId=await scope(req);const document=await models.DocumentImport.findOne({_id:req.params.id,estateId,geospatialSource:true}).lean();if(!document)throw new QueryError('Source document not found.',404);if(!document.filePath.startsWith(`estates/${estateId}/`))throw new QueryError('Document location mismatch.',409);res.set('Cache-Control','private, no-store').download(await secureStoredFile(config.dataDir,document.filePath),document.originalName);
  });
  api.get('/geospatial-analysis/file/:reportId/:key',async(req,res)=>{
    const estateId=await scope(req);
    const report=await models.GeospatialReport.findOne({_id:req.params.reportId,estateId}).select('files').lean();
    const file=report?.files?.find(f=>f.key===req.params.key);
    if(!file)throw new QueryError('Survey file not found.',404);
    let storedPath=file.path,mime=file.mime;
    // Optional optimized display derivative; originals remain available for download.
    if(req.query.preview==='1'&&/^image\//.test(file.mime)&&/\.png$/i.test(file.path)){
      const preview=file.path.replace(/\.png$/i,'.preview.webp');
      try{const candidate=await secureStoredFile(config.dataDir,preview);await access(candidate);storedPath=preview;mime='image/webp';}catch(error){if(error.code!=='ENOENT'&&error.status!==404)throw error;}
    }
    const filename=await secureStoredFile(config.dataDir,storedPath);
    if(!file.path.startsWith(`estates/${estateId}/`))throw new QueryError('Survey file location mismatch.',409);
    res.set('Cache-Control','private, no-store').type(mime).sendFile(filename);
  });
}
