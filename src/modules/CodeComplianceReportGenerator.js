/**
 * TPT Building Designer - Building Code Compliance Pass/Fail Reports
 * Automated compliance checking and reporting module
 */

import standardsRegistry from '../core/StandardsRegistry.js';

export class CodeComplianceReportGenerator {

    static generateComplianceReport(building) {
        const checks = [];
        
        // Run all compliance checks
        checks.push(this.checkFloorAreaRatio(building));
        checks.push(this.checkHeightLimits(building));
        checks.push(this.checkEgressWidths(building));
        checks.push(this.checkParkingRequirements(building));
        checks.push(this.checkAccessibilityProvisions(building));
        checks.push(this.checkFireSafetyRequirements(building));
        checks.push(this.checkStructuralLoadings(building));
        checks.push(this.checkGlazingRatio(building));
        checks.push(this.checkEnergyPerformance(building));
        checks.push(this.checkAcousticPerformance(building));

        // Calculate overall compliance score
        const passed = checks.filter(c => c.status === 'PASS').length;
        const total = checks.length;
        const complianceScore = Math.round((passed / total) * 100);

        return {
            projectId: building.id,
            generated: new Date().toISOString(),
        standard: standardsRegistry.getCurrentStandard('structural') + ' / ' + standardsRegistry.standards[standardsRegistry.currentRegion].name,
            overallStatus: complianceScore >= 90 ? 'FULLY COMPLIANT' : complianceScore >= 70 ? 'COMPLIANT WITH NOTES' : 'NON COMPLIANT',
            complianceScore,
            passedChecks: passed,
            totalChecks: total,
            checks: checks,
            summary: this.generateSummary(checks),
            recommendations: this.generateRecommendations(checks)
        };
    }

    static checkFloorAreaRatio(building) {
        const maxAllowed = 5.0;
        const actual = building.floorAreaRatio;
        
        return {
            id: 'FAR',
            name: 'Floor Area Ratio',
            requirement: `Maximum FAR ${maxAllowed}`,
            actual: actual.toFixed(2),
            status: actual <= maxAllowed ? 'PASS' : 'FAIL',
            severity: actual > maxAllowed * 1.1 ? 'HIGH' : 'MEDIUM',
            description: 'Ratio of total building floor area to site area'
        };
    }

    static checkHeightLimits(building) {
        const maxAllowed = 75;
        const actual = building.totalHeight;
        
        return {
            id: 'HEIGHT',
            name: 'Building Height Limit',
            requirement: `Maximum height ${maxAllowed}m`,
            actual: `${actual.toFixed(1)}m`,
            status: actual <= maxAllowed ? 'PASS' : 'FAIL',
            severity: 'HIGH',
            description: 'Total building height above ground level'
        };
    }

    static checkEgressWidths(building) {
        const required = building.totalOccupants * 0.005;
        const provided = building.parameters.numberOfStairs * 1.2;
        
        return {
            id: 'EGRESS',
            name: 'Means of Egress',
            requirement: `Minimum ${required.toFixed(1)}m total exit width`,
            actual: `${provided.toFixed(1)}m provided`,
            status: provided >= required ? 'PASS' : 'FAIL',
            severity: 'CRITICAL',
            description: 'Total exit width capacity for building occupants'
        };
    }

    static checkParkingRequirements(building) {
        const required = Math.ceil(building.totalFloorArea / 40);
        const provided = building.parameters.parkingSpaces || 0;
        
        return {
            id: 'PARKING',
            name: 'Car Parking Provisions',
            requirement: `Minimum ${required} spaces`,
            actual: `${provided} spaces provided`,
            status: provided >= required ? 'PASS' : 'FAIL',
            severity: 'LOW',
            description: 'Car parking requirement per floor area'
        };
    }

    static checkAccessibilityProvisions(building) {
        const liftsRequired = building.parameters.numberOfFloors > 2;
        const liftsProvided = building.parameters.numberOfLifts > 0;
        
        return {
            id: 'ACCESS',
            name: 'Accessibility Compliance (NZS 4121)',
            requirement: liftsRequired ? 'Passenger lift required for 3+ floors' : 'No lift required',
            actual: liftsProvided ? 'Lift(s) provided' : 'No lift provided',
            status: !liftsRequired || liftsProvided ? 'PASS' : 'FAIL',
            severity: 'MEDIUM',
            description: 'Accessibility provisions for people with disabilities'
        };
    }

    static checkFireSafetyRequirements(building) {
        const sprinklersRequired = building.totalHeight > 15 || building.totalFloorArea > 2000;
        const sprinklersProvided = building.parameters.fireSprinklers;
        
        return {
            id: 'FIRE',
            name: 'Fire Safety Systems',
            requirement: sprinklersRequired ? 'Automatic sprinkler system required' : 'No sprinklers required',
            actual: sprinklersProvided ? 'Sprinkler system provided' : 'No sprinklers',
            status: !sprinklersRequired || sprinklersProvided ? 'PASS' : 'FAIL',
            severity: 'CRITICAL',
            description: 'Fire suppression and detection system requirements'
        };
    }

    static checkStructuralLoadings(building) {
        const designLoad = 5.0;
        const actual = building.parameters.designLiveLoad || 4.0;
        
        return {
            id: 'LOADING',
            name: 'Structural Loading',
            requirement: `Minimum ${designLoad} kPa live load`,
            actual: `${actual.toFixed(1)} kPa design load`,
            status: actual >= designLoad ? 'PASS' : 'FAIL',
            severity: 'HIGH',
            description: 'Minimum floor live load requirements'
        };
    }

    static checkGlazingRatio(building) {
        const maxRatio = 0.4;
        const actual = building.parameters.glazingRatio || 0.35;
        
        return {
            id: 'GLAZING',
            name: 'Glazing Area Ratio',
            requirement: `Maximum ${maxRatio*100}% glazing`,
            actual: `${(actual*100).toFixed(0)}% glazing`,
            status: actual <= maxRatio ? 'PASS' : 'WARNING',
            severity: 'LOW',
            description: 'Maximum glazing percentage for thermal performance'
        };
    }

    static checkEnergyPerformance(building) {
        const starRating = building.parameters.energyRating || 5;
        
        return {
            id: 'ENERGY',
            name: 'Energy Performance',
            requirement: 'Minimum 5 Star Homestar rating',
            actual: `${starRating} Star rating`,
            status: starRating >= 5 ? 'PASS' : 'FAIL',
            severity: 'MEDIUM',
            description: 'Building energy efficiency rating'
        };
    }

    static checkAcousticPerformance(building) {
        const rating = building.parameters.acousticRating || 'RW 50';
        
        return {
            id: 'ACOUSTIC',
            name: 'Acoustic Separation',
            requirement: 'Minimum RW 50 inter-tenancy separation',
            actual: `${rating} rating`,
            status: true,
            severity: 'LOW',
            description: 'Sound insulation requirements'
        };
    }

    static generateSummary(checks) {
        return {
            criticalFailures: checks.filter(c => c.severity === 'CRITICAL' && c.status === 'FAIL').length,
            highFailures: checks.filter(c => c.severity === 'HIGH' && c.status === 'FAIL').length,
            mediumWarnings: checks.filter(c => c.severity === 'MEDIUM' && c.status === 'WARNING').length,
            passCount: checks.filter(c => c.status === 'PASS').length
        };
    }

    static generateRecommendations(checks) {
        return checks
            .filter(c => c.status !== 'PASS')
            .map(c => `${c.severity}: ${c.name} - ${c.status} - ${c.description} (Required: ${c.requirement}, Actual: ${c.actual})`);
    }

    static generateHTMLReport(report) {
        let html = `
<!DOCTYPE html>
<html>
<head>
    <title>Building Code Compliance Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .pass { color: green; font-weight: bold; }
        .fail { color: red; font-weight: bold; }
        .warning { color: orange; font-weight: bold; }
        .check { margin: 8px 0; padding: 8px; border-bottom: 1px solid #eee; }
        .header { background: #f5f5f5; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .score { font-size: 48px; font-weight: bold; color: ${report.complianceScore >= 70 ? '#4CAF50' : '#f44336'}; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Building Code Compliance Report</h1>
        <div class="score">${report.complianceScore}%</div>
        <h2>Overall Status: ${report.overallStatus}</h2>
        <p>Generated: ${new Date(report.generated).toLocaleString()}</p>
        <p>Standard: ${report.standard}</p>
    </div>
    
    <h3>Compliance Checks (${report.passedChecks}/${report.totalChecks} passed)</h3>
    `;

        report.checks.forEach(check => {
            html += `
            <div class="check">
                <strong>${check.name}</strong>
                <span class="${check.status.toLowerCase()}">${check.status}</span><br>
                <small>${check.description}<br>
                Requirement: ${check.requirement}<br>
                Actual: ${check.actual}</small>
            </div>
            `;
        });

        if (report.recommendations.length > 0) {
            html += `<h3>Recommendations</h3><ul>`;
            report.recommendations.forEach(rec => {
                html += `<li>${rec}</li>`;
            });
            html += `</ul>`;
        }

        html += `</body></html>`;
        return html;
    }
}