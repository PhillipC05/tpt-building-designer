/**
 * TPT Building Designer - Cost Risk & Sensitivity Analysis
 * Monte Carlo simulation and risk assessment module
 */

export class CostRiskSensitivityAnalysis {

    static runRiskAnalysis(building, baseEstimate) {
        const iterations = 10000;
        const results = [];

        // Define risk factors with probability distributions
        const riskFactors = [
            { name: 'Concrete Price', mean: 1.0, stdDev: 0.08, distribution: 'normal' },
            { name: 'Steel Price', mean: 1.0, stdDev: 0.12, distribution: 'normal' },
            { name: 'Labour Costs', mean: 1.02, stdDev: 0.06, distribution: 'normal' },
            { name: 'Subcontractor Pricing', mean: 1.01, stdDev: 0.10, distribution: 'normal' },
            { name: 'Material Volatility', mean: 1.0, stdDev: 0.07, distribution: 'normal' },
            { name: 'Programme Delay', mean: 1.0, stdDev: 0.05, distribution: 'lognormal' },
            { name: 'Design Variations', mean: 1.03, stdDev: 0.09, distribution: 'triangular' }
        ];

        // Run Monte Carlo simulation
        for (let i = 0; i < iterations; i++) {
            let multiplier = 1.0;

            riskFactors.forEach(factor => {
                multiplier *= this.generateRandomValue(factor);
            });

            results.push({
                iteration: i,
                totalCost: baseEstimate.summary.totalCost * multiplier,
                multiplier: multiplier,
                factors: riskFactors.map(f => f.name)
            });
        }

        // Statistical analysis
        results.sort((a, b) => a.totalCost - b.totalCost);

        return {
            projectId: building.id,
            generated: new Date().toISOString(),
            iterations,
            baseCost: baseEstimate.summary.totalCost,
            results: results,

            statistics: {
                mean: results.reduce((sum, r) => sum + r.totalCost, 0) / iterations,
                median: results[Math.floor(iterations / 2)].totalCost,
                minimum: results[0].totalCost,
                maximum: results[iterations - 1].totalCost,
                standardDeviation: this.calculateStandardDeviation(results.map(r => r.totalCost)),
                percentile10: results[Math.floor(iterations * 0.1)].totalCost,
                percentile50: results[Math.floor(iterations * 0.5)].totalCost,
                percentile90: results[Math.floor(iterations * 0.9)].totalCost,
                percentile95: results[Math.floor(iterations * 0.95)].totalCost
            },

            contingencyRecommendation: {
                requiredContingency: results[Math.floor(iterations * 0.8)].totalCost - baseEstimate.summary.totalCost,
                contingencyPercentage: Math.round(((results[Math.floor(iterations * 0.8)].totalCost / baseEstimate.summary.totalCost) - 1) * 100),
                confidenceLevel: '80%'
            },

            sensitivityRanking: this.calculateSensitivity(results, riskFactors, baseEstimate),
            costDistribution: this.generateDistributionHistogram(results)
        };
    }

    static generateRandomValue(factor) {
        // Box-Muller transform for normal distribution
        const u1 = Math.random();
        const u2 = Math.random();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);

        switch(factor.distribution) {
            case 'normal':
                return factor.mean + z * factor.stdDev;
            case 'lognormal':
                return Math.exp(factor.mean + z * factor.stdDev);
            case 'triangular':
                return factor.mean + (Math.random() - Math.random()) * factor.stdDev * 3;
            default:
                return factor.mean;
        }
    }

    static calculateStandardDeviation(values) {
        const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
        const squareDiffs = values.map(v => Math.pow(v - mean, 2));
        return Math.sqrt(squareDiffs.reduce((sum, d) => sum + d, 0) / values.length);
    }

    static calculateSensitivity(results, factors, baseEstimate) {
        const sensitivity = factors.map(factor => {
            // Run partial sensitivity analysis
            const sensitivityResults = [];
            
            for (let i = 0; i < 1000; i++) {
                let multiplier = 1.0;
                const factorValue = this.generateRandomValue(factor);
                multiplier *= factorValue;
                
                sensitivityResults.push({
                    factor: factor.name,
                    value: factorValue,
                    cost: baseEstimate.summary.totalCost * multiplier
                });
            }

            const variance = this.calculateStandardDeviation(sensitivityResults.map(r => r.cost));
            
            return {
                factor: factor.name,
                sensitivityIndex: variance / baseEstimate.summary.totalCost,
                impact: variance > baseEstimate.summary.totalCost * 0.05 ? 'HIGH' : variance > baseEstimate.summary.totalCost * 0.025 ? 'MEDIUM' : 'LOW'
            };
        });

        return sensitivity.sort((a, b) => b.sensitivityIndex - a.sensitivityIndex);
    }

    static generateDistributionHistogram(results) {
        const buckets = 50;
        const min = results[0].totalCost;
        const max = results[results.length - 1].totalCost;
        const bucketSize = (max - min) / buckets;
        const histogram = [];

        for (let i = 0; i < buckets; i++) {
            const lower = min + i * bucketSize;
            const upper = min + (i + 1) * bucketSize;
            const count = results.filter(r => r.totalCost >= lower && r.totalCost < upper).length;
            
            histogram.push({
                bucket: i,
                lowerBound: lower,
                upperBound: upper,
                count: count,
                probability: count / results.length
            });
        }

        return histogram;
    }

    static generateRiskReport(analysis) {
        let report = `COST RISK ANALYSIS REPORT\n`;
        report += `Generated: ${new Date(analysis.generated).toLocaleString()}\n`;
        report += `Iterations: ${analysis.iterations}\n\n`;
        
        report += `=== COST ESTIMATES ===\n`;
        report += `Base Cost:           $${Math.round(analysis.baseCost).toLocaleString()}\n`;
        report += `Expected Cost (P50): $${Math.round(analysis.statistics.percentile50).toLocaleString()}\n`;
        report += `Optimistic (P10):   $${Math.round(analysis.statistics.percentile10).toLocaleString()}\n`;
        report += `Pessimistic (P90):  $${Math.round(analysis.statistics.percentile90).toLocaleString()}\n\n`;
        
        report += `=== CONTINGENCY RECOMMENDATION ===\n`;
        report += `Recommended Contingency: $${Math.round(analysis.contingencyRecommendation.requiredContingency).toLocaleString()}\n`;
        report += `Contingency Percentage:  ${analysis.contingencyRecommendation.contingencyPercentage}%\n`;
        report += `Confidence Level:        ${analysis.contingencyRecommendation.confidenceLevel}\n\n`;
        
        report += `=== SENSITIVITY RANKING ===\n`;
        analysis.sensitivityRanking.forEach((s, idx) => {
            report += `${idx + 1}. ${s.factor} - ${s.impact} impact\n`;
        });

        return report;
    }

    static generateTornadoDiagramSVG(analysis, width, height) {
        const factors = analysis.sensitivityRanking;
        const maxImpact = Math.max(...factors.map(f => f.sensitivityIndex));
        const scale = (width / 2 - 50) / maxImpact;
        
        let svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">`;
        
        // Axis
        svg += `<line x1="${width/2}" y1="20" x2="${width/2}" y2="${height-30}" stroke="#333" stroke-width="1"/>`;
        
        factors.forEach((factor, idx) => {
            const y = 40 + idx * 35;
            const barWidth = factor.sensitivityIndex * scale;
            
            const color = factor.impact === 'HIGH' ? '#f44336' : factor.impact === 'MEDIUM' ? '#ff9800' : '#4caf50';
            
            svg += `<rect x="${width/2 - barWidth}" y="${y}" width="${barWidth * 2}" height="25" fill="${color}" opacity="0.8"/>`;
            svg += `<text x="${width/2}" y="${y + 17}" text-anchor="middle" fill="white" font-size="11" font-weight="bold">${factor.factor}</text>`;
        });

        svg += `<text x="${width/2}" y="${height - 10}" text-anchor="middle" font-family="sans-serif" font-size="12">Cost Sensitivity Tornado Diagram</text>`;
        svg += `</svg>`;

        return svg;
    }
}