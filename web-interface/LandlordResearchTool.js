/**
 * TenantShield AI - Landlord & Building Intelligence Module
 * 
 * This module provides the "weaponized tenant intelligence" by integrating:
 * - HUD data sources
 * - Eviction Lab data
 * - Local code violation databases
 * - Building complaint histories
 * - Landlord pattern analysis
 */

import React, { useState, useEffect } from 'react';

// API Integration for Data Sources
const DATASOURCES = {
    hud: {
        api: 'https://www.hud.gov/program_offices/fair_housing_equal_opp/fair_housing_act_overview',
        description: 'HUD Fair Market Rents, Housing Quality Standards, Section 8 data'
    },
    evictionLab: {
        api: 'https://evictionlab.org/get-the-data/',
        description: 'Eviction rates, filing patterns, demographic data'
    },
    codeViolations: {
        description: 'Municipal code violations, building permits, health department citations'
    },
    courtRecords: {
        description: 'Public landlord-tenant case histories, judgment patterns'
    }
};

// Main Landlord Research Component
export const LandlordResearchTool = () => {
    const [searchResults, setSearchResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [searchType, setSearchType] = useState('address');

    const searchLandlordIntelligence = async (query, type) => {
        setLoading(true);
        
        try {
            // Simulate API calls to multiple data sources
            const results = await Promise.all([
                searchBuildingViolations(query),
                searchEvictionPatterns(query),
                searchLandlordHistory(query),
                searchHUDCompliance(query)
            ]);

            const consolidatedData = {
                buildingProfile: results[0],
                evictionData: results[1],
                landlordProfile: results[2],
                hudCompliance: results[3],
                riskScore: calculateRiskScore(results),
                strengthenCaseInsights: generateCaseInsights(results)
            };

            setSearchResults(consolidatedData);
        } catch (error) {
            console.error('Research failed:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="landlord-research-tool">
            <div className="search-interface">
                <h2>🔍 Landlord & Building Intelligence</h2>
                <p className="subtitle">Prove "it's not just you" - Research your building's history and your landlord's track record</p>

                <div className="search-form">
                    <select 
                        value={searchType} 
                        onChange={(e) => setSearchType(e.target.value)}
                        className="search-type-select"
                    >
                        <option value="address">Search by Building Address</option>
                        <option value="landlord">Search by Landlord/Company Name</option>
                        <option value="area">Search by Area/Neighborhood</option>
                    </select>

                    <input 
                        type="text" 
                        placeholder={getPlaceholderText(searchType)}
                        className="search-input"
                        onKeyPress={(e) => e.key === 'Enter' && searchLandlordIntelligence(e.target.value, searchType)}
                    />

                    <button 
                        onClick={() => searchLandlordIntelligence(document.querySelector('.search-input').value, searchType)}
                        disabled={loading}
                        className="search-button"
                    >
                        {loading ? 'Researching...' : 'Research Now'}
                    </button>
                </div>

                <div className="data-sources">
                    <h4>📊 Data Sources We Check:</h4>
                    <ul>
                        <li>🏛️ HUD Fair Market Rents & Section 8 data</li>
                        <li>📈 Eviction Lab patterns & demographics</li>
                        <li>🏗️ Municipal code violations & permits</li>
                        <li>⚖️ Court records & landlord-tenant cases</li>
                        <li>🔍 Building complaint histories</li>
                        <li>📋 Health department citations</li>
                    </ul>
                </div>
            </div>

            {searchResults && <ResearchResults data={searchResults} />}
        </div>
    );
};

// Results Display Component
const ResearchResults = ({ data }) => {
    return (
        <div className="research-results">
            <div className="results-header">
                <h3>Research Results</h3>
                <div className={`risk-score ${getRiskScoreClass(data.riskScore)}`}>
                    Risk Score: {data.riskScore}/100
                </div>
            </div>

            <div className="results-grid">
                <BuildingProfileCard profile={data.buildingProfile} />
                <EvictionDataCard evictionData={data.evictionData} />
                <LandlordProfileCard profile={data.landlordProfile} />
                <HUDComplianceCard compliance={data.hudCompliance} />
            </div>

            <CaseStrengthInsights insights={data.strengthenCaseInsights} />
        </div>
    );
};

// Building Profile Component
const BuildingProfileCard = ({ profile }) => (
    <div className="data-card building-profile">
        <h4>🏢 Building History</h4>
        <div className="violations-summary">
            <div className="violation-count">
                <span className="number">{profile.totalViolations}</span>
                <span className="label">Total Violations</span>
            </div>
            <div className="violation-count">
                <span className="number">{profile.activeViolations}</span>
                <span className="label">Active Issues</span>
            </div>
        </div>
        
        <div className="recent-violations">
            <h5>Recent Code Violations:</h5>
            {profile.recentViolations?.map((violation, idx) => (
                <div key={idx} className="violation-item">
                    <span className="date">{violation.date}</span>
                    <span className="type">{violation.type}</span>
                    <span className={`status ${violation.status}`}>{violation.status}</span>
                </div>
            ))}
        </div>

        <div className="building-permits">
            <h5>Permit Activity:</h5>
            <p>{profile.permitActivity || 'No recent permit activity found'}</p>
        </div>
    </div>
);

// Eviction Data Component  
const EvictionDataCard = ({ evictionData }) => (
    <div className="data-card eviction-data">
        <h4>📈 Eviction Patterns</h4>
        
        <div className="eviction-stats">
            <div className="stat">
                <span className="number">{evictionData.buildingEvictionRate}%</span>
                <span className="label">Building Eviction Rate</span>
            </div>
            <div className="stat">
                <span className="number">{evictionData.areaAverage}%</span>
                <span className="label">Area Average</span>
            </div>
        </div>

        <div className="comparison">
            <p className={evictionData.buildingEvictionRate > evictionData.areaAverage ? 'above-average' : 'below-average'}>
                {evictionData.buildingEvictionRate > evictionData.areaAverage 
                    ? `🚩 This building evicts tenants at ${Math.round((evictionData.buildingEvictionRate / evictionData.areaAverage) * 100)}% the area rate`
                    : `✅ This building's eviction rate is below area average`
                }
            </p>
        </div>

        <div className="demographic-context">
            <h5>Area Context:</h5>
            <ul>
                <li>Median Income: ${evictionData.medianIncome?.toLocaleString()}</li>
                <li>Section 8 Density: {evictionData.section8Density}%</li>
                <li>Rental vs Owned: {evictionData.rentalPercentage}% rental</li>
            </ul>
        </div>
    </div>
);

// Landlord Profile Component
const LandlordProfileCard = ({ profile }) => (
    <div className="data-card landlord-profile">
        <h4>👤 Landlord Track Record</h4>
        
        <div className="landlord-stats">
            <div className="stat">
                <span className="number">{profile.totalProperties}</span>
                <span className="label">Properties Owned</span>
            </div>
            <div className="stat">
                <span className="number">{profile.totalCases}</span>
                <span className="label">Court Cases</span>
            </div>
        </div>

        <div className="pattern-analysis">
            <h5>Pattern Analysis:</h5>
            {profile.patterns?.map((pattern, idx) => (
                <div key={idx} className={`pattern-item ${pattern.severity}`}>
                    <span className="icon">{pattern.severity === 'high' ? '🚩' : pattern.severity === 'medium' ? '⚠️' : 'ℹ️'}</span>
                    <span className="description">{pattern.description}</span>
                </div>
            ))}
        </div>

        <div className="case-outcomes">
            <h5>Recent Case Outcomes:</h5>
            <div className="outcomes-grid">
                <div className="outcome">
                    <span className="label">Tenant Wins:</span>
                    <span className="value">{profile.tenantWins}</span>
                </div>
                <div className="outcome">
                    <span className="label">Landlord Wins:</span>
                    <span className="value">{profile.landlordWins}</span>
                </div>
                <div className="outcome">
                    <span className="label">Settlements:</span>
                    <span className="value">{profile.settlements}</span>
                </div>
            </div>
        </div>
    </div>
);

// HUD Compliance Component
const HUDComplianceCard = ({ compliance }) => (
    <div className="data-card hud-compliance">
        <h4>🏛️ HUD & Section 8 Status</h4>
        
        <div className="compliance-status">
            <div className={`status-indicator ${compliance.participationStatus}`}>
                {compliance.participatesInSection8 ? '✅ Section 8 Accepted' : '❌ No Section 8'}
            </div>
        </div>

        <div className="hud-violations">
            <h5>HUD/HQS Violations:</h5>
            {compliance.hudViolations?.length > 0 ? (
                compliance.hudViolations.map((violation, idx) => (
                    <div key={idx} className="hud-violation">
                        <span className="date">{violation.date}</span>
                        <span className="type">{violation.violationType}</span>
                        <span className={`status ${violation.resolved ? 'resolved' : 'active'}`}>
                            {violation.resolved ? 'Resolved' : 'Active'}
                        </span>
                    </div>
                ))
            ) : (
                <p>No HUD violations found</p>
            )}
        </div>

        <div className="inspection-history">
            <h5>Recent Inspections:</h5>
            {compliance.inspections?.map((inspection, idx) => (
                <div key={idx} className={`inspection ${inspection.result}`}>
                    <span className="date">{inspection.date}</span>
                    <span className="result">{inspection.result}</span>
                    {inspection.issues && <span className="issues">{inspection.issues} issues</span>}
                </div>
            ))}
        </div>
    </div>
);

// Case Strengthening Insights
const CaseStrengthInsights = ({ insights }) => (
    <div className="case-insights">
        <h3>🎯 How This Strengthens Your Case</h3>
        
        <div className="insights-grid">
            {insights.map((insight, idx) => (
                <div key={idx} className={`insight-card ${insight.strength}`}>
                    <div className="insight-header">
                        <span className="icon">{insight.icon}</span>
                        <h4>{insight.title}</h4>
                        <span className={`strength-indicator ${insight.strength}`}>
                            {insight.strength.toUpperCase()}
                        </span>
                    </div>
                    
                    <p className="insight-description">{insight.description}</p>
                    
                    <div className="legal-relevance">
                        <h5>Legal Relevance:</h5>
                        <p>{insight.legalRelevance}</p>
                    </div>

                    <div className="suggested-actions">
                        <h5>Suggested Actions:</h5>
                        <ul>
                            {insight.actions.map((action, actionIdx) => (
                                <li key={actionIdx}>{action}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            ))}
        </div>
    </div>
);

// Helper Functions
const getPlaceholderText = (searchType) => {
    switch(searchType) {
        case 'address': return 'Enter building address (e.g., 123 Main St, City, State)';
        case 'landlord': return 'Enter landlord or company name';
        case 'area': return 'Enter ZIP code or neighborhood';
        default: return 'Enter search term';
    }
};

const getRiskScoreClass = (score) => {
    if (score >= 75) return 'high-risk';
    if (score >= 50) return 'medium-risk';
    return 'low-risk';
};

// Mock Data Generation Functions (would be replaced with real API calls)
const searchBuildingViolations = async (query) => {
    // Mock building violation data
    return {
        totalViolations: Math.floor(Math.random() * 15) + 5,
        activeViolations: Math.floor(Math.random() * 5),
        recentViolations: [
            { date: '2024-10-15', type: 'Heating System', status: 'active' },
            { date: '2024-08-22', type: 'Plumbing Leak', status: 'resolved' },
            { date: '2024-06-10', type: 'Electrical Safety', status: 'active' }
        ],
        permitActivity: 'No major renovations in past 2 years'
    };
};

const searchEvictionPatterns = async (query) => {
    return {
        buildingEvictionRate: Math.floor(Math.random() * 30) + 5,
        areaAverage: 15.2,
        medianIncome: 45000 + Math.floor(Math.random() * 20000),
        section8Density: Math.floor(Math.random() * 40) + 10,
        rentalPercentage: Math.floor(Math.random() * 30) + 60
    };
};

const searchLandlordHistory = async (query) => {
    return {
        totalProperties: Math.floor(Math.random() * 20) + 5,
        totalCases: Math.floor(Math.random() * 50) + 10,
        tenantWins: Math.floor(Math.random() * 15) + 5,
        landlordWins: Math.floor(Math.random() * 20) + 8,
        settlements: Math.floor(Math.random() * 10) + 3,
        patterns: [
            { 
                severity: 'high', 
                description: 'Frequently cited for heating violations during winter months' 
            },
            { 
                severity: 'medium', 
                description: 'Above-average time to respond to repair requests' 
            }
        ]
    };
};

const searchHUDCompliance = async (query) => {
    return {
        participatesInSection8: Math.random() > 0.3,
        participationStatus: Math.random() > 0.3 ? 'active' : 'none',
        hudViolations: [
            { 
                date: '2024-09-12', 
                violationType: 'Housing Quality Standards', 
                resolved: false 
            }
        ],
        inspections: [
            { 
                date: '2024-10-01', 
                result: 'failed', 
                issues: 3 
            },
            { 
                date: '2024-07-15', 
                result: 'passed', 
                issues: 0 
            }
        ]
    };
};

const calculateRiskScore = (results) => {
    // Simple risk scoring algorithm
    let score = 0;
    
    // Building violations weight
    score += results[0].activeViolations * 10;
    score += results[0].totalViolations * 2;
    
    // Eviction rate weight
    if (results[1].buildingEvictionRate > results[1].areaAverage) {
        score += 20;
    }
    
    // Landlord history weight
    const winRate = results[2].landlordWins / (results[2].tenantWins + results[2].landlordWins);
    score += winRate * 15;
    
    // HUD violations weight
    if (!results[3].participatesInSection8) score += 10;
    score += results[3].hudViolations.filter(v => !v.resolved).length * 8;
    
    return Math.min(Math.round(score), 100);
};

const generateCaseInsights = (results) => {
    const insights = [];
    
    // Building violation insights
    if (results[0].activeViolations > 2) {
        insights.push({
            icon: '🏗️',
            title: 'Active Code Violations',
            strength: 'high',
            description: `This building has ${results[0].activeViolations} active code violations, showing a pattern of maintenance neglect.`,
            legalRelevance: 'Code violations can support habitability claims and rent withholding defenses under state warranty of habitability laws.',
            actions: [
                'Document current conditions in your unit',
                'Request repair records from landlord',
                'File complaints with local code enforcement',
                'Consider rent withholding (consult state laws)'
            ]
        });
    }
    
    // Eviction pattern insights
    if (results[1].buildingEvictionRate > results[1].areaAverage * 1.5) {
        insights.push({
            icon: '📈',
            title: 'High Eviction Rate',
            strength: 'high',
            description: `This building evicts tenants at ${Math.round((results[1].buildingEvictionRate / results[1].areaAverage) * 100)}% the area average, suggesting aggressive eviction practices.`,
            legalRelevance: 'Pattern evidence can support claims of discriminatory or retaliatory eviction practices.',
            actions: [
                'Document all interactions with landlord',
                'Check for proper notice procedures',
                'Research tenant protection laws in your area',
                'Consider contacting local tenant union'
            ]
        });
    }
    
    // Landlord pattern insights
    const landlordWinRate = results[2].landlordWins / (results[2].tenantWins + results[2].landlordWins);
    if (landlordWinRate > 0.7) {
        insights.push({
            icon: '⚖️',
            title: 'Litigation Pattern',
            strength: 'medium',
            description: `This landlord wins ${Math.round(landlordWinRate * 100)}% of court cases, indicating aggressive legal tactics.`,
            legalRelevance: 'Shows landlord is experienced in court procedures and likely to litigate disputes.',
            actions: [
                'Ensure all communications are in writing',
                'Document everything meticulously',
                'Consider legal representation early',
                'Prepare for potential court proceedings'
            ]
        });
    }
    
    return insights;
};

export default LandlordResearchTool;