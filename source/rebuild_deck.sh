#!/bin/bash
# Rebuilds the full card deck from the city's records and writes ../index.html (add --pdf for the PDF too).
# Needs python3 with pandas and numpy. --pdf also needs node, playwright and pypdf.
set -e
cd "$(dirname "$0")"; PROJ="$PWD"; SP="$PROJ/build"
rm -rf "$SP"; mkdir -p "$SP"; cp -r data/* "$SP/"; cp -r inputs/opra_raw scripts "$SP/"
cd "$SP"
for s in load_opra prep mine1 mine2 nbhd card_data card_data_extra card_data_hours card_data_ward card_data_nbtod card_data_perday; do echo "== $s"; python3 scripts/$s.py "$SP" > log_$s.txt; done
python3 scripts/build_interactive.py "$SP" "$SP/index.html"
cp index.html "$PROJ/../index.html"
if [ "$1" = "--pdf" ]; then
  mkdir -p ~/.fonts parts; cp "$PROJ/fonts/Anton-Regular.ttf" ~/.fonts/; fc-cache -f || true
  node scripts/make_pdf.js "$SP/index.html" "$SP/parts"
  python3 -c "from pypdf import PdfWriter; import glob; w=PdfWriter(); [w.append(f) for f in sorted(glob.glob('parts/p*.pdf'))]; w.write('$PROJ/../jersey_city_parking_enforcement.pdf'); print(len(w.pages),'pages')"
fi
echo "Deck rebuilt."
