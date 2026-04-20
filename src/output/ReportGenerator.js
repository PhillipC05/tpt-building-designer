/**
 * PDF & Excel Report Generator
 * Exports all building documentation in standard industry formats
 */

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import ExcelJS from 'exceljs';
import fs from 'fs';
import materialsRegistry from '../core/MaterialsRegistry.js';

export class ReportGenerator {
    constructor(buildingModel) {
        this.building = buildingModel;
    }

    async generatePDFReport(outputPath) {
        const pdfDoc = await PDFDocument.create();
        const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
        const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

        // Page 1: Title Page
        const page1 = pdfDoc.addPage([595, 842]);
        page1.drawText('TPT SKYSCRAPER DESIGN REPORT', {
            x: 120, y: 700, size: 20, font: timesBold, color: rgb(0, 0, 0)
        });
        page1.drawText(`Building ID: ${this.building.id}`, {
            x: 180, y: 650, size: 12, font: timesRoman
        });
        page1.drawText(`Total Height: ${this.building.totalHeight.toFixed(1)}m`, {
            x: 180, y: 630, size: 12, font: timesRoman
        });
        page1.drawText(`Storeys: ${this.building.parameters.storeys}`, {
            x: 180, y: 610, size: 12, font: timesRoman
        });
        page1.drawText(`Gross Floor Area: ${(this.building.grossFloorArea / 1000).toFixed(1)} 000 m²`, {
            x: 180, y: 590, size: 12, font: timesRoman
        });

        // Page 2: Structural Summary
        const page2 = pdfDoc.addPage([595, 842]);
        page2.drawText('STRUCTURAL ENGINEERING', {
            x: 50, y: 800, size: 16, font: timesBold
        });

        const structural = this.building.structural.getStructuralReport();
        page2.drawText(`Core Width: ${structural.core.width.toFixed(1)}m`, {
            x: 50, y: 760, size: 12, font: timesRoman
        });
        page2.drawText(`Total Concrete: ${structural.materials.totalConcrete} m³`, {
            x: 50, y: 740, size: 12, font: timesRoman
        });
        page2.drawText(`Total Steel: ${structural.materials.totalReinforcement} tonnes`, {
            x: 50, y: 720, size: 12, font: timesRoman
        });
        page2.drawText(`Wind Base Shear: ${structural.wind.baseShear} kN`, {
            x: 50, y: 700, size: 12, font: timesRoman
        });
        page2.drawText(`Seismic Period: ${structural.seismic.fundamentalPeriod}s`, {
            x: 50, y: 680, size: 12, font: timesRoman
        });

        const pdfBytes = await pdfDoc.save();
        fs.writeFileSync(outputPath, pdfBytes);

        return { path: outputPath, size: pdfBytes.length };
    }

    async generateExcelBOQ(outputPath) {
        const workbook = new ExcelJS.Workbook();

        // BOQ Sheet
        const boqSheet = workbook.addWorksheet('Bill Of Quantities');
        boqSheet.columns = [
            { header: 'Item', key: 'description', width: 50 },
            { header: 'Quantity', key: 'quantity', width: 15 },
            { header: 'Unit', key: 'unit', width: 10 },
            { header: 'Unit Cost', key: 'unitCost', width: 15 },
            { header: 'Total Cost', key: 'totalCost', width: 15 },
            { header: 'Carbon', key: 'carbon', width: 15 }
        ];

        const boq = materialsRegistry.generateBOQ(this.building);
        boq.lineItems.forEach(item => {
            boqSheet.addRow({
                description: item.description,
                quantity: item.quantity,
                unit: item.unit,
                unitCost: item.unitCost,
                totalCost: item.totalCost,
                carbon: item.carbon
            });
        });

        // Summary Sheet
        const summarySheet = workbook.addWorksheet('Project Summary');
        summarySheet.addRow(['Building Height', `${this.building.totalHeight.toFixed(1)}m`]);
        summarySheet.addRow(['Storeys', this.building.parameters.storeys]);
        summarySheet.addRow(['Gross Floor Area', this.building.grossFloorArea]);
        summarySheet.addRow(['Total Project Cost', boq.summary.totalCost]);

        await workbook.xlsx.writeFile(outputPath);

        return { path: outputPath };
    }

    async generateMaterialSchedule(outputPath) {
        const workbook = new ExcelJS.Workbook();
        const scheduleSheet = workbook.addWorksheet('Material Schedule');
        
        scheduleSheet.columns = [
            { header: 'Material Code', key: 'code', width: 15 },
            { header: 'Description', key: 'description', width: 40 },
            { header: 'Specification', key: 'spec', width: 25 },
            { header: 'Total Quantity', key: 'quantity', width: 15 },
            { header: 'Unit', key: 'unit', width: 10 },
            { header: 'Delivery Stage', key: 'stage', width: 12 },
            { header: 'Supplier Ref', key: 'supplier', width: 15 }
        ];

        const materials = materialsRegistry.getScheduledMaterials(this.building);
        materials.forEach(material => {
            scheduleSheet.addRow(material);
        });

        // Add conditional formatting for critical materials
        scheduleSheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
            if (rowNumber > 1 && row.getCell('quantity').value > 1000) {
                row.eachCell(cell => cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFFFFCC' }
                });
            }
        });

        await workbook.xlsx.writeFile(outputPath);
        return { path: outputPath, items: materials.length };
    }

    async generateDrawingSheet(outputPath) {
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([842, 595]); // A3 Landscape
        const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

        // Drawing border
        page.drawRectangle({ x: 20, y: 20, width: 802, height: 555, borderColor: rgb(0,0,0), borderWidth: 1 });
        
        // Title block
        page.drawRectangle({ x: 600, y: 20, width: 222, height: 100, borderColor: rgb(0,0,0), borderWidth: 1 });
        page.drawText('TPT BUILDING DESIGN', { x: 610, y: 100, size: 12, font: helveticaBold });
        page.drawText(`DRAWING: ${this.building.id}-GEN-001`, { x: 610, y: 80, size: 10, font: helvetica });
        page.drawText(`SCALE: 1:${this.building.parameters.scale || 100}`, { x: 610, y: 65, size: 9, font: helvetica });
        page.drawText(`DATE: ${new Date().toLocaleDateString()}`, { x: 610, y: 50, size: 9, font: helvetica });

        // North point
        page.drawLine({ start: { x: 70, y: 500 }, end: { x: 70, y: 520 }, thickness: 2 });
        page.drawText('N', { x: 65, y: 525, size: 10, font: helveticaBold });

        const pdfBytes = await pdfDoc.save();
        fs.writeFileSync(outputPath, pdfBytes);
        return { path: outputPath };
    }

    async generateSpecifications(outputPath) {
        const pdfDoc = await PDFDocument.create();
        const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
        const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

        const sections = [
            { title: 'PART 1 - GENERAL', content: [
                '1.1 SCOPE',
                'This specification covers the design, supply, installation and commissioning of all works',
                '1.2 REFERENCED STANDARDS',
                'AS/NZS 1170 Structural design actions',
                'AS 3600 Concrete structures',
                'AS 4100 Steel structures',
                'NZS 4219 Performance of buildings in fire'
            ]},
            { title: 'PART 2 - PRODUCTS', content: [
                '2.1 CONCRETE SPECIFICATION',
                'Normal Class 32.5MPa, slump 100mm ± 25mm',
                '2.2 STRUCTURAL STEEL',
                'Grade 300PLUS steel to AS 3679.1',
                '2.3 FACADE GLAZING',
                'Tempered glass 12mm thick, U-value 1.2 W/m²K'
            ]},
            { title: 'PART 3 - EXECUTION', content: [
                '3.1 WORKMANSHIP STANDARDS',
                'All works shall be carried out by suitably qualified and experienced personnel',
                '3.2 QUALITY CONTROL',
                'Independent testing shall be carried out at 7 and 28 days for all concrete pours'
            ]}
        ];

        let currentY = 780;
        let page = pdfDoc.addPage([595, 842]);

        for (const section of sections) {
            if (currentY < 100) {
                page = pdfDoc.addPage([595, 842]);
                currentY = 780;
            }
            
            page.drawText(section.title, { x: 50, y: currentY, size: 14, font: timesBold });
            currentY -= 30;

            for (const line of section.content) {
                page.drawText(line, { x: 50, y: currentY, size: 11, font: timesRoman });
                currentY -= 20;
            }
            currentY -= 20;
        }

        const pdfBytes = await pdfDoc.save();
        fs.writeFileSync(outputPath, pdfBytes);
        return { path: outputPath, sections: sections.length };
    }

    async generateMethodStatement(outputPath, tradeType = 'GENERAL') {
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([595, 842]);
        const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

        const methodStatements = {
            GENERAL: {
                title: 'GENERAL SAFE WORK METHOD STATEMENT',
                steps: [
                    '1. PRE-WORK SAFETY ASSESSMENT',
                    '2. PERMIT TO WORK AUTHORISATION',
                    '3. SITE INDUCTION AND BRIEFING',
                    '4. EQUIPMENT INSPECTION',
                    '5. WORK EXECUTION',
                    '6. HOUSEKEEPING',
                    '7. HANDOVER INSPECTION'
                ]
            },
            STRUCTURAL: {
                title: 'CONCRETE POUR METHOD STATEMENT',
                steps: [
                    '1. FORMWORK INSPECTION AND SIGN OFF',
                    '2. REINFORCEMENT INSPECTION',
                    '3. CONCRETE DELIVERY SCHEDULING',
                    '4. POUR SEQUENCE OPERATION',
                    '5. VIBRATION AND FINISHING',
                    '6. CURING PROCEDURE',
                    '7. STRENGTH TESTING'
                ]
            }
        };

        const ms = methodStatements[tradeType] || methodStatements.GENERAL;

        page.drawText(ms.title, { x: 50, y: 780, size: 16, font: helveticaBold });
        page.drawText(`PROJECT: ${this.building.id}`, { x: 50, y: 740, size: 12, font: helvetica });
        page.drawText(`DATE: ${new Date().toLocaleDateString()}`, { x: 50, y: 720, size: 12, font: helvetica });
        
        let y = 680;
        ms.steps.forEach(step => {
            page.drawText(step, { x: 50, y, size: 11, font: helveticaBold });
            y -= 40;
        });

        page.drawText('APPROVED BY: _________________________', { x: 50, y: 100, size: 11, font: helvetica });
        page.drawText('DATE: ____________', { x: 350, y: 100, size: 11, font: helvetica });

        const pdfBytes = await pdfDoc.save();
        fs.writeFileSync(outputPath, pdfBytes);
        return { path: outputPath, type: tradeType };
    }

    async exportAllReports(basePath) {
        const reports = [];
        reports.push(await this.generatePDFReport(`${basePath}/DesignReport.pdf`));
        reports.push(await this.generateExcelBOQ(`${basePath}/BillOfQuantities.xlsx`));
        reports.push(await this.generateMaterialSchedule(`${basePath}/MaterialSchedule.xlsx`));
        reports.push(await this.generateDrawingSheet(`${basePath}/DrawingSheet.pdf`));
        reports.push(await this.generateSpecifications(`${basePath}/ProjectSpecifications.pdf`));
        reports.push(await this.generateMethodStatement(`${basePath}/MethodStatement.pdf`));
        return reports;
    }
}
