// PDF export stays in the browser: no uploads, extra data queries or saved estate files.
const green='#184c3b', muted='#63786c', border='#dae5dd', pale='#f3f7f4';
const clean=v=>String(v??'').replace(/[–−]/g,'-').replace(/—/g,'Not supplied').replace(/·/g,' | ').replace(/÷/g,'/').replace(/[^\x20-\xFF\n]/g,'');
const number=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('en-GB',{maximumFractionDigits:d}):'Not supplied';
export function fertiliserPdfData({data,analysis,comparison,year,division,block,product,metric,estateName,unmappedCount=0}){
 const solid=product==='solids'||data.products[Number(product)]?.unit==='kg';
 const baseUnit=product==='solids'?'kg':data.products[Number(product)]?.unit||'';
 const selected=comparison.rows.find(r=>String(r.year)===String(year));
 const rows=analysis.annual.map(r=>{const pair=comparison.rows.find(p=>p.year===r.year),rain=data.rainfall?.find(p=>p.year===r.year);return {year:r.year,quantity:r.value,kgPerPalm:solid?pair?.kgPerPalm:null,mtPerHa:pair?.mtPerHa,rainfall:rain?.mm,rainfallPartial:rain?.partial,partial:pair?.partial};});
 return {estateName,unmappedCount,year,division:division||'All divisions',block:block||'All mapped blocks',product:product==='solids'?'All solid fertilisers':data.products[Number(product)]?.name,metric,baseUnit,solid,quantity:analysis.quantity,kgPerPalm:analysis.kgPerPalm,mtPerHa:selected?.mtPerHa,area:analysis.area,blocks:analysis.blocks,rows,unitBasis:data.unitBasis,sources:(data.sources||[]).slice(0,1),asOf:data.asOf};
}
export function captureEstateMap(host=document.getElementById('estateMap')){
 const viewport=host?.querySelector('.ol-viewport');
 if(!viewport||!viewport.clientWidth||!viewport.clientHeight)throw Error('Open the estate map and wait for it to load before downloading the PDF.');
 const output=document.createElement('canvas'),ratio=2;output.width=viewport.clientWidth*ratio;output.height=viewport.clientHeight*ratio;
 const ctx=output.getContext('2d');ctx.fillStyle='#f5f5f0';ctx.fillRect(0,0,output.width,output.height);let count=0;
 for(const canvas of viewport.querySelectorAll('.ol-layer canvas, canvas.ol-layer')){
  if(!canvas.width||!canvas.height)continue;
  const style=getComputedStyle(canvas),parent=getComputedStyle(canvas.parentElement);
  if(style.display==='none'||parent.display==='none')continue;
  ctx.save();ctx.scale(ratio,ratio);ctx.globalAlpha=Number(parent.opacity||1)*Number(style.opacity||1);
  if(style.transform&&style.transform!=='none'){const m=new DOMMatrix(style.transform);ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);}else ctx.scale(parseFloat(style.width)/canvas.width||1,parseFloat(style.height)/canvas.height||1);
  ctx.drawImage(canvas,0,0);ctx.restore();count++;
 }
 if(!count)throw Error('The map has not rendered yet. Wait for the map to finish loading and try again.');
 try{return {image:output.toDataURL('image/jpeg',.92),width:output.width,height:output.height};}catch{throw Error('This imagery layer prevents map export. Choose Road map, wait for the map to load, then download again.');}
}
export function estateInset(boundary,selectedCodes){
 const shapes=[];
 for(const f of boundary?.features||[]){const g=f.geometry,code=f.properties?.blockName||f.properties?.Block_No;for(const rings of g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[])shapes.push({code,rings});}
 if(!shapes.length)throw Error('Estate polygon boundaries are not available for the reference inset.');
 const pts=shapes.flatMap(s=>s.rings.flat()).filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]));
 const cos=Math.cos(pts.reduce((n,p)=>n+p[1],0)/pts.length*Math.PI/180),xs=pts.map(p=>p[0]*cos),ys=pts.map(p=>p[1]);
 const minX=xs.reduce((a,b)=>Math.min(a,b),Infinity),maxX=xs.reduce((a,b)=>Math.max(a,b),-Infinity),minY=ys.reduce((a,b)=>Math.min(a,b),Infinity),maxY=ys.reduce((a,b)=>Math.max(a,b),-Infinity);
 const canvas=document.createElement('canvas');canvas.width=660;canvas.height=440;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,660,440);
 const scale=Math.min(610/(maxX-minX||1),390/(maxY-minY||1));
 const project=p=>[25+(610-(maxX-minX)*scale)/2+(p[0]*cos-minX)*scale,25+(390-(maxY-minY)*scale)/2+(maxY-p[1])*scale];
 const selected=new Set(selectedCodes);let marker=null;
 for(const s of [...shapes.filter(s=>!selected.has(s.code)),...shapes.filter(s=>selected.has(s.code))]){
  const sel=selected.has(s.code);ctx.beginPath();
  for(const ring of s.rings){ring.forEach((p,i)=>{const [x,y]=project(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();}
  ctx.fillStyle=sel?'#177ca1':'#e4eee7';ctx.strokeStyle=sel?'#0c6083':'#8aa18e';ctx.lineWidth=sel?2.5:.7;ctx.fill('evenodd');ctx.stroke();
  if(sel&&selected.size===1){const p=s.rings[0].map(project);marker={x:p.reduce((n,p)=>n+p[0],0)/p.length,y:p.reduce((n,p)=>n+p[1],0)/p.length,code:s.code};}
 }
 if(marker){ctx.strokeStyle='#0c6083';ctx.lineWidth=3;ctx.beginPath();ctx.arc(marker.x,marker.y,12,0,2*Math.PI);ctx.stroke();const lx=Math.min(610,marker.x+35),ly=Math.max(25,marker.y-25);ctx.beginPath();ctx.moveTo(marker.x+10,marker.y-8);ctx.lineTo(lx,ly);ctx.stroke();ctx.font='bold 24px Arial';ctx.fillStyle='#0c6083';ctx.fillText(marker.code,lx+3,ly-4);}
 return canvas.toDataURL('image/png');
}
export async function createFertiliserPdf(report,{map,inset,layer,generatedAt=new Date()}){
 const {jsPDF}=await import('jspdf');const pdf=new jsPDF({orientation:'landscape',unit:'pt',format:'a4',compress:true});
 const W=pdf.internal.pageSize.getWidth(),H=pdf.internal.pageSize.getHeight(),M=36,I=W-72;
 const text=(s,x,y,size=9,bold=false,color=green)=>{pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(color);pdf.text(clean(s),x,y);};
 const para=(s,x,y,width,size=8)=>{pdf.setFont('helvetica','normal');pdf.setFontSize(size);pdf.setTextColor(muted);const lines=pdf.splitTextToSize(clean(s),width);pdf.text(lines,x,y,{lineHeightFactor:1.4});return lines.length*size*1.4;};
 const box=(x,y,w,h)=>{pdf.setFillColor(pale);pdf.setDrawColor(border);pdf.roundedRect(x,y,w,h,5,5,'FD');};
 const header=title=>{pdf.setFillColor(green);pdf.rect(0,0,W,8,'F');text('MapIntel',M,35,17,true);text('ESTATE INTELLIGENCE',M+95,34,8,true,muted);text(title,M,65,21,true);};
 const newPage=title=>{pdf.addPage();header(title);};
 header('Annual block fertiliser');
 text(`${report.estateName} / ${report.block} / ${report.product}`,M,85,9,true,muted);
 text(`Year: ${report.year} | Division: ${report.division} | Selected measure: ${report.metric==='bags'?'50 kg bag equivalents':report.metric==='perHa'?report.baseUnit+' per mapped hectare':'Quantity ('+report.baseUnit+')'}`,M,101,8.5);
 const kpis=[['Fertiliser quantity',`${number(report.quantity)} ${report.baseUnit}`],['50 kg bag equivalents',report.solid?number(report.quantity==null?null:report.quantity/50):'Not applicable'],['Fertiliser per palm',report.solid?`${number(report.kgPerPalm)} kg/palm`:'Not applicable'],['Production yield',`${number(report.mtPerHa,3)} MT/ha`],['Mapped polygons',String(report.blocks.length)],['Mapped area',`${number(report.area)} ha`]];
 const kw=(I-40)/6;kpis.forEach(([label,value],i)=>{const x=M+i*(kw+8);box(x,112,kw,48);text(label,x+8,127,7.6,false,muted);text(value,x+8,147,value.length>17?11:15,true);});
 // Fit the complete captured viewport without stretching or cropping its selected block.
 box(M,172,I,307);const scale=Math.min(I/map.width,307/map.height),mw=map.width*scale,mh=map.height*scale;
 pdf.addImage(map.image,'JPEG',M+(I-mw)/2,172+(307-mh)/2,mw,mh);
 pdf.setFillColor('#ffffff');pdf.setDrawColor(border);pdf.roundedRect(M+9,181,155,143,5,5,'FD');text('ESTATE REFERENCE',M+17,196,8,true);text(report.estateName,M+17,207,7,false,muted);pdf.addImage(inset,'PNG',M+15,211,139,93);text('N',M+146,220,7,true);pdf.setDrawColor(green);pdf.setLineWidth(.7);pdf.line(M+148,224,M+148,234);pdf.line(M+148,224,M+146,227);pdf.line(M+148,224,M+150,227);text(`${report.blocks.length===1?report.block:report.blocks.length+' selected blocks'} highlighted in blue`,M+17,314,6.8,false,muted);
 // The map canvas excludes browser controls; retain a concise analysis legend and attribution.
 const bands=layer?.bands||[];const columns=10;bands.forEach((band,i)=>{const x=M+(i%columns)*(I/columns),y=493+Math.floor(i/columns)*12;pdf.setFillColor(band.color);pdf.rect(x,y-6,7,7,'F');text(band.label,x+10,y,6.5,false,muted);});
 text(`Map colours: ${layer?.unit||report.baseUnit} | Current map viewport | Basemap: OpenStreetMap contributors / selected imagery provider`,M,Math.max(522,493+Math.ceil(bands.length/columns)*12),7,false,muted);
 para(report.unitBasis||'Quantity basis follows the source analysis.',M,547,I,7.5);
 newPage('Annual trends & supporting values');text(`${report.estateName} / ${report.block} / ${report.product}`,M,85,9,true,muted);
 const chart=(key,title,color,top)=>{
  const vals=report.rows.map(r=>r[key]),max=Math.max(1,...vals.filter(Number.isFinite))*1.2,left=M+32,right=440,bottom=top+84,plotTop=top+16;
  text(title,M,top,9,true,color);
  for(const t of [0,.5,1]){const y=bottom-t*(bottom-plotTop);pdf.setDrawColor(border);pdf.setLineWidth(.4);pdf.line(left,y,right,y);text(number(max*t,max<20?1:0),M,y+2,6,false,muted);}
  let prev=null;report.rows.forEach((r,i)=>{const x=left+i*(right-left)/Math.max(1,report.rows.length-1),v=r[key],partial=key==='rainfall'?r.rainfallPartial:r.partial;text(String(r.year)+(partial?'*':''),x-9,bottom+12,6,false,muted);if(!Number.isFinite(v)){prev=null;return;}const y=bottom-v/max*(bottom-plotTop);pdf.setDrawColor(color);pdf.setFillColor(color);pdf.setLineWidth(1.5);if(prev&&!partial)pdf.line(prev.x,prev.y,x,y);pdf.circle(x,y,2,'F');if(String(r.year)===String(report.year))text(number(v,key==='mtPerHa'?3:key==='rainfall'?0:2),x-24,y-7,8,true,color);prev=partial?null:{x,y};});
 };
 chart('kgPerPalm','Fertiliser intensity / kg per palm','#a26616',112);chart('mtPerHa','Production / MT per effective hectare',green,225);chart('rainfall','Estate rainfall / mm','#286fa1',338);
 // A bounded values table; longer histories continue on subsequent pages.
 const drawRows=(rows,start=112)=>{const x=472,cols=[x+5,x+49,x+115,x+180,x+247];text('Annual values',x,start,11,true);pdf.setFillColor(green);pdf.rect(x,start+10,W-M-x,22,'F');['Year',`Qty (${report.metric==='bags'?'bag eq.':report.metric==='perHa'?report.baseUnit+'/ha':report.baseUnit})`,'Kg/palm','MT/ha','Rain mm'].forEach((s,i)=>text(s,cols[i],start+24,6.6,true,'#ffffff'));
 rows.forEach((r,i)=>{const y=start+49+i*23;const selected=String(r.year)===String(report.year);if(selected){pdf.setFillColor(pale);pdf.rect(x,y-13,W-M-x,23,'F');}const cells=[String(r.year)+(r.partial||r.rainfallPartial?'*':''),number(r.quantity),number(r.kgPerPalm),number(r.mtPerHa,3),number(r.rainfall,0)];cells.forEach((s,j)=>text(s,cols[j],y,7.3,selected));pdf.setDrawColor(border);pdf.line(x,y+6,W-M,y+6);});};
 drawRows(report.rows.slice(0,12));
 para('Missing values remain gaps. Rainfall is estate-level context. * marks partial-year coverage.',472,449,W-M-472,8);
 pdf.setDrawColor(border);pdf.line(M,478,W-M,478);text('Calculation & source notes',M,493,10,true);
 para('Kg/Palm = selected fertiliser kg / current block palms. MT/Ha = (recorded FFB tonnes + block-attributed loose-fruit tonnes) / effective hectares. Mapped area is not treated area. 50 kg bag equivalents are not original pack counts.',M,510,I*.54,8);
 const sourceNote=`Source: ${report.sources.map(s=>s.file).join('; ')}. Prepared: ${report.asOf||'Not supplied'}. Rainfall is estate-level context; reported totals retained. ${report.unmappedCount} source block-year records in this year/division have no confirmed map link and are excluded from map totals.`;
 const sourceLines=pdf.splitTextToSize(clean(sourceNote),I*.43);if(sourceLines.length*7.4*1.4<=45)para(sourceNote,M+I*.57,510,I*.43,7.4);else{para('Full source and coverage notes continue on the next page.',M+I*.57,510,I*.43,8);newPage('Sources & coverage');para(sourceNote,M,100,I,9);}

 for(let offset=12;offset<report.rows.length;offset+=17){newPage('Annual values - continued');drawRows(report.rows.slice(offset,offset+17));}
 // Include every matching mapped block rather than silently exporting only a grid page.
 if(report.blocks.length>1){for(let offset=0;offset<report.blocks.length;offset+=19){newPage('Mapped block quantities');text(`${report.year} | ${report.division} | ${report.product}`,M,87,9);const widths=[M+6,M+135,M+430,M+590];['Map block','Source block / division','Selected quantity','Map ha'].forEach((s,i)=>text(s,widths[i],114,9,true));report.blocks.slice(offset,offset+19).forEach((r,i)=>{const y=136+i*21;[r.mapBlockCode,`${r.sourceBlocks.join(' + ')} / ${r.divisions.join(', ')}`,number(r.value),number(r.mapHa)].forEach((s,j)=>text(s,widths[j],y,8));});}}
 const count=pdf.getNumberOfPages(),stamp=generatedAt.toLocaleDateString('en-GB',{timeZone:'Asia/Kuala_Lumpur',day:'numeric',month:'long',year:'numeric'});
 for(let i=1;i<=count;i++){pdf.setPage(i);pdf.setDrawColor(border);pdf.line(M,H-29,W-M,H-29);text(`${report.estateName} | ${report.block} | Generated ${stamp}`,M,H-16,7.5,false,muted);text(`${i} / ${count}`,W-M-25,H-16,7.5,false,muted);}
 pdf.setProperties({title:`${report.estateName} - ${report.block} - Annual fertiliser ${report.year}`,author:'MapIntel'});return pdf;
}
