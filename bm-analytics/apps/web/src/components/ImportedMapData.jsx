import {useEffect,useState} from 'react';
import {api} from '../api';

function useMapData(estateId,blockCode,offline){
 const [result,setResult]=useState({loading:true});
 useEffect(()=>{
  if(offline){setResult({offline:true});return;}
  const controller=new AbortController();setResult({loading:true});
  const params={estateId,...(blockCode?{blockCode}:{})};
  Promise.all(['surveys','files','observations'].map(kind=>api.get('/estate-maps/'+kind,{params,signal:controller.signal}).then(r=>r.data))).then(([surveys,files,observations])=>{if(!controller.signal.aborted)setResult({surveys,files,observations});}).catch(error=>{if(!controller.signal.aborted)setResult({error:error.response?.data?.error||'Map data could not be loaded.'});});
  return()=>controller.abort();
 },[estateId,blockCode,offline]);
 return result;
}
const display=v=>v==null?'Not supplied':Number(v).toLocaleString(undefined,{maximumFractionDigits:2});
const fileSize=n=>n>=1e9?(n/1e9).toFixed(2)+' GB':n>=1e6?(n/1e6).toFixed(1)+' MB':n.toLocaleString()+' bytes';
const packageDate=value=>value?new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value)):'Not supplied';
function DataStatus({data}){return data.loading?<p role="status">Loading imported map data…</p>:data.offline?<p>Imported map metadata is available when connected. Saved imagery remains available offline.</p>:data.error?<p role="alert">{data.error}</p>:null;}
export function ImportedMapSummary({estateId,estateName,blockCode,offline,onOpenData}){
 const data=useMapData(estateId,blockCode,offline);
 if(!data.surveys)return <section className="imported-map-summary"><DataStatus data={data}/></section>;
 return <section className="imported-map-summary" aria-label="Imported map data"><p className="summary-scope"><strong>Imported map data</strong> · {estateName}{blockCode?' · Group '+blockCode:' · All groups'} <small>Independent of activity-date filters</small></p><div className="stats">
 {[['Map groups',data.surveys.total,'map-surveys','Coverage, resolution and map dates'],['Source files',data.files.total,'map-files','Original imagery and auxiliary metadata'],['Observations',data.observations.total,'block-observations','Review notes and recorded field findings']].map(([title,count,tab,note])=><article key={tab}><div><span>{title}</span><strong>{count.toLocaleString()}</strong><p>{note}</p><button className="text-button" onClick={()=>onOpenData(tab,blockCode)}>View {title.toLowerCase()} ↗</button></div></article>)}
 <article><div><span>Management boundaries</span><strong className="map-data-missing">Unverified</strong><p>Coverage outlines are available. Surveyed boundaries and planted areas need confirmation.</p></div></article></div></section>;
}
export function ImportedBlockInformation({estateId,code,estateName,onClose,offline,onOpenData}){
 const data=useMapData(estateId,code,offline),survey=data.surveys?.items[0];
 return <section className="block-info imported-block-information" aria-label="Selected group map data"><div className="block-info-heading"><strong>Map data · {code} <small>· {estateName}</small></strong><button aria-label="Hide block information" onClick={onClose}>×</button></div>{onOpenData&&<div className="row-actions"><button className="button" onClick={()=>onOpenData('map-surveys',code)}>Open group data tables ↗</button><button className="text-button" onClick={()=>onOpenData('pest-disease',code)}>Pest & disease records ↗</button></div>}<DataStatus data={data}/>
 {survey&&<><p className="source-note">Imagery source group · management boundary unverified</p><dl className="block-facts">{[['Approx. image coverage',display(survey.imageryFootprintHa)+' ha'],['Encoded image grid',display(survey.encodedGridCmX)+' × '+display(survey.encodedGridCmY)+' cm/pixel'],['Coordinate system',survey.crs],['Image tiles',display(survey.tileCount)],['Package metadata date',packageDate(survey.metadataTimestamp)],['Flight / survey date',survey.acquisitionDate||'Not supplied']].map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl><p className="map-data-caution">Image coverage is approximate and is not planted or surveyed area. Pixel size is not a verified positional-accuracy measurement.</p>
 <h4>Source files ({data.files.total})</h4><ul className="map-source-list">{data.files.items.map(file=><li key={file.id}><a href={'/api/EstateAtlas/estate-maps/files/'+file.id+'/download?estateId='+encodeURIComponent(estateId)}>{file.filename}</a><small>{fileSize(file.bytes)} · {file.metadataOnly?'Metadata only; no TIFF image':'Original colour imagery'}</small></li>)}</ul>
 <h4>Block / group observations ({data.observations.total})</h4>{data.observations.items.map(note=><div className="map-review-note" key={note.id}><strong>{note.category.replaceAll('_',' ')} · {note.status}</strong><p>{note.observation}</p></div>)}{!data.observations.total&&<p>No observation records supplied for this group.</p>}
 <p className="map-data-caution">These files supply aerial imagery and map metadata. Planting, production, palm counts and pest/disease diagnoses require separate records.</p>
 </>}
 </section>;
}
