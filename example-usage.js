/**
 * EXAMPLE USAGE - Legal AI Master System
 * Demonstrates how to use the complete system
 */

const LegalAIMaster = require('./master-system/legal-ai-master');

async function main() {
    console.log('🏛️ Legal AI Master System - Example Usage\n');
    
    // Initialize the system
    const legalAI = new LegalAIMaster();
    
    // Example Case Data
    const caseData = {
        caseId: 'DEMO-001',
        caseType: 'landlord-tenant',
        jurisdiction: 'california',
        
        legalIssues: [
            'security deposit wrongful retention',
            'breach of warranty of habitability',
            'constructive eviction',
            'emotional distress'
        ],
        
        estimatedDamages: 35000,
        damagesDocumented: true,
        
        evidence: {
            photos: 25,
            documents: 18,
            witnesses: 4,
            expertWitness: false
        },
        evidenceStrength: 'strong',
        evidenceCount: 47,
        
        legalMerit: 'strong',
        favorablePrecedents: 6,
        
        opposingCounsel: {
            name: 'Jane Defense',
            barNumber: 'CA-98765'
        },
        
        opposingFirm: 'Property Management Defense LLC',
        
        judge: 'Hon. Michael Thompson',
        
        // Case facts summary
        facts: {
            leaseStart: '2023-01-01',
            issuesReported: '2023-03-15',
            moveOut: '2023-11-01',
            securityDeposit: 2500,
            rentWithheld: 4500,
            healthIssues: true,
            photosProvided: true,
            inspectionReports: true
        }
    };
    
    console.log('📊 Analyzing case...\n');
    
    try {
        // Run complete analysis
        const analysis = await legalAI.analyzeCase(caseData);
        
        // Display results
        console.log('\n' + '='.repeat(60));
        console.log('📈 ANALYSIS RESULTS');
        console.log('='.repeat(60) + '\n');
        
        // Prediction
        console.log('🔮 OUTCOME PREDICTION:');
        console.log(`   Win Probability: ${(analysis.prediction.winProbability * 100).toFixed(0)}%`);
        console.log(`   Settlement Probability: ${(analysis.prediction.settlementProbability * 100).toFixed(0)}%`);
        console.log(`   Expected Value: $${analysis.prediction.expectedValue.toLocaleString()}`);
        console.log(`   Time to Resolution: ${analysis.prediction.timeToResolution}`);
        console.log(`   Confidence Level: ${(analysis.prediction.confidence * 100).toFixed(0)}%\n`);
        
        // Strategy
        console.log('🎯 RECOMMENDED STRATEGY:');
        console.log(`   Strategy: ${analysis.strategy.optimalStrategy.strategy.name}`);
        console.log(`   Description: ${analysis.strategy.optimalStrategy.strategy.description}`);
        console.log(`   Expected Value: $${analysis.strategy.optimalStrategy.expectedValue.toFixed(0)}`);
        console.log(`   Risk Level: ${analysis.strategy.optimalStrategy.strategy.riskLevel}`);
        console.log(`   Timeframe: ${analysis.strategy.optimalStrategy.strategy.timeframe}\n`);
        
        // Settlement Range
        console.log('💰 SETTLEMENT RANGE:');
        console.log(`   Minimum Acceptable: $${analysis.settlement.minimum.toLocaleString()}`);
        console.log(`   Target Amount: $${analysis.settlement.target.toLocaleString()}`);
        console.log(`   Maximum Demand: $${analysis.settlement.maximum.toLocaleString()}\n`);
        
        // Playbook Summary
        console.log('📖 PLAYBOOK SUMMARY:');
        const exec = analysis.playbook.executiveSummary;
        console.log(`   Case Strength: ${exec.caseStrength}`);
        console.log(`   Recommended Strategy: ${exec.recommendedStrategy}`);
        console.log(`   Expected Outcome: ${exec.expectedOutcome}`);
        console.log(`   Estimated Value: ${exec.estimatedValue}`);
        console.log(`   Bottom Line: ${exec.bottomLine}\n`);
        
        // Key Strengths
        if (exec.keyStrengths.length > 0) {
            console.log('✅ KEY STRENGTHS:');
            exec.keyStrengths.forEach(s => console.log(`   • ${s}`));
            console.log('');
        }
        
        // Key Weaknesses
        if (exec.keyWeaknesses.length > 0) {
            console.log('⚠️ KEY WEAKNESSES:');
            exec.keyWeaknesses.forEach(w => console.log(`   • ${w}`));
            console.log('');
        }
        
        // Tactics
        console.log('⚔️ RECOMMENDED TACTICS:');
        const tactics = analysis.strategy.optimalStrategy.strategy.tactics || [];
        tactics.slice(0, 5).forEach((t, i) => {
            console.log(`   ${i + 1}. ${t}`);
        });
        console.log('');
        
        // Case State
        console.log('📊 CASE STATUS:');
        console.log(`   Current State: ${analysis.stateMachine.currentState}`);
        console.log(`   Progress: ${analysis.stateMachine.status.progressPercentage}%`);
        console.log(`   Pending Actions: ${analysis.stateMachine.status.pendingActions.length}`);
        console.log('');
        
        // Legal Research Summary
        console.log('📚 LEGAL RESEARCH:');
        console.log(`   Issues Researched: ${analysis.legalResearch.issues.length}`);
        console.log(`   Relevant Cases Found: ${analysis.legalResearch.precedents.length}`);
        console.log('');
        
        // Opponent Intel
        if (analysis.opponentIntel.lawyer) {
            console.log('🔍 OPPONENT INTELLIGENCE:');
            const lawyer = analysis.opponentIntel.lawyer;
            console.log(`   Lawyer: ${lawyer.name}`);
            console.log(`   Settlement Rate: ${(lawyer.settlementRate * 100).toFixed(0)}%`);
            console.log(`   Predicted Behavior: ${lawyer.predictedBehavior.settlementTiming} settlement timing`);
            console.log(`   Aggressiveness: ${lawyer.predictedBehavior.aggressiveness}`);
            console.log('');
        }
        
        // Risks
        if (analysis.risks.length > 0) {
            console.log('⚠️ IDENTIFIED RISKS:');
            analysis.risks.forEach(r => {
                console.log(`   • ${r.type}: ${(r.probability * 100).toFixed(0)}% probability`);
                console.log(`     Mitigation: ${r.mitigation}`);
            });
            console.log('');
        }
        
        console.log('='.repeat(60));
        console.log(`✅ Case analysis saved to: cases/${analysis.caseId}.json`);
        console.log('='.repeat(60) + '\n');
        
        // Demonstrate learning
        console.log('📚 MACHINE LEARNING DEMO:\n');
        console.log('After case concludes, teach the system:');
        console.log(`
        legalAI.learnFromCase('${analysis.caseId}', {
            won: true,
            settlementAmount: 32000,
            duration: 147,
            strategy: '${analysis.strategy.optimalStrategy.strategy.name}'
        });
        `);
        
        // System stats
        const stats = legalAI.getStats();
        console.log('📊 SYSTEM STATISTICS:');
        console.log(`   Total Cases Analyzed: ${stats.totalCases}`);
        console.log(`   Winning Strategies Learned: ${stats.winningStrategies}`);
        console.log(`   Knowledge Base Entries: ${stats.knowledgeBase.outcomes}`);
        console.log('');
        
        console.log('✨ Analysis complete! Review the playbook for detailed strategy.\n');
        
    } catch (error) {
        console.error('❌ Error during analysis:', error.message);
        console.error(error.stack);
    }
}

// Run example
main().catch(console.error);
