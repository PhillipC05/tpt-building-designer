/**
 * International Building Standards Registry
 * Region specific code compliance for all jurisdictions
 */

export class StandardsRegistry {
    constructor() {
        this.standards = this.loadStandards();
        this.currentRegion = 'NZ';
    }

    loadStandards() {
        return {
            'NZ': {
                name: 'New Zealand',
                standards: {
                    structural: 'NZS 3101:2006',
                    wind: 'NZS 1170.2:2011',
                    seismic: 'NZS 1170.5:2004',
                    facade: 'NZS 4211:2006',
                    fire: 'NZS 4512:2019',
                    accessibility: 'NZS 4121:2001',
                    energy: 'NZS 4218:2009'
                },
                windLoadFactor: 1.2,
                seismicZoneFactor: 0.4,
                liveLoad: 3.5,
                snowLoad: 0.6,
                temperatureRange: [-5, 35]
            },
            'AU': {
                name: 'Australia',
                standards: {
                    structural: 'AS 3600:2018',
                    wind: 'AS 1170.2:2021',
                    seismic: 'AS 1170.4:2007',
                    facade: 'AS 4284:2008',
                    fire: 'AS 3745:2010',
                    accessibility: 'AS 1428.1:2009',
                    energy: 'NCC Volume J'
                },
                windLoadFactor: 1.0,
                seismicZoneFactor: 0.12,
                liveLoad: 3.0,
                snowLoad: 0.4,
                temperatureRange: [0, 45]
            },
            'US': {
                name: 'United States',
                standards: {
                    structural: 'ACI 318-19',
                    wind: 'ASCE 7-22',
                    seismic: 'ASCE 7-22',
                    facade: 'ASTM E283',
                    fire: 'NFPA 101',
                    accessibility: 'ADA 2010',
                    energy: 'ASHRAE 90.1'
                },
                windLoadFactor: 1.4,
                seismicZoneFactor: 0.3,
                liveLoad: 2.4,
                snowLoad: 1.2,
                temperatureRange: [-20, 40]
            },
            'EU': {
                name: 'European Union',
                standards: {
                    structural: 'EN 1992-1-1',
                    wind: 'EN 1991-1-4',
                    seismic: 'EN 1998-1',
                    facade: 'EN 13830',
                    fire: 'EN 1991-1-2',
                    accessibility: 'EN 17210',
                    energy: 'EPBD'
                },
                windLoadFactor: 1.1,
                seismicZoneFactor: 0.25,
                liveLoad: 2.0,
                snowLoad: 0.9,
                temperatureRange: [-15, 38]
            },
            'UK': {
                name: 'United Kingdom',
                standards: {
                    structural: 'BS 8110',
                    wind: 'BS EN 1991-1-4 NA',
                    seismic: 'BS EN 1998-1 NA',
                    facade: 'BS 8210',
                    fire: 'BS 9999',
                    accessibility: 'BS 8300',
                    energy: 'Part L'
                },
                windLoadFactor: 1.3,
                seismicZoneFactor: 0.05,
                liveLoad: 2.5,
                snowLoad: 0.7,
                temperatureRange: [-10, 30]
            },
            'SG': {
                name: 'Singapore',
                standards: {
                    structural: 'SS CP 65',
                    wind: 'CP 65:1999',
                    seismic: 'Not Required',
                    facade: 'SS 533',
                    fire: 'SS CP 10',
                    accessibility: 'SS 473',
                    energy: 'BCA Green Mark'
                },
                windLoadFactor: 1.6,
                seismicZoneFactor: 0.0,
                liveLoad: 3.0,
                snowLoad: 0.0,
                temperatureRange: [22, 35]
            },
            'CN': {
                name: 'China',
                standards: {
                    structural: 'GB 50010-2010',
                    wind: 'GB 50009-2012',
                    seismic: 'GB 50011-2010',
                    facade: 'GB 50210',
                    fire: 'GB 50016-2014',
                    accessibility: 'GB 50763-2012',
                    energy: 'GB 50189-2015'
                },
                windLoadFactor: 1.3,
                seismicZoneFactor: 0.35,
                liveLoad: 2.0,
                snowLoad: 0.5,
                temperatureRange: [-30, 40]
            },
            'IN': {
                name: 'India',
                standards: {
                    structural: 'IS 456:2000',
                    wind: 'IS 875 Part 3',
                    seismic: 'IS 1893 Part 1',
                    facade: 'IS 16700',
                    fire: 'IS 16413',
                    accessibility: 'IS 15593',
                    energy: 'ECBC 2017'
                },
                windLoadFactor: 1.4,
                seismicZoneFactor: 0.4,
                liveLoad: 4.0,
                snowLoad: 0.3,
                temperatureRange: [0, 45]
            },
            'ZA': {
                name: 'South Africa',
                standards: {
                    structural: 'SANS 10100',
                    wind: 'SANS 10160-3',
                    seismic: 'SANS 10160-4',
                    facade: 'SANS 204',
                    fire: 'SANS 10400',
                    accessibility: 'SANS 10400-S',
                    energy: 'SANS 204'
                },
                windLoadFactor: 1.2,
                seismicZoneFactor: 0.15,
                liveLoad: 3.0,
                snowLoad: 0.1,
                temperatureRange: [0, 40]
            },
            'KE': {
                name: 'Kenya',
                standards: {
                    structural: 'BS 8110',
                    wind: 'CP 3: Chapter V',
                    seismic: 'No Standard',
                    facade: 'Generic',
                    fire: 'BS 9999',
                    accessibility: 'Kenya Access Act 2010',
                    energy: 'Generic'
                },
                windLoadFactor: 1.4,
                seismicZoneFactor: 0.1,
                liveLoad: 3.5,
                snowLoad: 0.0,
                temperatureRange: [10, 35],
                developingMarket: true
            },
            'NG': {
                name: 'Nigeria',
                standards: {
                    structural: 'BS 8110',
                    wind: 'NIS 103',
                    seismic: 'No Standard',
                    facade: 'Generic',
                    fire: 'NFPA 101',
                    accessibility: 'Generic',
                    energy: 'Generic'
                },
                windLoadFactor: 1.2,
                seismicZoneFactor: 0.05,
                liveLoad: 3.0,
                snowLoad: 0.0,
                temperatureRange: [15, 38],
                developingMarket: true
            },
            'ID': {
                name: 'Indonesia',
                standards: {
                    structural: 'SNI 03-1726',
                    wind: 'SNI 03-1732',
                    seismic: 'SNI 1726-2019',
                    facade: 'Generic',
                    fire: 'SNI 03-1741',
                    accessibility: 'Generic',
                    energy: 'SNI 03-6462'
                },
                windLoadFactor: 1.3,
                seismicZoneFactor: 0.5,
                liveLoad: 3.0,
                snowLoad: 0.0,
                temperatureRange: [20, 35],
                developingMarket: true
            }
        };
    }

    setRegion(regionCode) {
        if (!this.standards[regionCode]) {
            throw new Error(`Unknown region code: ${regionCode}. Available: ${Object.keys(this.standards).join(', ')}`);
        }
        this.currentRegion = regionCode;
        return this.standards[regionCode];
    }

    getCurrentStandard(type) {
        return this.standards[this.currentRegion].standards[type];
    }

    getRegionalFactor(factor) {
        return this.standards[this.currentRegion][factor];
    }

    getComplianceMatrix() {
        return {
            region: this.currentRegion,
            standards: this.standards[this.currentRegion].standards,
            complianceStatus: 'PRELIMINARY',
            checkStatus: this.generateComplianceChecks()
        };
    }

    generateComplianceChecks() {
        const checks = [];
        Object.entries(this.standards[this.currentRegion].standards).forEach(([type, code]) => {
            checks.push({
                type,
                code,
                status: 'REQUIRED',
                checked: false,
                auditor: null
            });
        });
        return checks;
    }

    getAvailableRegions() {
        return Object.entries(this.standards).map(([code, region]) => ({
            code,
            name: region.name
        }));
    }

    isDevelopingMarket() {
        return this.standards[this.currentRegion].developingMarket === true;
    }

    getCostAdjustmentFactor() {
        if (this.isDevelopingMarket()) {
            return 0.65;
        }
        return 1.0;
    }

    getLabourProductivityFactor() {
        if (this.isDevelopingMarket()) {
            return 0.6;
        }
        return 1.0;
    }

    getMaterialAvailabilityFactor() {
        if (this.isDevelopingMarket()) {
            return 0.8;
        }
        return 1.0;
    }

    getSupportedCities() {
        return [
            'Auckland', 'Sydney', 'Melbourne', 'Singapore', 'Hong Kong',
            'Tokyo', 'Shanghai', 'Beijing', 'Mumbai', 'Delhi',
            'London', 'Paris', 'Berlin', 'New York', 'Chicago',
            'Los Angeles', 'Dubai', 'Johannesburg', 'Nairobi', 'Lagos',
            'Jakarta', 'Bangkok', 'Kuala Lumpur', 'Seoul', 'Moscow'
        ];
    }
}

export default new StandardsRegistry();