import {useSelector} from 'react-redux';
import {apiBase} from '../api';
import {ImportedBlockInformation} from './ImportedMapData';
import MapSurveyTables from './MapSurveyTables';
import RecordActions from './RecordActions';
import EstateWorkbook from './EstateWorkbook';
import OperationTables from './OperationTables';
import DocumentImports from './DocumentImports';
import {useAccess} from '../useAccess';
import { useEffect, useMemo, useState } from "react";
import { queryData } from "../api";
import { exactCoordinates } from "../../../../packages/shared/activities.js";
import { label } from "../../../../packages/shared/timeline.js";
import BlockComments from './BlockComments';
import ProductionTables from './ProductionTables';
import WagesTables from './WagesTables';
import VehicleTables from './VehicleTables';
import TrialBalanceTables from './TrialBalanceTables';

export const blockColumns = [
  ["blockCode", "Block"],
  ["plantingYear", "Planting year"],
  ["plantingYearDescription", "Planting year description"],
  ["blockStatus", "Status"],
  ["plantedHectares", "Planted hectares"],
  ["plantedDate", "Planted date"],
  ["plantingMaterial", "Planting material"],
  ["soilType", "Soil type"],
];
const reportColumns = [["blockCode","Block"],["division","Division"],["plantingYear","Year planted"],["plantedHectares","Ha"],["totalPalms","Total palms"],["palmsPerHectare","Palms / ha"],["palmDensityClass","Palm density"],["areaSharePct","% area"],["assessmentCohort","Maturity status"],["gisAreaHa","CSI boundary area (ha)"],["csiPalmPointCount","CSI palm-point markers"],["csiSourceCode","CSI source code"],["areaShareBasis","Area-share basis"],["assessmentPeriod","Assessment period"],["reportAliases","Alternative report codes"],["reportSourcePages","PDF pages"],["reportIssues","Source notes"]];
const gisBlockColumns = [
  ["palmDensityClass","Palm density class"],["areaSharePct","% of cohort area"],["areaShareBasis","Area-share basis"],["assessmentCohort","Maturity status"],["gisAreaHa","CSI boundary area (ha)"],["csiPalmPointCount","CSI palm-point markers"],["csiSourceCode","CSI source code"],["assessmentPeriod","Assessment period"],["reportAliases","Alternative report codes"],["reportSourcePages","PDF source pages"],["reportIssues","Report differences / notes"],
  ["sourceGroupCode","Source group"], ["boundaryStatus","Boundary verification"],
  ["gisAreaHa", "GIS area (ha)"], ["referenceHa", "Metric reference ha"], ["metricSource", "Metric source"], ["palmCountSource", "Palm count source"],
  ["cropType", "Crop / land use"],
  ["plantingMaterialType", "Planting material type"],
  ["issues", "Highlight details"],
  ["totalPalms", "Total palms"],
  ["palmsPerHectare", "Palms / ha"],
  ["surveyDate", "Survey date"],
  ["division", "Division"],
  ["gpsAreaHa", "GPS area (ha)"],
  ["sourceYieldLastYear", "Source LYr_Yield (unit/year unspecified)"],
  ["sourceYieldTwoYears", "Source 2Yr_Yield (unit/period unspecified)"],
];
const extraBlockColumns = (rows) =>
  gisBlockColumns.filter(([key]) =>
    rows.some((r) => Array.isArray(r[key])?r[key].length>0:r[key] != null && r[key] !== "")
  );
const format = (value, key) =>
  value == null || value === ""
    ? "—"
    : ["workDate", "plantedDate"].includes(key)
    ? label(value)
    : Array.isArray(value) ? value.join("; ") : typeof value === "number" && key !== "plantingYear" ? value.toLocaleString("en",{maximumFractionDigits:2}) : String(value);
export function BlockInformation({ blocks, selection, estates, onClose, offline, compact=false, onOpenMapData }) {
  const {can}=useAccess(selection?.split("::")[0]);
  if (!can("blocks")&&!can("geospatial")) return null;
  if (!selection)
    return (
      <div className="block-info-hint">
        Select a block on the map or in the block filter to see its details.
      </div>
    );
  const [estateId, code] = selection.split("::");
  const matches = blocks.filter(
    (b) =>
      b.estateId === estateId &&
      (b.blockCode === code || b.mapBlockNames?.includes(code))
  );
  const estate = estates.find((e) => e.id === estateId);
  if(matches.some(b=>b.sourceGroupCode)&&can('geospatial'))return <ImportedBlockInformation key={selection} estateId={estateId} code={code} estateName={estate?.name} onClose={onClose} offline={offline} onOpenData={onOpenMapData}/>;
  if(!can('blocks'))return null;
  return (
    <>{!compact&&!matches.some(b=>b.reportId)&&can("comments")&&<BlockComments key={selection} estateId={estateId} code={code} offline={offline}/>}<section className="block-info" aria-label="Selected block information">
      <div className="block-info-heading">
        <strong>
          ▱ {code} <small>· {estate?.name}</small>
        </strong>
        <button aria-label={compact?"Hide block information":"Clear block information"} onClick={onClose}>
          ×
        </button>
      </div>
      {matches.map((b) => (
        <div key={b.id}>
          <dl className="block-facts">
            {(b.reportId?reportColumns:[...blockColumns, ...extraBlockColumns(matches)]).filter(([key])=>!compact||!['issues','metricSource','palmCountSource','sourceYieldLastYear','sourceYieldTwoYears'].includes(key)).map(
              ([key, title]) => (
                <div key={key}>
                  <dt>{title}</dt>
                  <dd>{compact&&typeof b[key]==='number'?b[key].toLocaleString(undefined,{maximumFractionDigits:2}):format(b[key], key)}</dd>
                </div>
              )
            )}
          </dl>
          <small>
            {b.mapBlockNames?.length
              ? `Map blocks: ${b.mapBlockNames.join(", ")}`
              : "Map match pending · activities remain in the tables"}
          </small>
        </div>
      ))}
      {matches[0]?.reportId&&<p className="source-note">Reported inventory as of {matches[0].assessmentPeriod}. <a href={`${apiBase}/geospatial-analysis/file/${matches[0].reportId}/report.pdf?estateId=${estateId}#page=${matches[0].reportSourcePages?.[0]||8}`} target="_blank" rel="noreferrer">Open original report</a>. Observations and group-scoped growth profiles are in Geospatial Analysis.</p>}
      {!matches.length && (
        <p>No block-detail record is linked to this map polygon.</p>
      )}
      {compact&&can("comments")&&<details className="map-block-comments"><summary>Block comments</summary><BlockComments key={selection} estateId={estateId} code={code} offline={offline}/></details>}
    </section></>
  );
}
export default function DataTables({
  blocks = [],
  rows = [],
  popup = false,
  server = null,
  onSelectBlock,
  onHistory,
  productionEstateId,
  vehicleEstateId,
  role,
  initialTab = "blocks",
  initialBlock = "",
}) {
  const {can} = useAccess(productionEstateId || vehicleEstateId);
  const estateList=useSelector(s=>s.data?.estates||[]);
  const reportAvailable=!!estateList.find(e=>e.id===(productionEstateId||vehicleEstateId))?.reportSummary;
  const [reportOnly,setReportOnly]=useState(reportAvailable),[registerRow,setRegisterRow]=useState(null),[division,setDivision]=useState(/^[A-D]$/.test(initialBlock)?initialBlock:"");

  const mapTabs=['map-surveys','map-files','block-observations','pest-disease'];
  const allowedTab = value => can(mapTabs.includes(value)?'geospatial':value==='parameters'?'monthly':value);
  const firstTab = [...mapTabs,'materials','ledger','crop-receipts','imports','blocks','monthly','names','yearly','wages','vehicles','trial-balance','harvesting','field','comments'].find(allowedTab);
  const [tab, setTab] = useState(
    popup
      ? rows.some((r) => r.recordKind === "harvesting")
        ? "harvesting"
        : "field"
      : allowedTab(initialTab) ? initialTab : firstTab
  );
  const [query, setQuery] = useState(""),
    [page, setPage] = useState(0);
  const [remoteResponse, setRemote] = useState(null),
    [busy, setBusy] = useState(false),
    [failure, setFailure] = useState(""),
    [cursors, setCursors] = useState([null]),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const productionTab=[...mapTabs,'materials','ledger','crop-receipts','imports','monthly','parameters','names','yearly','wages','comments','vehicles','trial-balance'].includes(tab);
  const reset = () => {
    setPage(0);
    setCursors([null]);
  };
  const params = {
    ...server,
    q: query,
    ...(tab==='blocks'&&reportOnly?{blockRegister:'report'}:{}),
    ...(tab==='blocks'&&division?{division}:{}),
    limit: 25,
    cursor: cursors[page] || undefined,
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };
  const remoteKey = JSON.stringify([tab, params]);
  const remote=remoteResponse?.requestKey===remoteKey?remoteResponse:null;
  useEffect(() => {
    if (!server || productionTab || !allowedTab(tab)) return;
    const controller = new AbortController();
    setBusy(true);
    setRemote(null);
    setFailure("");
    const timer = setTimeout(
      () =>
        queryData("/records/" + tab, params, { signal: controller.signal })
          .then(({ data }) => {
            setRemote({...data,requestKey:remoteKey});
            setBusy(false);
          })
          .catch((e) => {
            if (e.code !== "ERR_CANCELED") {
              setFailure(e.response?.data?.error || e.message);
              setBusy(false);
            }
          }),
      200
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [remoteKey, !!server, productionTab]);
  const tabs = [
    ...(!popup&&productionEstateId?[["map-surveys","Map surveys / groups",0],["map-files","Map source files",0],["block-observations","Block observations",0],["pest-disease","Pest & disease",0]]:[]),
    ...(!popup&&productionEstateId?[["materials","Material net issues",0],["ledger","Block ledger",0],["crop-receipts","Crop receipts",0],["imports","Imported data",0],["monthly","Monthly production",0],["parameters","Monthly parameters",0],["names","Block-name history",0],["yearly","Yearly production",0],["wages","Wages",0],["vehicles","Vehicle details",0],["trial-balance","Trial balance",0],["comments","Block comments",0]]:[]),
    ["blocks", "Block details", blocks.length],
    [
      "harvesting",
      "Harvesting",
      rows
        .filter((r) => r.recordKind === "harvesting")
        .reduce((n, r) => n + (r.count ?? 1), 0),
    ],
    [
      "field",
      "Field activity",
      rows
        .filter((r) => r.recordKind === "field")
        .reduce((n, r) => n + (r.count ?? 1), 0),
    ],
  ].filter(t=>allowedTab(t[0])).filter((t) => !popup || (t[0] !== "blocks" && t[2]));
  const source =
    tab === "blocks" ? blocks.filter(r=>(!reportOnly||r.reportId)&&(!division||r.division===division)) : rows.filter((r) => r.recordKind === tab);
  const filtered = useMemo(
    () =>
      source
        .filter(
          (r) =>
            !query ||
            Object.values(r).some(
              (v) =>
                typeof v !== "object" &&
                String(v ?? "")
                  .toLowerCase()
                  .includes(query.toLowerCase())
            )
        )
        .sort(
          (a, b) =>
            (b.workDate || "").localeCompare(a.workDate || "") ||
            (a.sourceRow || 0) - (b.sourceRow || 0)
        ),
    [source, query]
  );
  const total = server ? remote?.summary.count || 0 : filtered.length;
  const pages = Math.max(1, Math.ceil(total / 25)),
    active = server ? page : Math.min(page, pages - 1);
  const visible = server
    ? remote?.items || []
    : filtered.slice(active * 25, active * 25 + 25);
  const columns =
    tab === "blocks"
      ? reportOnly ? reportColumns : [
          ...blockColumns,
          ...extraBlockColumns(visible),
          ["mapBlockNames", "Map match"],
        ]
      : [
          ["workDate", "Work date"],
          ["blockCode", "Block"],
          ...(tab === "harvesting"
            ? [
                ["employeeNo", "Employee no."],
                ["employeeName", "Employee name"],
                ["gang", "Gang"],
                ["activity", "Activity"],
                ["bunches", "Bunches"],
              ]
            : [
                ["gang", "Gang"],
                ["activityCode", "Activity code"],
                ["activityDescription", "Activity description"],
                ["mandays", "Mandays"],
              ]),
          ["geolocation", "Geolocation (longitude, latitude)"],
          ["location", "Map position"],
          ["sourceRow", "Source row"],
        ];
  const cell = (r, key) =>
    key === "geolocation"
      ? exactCoordinates(r)
          ?.map((n) => n.toFixed(6))
          .join(", ") || "Not supplied"
      : key === "location"
      ? exactCoordinates(r)
        ? "Exact GPS"
        : blocks.find((b) => b.id === r.blockId)?.mapBlockNames?.length
        ? "Inside matched block"
        : "Map match pending"
      : key === "mapBlockNames"
      ? r.mapBlockNames?.join(", ") || "Pending"
      : format(r[key], key);
  if (!allowedTab(tab)) return <p>This table is not enabled for your account.</p>;
  if(productionTab) return <div className="data-tables"><div className="table-tabs" role="tablist">{tabs.map(([id,name])=><button key={id} role="tab" aria-selected={tab===id} onClick={()=>{setTab(id);reset();setQuery('');}}>{name}</button>)}</div>{!mapTabs.includes(tab)&&!popup&&<EstateWorkbook key={vehicleEstateId||'none'} estateId={vehicleEstateId} tab={tab}/>}{mapTabs.includes(tab)?<MapSurveyTables key={`${productionEstateId}-${tab}`} estateId={productionEstateId} view={tab} initialBlock={initialBlock} onMap={onSelectBlock}/>:['materials','ledger','crop-receipts'].includes(tab)?<OperationTables key={`${productionEstateId}-${tab}`} estateId={productionEstateId} kind={tab} onMap={onSelectBlock}/>:tab==='imports'?<DocumentImports key={productionEstateId} estateId={productionEstateId} upload/>:tab==='trial-balance'?<TrialBalanceTables key={vehicleEstateId||'choose-estate'} estateId={vehicleEstateId}/>:tab==='vehicles'?<VehicleTables key={vehicleEstateId||'choose-estate'} estateId={vehicleEstateId}/>:tab==='comments'?<BlockComments key={productionEstateId} estateId={productionEstateId} table role={role} onMap={onSelectBlock}/>:tab==='wages'?<WagesTables key={productionEstateId} estateId={productionEstateId} role={role} onMap={onSelectBlock}/>:<ProductionTables key={productionEstateId} estateId={productionEstateId} role={role} view={tab} onMap={onSelectBlock}/>}</div>;
  return (
    <div className="data-tables">
      <div className="table-tabs" role="tablist">
        {tabs.map(([id, name, n]) => (
          <button
            role="tab"
            aria-selected={tab === id}
            key={id}
            onClick={() => {
              setTab(id);
              reset();
              setQuery("");
            }}
          >
            {name}{" "}
            <span>
              {server
                ? tab === id && remote
                  ? remote.summary.count.toLocaleString()
                  : popup
                  ? n.toLocaleString()
                  : ""
                : n.toLocaleString()}
            </span>
          </button>
        ))}
      </div>
      {!mapTabs.includes(tab)&&!popup&&<EstateWorkbook key={vehicleEstateId||'none'} estateId={vehicleEstateId} tab={tab}/>}
      {tab==='blocks'&&reportAvailable&&<p className="source-note">Report inventory uses the PDF’s management-block codes. A–D are divisions. Current block boundaries are linked from the supplied CSI GeoPDF; historical records remain identified separately. Source differences and group-level observations are available in Geospatial Analysis.</p>}
      {registerRow&&<div className="report-register-details" role="region" aria-label="Report block details"><BlockInformation blocks={[registerRow]} estates={estateList} selection={registerRow.estateId+'::'+registerRow.blockCode} onClose={()=>setRegisterRow(null)}/></div>}
      <div className="table-toolbar">
        {tab==='blocks'&&reportAvailable&&<label>Division<select aria-label="Filter division" value={division} onChange={e=>{setDivision(e.target.value);reset();setRegisterRow(null)}}><option value="">All divisions</option>{['A','B','C','D'].map(d=><option key={d} value={d}>Division {d}</option>)}</select></label>}
        {tab==='blocks'&&reportAvailable&&<label><input type="checkbox" checked={reportOnly} onChange={e=>{setReportOnly(e.target.checked);reset();setRegisterRow(null)}}/> Report inventory only</label>}

        <label>
          Search {tab === "blocks" ? "blocks" : "records"}
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              reset();
            }}
            placeholder={
              server
                ? "Starts with block, employee, gang or activity…"
                : "Block, date, gang or activity…"
            }
          />
        </label>
        {server && !popup && tab !== "blocks" && (
          <>
            <label>
              From
              <input
                type="date"
                value={from}
                onInput={(e) => {
                  setFrom(e.currentTarget.value);
                  reset();
                }}
                onChange={(e) => {
                  setFrom(e.target.value);
                  reset();
                }}
              />
            </label>
            <label>
              Before
              <input
                type="date"
                value={to}
                onInput={(e) => {
                  setTo(e.currentTarget.value);
                  reset();
                }}
                onChange={(e) => {
                  setTo(e.target.value);
                  reset();
                }}
              />
            </label>
          </>
        )}
        <span>
          {total.toLocaleString()} records
          {tab !== "blocks" &&
            ` · ${(server
              ? remote?.summary.value || 0
              : filtered.reduce(
                  (n, r) => n + (tab === "harvesting" ? r.bunches : r.mandays),
                  0
                )
            ).toLocaleString()} ${
              tab === "harvesting" ? "bunches" : "mandays"
            }`}
        </span>
      </div>
      {popup && (
        <p className="table-note">
          Records for the selected period. The location columns distinguish
          supplied GPS, block placement and pending map matches.
        </p>
      )}
      {busy && <p role="status">Loading page…</p>}
      {failure && <p role="alert">{failure}</p>}
      <div className="data-table-scroll" tabIndex="0">
        <table>
          <thead>
            <tr>
              {columns.map(([key, title]) => (
                <th key={key}>{title}</th>
              ))}
              {!popup && <><th>View</th><th>Actions</th></>}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id} className={r.metricSource==='iPlant fallback'?'production-flag':''}>
                {columns.map(([key]) => (
                  <td key={key}>{cell(r, key)}</td>
                ))}
                {!popup && (
                  <td>
                    <button
                      className="text-button"
                      onClick={() =>
                        tab === "blocks" ? (r.reportId?setRegisterRow(r):onSelectBlock?.(r)) : onHistory?.(r)
                      }
                    >
                      {tab === "blocks" ? "Block info" : "History"}
                    </button>
                  </td>
                )}
                {!popup&&<td><RecordActions kind={tab} estateId={r.estateId||vehicleEstateId} id={r.id}/></td>}
              </tr>
            ))}
          </tbody>
        </table>
        {!busy && !failure && !visible.length && (
          <p className="empty">No records for this selection.</p>
        )}
      </div>
      <div className="table-pagination">
        <button
          className="button"
          disabled={busy || !active}
          onClick={() => setPage(active - 1)}
        >
          Previous
        </button>
        <span>
          Page {active + 1} of {pages}
        </span>
        <button
          className="button"
          disabled={
            busy || (server ? !remote?.nextCursor : active >= pages - 1)
          }
          onClick={() => {
            if (server)
              setCursors([...cursors.slice(0, page + 1), remote.nextCursor]);
            setPage(active + 1);
          }}
        >
          Next
        </button>
      </div>
    </div>
  );
}
