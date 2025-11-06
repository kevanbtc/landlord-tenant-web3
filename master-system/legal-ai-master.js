/**
 * LEGAL AI MASTER SYSTEM
 * Complete Integration of All Components
 * - Legal Research Library (all laws, cases, statutes)
 * - Machine Learning Opponent Analysis
 * - Game Theory Strategy Engine
 * - State Machine Case Management
 * - Outcome Prediction Algorithms
 * - Automated Playbook Learning
 * 
 * This system learns from every case and evolves to WIN
 */

const LegalResearchEngine = require('../legal-library/legal-research-engine');
const OpponentAnalyzer = require('../ml-engine/opponent-analyzer');
const GameTheoryEngine = require('../game-theory/strategy-engine');
const CaseStateMachine = require('../case-engine/case-state-machine');
const fs = require('fs');
const path = require('path');

class LegalAIMaster {
    constructor() {
        console.log('🚀 Initializing Legal AI Master System...');
        
        // Initialize all subsystems
        this.research = new LegalResearchEngine();
        this.ml = new OpponentAnalyzer();
        this.gameTheory = new GameTheoryEngine();
        
        // Case management
        this.cases = new Map();
        this.playbooks = new Map();
        this.winningStrategies = [];
        
        // Learning database
        this.knowledge = {
            caseOutcomes: [],
            successfulTactics: [],
            opponentPatterns: [],
            judgePreferences: [],
            settlementRanges: []
        };
        
        this.loadKnowledge();
        console.log('✅ Legal AI Master System initialized');
    }

    /**
     * MAIN METHOD: Analyze and strategize complete case
     */
    async analyzeCase(caseData) {
        console.log('\n🎯 ========== FULL CASE ANALYSIS ==========\n');
        
        const analysis = {
            caseId: caseData.caseId || this.generateCaseId(),
            timestamp: new Date().toISOString(),
            caseData: caseData
        };

        // Step 1: Legal Research
        console.log('📚 Step 1: Comprehensive Legal Research...');
        analysis.legalResearch = await this.conductLegalResearch(caseData);
        
        // Step 2: Opponent Analysis
        console.log('🔍 Step 2: Opponent Intelligence Gathering...');
        analysis.opponentIntel = await this.analyzeOpponent(caseData);
        
        // Step 3: Game Theory Strategy
        console.log('🎮 Step 3: Game Theory Strategic Analysis...');
        analysis.strategy = this.developStrategy(caseData, analysis.opponentIntel);
        
        // Step 4: Outcome Prediction
        console.log('🔮 Step 4: Predictive Outcome Analysis...');
        analysis.prediction = this.predictOutcome(caseData, analysis);
        
        // Step 5: Create Case State Machine
        console.log('⚙️ Step 5: Case Management System...');
        analysis.stateMachine = this.createStateMachine(analysis.caseId);
        
        // Step 6: Generate Playbook
        console.log('📖 Step 6: Customized Winning Playbook...');
        analysis.playbook = this.generatePlaybook(analysis);
        
        // Step 7: Settlement Analysis
        console.log('💰 Step 7: Settlement Range Calculation...');
        analysis.settlement = this.calculateSettlement(caseData, analysis);
        
        // Step 8: Risk Assessment
        console.log('⚠️ Step 8: Risk Analysis...');
        analysis.risks = this.assessRisks(analysis);
        
        // Save case
        this.cases.set(analysis.caseId, analysis);
        this.saveCase(analysis);
        
        console.log('\n✅ ========== ANALYSIS COMPLETE ==========\n');
        
        return analysis;
    }

    /**
     * Conduct comprehensive legal research
     */
    async conductLegalResearch(caseData) {
        const research = {
            issues: [],
            authorities: [],
            precedents: [],
            statutes: [],
            regulations: []
        };

        // Research each legal issue
        for (const issue of caseData.legalIssues || []) {
            console.log(`  📋 Researching: ${issue}`);
            
            const results = await this.research.searchAllLaws(issue, caseData.jurisdiction);
            research.issues.push({
                issue: issue,
                results: results,
                strength: this.evaluateIssueStrength(results)
            });
        }

        // Find most relevant cases
        const relevantCases = await this.research.findRelevantCases(
            caseData.caseType,
            caseData.jurisdiction,
            2010
        );
        research.precedents = relevantCases.slice(0, 10);

        // Generate legal brief
        research.brief = await this.research.generateLegalBrief(
            caseData.caseType,
            caseData.jurisdiction
        );

        return research;
    }

    /**
     * Analyze opponent (lawyer, firm, party)
     */
    async analyzeOpponent(caseData) {
        const intel = {
            lawyer: null,
            firm: null,
            party: null,
            predictions: null,
            recommendations: null
        };

        // Analyze opposing lawyer
        if (caseData.opposingCounsel) {
            intel.lawyer = await this.ml.analyzeLawyer(
                caseData.opposingCounsel.name,
                caseData.opposingCounsel.barNumber
            );
        }

        // Analyze opposing law firm
        if (caseData.opposingFirm) {
            intel.firm = await this.ml.analyzeLawFirm(caseData.opposingFirm);
        }

        // Analyze judge if assigned
        if (caseData.judge) {
            intel.judge = await this.ml.analyzeJudge(
                caseData.judge,
                caseData.jurisdiction
            );
        }

        // Generate strategic recommendations
        if (intel.lawyer) {
            intel.recommendations = this.ml.generateStrategyRecommendations(intel.lawyer);
        }

        return intel;
    }

    /**
     * Develop game theory strategy
     */
    developStrategy(caseData, opponentIntel) {
        // Prepare data for game theory analysis
        const gameData = {
            evidence: {
                quality: caseData.evidenceStrength || 'medium',
                quantity: caseData.evidenceCount || 5
            },
            legalBasis: {
                strength: caseData.legalMerit || 'medium'
            },
            precedents: {
                favorable: caseData.favorablePrecedents || 3
            },
            damages: {
                documented: caseData.damagesDocumented || false
            }
        };

        // Run game theory analysis
        const game = this.gameTheory.analyzeGame(gameData, opponentIntel.lawyer);
        
        // Predict outcome
        const prediction = this.gameTheory.predictOutcome(game);
        
        // Calculate settlement range
        const settlementRange = this.gameTheory.calculateSettlementRange(
            game,
            caseData.estimatedDamages || 50000
        );

        return {
            game: game,
            optimalStrategy: game.optimalStrategy,
            prediction: prediction,
            settlementRange: settlementRange,
            nashEquilibrium: game.nashEquilibrium
        };
    }

    /**
     * Predict case outcome using ML algorithms
     */
    predictOutcome(caseData, analysis) {
        const prediction = {
            winProbability: 0,
            lossRisk: 0,
            settlementProbability: 0,
            expectedValue: 0,
            timeToResolution: '',
            confidence: 0,
            factors: []
        };

        // Factor 1: Case strength from research
        let caseStrength = 0.5;
        if (analysis.legalResearch?.issues?.length > 0) {
            const avgStrength = analysis.legalResearch.issues.reduce((sum, i) => 
                sum + (i.strength || 0.5), 0
            ) / analysis.legalResearch.issues.length;
            caseStrength = avgStrength;
        }
        prediction.factors.push({ factor: 'Legal Merit', score: caseStrength });

        // Factor 2: Evidence strength
        const evidenceScore = this.evaluateEvidence(caseData);
        prediction.factors.push({ factor: 'Evidence Strength', score: evidenceScore });

        // Factor 3: Opponent weakness
        let opponentWeakness = 0.5;
        if (analysis.opponentIntel?.lawyer?.weaknesses?.length > 0) {
            opponentWeakness = 0.7;
        }
        prediction.factors.push({ factor: 'Opponent Weakness', score: opponentWeakness });

        // Factor 4: Judge favorability
        let judgeFavorability = 0.5;
        if (analysis.opponentIntel?.judge?.plaintiffFavorability) {
            judgeFavorability = parseFloat(analysis.opponentIntel.judge.plaintiffFavorability);
        }
        prediction.factors.push({ factor: 'Judge Favorability', score: judgeFavorability });

        // Calculate overall probabilities
        prediction.winProbability = (
            caseStrength * 0.35 +
            evidenceScore * 0.25 +
            opponentWeakness * 0.20 +
            judgeFavorability * 0.20
        );

        prediction.lossRisk = 1 - prediction.winProbability;
        
        // Settlement probability based on opponent patterns
        if (analysis.opponentIntel?.lawyer?.settlementRate) {
            prediction.settlementProbability = parseFloat(analysis.opponentIntel.lawyer.settlementRate);
        } else {
            prediction.settlementProbability = 0.65; // Default
        }

        // Expected value calculation
        const damages = caseData.estimatedDamages || 50000;
        prediction.expectedValue = Math.round(
            (damages * prediction.winProbability) - 
            (15000 * (1 - prediction.settlementProbability))
        );

        // Time to resolution
        if (prediction.settlementProbability > 0.7) {
            prediction.timeToResolution = '3-6 months';
        } else if (prediction.winProbability > 0.7) {
            prediction.timeToResolution = '6-12 months';
        } else {
            prediction.timeToResolution = '12-18 months';
        }

        // Confidence level
        prediction.confidence = Math.min(0.95, (
            (analysis.legalResearch?.precedents?.length || 0) * 0.05 +
            (analysis.opponentIntel?.lawyer ? 0.2 : 0) +
            0.3
        ));

        return prediction;
    }

    /**
     * Evaluate evidence strength
     */
    evaluateEvidence(caseData) {
        let score = 0.5;
        
        if (caseData.evidence) {
            // Photos
            if (caseData.evidence.photos > 10) score += 0.15;
            else if (caseData.evidence.photos > 5) score += 0.10;
            
            // Documents
            if (caseData.evidence.documents > 10) score += 0.15;
            else if (caseData.evidence.documents > 5) score += 0.10;
            
            // Witnesses
            if (caseData.evidence.witnesses > 3) score += 0.10;
            
            // Expert testimony
            if (caseData.evidence.expertWitness) score += 0.15;
        }
        
        return Math.min(1.0, score);
    }

    /**
     * Evaluate legal issue strength
     */
    evaluateIssueStrength(researchResults) {
        let strength = 0.5;
        
        if (researchResults.caseLaw?.length > 5) strength += 0.2;
        if (researchResults.statutes?.length > 3) strength += 0.15;
        if (researchResults.regulations?.length > 2) strength += 0.10;
        
        return Math.min(1.0, strength);
    }

    /**
     * Create state machine for case
     */
    createStateMachine(caseId) {
        const stateMachine = new CaseStateMachine(caseId);
        return stateMachine.export();
    }

    /**
     * Generate customized winning playbook
     */
    generatePlaybook(analysis) {
        const playbook = {
            title: `Winning Playbook - Case ${analysis.caseId}`,
            generatedDate: new Date().toISOString(),
            
            executiveSummary: this.generateExecutiveSummary(analysis),
            
            phase1_preLitigation: {
                objectives: ['Gather evidence', 'Legal research', 'Demand letter'],
                tactics: analysis.strategy.optimalStrategy.strategy.tactics,
                timeline: analysis.strategy.optimalStrategy.strategy.timeline,
                checkpoints: ['Evidence complete', 'Demand sent', 'Response received']
            },
            
            phase2_litigation: {
                objectives: ['File complaint', 'Discovery', 'Build case'],
                motionsToFile: ['Motion for Summary Judgment (if strong case)'],
                discoveryTargets: this.identifyDiscoveryTargets(analysis),
                timeline: '6-12 months'
            },
            
            phase3_settlement: {
                minAcceptable: analysis.settlement?.minimum || 0,
                targetAmount: analysis.settlement?.target || 0,
                maxDemand: analysis.settlement?.maximum || 0,
                negotiationTactics: this.generateNegotiationTactics(analysis)
            },
            
            phase4_trial: {
                preparation: ['Witness prep', 'Exhibit preparation', 'Trial brief'],
                keyArguments: this.identifyKeyArguments(analysis),
                expertWitnesses: ['Consider expert for damages', 'Expert for liability if needed'],
                jurySelection: 'Strategy based on case facts'
            },
            
            contingencies: analysis.strategy.optimalStrategy.strategy.contingencies,
            
            riskMitigation: this.generateRiskMitigation(analysis),
            
            successMetrics: {
                settlementTarget: analysis.settlement?.target || 0,
                trialWinProbability: analysis.prediction.winProbability,
                timeToResolution: analysis.prediction.timeToResolution
            }
        };

        // Save playbook
        this.playbooks.set(analysis.caseId, playbook);
        
        return playbook;
    }

    /**
     * Generate executive summary
     */
    generateExecutiveSummary(analysis) {
        return {
            caseStrength: `${(analysis.prediction.winProbability * 100).toFixed(0)}% win probability`,
            recommendedStrategy: analysis.strategy.optimalStrategy.strategy.name,
            expectedOutcome: analysis.prediction.timeToResolution,
            estimatedValue: `$${analysis.prediction.expectedValue.toLocaleString()}`,
            keyStrengths: this.identifyStrengths(analysis),
            keyWeaknesses: this.identifyWeaknesses(analysis),
            bottomLine: this.generateBottomLine(analysis)
        };
    }

    /**
     * Identify case strengths
     */
    identifyStrengths(analysis) {
        const strengths = [];
        
        if (analysis.prediction.winProbability > 0.7) {
            strengths.push('Strong case on merits');
        }
        if (analysis.legalResearch?.precedents?.length > 5) {
            strengths.push('Strong legal precedents');
        }
        if (analysis.opponentIntel?.lawyer?.weaknesses?.length > 0) {
            strengths.push('Opponent has identified weaknesses');
        }
        if (analysis.opponentIntel?.judge?.plaintiffFavorability > 0.6) {
            strengths.push('Favorable judge');
        }
        
        return strengths;
    }

    /**
     * Identify case weaknesses
     */
    identifyWeaknesses(analysis) {
        const weaknesses = [];
        
        if (analysis.prediction.winProbability < 0.5) {
            weaknesses.push('Case strength below 50%');
        }
        if (analysis.opponentIntel?.lawyer?.winRate > 0.7) {
            weaknesses.push('Opposing counsel has high win rate');
        }
        if (analysis.opponentIntel?.firm?.resources === 'large') {
            weaknesses.push('Opposing firm has significant resources');
        }
        
        return weaknesses;
    }

    /**
     * Generate bottom line recommendation
     */
    generateBottomLine(analysis) {
        const winProb = analysis.prediction.winProbability;
        const settlementProb = analysis.prediction.settlementProbability;
        
        if (settlementProb > 0.7 && winProb > 0.6) {
            return 'RECOMMEND: Push for settlement with strong negotiating position';
        } else if (winProb > 0.75) {
            return 'RECOMMEND: Aggressive litigation - strong case for trial';
        } else if (winProb < 0.4) {
            return 'CAUTION: Consider settling or alternative strategies';
        } else {
            return 'RECOMMEND: Strategic pressure with settlement as goal';
        }
    }

    /**
     * Calculate settlement range
     */
    calculateSettlement(caseData, analysis) {
        return analysis.strategy.settlementRange;
    }

    /**
     * Assess risks
     */
    assessRisks(analysis) {
        const risks = [];
        
        if (analysis.prediction.lossRisk > 0.3) {
            risks.push({
                type: 'Loss Risk',
                probability: analysis.prediction.lossRisk,
                mitigation: 'Strong evidence presentation and settlement fallback'
            });
        }
        
        if (analysis.opponentIntel?.lawyer?.tactics?.includes('aggressive_discovery')) {
            risks.push({
                type: 'Aggressive Discovery',
                probability: 0.7,
                mitigation: 'Prepare comprehensive document organization'
            });
        }
        
        return risks;
    }

    /**
     * Identify discovery targets
     */
    identifyDiscoveryTargets(analysis) {
        return [
            'All communications related to case',
            'Financial records for damages',
            'Photographs and physical evidence',
            'Witness statements',
            'Expert reports if applicable'
        ];
    }

    /**
     * Generate negotiation tactics
     */
    generateNegotiationTactics(analysis) {
        const tactics = [];
        
        if (analysis.prediction.winProbability > 0.7) {
            tactics.push('Start high - leverage strong case');
            tactics.push('Emphasize trial costs and risks to opponent');
        } else {
            tactics.push('Emphasize costs of litigation for both sides');
            tactics.push('Show flexibility while maintaining minimum');
        }
        
        tactics.push('Use deadline pressure strategically');
        tactics.push('Document all offers and counteroffers');
        
        return tactics;
    }

    /**
     * Identify key trial arguments
     */
    identifyKeyArguments(analysis) {
        const args = [];
        
        analysis.legalResearch?.issues?.forEach(issue => {
            if (issue.strength > 0.6) {
                args.push(`Strong legal basis on ${issue.issue}`);
            }
        });
        
        return args;
    }

    /**
     * Generate risk mitigation strategies
     */
    generateRiskMitigation(analysis) {
        return {
            evidence: 'Maintain chain of custody, multiple backups',
            legal: 'Research all counterarguments, prepare responses',
            financial: 'Budget for litigation costs, consider funding options',
            timeline: 'Build buffer time for unexpected delays'
        };
    }

    /**
     * Learn from case outcome
     */
    learnFromCase(caseId, outcome) {
        const caseAnalysis = this.cases.get(caseId);
        if (!caseAnalysis) return;

        const learning = {
            caseId: caseId,
            prediction: caseAnalysis.prediction,
            actualOutcome: outcome,
            accuracy: this.calculateAccuracy(caseAnalysis.prediction, outcome),
            lessons: []
        };

        // Update knowledge base
        this.knowledge.caseOutcomes.push(learning);
        
        // Extract lessons
        if (outcome.won && caseAnalysis.strategy.optimalStrategy) {
            this.winningStrategies.push({
                strategy: caseAnalysis.strategy.optimalStrategy.strategy.name,
                context: caseAnalysis.caseData.caseType,
                effectiveness: 1.0
            });
            learning.lessons.push('Winning strategy validated');
        }

        this.saveKnowledge();
        
        console.log(`📚 System learned from case ${caseId}`);
        return learning;
    }

    /**
     * Calculate prediction accuracy
     */
    calculateAccuracy(prediction, outcome) {
        // Simple accuracy calculation
        if (outcome.won && prediction.winProbability > 0.5) return 1.0;
        if (!outcome.won && prediction.winProbability < 0.5) return 1.0;
        return 0.5;
    }

    /**
     * Generate case ID
     */
    generateCaseId() {
        return `CASE-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Save case analysis
     */
    saveCase(analysis) {
        const casesDir = path.join(__dirname, '..', 'cases');
        if (!fs.existsSync(casesDir)) {
            fs.mkdirSync(casesDir, { recursive: true });
        }

        const caseFile = path.join(casesDir, `${analysis.caseId}.json`);
        fs.writeFileSync(caseFile, JSON.stringify(analysis, null, 2));
        
        console.log(`💾 Case saved: ${caseFile}`);
    }

    /**
     * Load knowledge base
     */
    loadKnowledge() {
        const knowledgeFile = path.join(__dirname, 'knowledge-base.json');
        if (fs.existsSync(knowledgeFile)) {
            try {
                this.knowledge = JSON.parse(fs.readFileSync(knowledgeFile, 'utf8'));
                console.log('📚 Knowledge base loaded');
            } catch (error) {
                console.error('Error loading knowledge base:', error.message);
            }
        }
    }

    /**
     * Save knowledge base
     */
    saveKnowledge() {
        const knowledgeFile = path.join(__dirname, 'knowledge-base.json');
        fs.writeFileSync(knowledgeFile, JSON.stringify(this.knowledge, null, 2));
    }

    /**
     * Get system statistics
     */
    getStats() {
        return {
            totalCases: this.cases.size,
            winningStrategies: this.winningStrategies.length,
            knowledgeBase: {
                outcomes: this.knowledge.caseOutcomes.length,
                tactics: this.knowledge.successfulTactics.length
            },
            researchStats: this.research.getStats(),
            mlProfiles: this.ml.getAllProfiles()
        };
    }
}

module.exports = LegalAIMaster;
