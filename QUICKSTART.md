# TPT Building Designer: Quick Start Guide

TPT Building Designer runs locally on your computer. There are no accounts, no sign-up, and no paid services. You do not need API keys to use the core tool. Most features work offline. The site lookup (GIS context) uses the internet, and the optional AI features need your own API key.

There are two ways to use it:

| Mode | Command | Use it when you want to |
|---|---|---|
| **Command line (CLI)** | `npm start` | Print a full design report and write the documents to the `output` folder |
| **Web interface (GUI)** | `npm run web` | Change the building in a browser, see results update, and export trade quantities |

Both use the same design engine, so the numbers match.

---

## 1. Install Node.js

You need **Node.js 22 or newer** (the version the project's tests run on).

1. Go to https://nodejs.org/ and download the **LTS** installer.
2. Run it and accept the defaults.
3. Open a new terminal and check the install:

   ```bash
   node --version
   npm --version
   ```

   Both should print a version number.

---

## 2. Open the project folder in a terminal

- **Windows:** open the project folder in File Explorer, click the address bar, type `cmd` or `powershell`, and press Enter.
- **Mac:** right-click the folder and choose *New Terminal at Folder*, or drag it onto the Terminal app.
- **Any system:** `cd` into the folder that contains `package.json`.

Check you are in the right place. This should list `package.json`, `server.js`, and `src`:

```bash
dir        # Windows
ls         # Mac / Linux
```

---

## 3. Install the dependencies (first time only)

```bash
npm install
```

This downloads the libraries the project needs into `node_modules`. It takes a minute or two the first time. You only need to do this once, or again after the project's `package.json` changes.

---

## 4a. Run the command-line report

```bash
npm start
```

This generates the reference 60-storey Auckland tower and:

- prints the design report to the terminal (structure, facade, services, fire, cost, carbon, and compliance),
- writes seven documents to the `output` folder: `DesignReport.pdf`, `DrawingSheet.pdf`, `MethodStatement.pdf`, `ProjectSpecifications.pdf`, `ClimateScenarios.pdf`, `BillOfQuantities.xlsx`, and `MaterialSchedule.xlsx`.

Run it again after any change and everything recalculates.

### Common CLI options

Add options after `--`, for example `npm start -- --storeys 30`.

| Option | What it does |
|---|---|
| `--params <file>` | Load building settings from a JSON file (see `examples/`) |
| `--storeys <n>` | Number of storeys (overrides the file) |
| `--width <m>` | Building width in metres (overrides the file) |
| `--depth <m>` | Building depth in metres (overrides the file) |
| `--region <code>` | Standards and pricing region (default `NZ`). Run `npm start -- --list-regions` for every code |
| `--list-regions` | Print every region code and name, then exit |
| `--list-examples` | Print the starter designs and typology templates, then exit |
| `--out <dir>` | Folder for the exported documents (default `./output`) |
| `--no-reports` | Print the report only; do not write documents |
| `--sweep <a:b:c>` | Compare storey counts from `a` to `b` in steps of `c`, e.g. `--sweep 20:60:5` |
| `-h`, `--help` | Show all options |

### Examples

```bash
npm start -- --params examples/auckland-midrise-12-storey.json
npm start -- --params examples/sydney-commercial-25-storey.json --storeys 30
npm start -- --storeys 30 --region AU --out ./my-output
npm start -- --no-reports
npm start -- --sweep 20:60:5
```

The starter designs in `examples/` are:

| File | What it is | Region |
|---|---|---|
| `auckland-60-storey.json` | The reference 60-storey tower (the same as plain `npm start`) | NZ |
| `auckland-midrise-12-storey.json` | 12-storey mid-rise | NZ |
| `sydney-commercial-25-storey.json` | 25-storey commercial tower | AU |
| `london-low-rise-4-storey.json` | 4-storey low-rise office | UK |

Sample output documents for each of these are in `examples/output/`, so you can open them without running anything.

---

## 4b. Run the web interface

```bash
npm run web
```

Leave this terminal window open. The server is running while it is open. You will see:

```
TPT Building Designer Web Server running
   Local:   http://localhost:3737
```

Open **http://localhost:3737** in your browser (Chrome, Firefox, or Edge). Do not double-click `public/index.html`; the page needs the server to work.

To stop the server, click the terminal window and press **Ctrl + C**.

### First things to try in the GUI

1. Click **Load Preset Building** and pick a building.
2. Change **storeys**, then click **Update Building Model**. Height, floor area, mass, and cost update.
3. Pick a carbon preset such as **NZ 1.5°C**. The budget bar shows whether embodied carbon is within it.
4. Open the **Exports** tab and click a trade (for example *Structural Concrete*) to see its quantities.

### If the port is already in use

The web server uses port **3737**. If you see `EADDRINUSE` or the page does not load, another copy of the server is probably still running. Close that terminal (or press Ctrl + C in it) and run `npm run web` again.

---

## 5. Running the tests (optional)

```bash
npm test
```

This runs the unit tests and should finish with no failures.

---

## Troubleshooting

| Problem | What to do |
|---|---|
| `'npm' is not recognized` | Node.js is not installed, or the terminal was open before you installed it. Install Node.js (step 1) and open a new terminal. |
| `Cannot find module ...` or other missing-package errors | Run `npm install` in the project folder (step 3). |
| `npm start` prints "Could not read --params" | Check the file path. It is relative to the project folder, e.g. `examples/auckland-midrise-12-storey.json`. |
| `--storeys must be a number` | The value after the option must be a plain number, e.g. `--storeys 30`. |
| The web page is blank or unstyled | Make sure `npm run web` is still running and you are using http://localhost:3737. If the styling is missing, run `npm run build:css` and refresh. |
| Site lookup (GIS) fails | That feature needs an internet connection. The rest of the tool works offline. |

---

## What you do not need

- No accounts or sign-up
- No subscriptions or paid services
- No cloud server
- No API keys (AI features are optional, and only work if you add your own key in the GUI)
- Nothing installed except Node.js

## System requirements

- Any computer from about 2018 onwards, with at least 8 GB RAM
- Windows, Mac, or Linux

---

## Next steps

- Read [README.md](README.md) for the full feature list and the REST API.
- Read [docs/GETTING-STARTED.md](docs/GETTING-STARTED.md) for steps for each role (developer, quantity surveyor, subcontractor, consent officer).
- To change the building itself, edit one of the JSON files in `examples/` (or copy one and edit it), then run `npm start -- --params <your-file>`. The valid ranges for each setting are in `src/core/BuildingModel.js` (`VALIDATION_RULES`). Values outside the range are clamped to the limit and reported as warnings.
