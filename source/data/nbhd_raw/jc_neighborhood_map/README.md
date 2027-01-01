# Jersey City neighborhood map (MAYNARD, Nov 14, 2026)

MAYNARD's 49 neighborhoods are the same areas used in the revaluation, buildout, rent and population models.

## Files

| File | What it is |
|---|---|
| `jc_neighborhoods.geojson` | 49 neighborhood outlines (MultiPolygon, WGS84 lon/lat). Properties: `name`, `lots`, `homes_existing`, `homes_pipeline`, `area_acres`, `main_ward`, `wards_by_homes`. |
| `lot_neighborhood.csv` | Every lot on the 2026 tax list (35,731) with its neighborhood and ward. Join on `block_lot` (written block-lot, e.g. `14505-1`; qualifiers as on the tax list, e.g. `7904-1.03`). |
| `neighborhood_summary.csv` | The geojson's properties as a table. |
| `jc_neighborhoods_map.png` | Labeled preview map. |

## How the outlines were drawn

- **Source:** neighborhood polygons the user supplied (Oct 2026, 53 polygons drawn on the city's neighborhood scheme). MAYNARD's own names replace the city's, and two slivers are merged:
  - Palus Hook → Paulus Hook
  - Van Leer → Lackawanna
  - St Joes → Hilltop
  - St. Aedens → County Plaza
  - St. Pete → West Bergen
  - Gregory Park → Grove Street
  - Hoboken Yards → Lackawanna
  - Harbor Place → Liberty Harbor
  - Metroplaza → Hudson Exchange
  - Our Lady of Mercy → Country Village
  - St Pauls → Greenville
  - Washington Village → Riverview
  - Meadowlands → Croxton
- **Jackson Hill** is split in two:
  - Jackson Hill North: Bergen-Lafayette, Communipaw Ave to Claremont Ave.
  - Jackson Hill South: Greenville, along MLK Drive.
- **Lots are assigned by where they fall.** Each lot takes the polygon it lies in. The outlines here are those assignments merged into one shape per neighborhood, so they follow lot lines and are consistent with the lot table.

## Lot assignments

- **`neighborhood_source`:**
  - `parcel map`: the lot's outline falls in the polygon.
  - `filled from its block`: 45 lots that are on the tax list but not yet on the parcel map, mostly new subdivisions and towers such as 20 Long Slip, 25 Van Reipen Ave and 808 Pavonia Ave. Each takes the neighborhood of the other lots on its block. The note gives the share where the block is split.
  - `none (water)`: 4 water lots with no homes, left blank: New York Bay, the Hudson River, and the Statue of Liberty lot.
- **`ward_source`:** the same rules, for the council ward.
- **`homes_existing`, `homes_pipeline`:** from MAYNARD's population lot table as of the Nov 13 rebuild.
  - Totals: 152,541 existing and 31,082 pipeline.
  - Some values have decimals, where a building listed on several lots is split across them.
  - The pipeline counts only buildings the tax roll lists as proposed or under construction. Approved projects not yet on the roll (Canal Crossing, for example) are in the population handoff's `projects/project_schedule.csv`.

## Caveats

- **Neighborhoods can cross wards.** `wards_by_homes` gives each ward's share of the neighborhood's homes (5% and up). Bergen Hill, for example, is 70% Ward B and 26% Ward F.
- **Areas are approximate.** `area_acres` is computed on a flat projection at 40.72° N, accurate to about 1%. The 49 areas total about 9,400 acres of land and piers.
- **The names are MAYNARD's own.** Several differ from the city's GIS field and from Census geography, so Census blocks need a spatial join to these outlines.
