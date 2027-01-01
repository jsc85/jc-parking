# Jersey City population by neighborhood and Census block: 2020 and estimated 2026

From the Jersey City population model (run of Nov 13, 2026).

## Files

- **jc_population_by_neighborhood_2020_2026.csv** has 49 neighborhoods. These are the same figures the population model dashboard publishes.
- **jc_population_by_block_2020_2026.csv** has 1,505 Census 2020 blocks.

## Columns

- **pop_2020:** the 2020 Census count, including people in group quarters (dorms, nursing homes, shelters). Blocks total 292,449. Neighborhoods total 292,364, because 85 people live on blocks outside any neighborhood.
- **group_quarters_2020:** the group-quarters part of pop_2020 (blocks only). It's held constant in 2026.
- **pop_2026_slow / pop_2026_middle / pop_2026_fast:** estimated population in mid-2026 under each scenario.
  - **Middle is the main estimate:** 324,920 in mid-2026 (slow 320,182, fast 330,345).
- **change_2020_2026_middle:** pop_2026_middle minus pop_2020.
- **neighborhood and ward (blocks):** the block's neighborhood and current ward. Wards follow the current ward lines, not a redistricting scenario.
- **block_geoid_2020:** the 15-digit Census 2020 block code: state 34, county 017, then tract and block.

## How 2026 is estimated

1. **Start:** each figure begins at its 2020 Census count.
2. **Change since 2020** (Census Day, April 1, 2020), calculated from the tax list lot by lot:
   - new buildings, at their occupancy and household size, filling up over their first year or two;
   - existing homes, with household size declining slightly;
   - homes demolished since 2020.
3. **Blocks:** each lot's change goes to the Census block it sits on. A lot with no direct match goes to its parent parcel's block, or else its tax block's.
4. **Matching the published figures:** the block changes in each neighborhood are adjusted slightly so they add up exactly to that neighborhood's published figure.
   - Block totals therefore match the dashboard neighborhood by neighborhood.
   - The citywide sum is 324,920, about 900 above the dashboard's 2026 city total of 324,015, because the city total starts from a slightly different 2020 base.

## Cautions

- **Single blocks are rough.** A block's change depends on which lot a building's tax record sits on. For a large complex that can be a neighboring block, so read blocks in groups, not one at a time.
- **2026 is mid-year.** Buildings opening late in 2026 count only partly.
- **Seven blocks end near 0.** Demolitions empty them in the model; negative values were clipped to 0.
