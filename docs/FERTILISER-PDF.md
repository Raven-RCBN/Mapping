# Annual fertiliser PDF export

The Oban/workbook annual fertiliser analysis provides **Download PDF** immediately before **Export selected records**. The PDF button is visible only after a specific map block is selected. It creates a fresh report for the current year, division, block, product and measure. This initial implementation covers the requested annual fertiliser view; other analysis types retain their existing exports.

The report contains selected-year KPIs, the current rendered map, a full-estate polygon inset with selected blocks highlighted, annual fertiliser/yield/rainfall charts, values, quantity basis and source/coverage notes. Each selected-block report is exactly two pages. Histories longer than 12 years show the most recent 12 with an explicit note. Missing data remains unavailable. The map legend uses the same analysis colour bands; solid fertiliser colours are kg/palm even when the quantity grid uses another measure.

Generation runs locally in the browser using a lazy-loaded jsPDF module. No report or estate data is uploaded or persisted. The map canvas is composited with its layer opacity and transforms, preserving the current view. If a third-party imagery layer taints the canvas, the export reports the problem and directs the user to Road map; it never silently omits the map. The inset uses the estate's supplied Polygon/MultiPolygon boundaries, not approximate block points.

Validation: 13 focused PDF/calculation tests; isolated production frontend build; visual inspection of generated report pages. The page-count test checks a 30-year history stays two pages, and estate-wide output is refused. Publication is frontend-only on Malaysia; backend, users, sessions and estate data are unchanged.

The older deployment root checker expects the first manifest icon to be the retired icon identity. The current source and deployed baseline both use the newer MapIntel manifest icons. This change preserves the baseline branding and validates the generated manifest/icon assets directly.
