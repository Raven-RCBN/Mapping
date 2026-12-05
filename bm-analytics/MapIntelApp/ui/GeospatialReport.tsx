import React,{useState} from 'react';
const number=(v:any)=>v==null||v===''?'Not supplied':typeof v==='number'?v.toLocaleString('en',{maximumFractionDigits:2}):String(v);
export default function GeospatialReport({data}:{data:any}){
 const reports=data?.reports||[],[reportId,setReport]=useState(reports[0]?._id||''),[query,setQuery]=useState(''),[section,setSection]=useState('inventory'),[expanded,setExpanded]=useState('');
 const report=reports.find((r:any)=>r._id===reportId),rows=(data?.rows||[]).filter((r:any)=>r.reportId===reportId&&r.recordType===section&&(!query||[r.sourceBlockCode,...(r.relatedBlockCodes||[])].some((code:string)=>code.toLowerCase().includes(query.trim().toLowerCase()))));
 return <section className="geo-report" aria-label="Geospatial Analysis"><h3>Geospatial Analysis</h3><p>Saved report measurements and observations by block.</p>{!reports.length?<p>No geospatial report saved for this estate. Sync to check for updates.</p>:<>
 <label>Survey report<select aria-label="Survey report" value={reportId} onChange={e=>{setReport(e.target.value);setExpanded('');}}>{reports.map((r:any)=><option key={r._id} value={r._id}>{r.title||r.sourceName||r._id}</option>)}</select></label>
 <p>Assessment: {report?.surveyDate} · Report: {report?.reportDate||report?.summary?.reportDate||'See source PDF'}</p><p>{report?.sourceFile}</p>
 <div role="group" aria-label="Report data"><button aria-pressed={section==='inventory'} onClick={()=>{setSection('inventory');setExpanded('');}}>Block inventory</button><button aria-pressed={section==='growth'} onClick={()=>{setSection('growth');setExpanded('');}}>Growth & observations</button></div>
 <input aria-label="Search report blocks" placeholder="Search report block, e.g. P22B2" value={query} onChange={e=>setQuery(e.target.value)}/>
 <p>{rows.length} report records · {section==='growth'?'Percentages are shares of area. Group findings apply collectively to listed blocks.':'Missing counts remain unknown.'}</p>
 {rows.map((r:any)=><article key={r._id} className="geo-report-row"><button aria-expanded={expanded===r._id} aria-label={`Open report block ${r.sourceBlockCode}`} onClick={()=>setExpanded(expanded===r._id?'':r._id)}><strong>{r.sourceBlockCode}</strong><span>{number(r.surveyAreaHa)} ha · {r.cohort} · {r.scopeType==='group'?'Group aggregate':'Block'} {expanded===r._id?'−':'+'}</span></button>{expanded===r._id&&<div>
 <p>Related inventory codes: {(r.relatedBlockCodes||[]).join(', ')}</p>
 <dl>{[['Year planted',r.plantingYear],['Reported hectares',r.surveyAreaHa],['Total palms',r.totalPalms],['Palms / ha',r.palmsPerHectare],['Palm density',r.densityCategory],['% of cohort area',r.areaSharePct]].map(([key,v])=><div key={key}><dt>{key}</dt><dd>{number(v)}</dd></div>)}</dl>
 {r.growth&&<><h4>Growth & vacancy · % area</h4><dl>{[['Optimal',r.growth.optimal],['Satisfactory',r.growth.satisfactory],['Fair',r.growth.fair],['Poor',r.growth.poor],['Very poor',r.growth.veryPoor],['Vacancy',r.growth.vacancy],['Poor + very poor',r.poorPercent],['Approx. poor area (ha)',r.estimatedPoorAreaHa],['Approx. vacant area (ha)',r.estimatedVacancyAreaHa]].map(([key,v])=><div key={key}><dt>{key}</dt><dd>{number(v)}</dd></div>)}</dl></>}
 {[...(r.observations||[]),...(r.recommendations||[]),...(r.issues||[])].map((note:string,i:number)=><p key={i}>{note}</p>)}<p>Source PDF pages: {(r.sourcePages||[]).join(', ')}. Original PDF is downloadable from the webapp’s Geospatial Analysis tab.</p><p>{r.mapBlockCode?`Division ${r.division} · CSI GeoPDF block boundary linked.`:"Historical inventory or group profile; no separate current block outline."}</p>
 </div>}</article>)}
 <details><summary>Estate findings & source differences</summary>{(report?.findings||[]).map((f:any,i:number)=><p key={i}>{typeof f==='string'?f:`${f.title||''} ${f.text||''}`}</p>)}{(report?.issues||[]).map((f:any,i:number)=><p key={i}>{typeof f==='string'?f:`${f.title||''} ${f.text||''}`}</p>)}</details>
 </>}</section>
}
