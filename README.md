# LIC Policy Tracker

A simple offline-first LIC policy tracker built with React, Vite, Tailwind CSS,
and SheetJS. All policy data stays in the browser's memory until you export an
updated Excel file.

## Easiest option

Double-click the finished `LIC-Policy-Tracker.html` file. It is fully
self-contained and works without a server or internet connection.

## Work with the source code

On Windows, double-click `START_LOCALHOST.bat`. It starts the tracker at
`http://localhost:5173` and opens it in your browser.

Or start it manually:

1. Install Node.js.
2. Open a terminal in the source folder.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local address shown in the terminal.

Do not double-click the source `index.html`; Vite source files must be run with
the command above.

## Excel columns

The first worksheet should use these headers:

`Client Name`, `Policy Number`, `Plan`, `Premium`, `Mode`, `Due Date`,
`Phone Number`, `Address`, `Status`

Only `.xlsx` files are accepted. Importing a workbook replaces the records
currently held in memory. Use **Export Updated Excel** to save your changes.
