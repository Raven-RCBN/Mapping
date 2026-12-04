"""Inspect supplied raster GeoPackages; emit private import records and coverage previews.
Original files are read-only. Coverage outlines/areas are imagery footprints, NOT survey boundaries.
Requires Pillow, numpy, pyproj, shapely. Outputs must stay outside Git.
"""
from pathlib import Path
import argparse,sqlite3,hashlib,json,io,zipfile,re,datetime
import xml.etree.ElementTree as ET
from PIL import Image
import numpy as np
from shapely.geometry import box,mapping
from shapely.ops import unary_union,transform
from pyproj import Geod
parser=argparse.ArgumentParser();parser.add_argument('--sources',nargs='+',required=True);parser.add_argument('--archives',nargs='*',default=[]);parser.add_argument('--review-notes');parser.add_argument('--output',required=True);parser.add_argument('--estate-id',required=True);args=parser.parse_args()
if not re.fullmatch('[a-zA-Z0-9-]{1,80}',args.estate_id):raise ValueError('Invalid estate ID')
out=Path(args.output);(out/'overviews').mkdir(parents=True,exist_ok=True);geod=Geod(ellps='WGS84');groups=[];files=[];features=[]
def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for chunk in iter(lambda:f.read(4*1024*1024),b''):h.update(chunk)
 return h.hexdigest()
for name in args.sources:
 p=Path(name);c=sqlite3.connect(p.as_uri()+'?mode=ro',uri=True);c.row_factory=sqlite3.Row
 contents=c.execute('select * from gpkg_contents').fetchall()
 if len(contents)!=1 or contents[0]['data_type']!='tiles':raise ValueError('Expected one raster tile layer')
 v=dict(contents[0]);block=re.search(r'Blok ([A-Z])',v['identifier']).group(1);q='"'+v['table_name'].replace('"','""')+'"';matrix=[dict(r) for r in c.execute('select * from gpkg_tile_matrix order by zoom_level')];ms=dict(c.execute('select * from gpkg_tile_matrix_set').fetchone());stored=[dict(r) for r in c.execute('select zoom_level,count(*) count from '+q+' group by zoom_level')];storedzooms={r['zoom_level'] for r in stored};maxzoom=max(storedzooms);minzoom=min(storedzooms);high=next(m for m in matrix if m['zoom_level']==maxzoom);low=next(m for m in matrix if m['zoom_level']==minzoom)
 if ms['srs_id']!=4326 or low['matrix_width']!=64 or low['matrix_height']!=64:raise ValueError('Unexpected raster grid; review before importing')
 canvas=Image.new('RGBA',(2048,2048),(0,0,0,0))
 for r in c.execute('select tile_column,tile_row,tile_data from '+q+' where zoom_level=?',(minzoom,)):
  im=Image.open(io.BytesIO(r['tile_data'])).convert('RGBA');a=np.array(im);a[:,:,3]=np.where(np.any(a[:,:,:3]!=0,axis=2),a[:,:,3],0);im=Image.fromarray(a);canvas.alpha_composite(im.resize((32,32),Image.Resampling.LANCZOS),(r['tile_column']*32,r['tile_row']*32))
 overview='overviews/group-'+block+'.webp';canvas.save(out/overview,'WEBP',quality=85,method=5)
 # Approximate footprint from alpha/no-data mask; deliberately never populate surveyed area.
 mask=np.array(canvas.getchannel('A').resize((1024,1024),Image.Resampling.NEAREST))>0;rects=[]
 for y,row in enumerate(mask):
  padded=np.r_[False,row,False].astype('int8');starts=np.flatnonzero(np.diff(padded)==1);ends=np.flatnonzero(np.diff(padded)==-1)
  rects.extend(box(int(a),-y-1,int(b),-y) for a,b in zip(starts,ends))
 raw=unary_union(rects);dx=(ms['max_x']-ms['min_x'])/1024;dy=(ms['max_y']-ms['min_y'])/1024
 geom=transform(lambda x,y,z=None:(ms['min_x']+np.array(x)*dx,ms['max_y']+np.array(y)*dy),raw).simplify(min(dx,dy)/3,preserve_topology=True)
 if not geom.is_valid:raise ValueError('Invalid imagery coverage geometry')
 footprintHa=abs(geod.geometry_area_perimeter(geom)[0])/10000
 sourceid=args.estate_id+'-'+block+'-gpkg';assetid=args.estate_id+'-'+block+'-imagery';prefix='estates/'+args.estate_id+'/'
 digest=sha(p);metaLat=(v['min_y']+v['max_y'])/2;metaLon=(v['min_x']+v['max_x'])/2;xm=geod.inv(metaLon,metaLat,metaLon+high['pixel_x_size'],metaLat)[2];ym=geod.inv(metaLon,metaLat,metaLon,metaLat+high['pixel_y_size'])[2]
 group={'blockCode':block,'id':args.estate_id+'-'+block,'groupKind':'imagery_source_group','boundaryStatus':'Unverified — imagery coverage only','sourceFileId':sourceid,'assetId':assetid,'crs':'EPSG:4326','gridWidthPx':round((v['max_x']-v['min_x'])/high['pixel_x_size']),'gridHeightPx':round((v['max_y']-v['min_y'])/high['pixel_y_size']),'pixelSizeXm':xm,'pixelSizeYm':ym,'encodedGridCmX':round(xm*100,4),'encodedGridCmY':round(ym*100,4),'extent':[v['min_x'],v['min_y'],v['max_x'],v['max_y']],'metadataTimestamp':v['last_change'],'acquisitionDate':None,'vectorLayerCount':c.execute('select count(*) from gpkg_geometry_columns').fetchone()[0],'storedZoomLevels':sorted(storedzooms),'tileCount':sum(r['count'] for r in stored),'surveyedAreaHa':None,'palmCount':None,'imageryFootprintHa':round(footprintHa,2),'footprintMethod':'Approximate alpha/no-data footprint at 1/1024 full matrix width; not cadastral or planted area','notes':'Source group label only; management block identity, surveyed boundaries, acquisition date, planted area and palm count require verification. Encoded pixel grid is not a positional accuracy statement.','overview':overview,'overviewSha256':sha(out/overview),'rasterPyramid':{'path':prefix+'source/'+p.name,'overviewPath':prefix+overview,'table':v['table_name'],'sha256':digest,'origin':[ms['min_x'],ms['max_y']],'pixelSize':[high['pixel_x_size'],high['pixel_y_size']],'maxZoom':maxzoom,'levels':[{'zoom':m['zoom_level'],'cols':m['matrix_width'],'rows':m['matrix_height'],'synthetic':m['zoom_level'] not in storedzooms} for m in matrix]},'overviewBounds':[[ms['min_y'],ms['min_x']],[ms['max_y'],ms['max_x']]]}
 groups.append(group);files.append({'id':sourceid,'blockCode':block,'surveyGroupId':group['id'],'filename':p.name,'format':'GeoPackage raster','filePath':prefix+'source/'+p.name,'bytes':p.stat().st_size,'sha256':digest,'metadataOnly':False,'notes':'Original colour imagery; contains no vector block boundaries or confirmed pest/disease table.','metadata':{'rasterLayer':v['table_name'],'storedLevels':stored,'sourceMetadataTimestamp':v['last_change'],'crs':'EPSG:4326'}})
 features.append({'type':'Feature','geometry':mapping(geom),'properties':{'blockName':block,'Block_No':block,'sourceGroup':block,'approximate':True,'boundaryType':'imagery_coverage','boundaryStatus':'unverified','label':'Group '+block+' — imagery coverage only'}});c.close();print('Prepared group '+block+' with source SHA256 and approximate imagery footprint',flush=True)
for name in args.archives:
 p=Path(name)
 with zipfile.ZipFile(p) as z:
  if z.testzip():raise ValueError('Archive checksum failed')
  members=z.infolist()
  if len(members)!=1 or not members[0].filename.endswith('.aux.xml'):raise ValueError('Unexpected archive content; review before importing')
  member=members[0];block=re.search(r'Blok ([A-Z])',member.filename).group(1);xml=ET.fromstring(z.read(member));stats=[{'band':int(b.attrib['band']),'statistics':{x.attrib['key']:float(x.text) for x in b.findall('./Metadata/MDI')}} for b in xml.findall('PAMRasterBand')]
  files.append({'id':args.estate_id+'-'+block+'-aux-zip','blockCode':block,'surveyGroupId':args.estate_id+'-'+block,'filename':p.name,'format':'ZIP auxiliary metadata','filePath':'estates/'+args.estate_id+'/source/'+p.name,'bytes':p.stat().st_size,'sha256':sha(p),'metadataOnly':True,'archiveMemberName':member.filename,'metadata':{'bands':stats,'tiffImages':0},'notes':'Auxiliary colour/alpha image statistics only; no TIFF image. Valid pixel percentages are not crop-health or disease percentages.'})
manifest={'estateId':args.estate_id,'name':'Alaf Baru','preparedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewNotes':json.loads(Path(args.review_notes).read_text()) if args.review_notes else {},'groups':groups,'sourceFiles':files,'coverage':{'type':'FeatureCollection','features':features}}
(out/'import-manifest.json').write_text(json.dumps(manifest,indent=2));(out/'coverage.geojson').write_text(json.dumps(manifest['coverage']));print('Private import manifest ready: '+str(out/'import-manifest.json'),flush=True)
