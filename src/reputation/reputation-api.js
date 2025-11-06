/**
 * LANDLORD REPUTATION API
 * Public API endpoints for third-party integration
 * Badges, ratings, warnings for property listing sites
 * 
 * Endpoints:
 * - GET /api/landlord/{landlordName}/reputation
 * - GET /api/landlord/{landlordName}/badge
 * - GET /api/landlord/{landlordName}/warnings
 * - GET /api/landlord/{landlordName}/analysis
 * - GET /api/property/{address}/landlord-info
 * - POST /api/reputation/search
 * - GET /api/reputation/trending
 * - POST /api/tenant-alert/register
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const cacheMiddleware = require('./cache-middleware');

const router = express.Router();

// Rate limiting for public API
const publicLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: 'Too many requests, please try again later.'
});

const strictLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: 'Rate limit exceeded for this endpoint.'
});

/**
 * GET /api/landlord/:landlordName/reputation
 * Get reputation score for a landlord
 * 
 * Query params:
 * - include_analysis: boolean (include AI analysis)
 * - include_history: boolean (include case history)
 */
router.get(
  '/landlord/:landlordName/reputation',
  publicLimiter,
  cacheMiddleware(300), // Cache for 5 minutes
  async (req, res) => {
    try {
      const { landlordName } = req.params;
      const { include_analysis, include_history } = req.query;

      // Get reputation data
      const reputation = await req.db.getLandlordReputation(landlordName);

      if (!reputation) {
        return res.status(404).json({
          error: 'Landlord not found',
          landlordName
        });
      }

      const response = {
        landlordName: reputation.landlord_name,
        reputationScore: reputation.reputation_score,
        status: reputation.status,
        riskLevel: reputation.risk_level,
        totalCases: reputation.total_cases,
        negligenceCases: reputation.negligence_cases,
        violationCases: reputation.violation_cases,
        totalSettlement: reputation.settlement_total,
        updatedAt: reputation.updated_at
      };

      // Include AI analysis if requested
      if (include_analysis === 'true') {
        const analysis = await req.analyzer.analyzePatterns({
          landlordName,
          totalCases: reputation.total_cases,
          negligenceCases: reputation.negligence_cases,
          violationCases: reputation.violation_cases,
          totalSettlement: reputation.settlement_total
        });
        response.analysis = analysis;
      }

      // Include history if requested
      if (include_history === 'true') {
        const history = await req.db.getLandlordReputationHistory(landlordName, 12);
        response.history = history;
      }

      res.json(response);
    } catch (error) {
      console.error('Error fetching reputation:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * GET /api/landlord/:landlordName/badge
 * Get badge/widget for embedding on websites
 * 
 * Query params:
 * - format: 'html' | 'json' | 'svg'
 * - theme: 'light' | 'dark'
 * - size: 'small' | 'medium' | 'large'
 */
router.get(
  '/landlord/:landlordName/badge',
  publicLimiter,
  cacheMiddleware(600), // Cache for 10 minutes
  async (req, res) => {
    try {
      const { landlordName } = req.params;
      const { format = 'html', theme = 'light', size = 'medium' } = req.query;

      const reputation = await req.db.getLandlordReputation(landlordName);

      if (!reputation) {
        return res.status(404).json({ error: 'Landlord not found' });
      }

      const badge = generateBadge(reputation, {
        format,
        theme,
        size
      });

      if (format === 'html') {
        res.set('Content-Type', 'text/html');
        res.send(badge);
      } else if (format === 'svg') {
        res.set('Content-Type', 'image/svg+xml');
        res.send(badge);
      } else {
        res.json(badge);
      }
    } catch (error) {
      console.error('Error generating badge:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * GET /api/landlord/:landlordName/warnings
 * Get warnings and alerts about landlord
 */
router.get(
  '/landlord/:landlordName/warnings',
  publicLimiter,
  cacheMiddleware(300),
  async (req, res) => {
    try {
      const { landlordName } = req.params;

      const reputation = await req.db.getLandlordReputation(landlordName);

      if (!reputation) {
        return res.status(404).json({ error: 'Landlord not found' });
      }

      const warnings = generateWarnings(reputation);

      res.json({
        landlordName,
        status: reputation.status,
        warnings,
        recommendation: getRecommendation(reputation),
        lastUpdated: reputation.updated_at
      });
    } catch (error) {
      console.error('Error fetching warnings:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * GET /api/landlord/:landlordName/analysis
 * Get detailed AI analysis of landlord patterns
 */
router.get(
  '/landlord/:landlordName/analysis',
  strictLimiter,
  cacheMiddleware(600),
  async (req, res) => {
    try {
      const { landlordName } = req.params;

      // Get reputation data
      const reputation = await req.db.getLandlordReputation(landlordName);

      if (!reputation) {
        return res.status(404).json({ error: 'Landlord not found' });
      }

      // Get case history
      const cases = await req.db.getCasesByLandlord(landlordName);
      const outcomes = await req.db.getOutcomesByLandlord(landlordName);

      // Perform AI analysis
      const analysis = await req.analyzer.analyzePatterns({
        landlordName,
        cases,
        outcomes,
        totalCases: reputation.total_cases,
        negligenceCases: reputation.negligence_cases,
        violationCases: reputation.violation_cases,
        totalSettlement: reputation.settlement_total
      });

      // Generate tenant recommendations
      const recommendations = req.analyzer.generateTenantRecommendations(
        reputation,
        analysis
      );

      res.json({
        landlordName,
        reputationScore: reputation.reputation_score,
        status: reputation.status,
        analysis,
        recommendations,
        metrics: {
          totalCases: reputation.total_cases,
          negligenceCases: reputation.negligence_cases,
          violationCases: reputation.violation_cases,
          totalSettlement: reputation.settlement_total
        },
        updatedAt: reputation.updated_at
      });
    } catch (error) {
      console.error('Error analyzing landlord:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * GET /api/property/:address/landlord-info
 * Get landlord information for a specific property
 */
router.get(
  '/property/:address/landlord-info',
  publicLimiter,
  cacheMiddleware(600),
  async (req, res) => {
    try {
      const { address } = req.params;

      // Find property
      const property = await req.db.getPropertyByAddress(decodeURIComponent(address));

      if (!property) {
        return res.status(404).json({ error: 'Property not found' });
      }

      // Get landlord info
      const landlordRep = await req.db.getLandlordReputation(property.landlord_name);

      if (!landlordRep) {
        return res.status(404).json({ error: 'Landlord info not found' });
      }

      res.json({
        property: {
          address: property.address,
          units: property.units,
          yearBuilt: property.year_built
        },
        landlord: {
          name: landlordRep.landlord_name,
          reputationScore: landlordRep.reputation_score,
          status: landlordRep.status,
          riskLevel: landlordRep.risk_level,
          totalCases: landlordRep.total_cases,
          email: landlordRep.landlord_email
        },
        warnings: generateWarnings(landlordRep),
        badge: generateBadgeData(landlordRep),
        updatedAt: landlordRep.updated_at
      });
    } catch (error) {
      console.error('Error fetching property info:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * POST /api/reputation/search
 * Search for landlords by name or email
 */
router.post(
  '/reputation/search',
  publicLimiter,
  async (req, res) => {
    try {
      const { query, limit = 10 } = req.body;

      if (!query || query.length < 2) {
        return res.status(400).json({
          error: 'Query must be at least 2 characters'
        });
      }

      const results = await req.db.searchLandlords(query, limit);

      res.json({
        query,
        count: results.length,
        results: results.map(r => ({
          name: r.landlord_name,
          score: r.reputation_score,
          status: r.status,
          riskLevel: r.risk_level,
          totalCases: r.total_cases,
          email: r.landlord_email
        }))
      });
    } catch (error) {
      console.error('Error searching landlords:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * GET /api/reputation/trending
 * Get trending landlords (highest/lowest scores)
 */
router.get(
  '/reputation/trending',
  publicLimiter,
  cacheMiddleware(1800), // Cache for 30 minutes
  async (req, res) => {
    try {
      const { limit = 10, type = 'lowest' } = req.query;

      let results;
      if (type === 'lowest') {
        results = await req.db.getLowestScoreLandlords(parseInt(limit));
      } else if (type === 'highest') {
        results = await req.db.getHighestScoreLandlords(parseInt(limit));
      } else if (type === 'recently-updated') {
        results = await req.db.getRecentlyUpdatedLandlords(parseInt(limit));
      } else {
        return res.status(400).json({
          error: 'Invalid type. Use: lowest, highest, or recently-updated'
        });
      }

      res.json({
        type,
        count: results.length,
        results: results.map(r => ({
          name: r.landlord_name,
          score: r.reputation_score,
          status: r.status,
          riskLevel: r.risk_level,
          totalCases: r.total_cases,
          totalSettlement: r.settlement_total,
          updatedAt: r.updated_at
        }))
      });
    } catch (error) {
      console.error('Error fetching trending landlords:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * POST /api/tenant-alert/register
 * Register tenant alert for landlord reputation changes
 */
router.post(
  '/tenant-alert/register',
  async (req, res) => {
    try {
      const { tenantEmail, landlordName, alertType = 'reputation_drop' } = req.body;

      // Validate email
      if (!tenantEmail || !tenantEmail.includes('@')) {
        return res.status(400).json({ error: 'Invalid email address' });
      }

      if (!landlordName || landlordName.length < 2) {
        return res.status(400).json({ error: 'Invalid landlord name' });
      }

      // Register alert
      const alert = await req.alertSystem.registerAlert(
        tenantEmail,
        landlordName,
        alertType
      );

      res.status(201).json({
        success: true,
        message: 'Alert registered successfully',
        alert: {
          id: alert.id,
          tenantEmail: alert.tenantEmail,
          landlordName: alert.landlordName,
          alertType: alert.alertType,
          createdAt: alert.createdAt
        }
      });
    } catch (error) {
      console.error('Error registering alert:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * Helper: Generate badge widget
 */
function generateBadge(reputation, options) {
  const { format = 'html', theme = 'light', size = 'medium' } = options;

  const score = reputation.reputation_score;
  const status = reputation.status;
  const riskLevel = reputation.risk_level;

  // Determine colors based on score
  const colors = getStatusColors(status);

  if (format === 'svg') {
    return generateSVGBadge(reputation, colors, size);
  } else if (format === 'html') {
    return generateHTMLBadge(reputation, colors, size, theme);
  }

  return generateJSONBadge(reputation, colors);
}

/**
 * Generate SVG badge
 */
function generateSVGBadge(reputation, colors, size) {
  const dimensions = {
    small: { width: 150, height: 100 },
    medium: { width: 200, height: 120 },
    large: { width: 300, height: 150 }
  };

  const dim = dimensions[size] || dimensions.medium;

  return `<svg width="${dim.width}" height="${dim.height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${dim.width}" height="${dim.height}" fill="${colors.background}" rx="8"/>
    <text x="${dim.width / 2}" y="30" font-size="20" font-weight="bold" text-anchor="middle" fill="${colors.text}">
      Landlord Rating
    </text>
    <circle cx="${dim.width / 2}" cy="70" r="25" fill="${colors.badge}"/>
    <text x="${dim.width / 2}" y="78" font-size="20" font-weight="bold" text-anchor="middle" fill="white">
      ${reputation.reputation_score}
    </text>
    <text x="${dim.width / 2}" y="${dim.height - 10}" font-size="12" text-anchor="middle" fill="${colors.text}">
      Status: ${reputation.status}
    </text>
  </svg>`;
}

/**
 * Generate HTML badge
 */
function generateHTMLBadge(reputation, colors, size, theme) {
  const sizeClass = `badge-${size}`;
  const themeClass = `theme-${theme}`;

  return `
<div class="landlord-reputation-badge ${sizeClass} ${themeClass}" style="
  padding: 16px;
  border-radius: 8px;
  background-color: ${colors.background};
  border: 2px solid ${colors.border};
  text-align: center;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  max-width: 300px;
">
  <div style="font-size: 12px; color: #666; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;">
    Landlord Rating
  </div>
  
  <div style="
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    margin-bottom: 12px;
  ">
    <div style="
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background-color: ${colors.badge};
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      font-weight: bold;
      color: white;
    ">
      ${reputation.reputation_score}
    </div>
    
    <div style="text-align: left;">
      <div style="font-size: 14px; font-weight: 600; color: ${colors.text};">
        ${reputation.status.toUpperCase()}
      </div>
      <div style="font-size: 12px; color: #999; margin-top: 2px;">
        Risk: ${reputation.risk_level}
      </div>
    </div>
  </div>
  
  <div style="
    font-size: 11px;
    color: #666;
    border-top: 1px solid ${colors.border};
    padding-top: 8px;
    margin-top: 8px;
  ">
    ${reputation.total_cases} cases | ${reputation.negligence_cases} negligence
  </div>
  
  <div style="
    font-size: 10px;
    color: #999;
    margin-top: 6px;
  ">
    Updated: ${new Date(reputation.updated_at).toLocaleDateString()}
  </div>
</div>
  `.trim();
}

/**
 * Generate JSON badge
 */
function generateJSONBadge(reputation, colors) {
  return {
    score: reputation.reputation_score,
    status: reputation.status,
    riskLevel: reputation.risk_level,
    colors,
    stats: {
      totalCases: reputation.total_cases,
      negligenceCases: reputation.negligence_cases,
      violationCases: reputation.violation_cases,
      totalSettlement: reputation.settlement_total
    },
    updatedAt: reputation.updated_at
  };
}

/**
 * Generate badge data
 */
function generateBadgeData(reputation) {
  const colors = getStatusColors(reputation.status);
  return {
    score: reputation.reputation_score,
    status: reputation.status,
    colors,
    embedCode: `<iframe src="/api/landlord/${reputation.landlord_name}/badge?format=html" width="300" height="150" frameborder="0"></iframe>`
  };
}

/**
 * Generate warnings
 */
function generateWarnings(reputation) {
  const warnings = [];

  if (reputation.status === 'crooked') {
    warnings.push({
      level: 'CRITICAL',
      message: 'This landlord has a documented history of fraudulent or illegal practices.',
      recommendation: 'DO NOT RENT from this landlord'
    });
  }

  if (reputation.status === 'negligent') {
    warnings.push({
      level: 'HIGH',
      message: 'Multiple documented cases of negligence and maintenance failures.',
      recommendation: 'Exercise caution. Require comprehensive property inspection and written maintenance commitment.'
    });
  }

  if (reputation.status === 'flagged') {
    warnings.push({
      level: 'MEDIUM',
      message: 'Some reported issues with this landlord.',
      recommendation: 'Review lease carefully and get written commitments for maintenance.'
    });
  }

  if (reputation.violation_cases > 0) {
    warnings.push({
      level: 'MEDIUM',
      message: `${reputation.violation_cases} documented violation cases`,
      recommendation: 'Verify specific compliance with local housing codes'
    });
  }

  if (reputation.settlement_total > 50000) {
    warnings.push({
      level: 'HIGH',
      message: `Total settlements: $${reputation.settlement_total.toLocaleString()}`,
      recommendation: 'Significant financial judgments against this landlord'
    });
  }

  return warnings;
}

/**
 * Get recommendation based on reputation
 */
function getRecommendation(reputation) {
  const status = reputation.status;

  if (status === 'crooked') {
    return 'STRONGLY AVOID - Documented pattern of fraudulent/illegal behavior';
  } else if (status === 'negligent') {
    return 'CAUTION - Pattern of negligence. Protect yourself with detailed lease terms and documentation.';
  } else if (status === 'flagged') {
    return 'REVIEW CAREFULLY - Verify maintenance policies and get written commitments.';
  } else {
    return 'Generally reliable landlord. Standard precautions recommended.';
  }
}

/**
 * Get status colors for badge
 */
function getStatusColors(status) {
  const colorMap = {
    active: {
      badge: '#10b981',
      background: '#ecfdf5',
      border: '#d1fae5',
      text: '#065f46'
    },
    flagged: {
      badge: '#f59e0b',
      background: '#fffbeb',
      border: '#fef3c7',
      text: '#92400e'
    },
    negligent: {
      badge: '#ef4444',
      background: '#fef2f2',
      border: '#fee2e2',
      text: '#991b1b'
    },
    crooked: {
      badge: '#dc2626',
      background: '#7f1d1d',
      border: '#991b1b',
      text: '#fff'
    }
  };

  return colorMap[status] || colorMap.flagged;
}

module.exports = router;
