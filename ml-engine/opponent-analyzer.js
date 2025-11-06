/**
 * OPPONENT ANALYZER - Machine Learning System
 * Analyzes opposing lawyers, law firms, judges, and patterns
 * Uses ML algorithms to predict strategies and outcomes
 * Learns from case history and builds winning playbooks
 */

const fs = require('fs');
const path = require('path');

class OpponentAnalyzer {
    constructor() {
        this.database = {
            lawyers: new Map(),
            lawFirms: new Map(),
            judges: new Map(),
            opposingParties: new Map()
        };
        
        this.patterns = {
            settlementBehavior: [],
            motionTactics: [],
            discoveryStrategies: [],
            trialBehavior: []
        };
        
        this.predictions = new Map();
        this.winRates = new Map();
        
        // Load existing database
        this.loadDatabase();
    }

    /**
     * Analyze opposing lawyer/attorney
     */
    async analyzeLawyer(lawyerName, barNumber = null) {
        console.log(`🔍 Analyzing lawyer: ${lawyerName}`);
        
        let profile = this.database.lawyers.get(lawyerName) || {
            name: lawyerName,
            barNumber: barNumber,
            cases: [],
            winRate: 0,
            settlementRate: 0,
            avgSettlementAmount: 0,
            tactics: [],
            weaknesses: [],
            strengths: [],
            predictedBehavior: {},
            lastUpdated: new Date().toISOString()
        };

        // Search for lawyer's case history
        const caseHistory = await this.searchLawyerCases(lawyerName);
        profile.cases = caseHistory;

        // Calculate statistics
        profile.winRate = this.calculateWinRate(caseHistory);
        profile.settlementRate = this.calculateSettlementRate(caseHistory);
        profile.avgSettlementAmount = this.calculateAvgSettlement(caseHistory);

        // Identify tactics and patterns
        profile.tactics = this.identifyTactics(caseHistory);
        profile.weaknesses = this.identifyWeaknesses(caseHistory);
        profile.strengths = this.identifyStrengths(caseHistory);

        // Predict behavior
        profile.predictedBehavior = this.predictBehavior(profile);

        // Save to database
        this.database.lawyers.set(lawyerName, profile);
        this.saveDatabase();

        return profile;
    }

    /**
     * Analyze law firm
     */
    async analyzeLawFirm(firmName) {
        console.log(`🏢 Analyzing law firm: ${firmName}`);
        
        let profile = this.database.lawFirms.get(firmName) || {
            name: firmName,
            attorneys: [],
            caseTypes: [],
            winRate: 0,
            avgCaseDuration: 0,
            settlementTendency: 0,
            resources: 'unknown',
            reputation: 0,
            commonStrategies: [],
            lastUpdated: new Date().toISOString()
        };

        // Search firm's case history
        const firmCases = await this.searchFirmCases(firmName);
        
        // Analyze firm patterns
        profile.caseTypes = this.extractCaseTypes(firmCases);
        profile.winRate = this.calculateWinRate(firmCases);
        profile.avgCaseDuration = this.calculateAvgDuration(firmCases);
        profile.settlementTendency = this.calculateSettlementTendency(firmCases);
        profile.commonStrategies = this.identifyFirmStrategies(firmCases);

        // Estimate resources
        profile.resources = this.estimateResources(firmCases);
        profile.reputation = this.calculateReputation(firmCases);

        this.database.lawFirms.set(firmName, profile);
        this.saveDatabase();

        return profile;
    }

    /**
     * Analyze judge
     */
    async analyzeJudge(judgeName, jurisdiction) {
        console.log(`⚖️ Analyzing judge: ${judgeName}`);
        
        let profile = this.database.judges.get(judgeName) || {
            name: judgeName,
            jurisdiction: jurisdiction,
            rulings: [],
            plaintiffFavorability: 0.5,
            defendantFavorability: 0.5,
            settlementEncouragement: 0.5,
            strictness: 0.5,
            commonRulings: [],
            biases: [],
            tendencies: [],
            lastUpdated: new Date().toISOString()
        };

        // Search judge's ruling history
        const rulings = await this.searchJudgeRulings(judgeName);
        profile.rulings = rulings;

        // Calculate favorability
        const favorability = this.calculateFavorability(rulings);
        profile.plaintiffFavorability = favorability.plaintiff;
        profile.defendantFavorability = favorability.defendant;

        // Analyze tendencies
        profile.settlementEncouragement = this.judgeSettlementTendency(rulings);
        profile.strictness = this.judgeStrictness(rulings);
        profile.commonRulings = this.identifyCommonRulings(rulings);
        profile.tendencies = this.identifyJudgeTendencies(rulings);
        profile.biases = this.identifyBiases(rulings);

        this.database.judges.set(judgeName, profile);
        this.saveDatabase();

        return profile;
    }

    /**
     * Search for lawyer's case history
     */
    async searchLawyerCases(lawyerName) {
        // This would integrate with legal databases
        // For now, return demo data structure
        return [
            {
                caseNumber: 'DEMO-001',
                type: 'civil',
                outcome: 'settlement',
                amount: 25000,
                duration: 180,
                date: '2024-01-15'
            }
        ];
    }

    /**
     * Search for firm's cases
     */
    async searchFirmCases(firmName) {
        return [
            {
                caseNumber: 'DEMO-FIRM-001',
                type: 'insurance_defense',
                outcome: 'defense_verdict',
                duration: 365
            }
        ];
    }

    /**
     * Search judge's rulings
     */
    async searchJudgeRulings(judgeName) {
        return [
            {
                caseType: 'landlord-tenant',
                ruling: 'plaintiff',
                issue: 'security_deposit',
                date: '2024-03-01'
            }
        ];
    }

    /**
     * Calculate win rate from case history
     */
    calculateWinRate(cases) {
        if (cases.length === 0) return 0;
        
        const wins = cases.filter(c => 
            c.outcome === 'win' || 
            c.outcome === 'plaintiff_verdict' ||
            c.outcome === 'favorable_settlement'
        ).length;
        
        return (wins / cases.length).toFixed(3);
    }

    /**
     * Calculate settlement rate
     */
    calculateSettlementRate(cases) {
        if (cases.length === 0) return 0;
        
        const settlements = cases.filter(c => 
            c.outcome === 'settlement' || 
            c.outcome === 'favorable_settlement'
        ).length;
        
        return (settlements / cases.length).toFixed(3);
    }

    /**
     * Calculate average settlement amount
     */
    calculateAvgSettlement(cases) {
        const settlements = cases.filter(c => c.amount > 0);
        if (settlements.length === 0) return 0;
        
        const total = settlements.reduce((sum, c) => sum + c.amount, 0);
        return Math.round(total / settlements.length);
    }

    /**
     * Calculate average case duration
     */
    calculateAvgDuration(cases) {
        if (cases.length === 0) return 0;
        
        const total = cases.reduce((sum, c) => sum + (c.duration || 0), 0);
        return Math.round(total / cases.length);
    }

    /**
     * Identify tactics used by lawyer
     */
    identifyTactics(cases) {
        const tactics = [];
        
        // Analyze case patterns
        cases.forEach(c => {
            if (c.motions && c.motions.includes('motion_to_dismiss')) {
                tactics.push('early_dismissal_attempts');
            }
            if (c.discovery && c.discovery === 'aggressive') {
                tactics.push('aggressive_discovery');
            }
            if (c.settlementTiming === 'late') {
                tactics.push('delays_settlement');
            }
        });

        return [...new Set(tactics)];
    }

    /**
     * Identify weaknesses
     */
    identifyWeaknesses(cases) {
        const weaknesses = [];
        
        const lossRate = cases.filter(c => c.outcome === 'loss').length / cases.length;
        if (lossRate > 0.3) {
            weaknesses.push('high_loss_rate');
        }

        const trialLosses = cases.filter(c => 
            c.outcome === 'trial_loss' || c.outcome === 'defense_verdict'
        ).length;
        if (trialLosses > cases.length * 0.5) {
            weaknesses.push('weak_at_trial');
        }

        return weaknesses;
    }

    /**
     * Identify strengths
     */
    identifyStrengths(cases) {
        const strengths = [];
        
        const winRate = parseFloat(this.calculateWinRate(cases));
        if (winRate > 0.7) {
            strengths.push('high_win_rate');
        }

        const settlementRate = parseFloat(this.calculateSettlementRate(cases));
        if (settlementRate > 0.6) {
            strengths.push('good_settler');
        }

        return strengths;
    }

    /**
     * Predict opponent behavior
     */
    predictBehavior(profile) {
        const predictions = {
            likelyToSettle: profile.settlementRate > 0.5,
            settlementTiming: this.predictSettlementTiming(profile),
            aggressiveness: this.predictAggressiveness(profile),
            likelyMotions: this.predictMotions(profile),
            discoveryApproach: this.predictDiscoveryApproach(profile),
            trialLikelihood: 1 - profile.settlementRate,
            weakPoints: profile.weaknesses,
            confidenceLevel: this.calculateConfidence(profile)
        };

        return predictions;
    }

    /**
     * Predict settlement timing
     */
    predictSettlementTiming(profile) {
        if (profile.settlementRate > 0.7) {
            return 'early'; // Within 3 months
        } else if (profile.settlementRate > 0.4) {
            return 'mid-litigation'; // 3-6 months
        } else {
            return 'late'; // Near trial or during trial
        }
    }

    /**
     * Predict aggressiveness level
     */
    predictAggressiveness(profile) {
        let score = 0;
        
        if (profile.tactics.includes('aggressive_discovery')) score += 0.3;
        if (profile.tactics.includes('early_dismissal_attempts')) score += 0.2;
        if (profile.tactics.includes('delays_settlement')) score += 0.2;
        if (profile.winRate > 0.7) score += 0.3;
        
        if (score > 0.6) return 'high';
        if (score > 0.3) return 'medium';
        return 'low';
    }

    /**
     * Predict likely motions
     */
    predictMotions(profile) {
        const motions = [];
        
        if (profile.tactics.includes('early_dismissal_attempts')) {
            motions.push('Motion to Dismiss');
        }
        motions.push('Motion for Summary Judgment');
        motions.push('Discovery Motions');
        
        return motions;
    }

    /**
     * Predict discovery approach
     */
    predictDiscoveryApproach(profile) {
        if (profile.tactics.includes('aggressive_discovery')) {
            return 'aggressive';
        }
        return 'standard';
    }

    /**
     * Calculate confidence in predictions
     */
    calculateConfidence(profile) {
        const dataPoints = profile.cases.length;
        
        if (dataPoints > 20) return 'high';
        if (dataPoints > 10) return 'medium';
        if (dataPoints > 5) return 'low';
        return 'very_low';
    }

    /**
     * Calculate judge favorability
     */
    calculateFavorability(rulings) {
        const plaintiffWins = rulings.filter(r => r.ruling === 'plaintiff').length;
        const defendantWins = rulings.filter(r => r.ruling === 'defendant').length;
        const total = rulings.length;

        return {
            plaintiff: total > 0 ? (plaintiffWins / total).toFixed(3) : 0.5,
            defendant: total > 0 ? (defendantWins / total).toFixed(3) : 0.5
        };
    }

    /**
     * Judge settlement tendency
     */
    judgeSettlementTendency(rulings) {
        const settlementRulings = rulings.filter(r => 
            r.ruling === 'settlement_encouraged' || 
            r.ruling === 'mediation_ordered'
        ).length;
        
        return rulings.length > 0 ? (settlementRulings / rulings.length).toFixed(3) : 0.5;
    }

    /**
     * Judge strictness level
     */
    judgeStrictness(rulings) {
        const strictRulings = rulings.filter(r => 
            r.sanctioned || 
            r.ruling === 'denied_with_prejudice'
        ).length;
        
        return rulings.length > 0 ? (strictRulings / rulings.length).toFixed(3) : 0.5;
    }

    /**
     * Identify common judge rulings
     */
    identifyCommonRulings(rulings) {
        const rulingCounts = {};
        rulings.forEach(r => {
            rulingCounts[r.issue] = (rulingCounts[r.issue] || 0) + 1;
        });

        return Object.entries(rulingCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([issue, count]) => ({ issue, count }));
    }

    /**
     * Identify judge tendencies
     */
    identifyJudgeTendencies(rulings) {
        const tendencies = [];
        
        const plaintiffRate = parseFloat(this.calculateFavorability(rulings).plaintiff);
        if (plaintiffRate > 0.6) {
            tendencies.push('plaintiff_friendly');
        } else if (plaintiffRate < 0.4) {
            tendencies.push('defendant_friendly');
        }

        const settlementRate = parseFloat(this.judgeSettlementTendency(rulings));
        if (settlementRate > 0.5) {
            tendencies.push('settlement_oriented');
        }

        return tendencies;
    }

    /**
     * Identify potential biases
     */
    identifyBiases(rulings) {
        const biases = [];
        
        // Analyze patterns that might indicate bias
        const caseTypes = {};
        rulings.forEach(r => {
            if (!caseTypes[r.caseType]) {
                caseTypes[r.caseType] = { plaintiff: 0, defendant: 0 };
            }
            caseTypes[r.caseType][r.ruling]++;
        });

        // Check for significant disparities
        Object.entries(caseTypes).forEach(([type, counts]) => {
            const total = counts.plaintiff + counts.defendant;
            const ratio = counts.plaintiff / total;
            
            if (ratio > 0.7) {
                biases.push(`Favors plaintiffs in ${type} cases`);
            } else if (ratio < 0.3) {
                biases.push(`Favors defendants in ${type} cases`);
            }
        });

        return biases;
    }

    /**
     * Extract case types from firm history
     */
    extractCaseTypes(cases) {
        const types = {};
        cases.forEach(c => {
            types[c.type] = (types[c.type] || 0) + 1;
        });

        return Object.entries(types)
            .sort((a, b) => b[1] - a[1])
            .map(([type, count]) => ({ type, count }));
    }

    /**
     * Calculate settlement tendency
     */
    calculateSettlementTendency(cases) {
        return this.calculateSettlementRate(cases);
    }

    /**
     * Identify firm strategies
     */
    identifyFirmStrategies(cases) {
        const strategies = [];
        
        const avgDuration = this.calculateAvgDuration(cases);
        if (avgDuration > 365) {
            strategies.push('delay_tactics');
        }

        const settlementRate = parseFloat(this.calculateSettlementRate(cases));
        if (settlementRate < 0.3) {
            strategies.push('litigation_focused');
        }

        return strategies;
    }

    /**
     * Estimate firm resources
     */
    estimateResources(cases) {
        // Simple heuristic based on case volume and types
        if (cases.length > 50) return 'large';
        if (cases.length > 20) return 'medium';
        return 'small';
    }

    /**
     * Calculate firm reputation score
     */
    calculateReputation(cases) {
        const winRate = parseFloat(this.calculateWinRate(cases));
        return Math.round(winRate * 10);
    }

    /**
     * Generate strategic recommendations
     */
    generateStrategyRecommendations(opponentProfile) {
        const recommendations = {
            overall: [],
            discovery: [],
            motions: [],
            settlement: [],
            trial: []
        };

        // Overall strategy
        if (opponentProfile.predictedBehavior?.aggressiveness === 'high') {
            recommendations.overall.push('Prepare for aggressive litigation');
            recommendations.overall.push('Document everything meticulously');
        }

        // Discovery strategy
        if (opponentProfile.predictedBehavior?.discoveryApproach === 'aggressive') {
            recommendations.discovery.push('Expect broad discovery requests');
            recommendations.discovery.push('Prepare comprehensive responses');
        }

        // Motion strategy
        opponentProfile.predictedBehavior?.likelyMotions?.forEach(motion => {
            recommendations.motions.push(`Prepare response to: ${motion}`);
        });

        // Settlement strategy
        if (opponentProfile.predictedBehavior?.likelyToSettle) {
            recommendations.settlement.push('Settlement likely - prepare demands early');
            recommendations.settlement.push(`Expected timing: ${opponentProfile.predictedBehavior.settlementTiming}`);
        } else {
            recommendations.settlement.push('Low settlement likelihood - prepare for trial');
        }

        // Trial strategy
        if (opponentProfile.weaknesses?.includes('weak_at_trial')) {
            recommendations.trial.push('Opponent weak at trial - consider pushing to trial');
        }

        return recommendations;
    }

    /**
     * Load database from disk
     */
    loadDatabase() {
        const dbPath = path.join(__dirname, 'opponent-database.json');
        if (fs.existsSync(dbPath)) {
            try {
                const data = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
                
                // Convert arrays back to Maps
                if (data.lawyers) {
                    this.database.lawyers = new Map(data.lawyers);
                }
                if (data.lawFirms) {
                    this.database.lawFirms = new Map(data.lawFirms);
                }
                if (data.judges) {
                    this.database.judges = new Map(data.judges);
                }
                
                console.log('✅ Opponent database loaded');
            } catch (error) {
                console.error('Error loading database:', error.message);
            }
        }
    }

    /**
     * Save database to disk
     */
    saveDatabase() {
        const dbPath = path.join(__dirname, 'opponent-database.json');
        
        try {
            const data = {
                lawyers: Array.from(this.database.lawyers.entries()),
                lawFirms: Array.from(this.database.lawFirms.entries()),
                judges: Array.from(this.database.judges.entries()),
                lastSaved: new Date().toISOString()
            };
            
            fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
            console.log('✅ Opponent database saved');
        } catch (error) {
            console.error('Error saving database:', error.message);
        }
    }

    /**
     * Get all profiles
     */
    getAllProfiles() {
        return {
            lawyers: Object.fromEntries(this.database.lawyers),
            lawFirms: Object.fromEntries(this.database.lawFirms),
            judges: Object.fromEntries(this.database.judges)
        };
    }
}

module.exports = OpponentAnalyzer;
