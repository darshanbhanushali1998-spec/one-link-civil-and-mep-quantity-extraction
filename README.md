# one-link-civil-and-mep-quantity-extraction

A web page that measures quantities from construction drawings. It runs as a claude.ai artifact.

- **DWG and DXF:** beam plans are measured from the drawn lines, net of columns. Gives beam concrete and side formwork. Other layers and symbols can be listed, with Claude naming the items.
- **PDF exported from CAD:** beam plans are measured from the lines inside the PDF, with the scale taken from the printed dimensions. Text is read from the PDF, or from letters drawn as lines.
- **Everything else, scans and photos:** Claude reads each sheet and lists civil, interior, MEP and fabrication quantities. Large sheets can miss items.
- Results can be edited, measured on the sheet, and downloaded as Excel.

The measurement sheet covers PCC, concrete, shuttering and bar bending schedules for footings, columns and beams, when the drawing has schedules and layouts with marks. Column heights are entered on the page. Block walls, door and window deductions and lintels come from a CAD-made PDF of the floor plan, when walls have a fill colour and openings have their size written. Slabs, basement, excavation and waterproofing are not in it yet. MEP and interior CAD drawings have not been tested on a real project. Check every quantity before pricing or ordering.

## Files

| File | What it does |
|---|---|
| `index.html`, `app.js` | The page |
| `cad.js` | Reads DWG and DXF and measures beams |
| `wall.js` | Measures block walls and matches doors and windows to them |
| `sheet.js` | Reads schedules and layouts and writes the measurement sheet with BBS |
| `glyph.js` | Reads words that a PDF holds as filled letter outlines (tables and marks in Arial or Century Gothic) |
| `pdfvec.js` | Gets lines, letters and scale out of a CAD-made PDF |
| `lib/` | DWG reader (LibreDWG for the web, GPL-3.0, changed; see `lib/README.txt`) and Clipper |
| `tests/` | Tests with made-up drawings and simulated Claude replies |

Reading PDFs, saving projects and Excel download use claude.ai features (`sample`, `db`, `user`, `downloads`), so they do not work when the page is opened from a folder.

## Tests

`cd tests && npm install && npm test` (the browser tests need Playwright's Chromium)
