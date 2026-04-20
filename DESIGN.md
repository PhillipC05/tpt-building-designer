# TPT Skyscraper Designer - System Design Specification

## System Architecture Overview

This is a parametric end-to-end skyscraper design system with full cascade dependency graph. All outputs are derived mathematically from core input parameters with zero manual configuration required.

---

## 🔹 Core Dependency Graph

```
Input Parameters
     ↓
Building Model ← Single Source of Truth
     ├─────────────────────────────────┐
     ↓                                 ↓
Structural Engine               Facade Designer
     ↓                                 ↓
Material Quantities         Aesthetic Specifications
     ↓                                 ↓
Engineering Calculations     Performance Values
     └─────────────────────────────────┘
                       ↓
             Trade Pack Generator
                       ↓
                8 x Tradie Packs
                       ↓
            Maintenance System
                       ↓
          Operations & Lifecycle Plan
```

✅ **Automatic Cascade Updates**: Any parameter change propagates through the entire system instantly.

---

## 🔹 Input Parameters

| Parameter | Default | Range |
|---|---|---|
| `storeys` | 60 | 10 - 120 |
| `buildingWidth` | 42m | 30 - 60m |
| `buildingDepth` | 42m | 30 - 60m |
| `typicalFloorHeight` | 3.9m | 3.3 - 4.5m |
| `coreRatio` | 0.22 | 0.18 - 0.28 |
| `windLoad` | 1.2 kPa | 0.8 - 2.5 kPa |
| `seismicZone` | 3 | 1 - 4 |

---

## 🔹 Output Deliverables

### 📐 Engineering Reports
| Document | Description |
|---|---|
| Structural Report | Core walls, columns, foundations, wind/seismic |
| Facade Report | Grid system, panel types, thermal performance |
| Material Takeoff | Full quantities for all building materials |
| Programme | Full construction schedule with trade offsets |

### 👷 Construction Trade Packs
✅ **8 Complete Work Packs:**
1.  Groundworks & Foundations
2.  Concrete Structure
3.  Structural Steel
4.  Building Envelope
5.  Mechanical Services
6.  Electrical Services
7.  Hydraulic Services
8.  Internal Finishes

Each pack contains:
- Scope definition
- Exact quantities
- Floor by floor programme
- Safety requirements
- Quality inspection checklists
- Required certifications

### 🔧 Operations & Maintenance
- Full asset register
- Daily/Weekly/Monthly/Annual maintenance schedules
- 100 year capital replacement plan
- Whole of life cost forecasting
- Emergency procedures

---

## 🔹 System Extension Points

### Adding New Disciplines
Implement this interface:
```javascript
class NewModule {
    constructor(buildingModel)
    recalculate()
    getReport()
}
```

Attach to building model:
```javascript
building.newModule = new NewModule(building)
```

### Adding New Output Formats
Available generators:
- JSON model export
- Excel material schedules
- PDF documentation
- 3D model export

---

## 🔹 Calculation Standards

| Discipline | Standard |
|---|---|
| Structural | NZS 3101 Concrete Structures |
| Wind Loading | NZS 1170.2 |
| Seismic | NZS 1170.5 |
| Facade | NZS 4211 |
| Accessibility | NZS 4121 |
| Fire | NZS 4512 |

---

## 🔹 Design Principles

1.  **Single Source of Truth**: All data originates from core building model
2.  **No Duplication**: Values are calculated once only
3.  **Idempotent**: Same inputs always produce same outputs
4.  **No Magic Numbers**: All constants are documented and adjustable
5.  **Progressive Enhancement**: Build from simple inputs to complex outputs

---

## 🔹 3D & Visualisation Pipeline

```
Building Model
      ↓
ThreeDViewer ← RenderingEngine
      ↓                ↓
Scene Geometry    Post Processing
      ↓                ↓
Orbit Controls   Ambient Occlusion
      ↓                ↓
Real Time Render    Anti-Aliasing
      ├─────────────────────────┤
      ↓                         ↓
Floor Plan Generator      IFC Exporter
      ↓                         ↓
Sections/Elevations        BIM Export
      ↓
SVG Drawing Output
```

---

## 🔹 User Interface Architecture

```
Browser
    ↓
Parameter Input Controls
    ↓
Event Bus
    ↓
Building Model Update
    ↓
3D Viewer Refresh
    ↓
Statistics Update
    ├───────────────────────┐
    ↓                       ↓
Version Control        Export System
    ↓                       ↓
History Storage        Trade Packs
    ↓
Comparison Reporting
```

---

## 🔹 Full System Module Map

| Module | Responsibility |
|---|---|
| `BuildingModel` | Core parametric geometry, cascade update system |
| `StructuralEngine` | Core walls, columns, foundations, wind/seismic |
| `FacadeDesigner` | Grid system, panel types, thermal performance |
| `MEPSystem` | Mechanical, electrical, plumbing design |
| `FireEngineering` | Egress, sprinklers, fire rating |
| `CostEstimationEngine` | Full BOQ, pricing, benchmarking |
| `ConstructionLogisticsPlanner` | Site layout, scheduling, crane positions |
| `CarbonFootprintCalculator` | Embodied and operational carbon |
| `ThreeDViewer` | Three.js real time visualisation |
| `FloorPlanGenerator` | 2D drawings, sections, elevations |
| `RenderingEngine` | Post processing, lighting, image export |
| `IFCExporter` | IFC4 BIM interoperability |
| `ReportGenerator` | PDF and Excel document generation |

---

*Last Updated: 20/04/2026*
