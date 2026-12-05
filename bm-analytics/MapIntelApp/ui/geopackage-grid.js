import Projection from 'ol/proj/Projection.js';
import {addProjection,addCoordinateTransforms,fromLonLat,toLonLat,get as getProjection} from 'ol/proj.js';
import TileGrid from 'ol/tilegrid/TileGrid.js';
// A pixel-space projection preserves independent longitude/latitude pixel sizes.
// Treating both pixel sizes as one angular resolution would vertically shift imagery.
export function geographicPixelTransforms(pyramid){
 const [lon,lat]=pyramid.origin,[dx,dy]=pyramid.pixelSize;
 if(![lon,lat,dx,dy].every(Number.isFinite)||dx<=0||dy<=0)throw Error('Invalid raster georeferencing');
 return {toGeographic:([x,y])=>[lon+x*dx,lat+y*dy],fromGeographic:([x,y])=>[(x-lon)/dx,(y-lat)/dy]};
}
export function geoPackageGrid(id,pyramid){
 const transforms=geographicPixelTransforms(pyramid),code='BM-GPKG-'+id+'-'+pyramid.sha256.slice(0,12);
 const max=pyramid.levels.at(-1),extent=[0,-max.rows*256,max.cols*256,0];
 let projection=getProjection(code);
 if(!projection){projection=new Projection({code,units:'pixels',extent,metersPerUnit:111319.49079327358*pyramid.pixelSize[0]});addProjection(projection);addCoordinateTransforms(projection,'EPSG:4326',transforms.toGeographic,transforms.fromGeographic);addCoordinateTransforms(projection,'EPSG:3857',c=>fromLonLat(transforms.toGeographic(c)),c=>transforms.fromGeographic(toLonLat(c)));}
 const tileGrid=new TileGrid({origin:[0,0],extent,resolutions:pyramid.levels.map(l=>2**(pyramid.maxZoom-l.zoom)),sizes:pyramid.levels.map(l=>[l.cols,l.rows]),tileSize:256});
 return {projection,tileGrid};
}
