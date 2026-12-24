# one-link-civil-and-mep-quantity-extraction

A web page that measures quantities from construction drawings. It runs as a claude.ai artifact.

- **DWG and DXF:** beam plans are measured from the drawn lines, net of columns. Gives beam concrete and side formwork. Other layers and symbols can be listed, with Claude naming the items.
- **PDF, PNG and JPG:** Claude reads each sheet and lists civil, interior, MEP and fabrication quantities. Large sheets can miss items.
- Results can be edited, measured on the sheet, and downloaded as Excel.

Slabs, PCC and steel are not measured from CAD yet. MEP and interior CAD drawings have not been tested on a real project. Check every quantity before pricing or ordering.

## Files

| File | What it does |
|---|---|
| `index.html`, `app.js` | The page |
| `cad.js` | Reads DWG and DXF and measures beams |
| `lib/` | DWG reader (LibreDWG for the web, GPL-3.0, changed; see `lib/README.txt`) and Clipper |
| `tests/` | Tests with made-up drawings and simulated Claude replies |

Reading PDFs, saving projects and Excel download use claude.ai features (`sample`, `db`, `user`, `downloads`), so they do not work when the page is opened from a folder.

## Tests

`cd tests && npm install && npm test` (the browser tests need Playwright's Chromium)
