/**
 * GAME THEORY STRATEGY ENGINE
 * Uses game theory, Nash equilibrium, and strategic algorithms
 * to predict outcomes and optimize legal strategies
 * Treats litigation as a strategic game to maximize win probability
 */

class GameTheoryEngine {
    constructor() {
        this.gameTree = null;
        this.strategies = new Map();
        this.outcomes = new Map();
        this.equilibria = [];
    }

    /**
     * Analyze case as a strategic game
     */
    analyzeGame(caseData, opponentProfile) {
        console.log('🎮 Analyzing case using game theory...');

        const game = {
            players: ['plaintiff', 'defendant'],
            caseStrength: this.assessCaseStrength(caseData),
            opponentProfile: opponentProfile,
            strategies: this.generateStrategies(caseData, opponentProfile),
            payoffMatrix: null,
            nashEquilibrium: null,
            optimalStrategy: null
        };

        // Build payoff matrix
        game.payoffMatrix = this.buildPayoffMatrix(game);

        // Find Nash Equilibrium
        game.nashEquilibrium = this.findNashEquilibrium(game.payoffMatrix);

        // Determine optimal strategy
        game.optimalStrategy = this.determineOptimalStrategy(game);

        return game;
    }

    /**
     * Assess case strength (0-1 scale)
     */
    assessCaseStrength(caseData) {
        let strength = 0.5; // Start neutral

        // Evidence strength
        if (caseData.evidence?.quality === 'strong') strength += 0.2;
        if (caseData.evidence?.quantity > 10) strength += 0.1;

        // Legal merit
        if (caseData.legalBasis?.strength === 'strong') strength += 0.15;
        if (caseData.precedents?.favorable > 5) strength += 0.05;

        // Damages clarity
        if (caseData.damages?.documented === true) strength += 0.1;

        return Math.min(1.0, strength);
    }

    /**
     * Generate all possible strategies
     */
    generateStrategies(caseData, opponentProfile) {
        const strategies = {
            plaintiff: [
                {
                    name: 'aggressive_litigation',
                    description: 'Push hard, go to trial',
                    cost: 'high',
                    timeframe: 'long',
                    riskLevel: 'high',
                    expectedValue: 0
                },
                {
                    name: 'early_settlement',
                    description: 'Settle quickly for less',
                    cost: 'low',
                    timeframe: 'short',
                    riskLevel: 'low',
                    expectedValue: 0
                },
                {
                    name: 'strategic_pressure',
                    description: 'Apply pressure, settle mid-litigation',
                    cost: 'medium',
                    timeframe: 'medium',
                    riskLevel: 'medium',
                    expectedValue: 0
                },
                {
                    name: 'mediation_first',
                    description: 'Attempt mediation early',
                    cost: 'low',
                    timeframe: 'short',
                    riskLevel: 'low',
                    expectedValue: 0
                }
            ],
            defendant: [
                {
                    name: 'deny_everything',
                    description: 'Fight to the end',
                    likelihood: opponentProfile?.aggressiveness === 'high' ? 0.7 : 0.3
                },
                {
                    name: 'quick_settlement',
                    description: 'Settle to avoid costs',
                    likelihood: opponentProfile?.settlementRate > 0.6 ? 0.6 : 0.2
                },
                {
                    name: 'delay_tactics',
                    description: 'Drag out proceedings',
                    likelihood: opponentProfile?.commonStrategies?.includes('delay_tactics') ? 0.5 : 0.2
                },
                {
                    name: 'motion_to_dismiss',
                    description: 'Attempt early dismissal',
                    likelihood: opponentProfile?.tactics?.includes('early_dismissal_attempts') ? 0.6 : 0.3
                }
            ]
        };

        return strategies;
    }

    /**
     * Build payoff matrix for game theory analysis
     * Payoffs are in format [plaintiffPayoff, defendantPayoff]
     */
    buildPayoffMatrix(game) {
        const matrix = {};
        const caseStrength = game.caseStrength;
        const estimatedDamages = 50000; // Would come from case data

        game.strategies.plaintiff.forEach(pStrategy => {
            matrix[pStrategy.name] = {};

            game.strategies.defendant.forEach(dStrategy => {
                // Calculate expected payoffs based on strategy combinations
                const payoff = this.calculatePayoff(
                    pStrategy,
                    dStrategy,
                    caseStrength,
                    estimatedDamages,
                    game.opponentProfile
                );

                matrix[pStrategy.name][dStrategy.name] = payoff;
                
                // Update strategy expected values
                pStrategy.expectedValue += payoff[0] * dStrategy.likelihood;
            });
        });

        return matrix;
    }

    /**
     * Calculate payoff for strategy combination
     */
    calculatePayoff(pStrategy, dStrategy, caseStrength, damages, opponentProfile) {
        let plaintiffPayoff = 0;
        let defendantPayoff = 0;

        // Aggressive Litigation vs Deny Everything
        if (pStrategy.name === 'aggressive_litigation' && dStrategy.name === 'deny_everything') {
            // Goes to trial
            const trialWinProbability = caseStrength * 0.8; // Case strength heavily influences
            plaintiffPayoff = (damages * trialWinProbability) - 15000; // Minus litigation costs
            defendantPayoff = -(damages * trialWinProbability) - 20000; // Minus defense costs
        }

        // Aggressive Litigation vs Quick Settlement
        if (pStrategy.name === 'aggressive_litigation' && dStrategy.name === 'quick_settlement') {
            // Settle for good amount
            plaintiffPayoff = damages * 0.7 - 5000; // 70% of damages minus some costs
            defendantPayoff = -(damages * 0.7) - 5000;
        }

        // Early Settlement vs Quick Settlement
        if (pStrategy.name === 'early_settlement' && dStrategy.name === 'quick_settlement') {
            // Both want to settle quickly
            plaintiffPayoff = damages * 0.4 - 2000; // 40% of damages, low costs
            defendantPayoff = -(damages * 0.4) - 2000;
        }

        // Early Settlement vs Deny Everything
        if (pStrategy.name === 'early_settlement' && dStrategy.name === 'deny_everything') {
            // No deal, forced into litigation unprepared
            plaintiffPayoff = damages * caseStrength * 0.6 - 12000; // Lower win probability
            defendantPayoff = -(damages * caseStrength * 0.6) - 15000;
        }

        // Strategic Pressure vs Delay Tactics
        if (pStrategy.name === 'strategic_pressure' && dStrategy.name === 'delay_tactics') {
            // Long battle, medium outcome
            plaintiffPayoff = damages * 0.5 - 10000;
            defendantPayoff = -(damages * 0.5) - 12000;
        }

        // Strategic Pressure vs Quick Settlement
        if (pStrategy.name === 'strategic_pressure' && dStrategy.name === 'quick_settlement') {
            // Good settlement after pressure
            plaintiffPayoff = damages * 0.65 - 7000;
            defendantPayoff = -(damages * 0.65) - 7000;
        }

        // Mediation First vs Quick Settlement
        if (pStrategy.name === 'mediation_first' && dStrategy.name === 'quick_settlement') {
            // Ideal scenario - quick mediated settlement
            plaintiffPayoff = damages * 0.55 - 3000;
            defendantPayoff = -(damages * 0.55) - 3000;
        }

        // Mediation First vs Deny Everything
        if (pStrategy.name === 'mediation_first' && dStrategy.name === 'deny_everything') {
            // Mediation fails, back to litigation
            plaintiffPayoff = damages * caseStrength * 0.75 - 13000;
            defendantPayoff = -(damages * caseStrength * 0.75) - 16000;
        }

        // Strategic Pressure vs Motion to Dismiss
        if (pStrategy.name === 'strategic_pressure' && dStrategy.name === 'motion_to_dismiss') {
            // If motion fails (likely with strong case), good position
            const motionFailProbability = caseStrength;
            plaintiffPayoff = damages * 0.6 * motionFailProbability - 8000;
            defendantPayoff = -(damages * 0.6 * motionFailProbability) - 10000;
        }

        // Default for unspecified combinations
        if (plaintiffPayoff === 0 && defendantPayoff === 0) {
            plaintiffPayoff = damages * 0.5 * caseStrength - 8000;
            defendantPayoff = -(damages * 0.5 * caseStrength) - 10000;
        }

        return [Math.round(plaintiffPayoff), Math.round(defendantPayoff)];
    }

    /**
     * Find Nash Equilibrium
     * The strategy combination where neither party can improve by changing unilaterally
     */
    findNashEquilibrium(payoffMatrix) {
        const equilibria = [];

        // Check each strategy combination
        Object.keys(payoffMatrix).forEach(pStrategy => {
            Object.keys(payoffMatrix[pStrategy]).forEach(dStrategy => {
                const currentPayoff = payoffMatrix[pStrategy][dStrategy];
                let isEquilibrium = true;

                // Check if plaintiff can improve by changing strategy
                Object.keys(payoffMatrix).forEach(altPStrategy => {
                    if (altPStrategy !== pStrategy) {
                        const altPayoff = payoffMatrix[altPStrategy][dStrategy];
                        if (altPayoff[0] > currentPayoff[0]) {
                            isEquilibrium = false;
                        }
                    }
                });

                // Check if defendant can improve by changing strategy
                Object.keys(payoffMatrix[pStrategy]).forEach(altDStrategy => {
                    if (altDStrategy !== dStrategy) {
                        const altPayoff = payoffMatrix[pStrategy][altDStrategy];
                        if (altPayoff[1] > currentPayoff[1]) {
                            isEquilibrium = false;
                        }
                    }
                });

                if (isEquilibrium) {
                    equilibria.push({
                        plaintiffStrategy: pStrategy,
                        defendantStrategy: dStrategy,
                        payoffs: currentPayoff
                    });
                }
            });
        });

        return equilibria;
    }

    /**
     * Determine optimal strategy for plaintiff
     */
    determineOptimalStrategy(game) {
        let optimalStrategy = null;
        let maxExpectedValue = -Infinity;

        game.strategies.plaintiff.forEach(strategy => {
            if (strategy.expectedValue > maxExpectedValue) {
                maxExpectedValue = strategy.expectedValue;
                optimalStrategy = strategy;
            }
        });

        // Add tactical recommendations
        optimalStrategy.tactics = this.generateTactics(optimalStrategy, game);
        optimalStrategy.timeline = this.generateTimeline(optimalStrategy);
        optimalStrategy.contingencies = this.generateContingencies(optimalStrategy, game);

        return {
            strategy: optimalStrategy,
            expectedValue: maxExpectedValue,
            confidence: this.calculateConfidence(game),
            reasoning: this.explainStrategy(optimalStrategy, game)
        };
    }

    /**
     * Generate specific tactics for strategy
     */
    generateTactics(strategy, game) {
        const tactics = [];

        if (strategy.name === 'aggressive_litigation') {
            tactics.push('File comprehensive complaint with all causes of action');
            tactics.push('Aggressive discovery - demand all relevant documents');
            tactics.push('Depose key witnesses early');
            tactics.push('File motion for preliminary injunction if applicable');
            tactics.push('Prepare for trial from day one');
        } else if (strategy.name === 'strategic_pressure') {
            tactics.push('Strong demand letter with detailed damages calculation');
            tactics.push('File complaint with serious allegations');
            tactics.push('Moderate discovery focused on key evidence');
            tactics.push('Engage in settlement discussions after discovery');
            tactics.push('Show willingness to go to trial if needed');
        } else if (strategy.name === 'early_settlement') {
            tactics.push('Send settlement-focused demand letter');
            tactics.push('Propose mediation immediately');
            tactics.push('Emphasize costs of litigation for both sides');
            tactics.push('Show flexibility on amount to close quickly');
        } else if (strategy.name === 'mediation_first') {
            tactics.push('Propose neutral mediator');
            tactics.push('Prepare mediation brief with evidence');
            tactics.push('Calculate realistic settlement range');
            tactics.push('Show good faith willingness to compromise');
        }

        return tactics;
    }

    /**
     * Generate timeline for strategy
     */
    generateTimeline(strategy) {
        const timeline = [];

        if (strategy.name === 'aggressive_litigation') {
            timeline.push({ phase: 'Filing', timeframe: 'Week 1' });
            timeline.push({ phase: 'Initial Discovery', timeframe: 'Months 1-3' });
            timeline.push({ phase: 'Depositions', timeframe: 'Months 4-6' });
            timeline.push({ phase: 'Expert Witnesses', timeframe: 'Months 7-9' });
            timeline.push({ phase: 'Trial Prep', timeframe: 'Months 10-12' });
            timeline.push({ phase: 'Trial', timeframe: 'Month 13+' });
        } else if (strategy.name === 'strategic_pressure') {
            timeline.push({ phase: 'Demand Letter', timeframe: 'Week 1' });
            timeline.push({ phase: 'Filing', timeframe: 'Month 1' });
            timeline.push({ phase: 'Discovery', timeframe: 'Months 2-4' });
            timeline.push({ phase: 'Settlement Negotiations', timeframe: 'Months 4-6' });
            timeline.push({ phase: 'Trial Prep (if needed)', timeframe: 'Months 7+' });
        } else if (strategy.name === 'early_settlement') {
            timeline.push({ phase: 'Demand Letter', timeframe: 'Week 1' });
            timeline.push({ phase: 'Negotiations', timeframe: 'Weeks 2-4' });
            timeline.push({ phase: 'Settlement', timeframe: 'Month 2' });
        } else if (strategy.name === 'mediation_first') {
            timeline.push({ phase: 'Mediation Proposal', timeframe: 'Week 1' });
            timeline.push({ phase: 'Mediator Selection', timeframe: 'Week 2-3' });
            timeline.push({ phase: 'Mediation Prep', timeframe: 'Week 4-5' });
            timeline.push({ phase: 'Mediation', timeframe: 'Week 6-7' });
            timeline.push({ phase: 'Settlement or Litigation', timeframe: 'Week 8+' });
        }

        return timeline;
    }

    /**
     * Generate contingency plans
     */
    generateContingencies(strategy, game) {
        const contingencies = [];

        contingencies.push({
            scenario: 'Opponent files Motion to Dismiss',
            response: 'File comprehensive opposition with case law',
            probability: game.opponentProfile?.tactics?.includes('early_dismissal_attempts') ? 'high' : 'medium'
        });

        contingencies.push({
            scenario: 'Settlement negotiations stall',
            response: 'Escalate discovery, show trial readiness',
            probability: 'medium'
        });

        contingencies.push({
            scenario: 'New evidence emerges',
            response: 'Supplement complaint, adjust strategy',
            probability: 'medium'
        });

        contingencies.push({
            scenario: 'Opponent offers lowball settlement',
            response: 'Counter with detailed damages analysis, emphasize trial risk',
            probability: 'high'
        });

        contingencies.push({
            scenario: 'Judge shows unfavorable bias',
            response: 'Request recusal or adjust arguments to judge\'s preferences',
            probability: 'low'
        });

        return contingencies;
    }

    /**
     * Calculate confidence in strategy
     */
    calculateConfidence(game) {
        let confidence = 0.5;

        // Strong case increases confidence
        if (game.caseStrength > 0.7) confidence += 0.2;
        
        // Good opponent intelligence increases confidence
        if (game.opponentProfile?.predictedBehavior?.confidenceLevel === 'high') {
            confidence += 0.15;
        }

        // Nash equilibrium found increases confidence
        if (game.nashEquilibrium && game.nashEquilibrium.length > 0) {
            confidence += 0.15;
        }

        return Math.min(1.0, confidence);
    }

    /**
     * Explain why strategy was chosen
     */
    explainStrategy(strategy, game) {
        const reasons = [];

        reasons.push(`Case strength assessment: ${(game.caseStrength * 100).toFixed(0)}%`);
        reasons.push(`Expected value of this strategy: $${strategy.expectedValue.toFixed(0)}`);
        reasons.push(`Risk level: ${strategy.riskLevel}`);
        reasons.push(`Estimated timeframe: ${strategy.timeframe}`);

        if (game.opponentProfile) {
            if (game.opponentProfile.settlementRate > 0.6) {
                reasons.push('Opponent has high settlement rate - favorable for negotiation');
            }
            if (game.opponentProfile.weaknesses?.length > 0) {
                reasons.push(`Opponent weaknesses identified: ${game.opponentProfile.weaknesses.join(', ')}`);
            }
        }

        return reasons;
    }

    /**
     * Predict case outcome
     */
    predictOutcome(game) {
        const prediction = {
            mostLikelyOutcome: null,
            probability: 0,
            expectedValue: 0,
            timeToResolution: '',
            alternatives: []
        };

        const outcomes = [
            {
                type: 'trial_win',
                probability: game.caseStrength * 0.7,
                value: 50000,
                time: '12-18 months'
            },
            {
                type: 'settlement',
                probability: 0.65,
                value: 35000,
                time: '4-6 months'
            },
            {
                type: 'mediation_success',
                probability: 0.55,
                value: 30000,
                time: '2-3 months'
            },
            {
                type: 'dismissal',
                probability: 0.1,
                value: 0,
                time: '2-4 months'
            }
        ];

        // Sort by expected value (probability * value)
        outcomes.forEach(o => {
            o.expectedValue = o.probability * o.value;
        });
        outcomes.sort((a, b) => b.expectedValue - a.expectedValue);

        prediction.mostLikelyOutcome = outcomes[0].type;
        prediction.probability = outcomes[0].probability;
        prediction.expectedValue = outcomes[0].expectedValue;
        prediction.timeToResolution = outcomes[0].time;
        prediction.alternatives = outcomes.slice(1);

        return prediction;
    }

    /**
     * Calculate optimal settlement range
     */
    calculateSettlementRange(game, estimatedDamages) {
        const caseStrength = game.caseStrength;
        const litigationCosts = 15000;
        const trialCosts = 25000;

        const range = {
            minimum: Math.round(estimatedDamages * 0.3 - litigationCosts * 0.5),
            target: Math.round(estimatedDamages * caseStrength * 0.7),
            maximum: Math.round(estimatedDamages * caseStrength * 0.9),
            reasoning: []
        };

        range.reasoning.push(`Case strength: ${(caseStrength * 100).toFixed(0)}%`);
        range.reasoning.push(`Estimated damages: $${estimatedDamages.toLocaleString()}`);
        range.reasoning.push(`Litigation risk discount applied`);
        
        if (game.opponentProfile?.settlementRate > 0.6) {
            range.target *= 1.1; // Increase target if opponent settles often
            range.reasoning.push('Opponent settles frequently - aim higher');
        }

        // Floor at zero
        range.minimum = Math.max(0, range.minimum);

        return range;
    }
}

module.exports = GameTheoryEngine;
