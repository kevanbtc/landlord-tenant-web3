/**
 * LANDLORD REPUTATION SCORING SYSTEM
 * AI-powered analysis with triggers, scoring algorithms, and public API
 * 
 * Components:
 * - ReputationScoringEngine: Core scoring algorithm
 * - ReputationTriggers: Automated event handlers
 * - ReputationAnalyzer: AI-powered pattern detection
 * - ReputationAPI: Public endpoint for third-party integration
 * - TenantAlertSystem: Notifications for high-risk landlords
 * - ReputationCache: Performance optimization
 */

const { EventEmitter } = require('events');

/**
 * Core Reputation Scoring Engine
 * Calculates landlord reputation scores based on case history
 */
class ReputationScoringEngine {
  constructor(config = {}) {
    this.config = {
      baseScore: 100,
      negligencePenalty: 15,
      violationPenalty: 25,
      fraudPenalty: 35,
      highSettlementThreshold: 10000,
      veryHighSettlementThreshold: 25000,
      highSettlementPenalty: 10,
      veryHighSettlementPenalty: 20,
      tenantWinPenalty: 10,
      repeatViolationPenalty: 30,
      ...config
    };
  }

  /**
   * Calculate reputation score from case data
   */
  calculateScore(landlordData) {
    let score = this.config.baseScore;
    const breakdown = {
      baseScore: this.config.baseScore,
      penalties: {},
      patterns: {}
    };

    // 1. Negligence cases
    if (landlordData.negligenceCases > 0) {
      const negligencePenalty = landlordData.negligenceCases * this.config.negligencePenalty;
      score -= negligencePenalty;
      breakdown.penalties.negligence = {
        count: landlordData.negligenceCases,
        penalty: negligencePenalty
      };
    }

    // 2. Violation/fraud cases
    if (landlordData.violationCases > 0) {
      const violationPenalty = landlordData.violationCases * this.config.violationPenalty;
      score -= violationPenalty;
      breakdown.penalties.violations = {
        count: landlordData.violationCases,
        penalty: violationPenalty
      };
    }

    // 3. Settlement amounts
    if (landlordData.totalSettlement > this.config.veryHighSettlementThreshold) {
      const multiplier = Math.ceil(landlordData.totalSettlement / this.config.veryHighSettlementThreshold);
      const settlementPenalty = multiplier * this.config.veryHighSettlementPenalty;
      score -= settlementPenalty;
      breakdown.penalties.settlement = {
        total: landlordData.totalSettlement,
        penalty: settlementPenalty
      };
    } else if (landlordData.totalSettlement > this.config.highSettlementThreshold) {
      const settlementPenalty = this.config.highSettlementPenalty;
      score -= settlementPenalty;
      breakdown.penalties.settlement = {
        total: landlordData.totalSettlement,
        penalty: settlementPenalty
      };
    }

    // 4. Tenant win rate
    if (landlordData.outcomes && Array.isArray(landlordData.outcomes)) {
      const tenantWins = landlordData.outcomes.filter(o => o.won === true).length;
      if (tenantWins > 0) {
        const winPenalty = tenantWins * this.config.tenantWinPenalty;
        score -= winPenalty;
        breakdown.penalties.tenantWins = {
          count: tenantWins,
          penalty: winPenalty
        };
      }
    }

    // 5. Pattern detection (repeat violations)
    const violationPatterns = this.detectPatterns(landlordData);
    if (violationPatterns.hasRepeatViolations) {
      score -= this.config.repeatViolationPenalty;
      breakdown.patterns.repeatViolations = true;
    }

    // Ensure score stays within 0-100 range
    score = Math.max(0, Math.min(100, score));

    return {
      score: Math.round(score),
      breakdown,
      status: this.getStatus(score),
      riskLevel: this.getRiskLevel(score)
    };
  }

  /**
   * Detect violation patterns
   */
  detectPatterns(landlordData) {
    const patterns = {
      hasRepeatViolations: false,
      violationTypes: [],
      timelineGaps: [],
      escalation: false
    };

    if (landlordData.cases && Array.isArray(landlordData.cases)) {
      // Count violation types
      const violationCounts = {};
      landlordData.cases.forEach(caseData => {
        if (caseData.issues && Array.isArray(caseData.issues)) {
          caseData.issues.forEach(issue => {
            violationCounts[issue] = (violationCounts[issue] || 0) + 1;
          });
        }
      });

      // Check for repeat violations
      patterns.violationTypes = Object.entries(violationCounts)
        .filter(([_, count]) => count > 1)
        .map(([type, count]) => ({ type, count }));

      patterns.hasRepeatViolations = patterns.violationTypes.length > 0;
    }

    return patterns;
  }

  /**
   * Determine status based on score
   */
  getStatus(score) {
    if (score >= 80) return 'active';
    if (score >= 60) return 'flagged';
    if (score >= 40) return 'negligent';
    return 'crooked';
  }

  /**
   * Determine risk level
   */
  getRiskLevel(score) {
    if (score >= 80) return 'LOW';
    if (score >= 60) return 'MEDIUM';
    if (score >= 40) return 'HIGH';
    return 'CRITICAL';
  }
}

/**
 * Automated Reputation Triggers
 * Listens for case events and automatically updates reputation
 */
class ReputationTriggers extends EventEmitter {
  constructor(scoringEngine, db) {
    super();
    this.scoringEngine = scoringEngine;
    this.db = db;
    this.setupTriggers();
  }

  /**
   * Setup event listeners
   */
  setupTriggers() {
    this.on('case:outcome:added', (caseData) => this.handleCaseOutcome(caseData));
    this.on('case:violation:detected', (caseData) => this.handleViolationDetected(caseData));
    this.on('case:settlement:finalized', (caseData) => this.handleSettlementFinalized(caseData));
    this.on('landlord:register', (landlordData) => this.handleLandlordRegister(landlordData));
  }

  /**
   * Handle case outcome added
   */
  async handleCaseOutcome(caseData) {
    try {
      console.log(`🔄 Trigger: Case outcome added for landlord: ${caseData.landlordName}`);
      
      const landlordReputation = await this.updateLandlordReputation(caseData.landlordName);
      
      // Check if reputation score dropped significantly
      if (landlordReputation.scoreChange && landlordReputation.scoreChange < -20) {
        this.emit('alert:reputation:dropped', {
          landlord: caseData.landlordName,
          oldScore: landlordReputation.oldScore,
          newScore: landlordReputation.newScore,
          change: landlordReputation.scoreChange,
          severity: 'HIGH'
        });
      }

      return landlordReputation;
    } catch (error) {
      console.error('Error handling case outcome:', error);
      throw error;
    }
  }

  /**
   * Handle violation detected
   */
  async handleViolationDetected(caseData) {
    try {
      console.log(`⚠️  Trigger: Violation detected for landlord: ${caseData.landlordName}`);
      
      // Immediate reputation update
      const landlordReputation = await this.updateLandlordReputation(caseData.landlordName);
      
      // Emit alert if violation is severe
      if (caseData.severity === 'critical') {
        this.emit('alert:critical:violation', {
          landlord: caseData.landlordName,
          violation: caseData.violationType,
          severity: caseData.severity,
          newScore: landlordReputation.newScore
        });
      }

      return landlordReputation;
    } catch (error) {
      console.error('Error handling violation detected:', error);
      throw error;
    }
  }

  /**
   * Handle settlement finalized
   */
  async handleSettlementFinalized(caseData) {
    try {
      console.log(`💰 Trigger: Settlement finalized for landlord: ${caseData.landlordName}`);
      
      const landlordReputation = await this.updateLandlordReputation(caseData.landlordName);
      
      // Alert if settlement is very high
      if (caseData.settlementAmount > 25000) {
        this.emit('alert:high:settlement', {
          landlord: caseData.landlordName,
          amount: caseData.settlementAmount,
          reason: caseData.reason,
          newScore: landlordReputation.newScore
        });
      }

      return landlordReputation;
    } catch (error) {
      console.error('Error handling settlement finalized:', error);
      throw error;
    }
  }

  /**
   * Handle landlord registration
   */
  async handleLandlordRegister(landlordData) {
    try {
      console.log(`📝 Trigger: New landlord registered: ${landlordData.name}`);
      
      // Initialize reputation record
      const initial = {
        landlordName: landlordData.name,
        totalCases: 0,
        negligenceCases: 0,
        violationCases: 0,
        totalSettlement: 0,
        outcomes: [],
        cases: []
      };

      const result = this.scoringEngine.calculateScore(initial);
      
      return {
        landlordName: landlordData.name,
        reputationScore: result.score,
        status: result.status,
        riskLevel: result.riskLevel,
        createdAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error handling landlord register:', error);
      throw error;
    }
  }

  /**
   * Update landlord reputation
   */
  async updateLandlordReputation(landlordName) {
    try {
      // Fetch all cases for landlord
      const cases = await this.db.getCasesByLandlord(landlordName);
      const outcomes = await this.db.getOutcomesByLandlord(landlordName);

      // Prepare data for scoring
      const negligenceCases = this.filterCasesByType(cases, ['negligence', 'uninhabitable', 'health', 'safety']);
      const violationCases = this.filterCasesByType(cases, ['violation', 'illegal', 'fraud', 'retaliation']);

      const totalSettlement = outcomes.reduce((sum, o) => sum + (Number(o.settlement_amount) || 0), 0);

      const landlordData = {
        negligenceCases: negligenceCases.length,
        violationCases: violationCases.length,
        totalSettlement,
        outcomes,
        cases
      };

      // Calculate new score
      const result = this.scoringEngine.calculateScore(landlordData);

      // Get old score
      const oldRecord = await this.db.getLandlordReputation(landlordName);
      const oldScore = oldRecord?.reputation_score || 100;

      // Save to database
      await this.db.updateLandlordReputation({
        landlordName,
        reputationScore: result.score,
        status: result.status,
        riskLevel: result.riskLevel,
        totalCases: cases.length,
        negligenceCases: negligenceCases.length,
        violationCases: violationCases.length,
        totalSettlement,
        scoreBreakdown: result.breakdown
      });

      return {
        oldScore,
        newScore: result.score,
        scoreChange: result.score - oldScore,
        status: result.status,
        riskLevel: result.riskLevel
      };
    } catch (error) {
      console.error('Error updating landlord reputation:', error);
      throw error;
    }
  }

  /**
   * Filter cases by type
   */
  filterCasesByType(cases, keywords) {
    return cases.filter(c => {
      if (!c.issues || !Array.isArray(c.issues)) return false;
      return c.issues.some(issue => 
        keywords.some(kw => issue.toLowerCase().includes(kw))
      );
    });
  }
}

/**
 * AI-Powered Reputation Analyzer
 * Advanced pattern detection and insights
 */
class ReputationAnalyzer {
  constructor(llmEngine) {
    this.llmEngine = llmEngine;
  }

  /**
   * Analyze landlord reputation patterns with AI
   */
  async analyzePatterns(landlordData) {
    try {
      const prompt = this.buildAnalysisPrompt(landlordData);
      
      const analysis = await this.llmEngine.chainOfThoughtReasoning({
        query: `Analyze landlord reputation data and provide insights:\n${JSON.stringify(landlordData, null, 2)}`,
        systemPrompt: prompt,
        steps: [
          'Identify violation patterns',
          'Assess risk factors',
          'Calculate trend direction',
          'Generate recommendations',
          'Determine public rating'
        ]
      });

      return this.parseAnalysis(analysis);
    } catch (error) {
      console.error('Error analyzing patterns:', error);
      throw error;
    }
  }

  /**
   * Build analysis prompt
   */
  buildAnalysisPrompt(landlordData) {
    return `You are a legal AI analyzing landlord reputation patterns.

Analyze the provided landlord data and provide:

1. **Pattern Analysis**: Identify recurring violation patterns, seasonal trends, property-specific issues
2. **Risk Factors**: List key risk factors that contributed to reputation score
3. **Trend Direction**: Is reputation improving, stable, or declining?
4. **Recommendations**: What actions should tenants take if considering this landlord's property?
5. **Public Rating**: Would you recommend this landlord to new tenants? (1-5 stars with reasoning)

Focus on:
- Frequency of violations
- Severity of outcomes
- Settlement patterns
- Time to resolve cases
- Repeat violation patterns

Provide structured analysis in JSON format.`;
  }

  /**
   * Parse AI analysis
   */
  parseAnalysis(aiResponse) {
    try {
      // Extract JSON from response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return {
        patterns: aiResponse,
        riskFactors: [],
        trendDirection: 'unknown',
        recommendations: [],
        publicRating: 3
      };
    } catch (error) {
      console.error('Error parsing analysis:', error);
      return {
        patterns: aiResponse,
        riskFactors: [],
        trendDirection: 'unknown',
        recommendations: [],
        publicRating: 3,
        parseError: true
      };
    }
  }

  /**
   * Generate recommendations for tenants
   */
  generateTenantRecommendations(landlordReputation, analysis) {
    const recommendations = [];

    const status = landlordReputation.status;
    const riskLevel = landlordReputation.riskLevel;

    if (status === 'crooked') {
      recommendations.push({
        severity: 'CRITICAL',
        recommendation: 'AVOID - This landlord has a history of fraudulent or illegal practices',
        action: 'Do not rent from this landlord'
      });
    } else if (status === 'negligent') {
      recommendations.push({
        severity: 'HIGH',
        recommendation: 'CAUTION - Documented pattern of negligence and maintenance issues',
        action: 'Request comprehensive inspection before signing lease'
      });
    } else if (status === 'flagged') {
      recommendations.push({
        severity: 'MEDIUM',
        recommendation: 'ATTENTION - Some reported issues. Verify maintenance policies.',
        action: 'Review lease carefully and get written maintenance commitment'
      });
    } else {
      recommendations.push({
        severity: 'LOW',
        recommendation: 'Generally reliable landlord with good track record',
        action: 'Standard due diligence recommended'
      });
    }

    if (analysis.riskFactors && analysis.riskFactors.length > 0) {
      recommendations.push({
        type: 'SPECIFIC_CONCERNS',
        concerns: analysis.riskFactors
      });
    }

    return recommendations;
  }
}

/**
 * Tenant Alert System
 * Notifies tenants about high-risk landlords
 */
class TenantAlertSystem extends EventEmitter {
  constructor(db) {
    super();
    this.db = db;
  }

  /**
   * Register tenant alert
   */
  async registerAlert(tenantEmail, landlordName, alertType = 'reputation_drop') {
    try {
      const alert = {
        tenantEmail,
        landlordName,
        alertType,
        createdAt: new Date().toISOString(),
        active: true
      };

      await this.db.createTenantAlert(alert);
      this.emit('alert:registered', alert);
      return alert;
    } catch (error) {
      console.error('Error registering alert:', error);
      throw error;
    }
  }

  /**
   * Trigger alert for tenants
   */
  async triggerAlert(landlordName, alertData) {
    try {
      // Find all tenants with active alerts for this landlord
      const alerts = await this.db.getTenantAlerts(landlordName);

      const notifications = alerts.map(alert => ({
        tenantEmail: alert.tenant_email,
        subject: this.buildSubject(alertData),
        message: this.buildMessage(landlordName, alertData),
        severity: alertData.severity || 'MEDIUM',
        createdAt: new Date().toISOString()
      }));

      // Send notifications
      for (const notification of notifications) {
        this.emit('notify:tenant', notification);
      }

      return notifications;
    } catch (error) {
      console.error('Error triggering alert:', error);
      throw error;
    }
  }

  /**
   * Build email subject
   */
  buildSubject(alertData) {
    if (alertData.severity === 'HIGH') {
      return '⚠️  ALERT: Significant Change in Landlord Reputation';
    }
    return '📢 Landlord Reputation Update';
  }

  /**
   * Build email message
   */
  buildMessage(landlordName, alertData) {
    return `
Tenant Alert: Landlord Reputation Change

Landlord: ${landlordName}
Alert Type: ${alertData.type || 'reputation_update'}
Severity: ${alertData.severity || 'MEDIUM'}

${alertData.details || 'Your monitored landlord has had a reputation update.'}

Previous Score: ${alertData.oldScore}
New Score: ${alertData.newScore}
Change: ${alertData.scoreChange > 0 ? '+' : ''}${alertData.scoreChange}

Status: ${alertData.status}
Risk Level: ${alertData.riskLevel}

Manage your alerts: [Link to dashboard]
`;
  }
}

/**
 * Reputation Cache
 * In-memory caching with TTL for performance
 */
class ReputationCache {
  constructor(ttlSeconds = 3600) {
    this.cache = new Map();
    this.ttl = ttlSeconds * 1000;
  }

  /**
   * Get from cache
   */
  get(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  /**
   * Set in cache
   */
  set(key, value) {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + this.ttl
    });
  }

  /**
   * Clear cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Get cache stats
   */
  getStats() {
    let expiredCount = 0;
    this.cache.forEach(entry => {
      if (Date.now() > entry.expiresAt) {
        expiredCount++;
      }
    });

    return {
      size: this.cache.size,
      expired: expiredCount,
      active: this.cache.size - expiredCount,
      ttlSeconds: this.ttl / 1000
    };
  }
}

// Export classes
module.exports = {
  ReputationScoringEngine,
  ReputationTriggers,
  ReputationAnalyzer,
  TenantAlertSystem,
  ReputationCache
};
