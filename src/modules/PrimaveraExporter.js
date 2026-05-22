/**
 * Primavera P6 Exporter (stub)
 * Exports the construction programme as a Primavera P6 XML file (.xer / P6XML).
 * Full implementation requires mapping TPT programme data to P6 schema.
 *
 * Currently produces a valid XML shell with project metadata.
 * Compatible importers: Oracle Primavera P6, Microsoft Project (via P6 XML import).
 */

export default class PrimaveraExporter {
  constructor(buildingModel) {
    this.building = buildingModel;
  }

  /**
   * Export programme as P6 XML string.
   * @param {Object} programme - from ConstructionLogisticsPlanner or TradePackGenerator
   * @returns {string} P6 XML content
   */
  exportXML(programme = null) {
    const projectName = 'TPT Building Project';
    const startDate = new Date().toISOString().split('T')[0];
    const p = this.building.parameters;

    // Build basic WBS and activity list from trade offsets if no programme provided
    const activities = programme?.activities || this._deriveActivities();

    const activityXML = activities.map((act, i) =>
      `    <Activity>
      <ObjectId>${1000 + i}</ObjectId>
      <Name>${this._escapeXML(act.name)}</Name>
      <StartDate>${act.startDate || startDate}</StartDate>
      <FinishDate>${act.finishDate || startDate}</FinishDate>
      <Duration>${act.durationDays || 5}</Duration>
      <Type>TaskDependent</Type>
    </Activity>`
    ).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<!-- TPT Building Designer — Primavera P6 XML Export -->
<!-- NOTE: This is a stub export. Full P6 integration requires complete schema mapping. -->
<APIBusinessObjects>
  <Project>
    <ObjectId>1</ObjectId>
    <Name>${this._escapeXML(projectName)}</Name>
    <StartDate>${startDate}</StartDate>
    <DataDate>${startDate}</DataDate>
    <Status>Planned</Status>
    <Description>${p.storeys} storeys, ${p.buildingWidth}m × ${p.buildingDepth}m, H=${this.building.totalHeight?.toFixed(1)}m</Description>
    <Activities>
${activityXML}
    </Activities>
  </Project>
</APIBusinessObjects>`;
  }

  _deriveActivities() {
    const trades = [
      { name: 'Groundworks & Foundations', startWeek: 0, durationWeeks: 8 },
      { name: 'Concrete Structure', startWeek: 8, durationWeeks: this.building.parameters.storeys },
      { name: 'Structural Steel', startWeek: 12, durationWeeks: Math.ceil(this.building.parameters.storeys * 0.8) },
      { name: 'Building Envelope', startWeek: 20, durationWeeks: Math.ceil(this.building.parameters.storeys * 0.9) },
      { name: 'Mechanical Services', startWeek: 28, durationWeeks: Math.ceil(this.building.parameters.storeys * 0.7) },
      { name: 'Electrical Services', startWeek: 30, durationWeeks: Math.ceil(this.building.parameters.storeys * 0.7) },
      { name: 'Hydraulic Services', startWeek: 29, durationWeeks: Math.ceil(this.building.parameters.storeys * 0.7) },
      { name: 'Internal Finishes', startWeek: 38, durationWeeks: Math.ceil(this.building.parameters.storeys * 0.6) }
    ];

    const baseDate = new Date();
    return trades.map(t => {
      const start = new Date(baseDate);
      start.setDate(start.getDate() + t.startWeek * 7);
      const end = new Date(start);
      end.setDate(end.getDate() + t.durationWeeks * 7);
      return {
        name: t.name,
        startDate: start.toISOString().split('T')[0],
        finishDate: end.toISOString().split('T')[0],
        durationDays: t.durationWeeks * 7
      };
    });
  }

  _escapeXML(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
