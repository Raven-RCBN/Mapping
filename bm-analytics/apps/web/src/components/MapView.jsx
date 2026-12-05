import {focusEstateMap} from "../map-navigation";
import useObservationOverlay from '../map/useObservationOverlay';
import {geoPackageGrid} from '../map/geopackage-grid';
import useSurveyOverlay from '../map/useSurveyOverlay';
import useMapFocus from '../map/useMapFocus';
import GpsNavigation from './GpsNavigation';
import { createPortal } from "react-dom";
import Overlay from "ol/Overlay";
import MapActivityPopup from "./MapActivityPopup";
import {BlockInformation} from "./DataTables";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Map from "ol/Map";
import View from "ol/View";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import ImageLayer from "ol/layer/Image";
import VectorLayer from "ol/layer/Vector";
import TileLayer from "ol/layer/Tile";
import ImageStatic from "ol/source/ImageStatic";
import ImageWMS from "ol/source/ImageWMS";
import VectorSource from "ol/source/Vector";
import OSM from "ol/source/OSM";
import XYZ from "ol/source/XYZ";
import TileGrid from "ol/tilegrid/TileGrid";
import GeoJSON from "ol/format/GeoJSON";
import { fromLonLat, toLonLat, transformExtent } from "ol/proj";
import { isEmpty, getCenter } from "ol/extent";
import { Style, Fill, Stroke, Text, Circle as CircleStyle } from "ol/style";
import "ol/ol.css";
import { patch } from "../store";
import { imageBlob, authorisedFile, apiBase } from "../api";
import { imagesAt, types, label } from "../../../../packages/shared/timeline";
import { exactCoordinates } from "../../../../packages/shared/activities.js";
import { recordKey } from "../../../../packages/shared/mapped-records.js";
import {
  linkedFeatures,
  spreadPositions,
} from "../../../../packages/shared/map-placement.js";
import { gisLayerTypes, gisStyle } from "../map/gisLayers.js";
import {fertiliserColour,fertiliserColours} from '../../../../packages/shared/hts-analysis.js';
const geo = new GeoJSON();
const featuresOf = (json) =>
  geo.readFeatures(json, {
    dataProjection: "EPSG:4326",
    featureProjection: "EPSG:3857",
  });
export default function MapView({
  rows,
  pageOffset = 0,
  requestedRecord,
  onImport,
  onOffline,
  onOpenMapData,
  productionHighlights = [],
  analyticsHighlights = null,
}) {
  const state = useSelector((s) => s),
    dispatch = useDispatch(),
    host = useRef(),
    mapRef = useRef(),
    roadRef = useRef(),
    overlayRef = useRef(),
    pointsRef = useRef([]),
    popupElement = useMemo(() => document.createElement("div"), []),
    [popup, setPopup] = useState(null),
    fitRef = useRef(""),
    openingFitRef = useRef(null),
    analyticsFitRef = useRef(null),
    [notice, setNotice] = useState(""),
    [split, setSplit] = useState(50),
    [collapsed, setCollapsed] = useState(innerWidth < 600),
    [sample, setSample] = useState(null),
    [blockDetailsOpen,setBlockDetailsOpen]=useState(true);
  const { data, selected, date, base, terrain, override, compare } = state;
  const blockSelection=state.selectedBlock||(state.block!=="all"?state.block:null);
  useMapFocus(mapRef,data.estates,selected,analyticsHighlights,blockSelection);
  const surveyOverlay=useSurveyOverlay(mapRef,analyticsHighlights?.kind==='geospatial'?analyticsHighlights.raster:null,data.offline);
  const closeBlock=()=>setBlockDetailsOpen(false);
  const blockDestination=useMemo(()=>{
    if(!blockSelection)return null;
    const [estateId,code]=blockSelection.split('::');
    const feature=data.estates.find(e=>e.id===estateId)?.boundary?.features?.find(f=>(f.properties?.blockName||f.properties?.Block_No)===code);
    if(!feature)return null;
    const rendered=featuresOf({type:'FeatureCollection',features:[feature]})[0];
    if(!rendered)return null;
    const point=toLonLat(getCenter(rendered.getGeometry().getExtent()));
    return {longitude:point[0],latitude:point[1],label:code,approximate:feature.geometry.type==='Point'||feature.properties?.approximate===true};
  },[blockSelection,data.estates]);
  const images = imagesAt(
      state.data.paged ? state.mapAssets || [] : data.assets,
      selected,
      date,
      override
    ),
    estates = data.estates.filter((e) => selected.includes(e.id));
  const referenceImages = (data.paged ? state.mapAssets || [] : data.assets).filter(
    (a) => selected.includes(a.estateId) && a.kind === "reference-image" && a.layerType !== "canopy-status"
  );
  const csiImages=(data.paged ? state.mapAssets || [] : data.assets).filter(a=>selected.includes(a.estateId)&&a.layerType==="canopy-status");
  const gisAssets = (data.paged ? state.mapAssets || [] : data.assets).filter(
    (a) => selected.includes(a.estateId) && a.kind === "vector"
  );
  const availableGisTypes = Object.entries(gisLayerTypes).filter(([type]) =>
    gisAssets.some((a) => a.layerType === type)
  );
  const gisCache = useRef(new globalThis.Map());
  useEffect(() => {
    const initialSource = new VectorSource({
      features: estates.flatMap((e) =>
        featuresOf(e.boundary || { type: "FeatureCollection", features: [] })
      ),
    });
    const extent = initialSource.getExtent();
    const road = new TileLayer({
      source: new OSM(),
      visible: base === "road" && !data.offline,
    });
    roadRef.current = road;
    const map = new Map({
      target: host.current,
      layers: [road],
      view: new View({
        center: isEmpty(extent) ? [0, 0] : getCenter(extent),
        zoom: 2,
      }),
    });
    if (!isEmpty(extent))
      map.getView().fit(extent, { padding: [28, 28, 28, 28], maxZoom: 16 });
    initialSource.dispose();
    mapRef.current = map;
    const overlay = new Overlay({
      element: popupElement,
      className: "ol-overlay-container ol-selectable map-detail-overlay",
      positioning: "bottom-center",
      offset: [0, -22],
      autoPan: { animation: { duration: 160 }, margin: 16 },
      stopEvent: true,
    });
    map.addOverlay(overlay);
    overlayRef.current = overlay;
    const popupResize = new ResizeObserver(() => {
      if (overlay.getPosition())
        overlay.panIntoView({ animation: { duration: 160 }, margin: 16 });
    });
    popupResize.observe(popupElement);
    let manualNavigation=false;
    const manual=()=>{manualNavigation=true;};
    map.on('pointerdrag',manual);
    host.current.addEventListener('wheel',manual,{passive:true});
    const ro = new ResizeObserver(() => {
      map.updateSize();
      popupElement.style.setProperty('--map-popup-width',`${Math.max(160,(map.getSize()?.[0]||320)-40)}px`);
      if(!manualNavigation&&openingFitRef.current)map.getView().fit(openingFitRef.current.extent,{padding:[28,28,28,28],maxZoom:openingFitRef.current.maxZoom});
      if(overlay.getPosition())overlay.panIntoView({animation:{duration:160},margin:16});
    });
    ro.observe(host.current);
    return () => {
      ro.disconnect();
      host.current?.removeEventListener('wheel',manual);
      map.un('pointerdrag',manual);
      popupResize.disconnect();
      map.setTarget(null);
      map.dispose();
    };
  }, []);
  const imageryOnly=estates.some(e=>selected.includes(e.id)&&e.boundaryStatus==='imagery_coverage_unverified');
  const observationNotice=useObservationOverlay(mapRef,selected.length===1?selected[0]:null,state.showPestDisease===true,data.offline);
  useEffect(() => {
    const map=mapRef.current;
    const previous=analyticsFitRef.current;
    const fitChanged=!previous||previous.highlights!==analyticsHighlights||previous.estates!==data.estates||previous.offline!==data.offline;
    analyticsFitRef.current={highlights:analyticsHighlights,estates:data.estates,offline:data.offline};
    if(!map||!analyticsHighlights||data.offline)return;
    const choropleth=analyticsHighlights.kind==='fertiliser';
    const codes=new Set(analyticsHighlights.blockCodes);
    const features=featuresOf({type:'FeatureCollection',features:data.estates.filter(e=>e.id===analyticsHighlights.estateId).flatMap(e=>(e.boundary?.features||[]).filter(f=>choropleth||codes.has(f.properties?.blockName||f.properties?.Block_No)).map(f=>({...f,properties:{...f.properties,blockName:f.properties?.blockName||f.properties?.Block_No,estateId:e.id,estateName:e.name}})))});
    const source=new VectorSource({features});
    const layer=new VectorLayer({source,zIndex:25,style:choropleth?f=>{
      const code=f.get('blockName'),chosen=state.selectedBlock===`${f.get('estateId')}::${code}`;
      return new Style({
        image:state.showBoundaries?new CircleStyle({radius:chosen?10:8,fill:new Fill({color:fertiliserColour(analyticsHighlights.values[code],analyticsHighlights.max,analyticsHighlights.bands)+'dd'}),stroke:new Stroke({color:chosen?'#e0951c':'#fff',width:chosen?3:2})}):undefined,
        stroke:state.showBoundaries?new Stroke({color:chosen?'#e0951c':'#456b59',width:chosen?4:1}):undefined,
        fill:state.showBoundaries?new Fill({color:fertiliserColour(analyticsHighlights.values[code],analyticsHighlights.max,analyticsHighlights.bands)+'dd'}):undefined,
        text:state.showLabels?new Text({text:code,font:'12px sans-serif',fill:new Fill({color:'#173f2d'}),stroke:new Stroke({color:'#fff6db',width:3})}):undefined,
      });
    }:f=>new Style({image:new CircleStyle({radius:8,fill:new Fill({color:analyticsHighlights.colors?.[f.get('blockName')]||'#7c3aed'}),stroke:new Stroke({color:'#fff',width:2})}),stroke:new Stroke({color:analyticsHighlights.colors?.[f.get('blockName')]||'#6d28d9',width:3}),fill:new Fill({color:(analyticsHighlights.colors?.[f.get('blockName')]||'#7c3aed')+'52'})})});
    map.addLayer(layer);
    if(!choropleth&&fitChanged&&!isEmpty(source.getExtent()))map.getView().fit(source.getExtent(),{padding:[65,65,65,65],maxZoom:16,duration:200});
    return()=>{map.removeLayer(layer);layer.dispose();source.dispose();};
  },[analyticsHighlights,data.estates,data.offline,state.selectedBlock,state.showBoundaries,state.showLabels]);
  // Keep selection above thematic/GIS layers without rebuilding imagery or refitting.
  useEffect(() => {
    const map=mapRef.current;
    if(!map||!state.selectedBlock)return;
    const features=featuresOf({type:'FeatureCollection',features:data.estates
      .filter(estate=>selected.includes(estate.id))
      .flatMap(estate=>(estate.boundary?.features||[])
        .filter(feature=>`${estate.id}::${feature.properties?.blockName||feature.properties?.Block_No}`===state.selectedBlock)
        .map(feature=>({...feature,properties:{...feature.properties,
          blockName:feature.properties?.blockName||feature.properties?.Block_No,estateId:estate.id}})))});
    if(!features.length)return;
    const source=new VectorSource({features});
    const layer=new VectorLayer({source,zIndex:40,style:[
      new Style({stroke:new Stroke({color:'#ffffff',width:7})}),
      new Style({image:new CircleStyle({radius:11,stroke:new Stroke({color:'#0369a1',width:4}),fill:new Fill({color:'#fff'})}),stroke:new Stroke({color:'#0369a1',width:4}),fill:analyticsHighlights?undefined:new Fill({color:'rgba(3,105,161,0.12)'})}),
    ]});
    map.addLayer(layer);
    return()=>{map.removeLayer(layer);layer.dispose();source.dispose();};
  },[state.selectedBlock,data.estates,selected,analyticsHighlights]);
  useEffect(() => {
    roadRef.current?.setVisible(base === "road" && !data.offline);
  }, [base, data.offline]);
  useEffect(()=>{setPopup(null);setBlockDetailsOpen(true);},[blockSelection]);
  // A new analysis replaces the previous map inspection; later explicit clicks can inspect its results.
  useEffect(()=>{
    if(!analyticsHighlights)return;
    dispatch(patch({selectedBlock:null,block:'all'}));
    setPopup(null);
    setBlockDetailsOpen(false);
    overlayRef.current?.setPosition(undefined);
  },[analyticsHighlights,dispatch]);
  useEffect(()=>{
    if(!blockSelection||!blockDetailsOpen||popup)return;
    const dismiss=e=>{if(e.key==='Escape')setBlockDetailsOpen(false);};
    window.addEventListener('keydown',dismiss);
    return()=>window.removeEventListener('keydown',dismiss);
  },[blockSelection,blockDetailsOpen,popup]);
  useEffect(() => {
    let coordinate=popup?.coordinate;
    if(!coordinate&&blockSelection&&blockDetailsOpen){
      const [estateId,code]=blockSelection.split('::');
      const features=featuresOf({type:'FeatureCollection',features:(data.estates.find(e=>e.id===estateId)?.boundary?.features||[]).filter(f=>(f.properties?.blockName||f.properties?.Block_No)===code)});
      if(features.length)coordinate=getCenter(features[0].getGeometry().getExtent());
    }
    overlayRef.current?.setPosition(coordinate);
  }, [popup,blockSelection,blockDetailsOpen,data.estates]);
  useEffect(() => {
    if (!requestedRecord || !state.showActivities) return;
    const point = pointsRef.current.find(
      (p) => recordKey(p.record) === requestedRecord.recordKey
    );
    // Unmatched records stay in Data; do not invent a location on the map.
    if (point) setPopup(point);
    else {
      setPopup(null);
      setNotice(
        "This activity has no mapped location. Its records are available in Data."
      );
    }
  }, [requestedRecord]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    const grids = [],
      layers = [],
      urls = [];
    setNotice("");
    setSample(null);
    setPopup(null);
    pointsRef.current = [];
    const add = (layer, z) => {
      layer.setZIndex(z);
      map.addLayer(layer);
      layers.push(layer);
      return layer;
    };
    const fs = estates.flatMap((e) =>
      featuresOf({
        type: "FeatureCollection",
        features: (e.boundary?.features || []).map((f) => ({
          ...f,
          properties: { ...f.properties, estateId: e.id, estateName: e.name },
        })),
      })
    );
    const source = new VectorSource({ features: fs });
    const linked = (r) => linkedFeatures(r, data.blocks || [], fs);
    if (state.showBoundaries || state.showLabels)
      add(
        new VectorLayer({
          source,
          style: (f,res) => {
            const r = rows.find((r) => linked(r).includes(f)),
              palmWarning = productionHighlights.includes(f.get('blockName')),
              color =
                palmWarning ? '#c75c22' : base === "topography"
                  ? "#17412b"
                  : types[r?.type]?.color || "#d6bf67";
            return new Style({
              image: f.getGeometry()?.getType()==='Point' ? new CircleStyle({radius:palmWarning?8:analyticsHighlights?4:6,fill:new Fill({color:palmWarning?'#c75c22':analyticsHighlights?'#a7b5aa':'#426d53'}),stroke:new Stroke({color:'#fff',width:2})}) : undefined,
              stroke: state.showBoundaries
                ? new Stroke({ color, width: palmWarning ? 3.5 : r ? 2.4 : 1.3 })
                : undefined,
              fill: state.showBoundaries
                ? new Fill({
                    color: f.get("level")==="division"?"#00000000":
                      color +
                      Math.round(
                        (["topography", "reference", "csi"].includes(base) ? 0.04 : state.opacity / 100) *
                          255
                      )
                        .toString(16)
                        .padStart(2, "0"),
                  })
                : undefined,
              text: state.showLabels && analyticsHighlights?.kind !== 'fertiliser'
                ? new Text({
                    text: f.get("level")==='division'?(res>15?`Division ${f.get("blockName")}`:''):(res<25?f.get("blockName"):''),
                    offsetY: f.getGeometry()?.getType()==='Point' ? -13 : 0,
                    font: "12px sans-serif",
                    fill: new Fill({ color: "#173f2d" }),
                    stroke: new Stroke({ color: "#fff6db", width: 3 }),
                    overflow: false,
                  })
                : undefined,
            });
          },
        }),
        20
      );
    const focusFeatures =
      state.block !== "all"
        ? linked({
            estateId: state.block.split("::")[0],
            blockId: data.blocks.find(
              (b) => `${b.estateId}::${b.blockCode}` === state.block
            )?.id,
            recordKind: "field",
          })
        : fs;
    const focusSource = new VectorSource({ features: focusFeatures });
    const key = selected.join(",") + fs.length + state.block;
    if (key !== fitRef.current && !isEmpty(focusSource.getExtent())) {
      fitRef.current = key;
      openingFitRef.current={extent:focusSource.getExtent().slice(),maxZoom:state.block==='all'?16:19};
      map.updateSize();
      map.getView().fit(focusSource.getExtent(), {
        padding: [28, 28, 28, 28],
        maxZoom: state.block === "all" ? 16 : 19,
      });
    }
    if (state.showActivities) {
      const byBlock = new globalThis.Map();
      for (const r of rows) {
        const features = linked(r);
        // A GPS coordinate alone does not bypass the confirmed block requirement.
        if (!features.length) continue;
        const key = `${r.estateId}::${r.blockId}`;
        if (!byBlock.has(key)) byBlock.set(key, { features, rows: [] });
        byBlock.get(key).rows.push(r);
      }
      const positions = new globalThis.Map();
      for (const { features, rows: blockRows } of byBlock.values()) {
        const approximate = blockRows
          .filter((r) => !exactCoordinates(r))
          .sort((a, b) => recordKey(a).localeCompare(recordKey(b)));
        const points = spreadPositions(features, approximate.length);
        approximate.forEach((r, i) => positions.set(recordKey(r), points[i]));
        blockRows
          .filter(exactCoordinates)
          .forEach((r) =>
            positions.set(recordKey(r), fromLonLat(exactCoordinates(r)))
          );
      }
      add(
        new VectorLayer({
          source: new VectorSource({
            features: rows.flatMap((r, i) => {
              const p = positions.get(recordKey(r));
              if (!p) return [];
              pointsRef.current.push({ record: r, coordinate: p });
              const feature = new Feature({
                geometry: new Point(p),
                record: r,
              });
              feature.setStyle(
                new Style({
                  image: new CircleStyle({
                    radius: 12,
                    fill: new Fill({
                      color: types[r.type]?.color || "#d8ae40",
                    }),
                    stroke: new Stroke({ color: "#fff", width: 1.5 }),
                  }),
                  text: new Text({
                    text: String(pageOffset + i + 1),
                    font: "bold 10px sans-serif",
                    fill: new Fill({ color: "#153f2b" }),
                  }),
                })
              );
              return [feature];
            }),
          }),
        }),
        30
      );
    }
    async function raster(asset, z = 1) {
      const blob = await imageBlob(asset);
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      urls.push(url);
      const b = asset.bounds;
      return add(
        new ImageLayer({
          source: new ImageStatic({
            url,
            imageExtent: transformExtent(
              [b[0][1], b[0][0], b[1][1], b[1][0]],
              "EPSG:4326",
              "EPSG:3857"
            ),
            projection: "EPSG:3857",
            attributions: asset.kind === "reference-image" ? undefined : asset.attribution || "",
          }),
        }),
        z
      );
    }
    async function loadGis() {
      await Promise.all(
        gisAssets
          .filter((a) => !(state.hiddenGisLayers || []).includes(a.layerType))
          .map(async (asset) => {
            try {
              const cacheKey = asset.id + asset.sha256;
              let json = gisCache.current.get(cacheKey);
              if (!json) {
                json = JSON.parse(await (await imageBlob(asset)).text());
                if (gisCache.current.size >= 32) gisCache.current.clear();
                gisCache.current.set(cacheKey, json);
              }
              if (cancelled) return;
              add(
                new VectorLayer({
                  source: new VectorSource({
                    features: featuresOf(json),
                  }),
                  declutter: asset.layerType === "poi",
                  style: gisStyle(asset.layerType, state.showLabels),
                }),
                gisLayerTypes[asset.layerType]?.z || 15
              );
            } catch {
              if (!cancelled)
                setNotice(
                  "A GIS layer could not load. Reconnect or save this estate for offline use."
                );
            }
          })
      );
    }
    loadGis();
    async function load() {
      try {
        if (base === "reference" || base === "csi") {
          const selectedImages=base==="csi"?csiImages:referenceImages;
          if (!selectedImages.length) {
            setNotice("No reference mosaic available for this estate. Choose another map view.");
            return;
          }
          for (const a of selectedImages) {
            await raster(a);
            if (cancelled || data.offline || !a.tilePyramid) continue;
            const levels = a.tilePyramid.levels;
            const gpkg=a.tilePyramid.format==='gpkg-pixels'?geoPackageGrid(a.id,a.tilePyramid):null;
            const source = new XYZ({
              projection: gpkg?.projection || "EPSG:4326", wrapX: false,
              tileGrid: gpkg?.tileGrid || new TileGrid({
                origins: levels.map(l => [l.xmin, l.ymax]),
                resolutions: levels.map(l => (l.xmax - l.xmin) / (l.cols * 256)),
                sizes: levels.map(l => [l.cols, l.rows]), tileSize: 256,
              }),
              url: a.tilePyramid.url + "?v=" + a.tilePyramid.sha256,
              tileLoadFunction: (tile, url) => {
                authorisedFile(url).then(blob => {
                  if (cancelled) return;
                  const u = URL.createObjectURL(blob);
                  const image = tile.getImage();
                  const release = () => URL.revokeObjectURL(u);
                  image.addEventListener("load", release, { once: true });
                  image.addEventListener("error", release, { once: true });
                  image.src = u;
                }).catch(() => {
                  tile.setState(3);
                  if (!cancelled) setNotice("Detailed mosaic tiles could not load. Showing the saved overview; reconnect to retry.");
                });
              },
            });
            add(new TileLayer({ source }), 2);
          }
          return;
        }
        if (base === "road") {
          if (data.offline) {
            setNotice(
              "Road tiles need a connection. Select saved imagery or topography."
            );
            return;
          }
          return;
        }
        if (base === "satellite") {
          if (!images.length)
            setNotice(
              "No image on or before this date for the selected estates."
            );
          for (const a of images) await raster(a);
          if (compare) {
            const other = (
              state.data.paged ? state.mapAssets || [] : data.assets
            ).find((a) => a.id === compare && selected.includes(a.estateId));
            if (other) {
              const layer = await raster(other, 2);
              if (layer) {
                layer.on("prerender", (e) => {
                  const ctx = e.context;
                  ctx.save();
                  ctx.beginPath();
                  ctx.rect(
                    0,
                    0,
                    (ctx.canvas.width * split) / 100,
                    ctx.canvas.height
                  );
                  ctx.clip();
                });
                layer.on("postrender", (e) => e.context.restore());
              }
            }
          }
        } else {
          for (const e of estates) {
            const a = (
              state.data.paged ? state.mapAssets || [] : data.assets
            ).find((a) => a.estateId === e.id && a.kind === terrain);
            if (!a) continue;
            // Offline exports are kept under the live QGIS map as an immediate fallback.
            await raster(a);
            if (!data.offline && e.qgis) {
              const wms = new ImageWMS({
                url: `${apiBase}/estates/${e.id}/qgis`,
                params: {
                  LAYERS: terrain,
                  VERSION: "1.1.1",
                  FORMAT: "image/png",
                  TRANSPARENT: true,
                },
                ratio: 1,
                serverType: "qgis",
                imageLoadFunction: (image, url) => {
                  authorisedFile(url)
                    .then((blob) => {
                      if (cancelled) return;
                      const u = URL.createObjectURL(blob);
                      urls.push(u);
                      image.getImage().src = u;
                    })
                    .catch(() => {
                      if (!cancelled)
                        setNotice(
                          "QGIS service unavailable. Showing the saved QGIS terrain export."
                        );
                    });
                },
              });
              add(new ImageLayer({ source: wms }), 3);
            }
          }
          if (
            !(state.data.paged ? state.mapAssets || [] : data.assets).some(
              (a) => selected.includes(a.estateId) && a.kind === terrain
            )
          )
            setNotice("No terrain added for the selected estates.");
          if (state.contours)
            for (const a of (state.data.paged
              ? state.mapAssets || []
              : data.assets
            ).filter(
              (a) => selected.includes(a.estateId) && a.kind === "contours"
            )) {
              const json = JSON.parse(await (await imageBlob(a)).text());
              if (!cancelled)
                add(
                  new VectorLayer({
                    source: new VectorSource({ features: featuresOf(json) }),
                    style: new Style({
                      stroke: new Stroke({ color: "#88652c99", width: 1 }),
                    }),
                  }),
                  10
                );
            }
          for (const a of (state.data.paged
            ? state.mapAssets || []
            : data.assets
          ).filter(
            (a) => selected.includes(a.estateId) && a.kind === "elevation-grid"
          ))
            grids.push(JSON.parse(await (await imageBlob(a)).text()));
        }
      } catch (e) {
        if (!cancelled)
          setNotice(e.message || "Save this estate for offline use.");
      }
    }
    load();
    const inspect = (e) => {
      const record = map.forEachFeatureAtPixel(
        e.pixel,
        (f) =>
          f.get("record")
            ? {
                record: f.get("record"),
                coordinate: f.getGeometry().getCoordinates(),
              }
            : undefined,
        { hitTolerance: 3 }
      );
      if (record) {
        setPopup(record);
        setSample(null);
        return;
      }
      setPopup(null);
      const feature = map.forEachFeatureAtPixel(e.pixel, (f) =>
        f.get("blockName") ? f : undefined, {hitTolerance:6}
      );
      if (feature){
        setBlockDetailsOpen(true);
        dispatch(
          patch({
            selectedBlock: `${feature.get("estateId")}::${feature.get(
              "blockName"
            )}`,
          })
        );
      }
      if (base !== "topography") return;
      const [lon, lat] = toLonLat(e.coordinate);
      for (const g of grids) {
        const t = g.transform,
          x = Math.floor((lon - t[0]) / t[1]),
          y = Math.floor((lat - t[3]) / t[5]);
        if (x < 0 || y < 0 || x >= g.width || y >= g.height) continue;
        const z = g.values[y][x];
        if (Number.isFinite(z) && z > -9000) {
          setSample(Math.round(z));
          return;
        }
      }
      setSample(null);
    };
    map.on("singleclick", inspect);
    return () => {
      cancelled = true;
      map.un("singleclick", inspect);
      layers.forEach((l) => {
        map.removeLayer(l);
        l.dispose();
      });
      urls.forEach(URL.revokeObjectURL);
    };
  }, [
    state.mapAssets,
    data,
    selected,
    date,
    base,
    terrain,
    override,
    compare,
    split,
    rows,
    state.contours,
    state.showActivities,
    state.showBoundaries,
    state.showLabels,
    state.hiddenGisLayers,
    state.opacity,
    state.block,
    pageOffset,
    productionHighlights,
    analyticsHighlights?.kind,
    Boolean(analyticsHighlights),
  ]);
  return (
    <div className="map-stage map-expanded">
      <div ref={host} id="estateMap" />
      <GpsNavigation mapRef={mapRef} blockDestination={blockDestination} estateKey={selected.join(',')}/>
      {popup &&
        createPortal(
          <MapActivityPopup
            key={recordKey(popup.record)}
            record={popup.record}
            onClose={() => setPopup(null)}
          />,
          popupElement
        )}
      {!popup&&blockSelection&&blockDetailsOpen&&createPortal(
        <div className="map-block-popup" role="dialog" aria-label="Block details" onKeyDown={e=>{if(e.key==='Escape')closeBlock();}}>
          <BlockInformation blocks={data.blocks||[]} estates={estates} selection={blockSelection} onClose={closeBlock} offline={data.offline} onOpenMapData={onOpenMapData} compact/>
        </div>,popupElement)}
      <div className={"map-layer-panel " + (collapsed ? "collapsed" : "")}>
        {estates.some(e=>selected.includes(e.id)&&e.boundaryStatus==='imagery_coverage_unverified')&&<p className="source-note" style={{fontSize:11,lineHeight:1.4}}>Image coverage outlines only — management boundaries, planted area and palm counts are unverified.</p>}
        <h3>
          Map layers{" "}
          <button
            aria-label="Toggle map layers"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? "+" : "−"}
          </button>
        </h3>
        {!collapsed && (
          <>
            <div className={`base-tabs${referenceImages.length ? " has-reference" : ""}`}>
              {[
                ["road", "Road map"],
                ["satellite", "Satellite"],
                ["topography", "Topography"],
                ...(referenceImages.length ? [["reference", "Estate mosaic"]] : []),
                ...(csiImages.length ? [["csi", "CSI canopy map"]] : []),
              ].map(([b, title]) => (
                <button
                  key={b}
                  className={base === b ? "active" : ""}
                  aria-pressed={base === b}
                  onClick={() => dispatch(patch({ base: b, compare: null }))}
                >
                  {title}
                </button>
              ))}
            </div>
            {estates[0]?.reportSummary?.divisionCount&&<label className="map-division-select">Division<select aria-label="Map division" value={/^[A-D]$/.test(blockSelection?.split("::")[1]||"")?blockSelection.split("::")[1]:""} onChange={e=>{if(e.target.value){dispatch(patch({selectedBlock:`${selected[0]}::${e.target.value}`,block:"all"}));focusEstateMap();}}}><option value="">Select division</option>{["A","B","C","D"].map(d=><option key={d} value={d}>Division {d}</option>)}</select></label>}
            {state.data.access?.isSuperuser||state.data.access?.permissions?.[selected[0]]?.geospatial?.includes('view')?<label style={{display:'block',fontSize:12,marginTop:8}}><input type="checkbox" checked={state.showPestDisease===true} onChange={e=>dispatch(patch({showPestDisease:e.target.checked}))}/> Supplied pest &amp; disease observations</label>:null}
            {observationNotice&&<p role="status" style={{fontSize:11,lineHeight:1.4}}>{observationNotice}</p>}
            {base === "topography" && (
              <>
                <select
                  aria-label="Terrain style"
                  value={terrain}
                  onChange={(e) => dispatch(patch({ terrain: e.target.value }))}
                >
                  <option value="terrain">Elevation</option>
                  <option value="hillshade">Hillshade</option>
                  <option value="slope">Slope</option>
                </select>
                <label>
                  <input
                    type="checkbox"
                    checked={state.contours}
                    onChange={(e) =>
                      dispatch(patch({ contours: e.target.checked }))
                    }
                  />
                  Contours · 10 m
                </label>
                <small>QGIS · Copernicus 30 m surface model</small>
              </>
            )}
            {[
              ["showBoundaries", "Block boundaries"],
              ["showActivities", "Field activities"],
              ["showLabels", "Block labels"],
            ].map(([key, title]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={state[key]}
                  onChange={(e) => dispatch(patch({ [key]: e.target.checked }))}
                />
                {title}
              </label>
            ))}
            {availableGisTypes.length > 0 && (
              <div className="gis-layer-options" aria-label="Estate GIS layers">
                <small>Estate layers</small>
                {availableGisTypes.map(([type, info]) => (
                  <label key={type}>
                    <input
                      type="checkbox"
                      aria-label={info.label}
                      checked={!(state.hiddenGisLayers || []).includes(type)}
                      onChange={(event) =>
                        dispatch(
                          patch({
                            hiddenGisLayers: event.target.checked
                              ? (state.hiddenGisLayers || []).filter(
                                  (t) => t !== type
                                )
                              : [...(state.hiddenGisLayers || []), type],
                          })
                        )
                      }
                    />
                    <i style={{ background: info.color }} aria-hidden="true" />
                    <span>{info.label}</span>
                    <small>
                      {gisAssets
                        .filter((a) => a.layerType === type)
                        .reduce((n, a) => n + (a.featureCount || 0), 0)}
                    </small>
                  </label>
                ))}
              </div>
            )}
            <div className="opacity">
              <span>Overlay opacity</span>
              <b>{state.opacity}%</b>
              <input
                aria-label="Overlay opacity"
                type="range"
                min="0"
                max="80"
                value={state.opacity}
                onChange={(e) => dispatch(patch({ opacity: +e.target.value }))}
              />
            </div>
            <button className="text-button" onClick={onImport}>
              ＋ Upload maps & data
            </button>
            <button className="text-button" onClick={onOffline}>
              ⇩ Save offline maps
            </button>
          </>
        )}
      </div>
      {sample !== null && (
        <button className="elevation-sample" onClick={() => setSample(null)}>
          Surface elevation ≈ {sample} m · Copernicus 30 m cells ×
        </button>
      )}
      <div className="map-caption" style={base==='satellite'&&images.length?{maxWidth:'calc(100% - 32px)',flexWrap:'wrap'}:undefined}>
        <span className="status-dot" />
        <b>{base==='csi'?'CSI source map':base==='reference'&&imageryOnly?'Supplied aerial imagery':label(date)}</b>
        <span style={base==='satellite'&&images.length?{display:'block'}:undefined}>
          {base==='satellite'&&images.length
            ? images.map(image=>image.name||`Satellite capture ${label(image.acquiredAt)}`).join(' · ')
            : data.offline
            ? (base==='reference'?'Offline · saved estate mosaic':'Offline map')
            : base === "csi" ? "CSI source layer · acquisition date not verified"
            : base === "reference"
            ? (imageryOnly?'Flight date not supplied · see selected group map data':'Activity date · reference mosaic')
            : base === "road"
            ? "Activity date · current road map"
            : "Map + activity timeline"}
        </span>
      </div>
      {surveyOverlay.status==='loading'&&<div className="survey-overlay-status" role="status">Loading survey overlay…</div>}
      {surveyOverlay.status==='error'&&<div className="survey-overlay-status" role="alert">Survey overlay could not load. <button className="button" onClick={surveyOverlay.retry}>Retry overlay</button></div>}
      {notice && <div id="mapNotice">{notice}</div>}
      {base === "topography" && (
        <div id="terrainLegend">
          <b>
            {terrain === "slope"
              ? "Slope · degrees"
              : "Surface elevation · metres"}
          </b>
          <div className="ramp" />
          <small>
            Click for a native elevation sample.
            <br />
            30 m cells · ground accuracy unverified
          </small>
        </div>
      )}
      {compare && (
        <div id="imageSwipe">
          <input
            aria-label="Image comparison divider"
            type="range"
            min="0"
            max="100"
            value={split}
            onChange={(e) => setSplit(+e.target.value)}
          />
        </div>
      )}
      <div className={'map-legend'+(analyticsHighlights?.kind==='fertiliser'?' fertiliser-legend':'')}>
        {analyticsHighlights?.kind==='fertiliser'?<div className="fertiliser-map-key" aria-label="Fertiliser map legend">
          <strong>{analyticsHighlights.label} · {analyticsHighlights.unit}</strong>
          <div>{analyticsHighlights.bands?analyticsHighlights.bands.map(band=><span key={band.min}><i style={{background:band.color}}/>{band.label}</span>):<><span><i style={{background:'#e7e9ec'}}/>No record</span><span><i style={{background:'#fff'}}/>0</span>
          {analyticsHighlights.max>0&&fertiliserColours.map((color,i)=><span key={color}><i style={{background:color}}/>{(analyticsHighlights.max*i/5).toLocaleString(undefined,{maximumFractionDigits:1})}–{(analyticsHighlights.max*(i+1)/5).toLocaleString(undefined,{maximumFractionDigits:1})}</span>)}</>}</div>
        </div>:analyticsHighlights&&<span className="analytics-map-key"><i style={{background:'#7c3aed'}}/>{analyticsHighlights.label}{analyticsHighlights.kind==='geospatial'?'':` · ${analyticsHighlights.blockCodes.length} blocks`}</span>}
        {state.selectedBlock&&selected.includes(state.selectedBlock.split('::')[0])&&<span><i style={{background:'transparent',border:'2px solid #0369a1'}}/>Selected block: {state.selectedBlock.split('::').at(-1)}</span>}
        {data.estates.some(e=>selected.includes(e.id)&&(e.boundary?.features||[]).some(f=>f.geometry?.type==='Point'))&&<span><i style={{background:'#426d53',borderRadius:'50%'}}/>Temporary block points</span>}
        {Object.entries(types)
          .filter(([t]) =>
            rows.some((r) => selected.includes(r.estateId) && r.type === t)
          )
          .map(([t, v]) => (
            <span key={t}>
              <i style={{ background: v.color }} />
              {t}
            </span>
          ))}
      </div>
    </div>
  );
}
