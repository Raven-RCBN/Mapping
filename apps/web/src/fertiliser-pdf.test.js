import test from 'node:test';
import {inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {fertiliserPdfData,createFertiliserPdf,captureEstateMap} from './reports/fertiliser-pdf.js';
const data={products:[{name:'Solid',unit:'kg'},{name:'Liquid',unit:'L'}],sources:[{file:'Test source.xlsx'}],asOf:'2026-11-23',unitBasis:'Provisional source quantities.',rainfall:[{year:2025,mm:4265}]};
const analysis={quantity:22950,kgPerPalm:22950/4338,area:26.27,blocks:[{mapBlockCode:'B8',sourceBlocks:['B8'],divisions:['2017'],quantity:22950,value:22950,mapHa:26.27}],annual:[{year:2024,value:null},{year:2025,value:22950}]};
const args={data,analysis,comparison:{rows:[{year:2025,kgPerPalm:22950/4338,mtPerHa:20.862}]},year:'2025',division:'',block:'B8',product:'solids',metric:'quantity',estateName:'Oban Nigeria',unmappedCount:21};
test('report freezes selected filters, matching annual cohorts and missing values without inventing zeros',()=>{
 const r=fertiliserPdfData(args);assert.equal(r.block,'B8');assert.equal(r.division,'All divisions');assert.equal(r.quantity,22950);assert.equal(r.mtPerHa,20.862);assert.equal(r.rows[0].quantity,null);assert.equal(r.rows[0].kgPerPalm,undefined);assert.equal(r.rows[1].rainfall,4265);assert.equal(r.unmappedCount,21);
 const liquid=fertiliserPdfData({...args,product:'1'});assert.equal(liquid.solid,false);assert.equal(liquid.baseUnit,'L');assert.equal(liquid.rows[1].kgPerPalm,null);
});
test('map export refuses an unrendered map rather than silently creating a report without the map',()=>{
 assert.throws(()=>captureEstateMap({querySelector:()=>null}),/wait for it to load/);
});
test('PDF includes every matching block across continuation pages and current selection metadata',async()=>{
 const pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAE0lEQVR4nGP8//8/AwMDEwMYAAAkBgMBXaJOiAAAAABJRU5ErkJggg==';
 const r=fertiliserPdfData(args);r.blocks=Array.from({length:41},(_,i)=>({...analysis.blocks[0],mapBlockCode:'B'+i}));
 const pdf=await createFertiliserPdf(r,{map:{image:pixel,width:100,height:50},inset:pixel,layer:{unit:'kg/palm'},generatedAt:new Date('2026-11-23T09:00:00Z')});
 assert.equal(pdf.getNumberOfPages(),5);const raw=Buffer.from(pdf.output('arraybuffer'));const out=[...raw.toString('latin1').matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)].map(m=>{try{return inflateSync(Buffer.from(m[1],'latin1')).toString()}catch{return ''}}).join('\n');assert.match(out,/B40/);assert.match(out,/Oban Nigeria/);assert.match(out,/22950|22,950/);assert.match(out,/23 November 2026/);
});
