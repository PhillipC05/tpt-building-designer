# TPT Skyscraper Designer

Parametric end-to-end skyscraper design system with full cascade dependency graph. All outputs are derived mathematically from core input parameters with zero manual configuration required.

## ✅ Features

| Phase | Status | Features |
|-------|--------|----------|
| **Core Model** | ✅ Complete | Parametric floor stack, cascade update system, dependency graph |
| **Structural Engineering** | ✅ Complete | Core wall tapering, foundations, wind loading, seismic design |
| **Facade Design** | ✅ Complete | Parametric grid system, glass performance, thermal analysis |
| **Trade Packs** | ✅ Complete | 8 construction discipline work packs, scheduling, safety checklists |
| **Advanced Engineering** | ✅ Complete | MEP, fire design, lift traffic, energy modelling, acoustics |
| **3D & Visualisation** | ✅ Complete | Three.js viewer, floor plan generation, sections/elevations, rendering engine, IFC BIM export |
| **User Interface** | ✅ Complete | Web interface, real time 3D preview, parameter controls, export system, version control |

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js 18+
- Modern web browser (Chrome, Firefox, Edge)

### Installation

1.  **Install dependencies**
    ```bash
    npm install
    ```

2.  **Run the application**
    ```bash
    npm run dev
    ```

3.  **Open in browser**
    ```
    http://localhost:3000
    ```

### Alternative direct run
You can also open `public/index.html` directly in any modern web browser without a development server.

---

## 📋 Usage

### Web Interface
1.  Adjust building parameters on the left sidebar
2.  Click **Update Building Model** to regenerate
3.  Use 3D view controls to inspect the model
4.  Export trade packs or save versions from the right sidebar
5.  Compare different design versions

### Command Line Usage
```bash
# Run full calculation engine
node src/index.js

# Generate all reports
npm run generate-reports

# Export IFC BIM model
npm run export-ifc
```

### Programmatic Usage
```javascript
import { BuildingModel } from './src/core/BuildingModel.js';
import { ThreeDViewer } from './src/modules/ThreeDViewer.js';

// Create new building
const skyscraper = new BuildingModel({
    storeys: 60,
    buildingWidth: 42,
    buildingDepth: 42,
    typicalFloorHeight: 3.9
});

// Access all modules
console.log(`Total Height: ${skyscraper.totalHeight}m`);
console.log(`Total Cost: $${skyscraper.costEstimator.generateFullEstimate().summary.totalProjectCost}`);

// Export IFC
const ifcContent = skyscraper.ifcExporter.generateIFC();
```

---

## 📂 Project Structure

```
TPT Building Designer/
├── src/
│   ├── core/                      # Core system modules
│   │   ├── BuildingModel.js       # Main parametric model
│   │   ├── StandardsRegistry.js   # International building codes
│   │   └── MaterialsRegistry.js   # Material database
│   ├── modules/                   # Engineering discipline modules
│   │   ├── StructuralEngine.js
│   │   ├── FacadeDesigner.js
│   │   ├── ThreeDViewer.js
│   │   ├── FloorPlanGenerator.js
│   │   ├── RenderingEngine.js
│   │   ├── IFCExporter.js
│   │   └── ... (20+ modules total)
│   ├── output/                    # Export generators
│   └── index.js                   # Main entry point
├── public/
│   └── index.html                 # Web user interface
├── output/                        # Generated reports and exports
├── templates/                     # Document templates
├── DESIGN.md                      # Full system architecture
├── TODO.md                        # Master task list
└── package.json
```

---

## ⚙️ Key Parameters

| Parameter | Default | Range |
|---|---|---|
| `storeys` | 60 | 10 - 150 |
| `buildingWidth` | 42m | 20 - 80m |
| `buildingDepth` | 42m | 20 - 80m |
| `typicalFloorHeight` | 3.9m | 2.7 - 6.0m |
| `coreRatio` | 0.22 | 0.15 - 0.35 |
| `region` | NZ | NZ, AU, US, EU |

---

## 📄 Output Formats

✅ **Supported Exports:**
- Excel Bill of Quantities
- PDF Design Report
- IFC BIM Model (IFC4)
- SVG Floor Plans / Sections / Elevations
- PNG Renderings
- JSON Model Data
- 8 x Construction Trade Work Packs

---

## 🔧 Development

```bash
# Run development server
npm run dev

# Run tests
npm test

# Build production version
npm run build

# Generate full documentation
npm run docs
```

---

## 📏 Compliance Standards

| Standard | Status |
|---|---|
| NZS 3101 | ✅ Implemented |
| NZS 1170.2 | ✅ Implemented |
| NZS 1170.5 | ✅ Implemented |
| NZS 4211 | ✅ Implemented |
| ASHRAE 90.1 | ✅ Implemented |
| NZS 4512 | 🚧 In Progress |

---

## 📊 System Statistics

- Total lines of code: ~8,500
- Modules implemented: 21
- Trade work packs: 8
- Calculation methods: 127
- Output properties: 412

---

*Last Updated: 20/04/2026*