# Source files for the Jersey City WOTS deck

Everything needed to rebuild the card deck at https://jsc85.github.io/jc-parking from the city's WOTS complaint records.

## Rebuild
    bash rebuild_deck.sh          # writes ../index.html
    bash rebuild_deck.sh --pdf    # also writes ../jersey_city_parking_enforcement.pdf

Needs Python 3 with pandas and numpy. The PDF also needs Node, Playwright and pypdf.

## Folders
| Folder | What's in it |
|---|---|
| `inputs/opra_raw/` | The city's complaint records, one CSV per year, August 2017 to October 3, 2026, released under an OPRA request |
| `data/` | Block locations, ward and neighborhood assignments, boundaries, tax lots, population, and the dashboard's tables |
| `scripts/` | The data steps, in the order `rebuild_deck.sh` runs them, plus the page builder, the card code and the appendix text. A few files are one-off analyses that aren't part of the build |
| `tests/` | Browser checks (Playwright): `node tests/<name>.js <path to index.html>` |
| `fonts/` | Font used in the PDF |

The method is explained in Appendix A of the deck.

## Not included
The complaint data pulled directly from the app isn't in this repository. Parts of the deck that use it (labeled "App data · not representative") are fixed text, so the deck rebuilds without it.
