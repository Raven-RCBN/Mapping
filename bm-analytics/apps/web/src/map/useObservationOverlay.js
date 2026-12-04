import {useEffect,useState} from 'react';
import VectorLayer from 'ol/layer/Vector.js';import VectorSource from 'ol/source/Vector.js';import GeoJSON from 'ol/format/GeoJSON.js';import {Style,Circle,Fill,Stroke,Text} from 'ol/style.js';
import {api} from '../api';
export default function useObservationOverlay(mapRef,estateId,enabled,offline){
 const [notice,setNotice]=useState('');
 useEffect(()=>{const map=mapRef.current;if(!map||!enabled||!estateId){setNotice('');return;}if(offline){setNotice('Field observations require a connection; saved imagery is still available.');return;}
 const controller=new AbortController();let layer;setNotice('Loading supplied pest/disease observations…');
 api.get('/estate-maps/observations/map',{params:{estateId},signal:controller.signal}).then(({data})=>{if(controller.signal.aborted)return;layer=new VectorLayer({source:new VectorSource({features:new GeoJSON().readFeatures(data,{featureProjection:'EPSG:3857'})}),style:f=>new Style({image:new Circle({radius:7,fill:new Fill({color:f.get('status')==='confirmed'?'#b02d35':f.get('status')==='resolved'?'#3d7854':'#c99225'}),stroke:new Stroke({color:'#fff',width:2})}),text:new Text({text:`${f.get('blockName')} · ${f.get('category')} (${f.get('status')})`,offsetY:-15,font:'bold 11px sans-serif',fill:new Fill({color:'#263c2d'}),stroke:new Stroke({color:'#fff',width:3})})})});layer.setZIndex(55);map.addLayer(layer);setNotice(`${data.suppliedRecords} supplied observations · ${data.unlocatedRecords} without point locations. Records are not an absence-of-disease assessment.`)}).catch(e=>{if(e.code!=='ERR_CANCELED')setNotice('Field observations could not load. Your map and imagery remain available.')});
 return()=>{controller.abort();if(layer)map.removeLayer(layer)};
 },[estateId,enabled,offline]);return notice;
}
