/**
 * LEGAL RESEARCH ENGINE - Complete Legal Library Integration
 * Access to all federal/state laws, case law, statutes, regulations
 * Real-time legal database connections
 * AI-powered research and citation building
 */

const axios = require('axios');
const cheerio = require('cheerio');

class LegalResearchEngine {
    constructor() {
        this.apis = {
            courtListener: 'https://www.courtlistener.com/api/rest/v3',
            caselaw: 'https://api.case.law/v1',
            openStates: 'https://v3.openstates.org/graphql',
            justia: 'https://law.justia.com',
            congress: 'https://api.congress.gov/v3',
            cfr: 'https://www.ecfr.gov/api/versioner/v1',
            federalRegister: 'https://www.federalregister.gov/api/v1'
        };
        
        this.cache = new Map();
        this.researchHistory = [];
    }

    /**
     * Search all legal databases simultaneously
     */
    async searchAllLaws(query, jurisdiction = 'all') {
        console.log(`🔍 Searching all legal databases for: "${query}"`);
        
        const searches = await Promise.allSettled([
            this.searchCaseLaw(query, jurisdiction),
            this.searchStatutes(query, jurisdiction),
            this.searchRegulations(query),
            this.searchFederalLaw(query),
            this.searchStateLaw(query, jurisdiction)
        ]);

        const results = {
            query,
            timestamp: new Date().toISOString(),
            caseLaw: searches[0].status === 'fulfilled' ? searches[0].value : [],
            statutes: searches[1].status === 'fulfilled' ? searches[1].value : [],
            regulations: searches[2].status === 'fulfilled' ? searches[2].value : [],
            federalLaw: searches[3].status === 'fulfilled' ? searches[3].value : [],
            stateLaw: searches[4].status === 'fulfilled' ? searches[4].value : []
        };

        this.researchHistory.push(results);
        return results;
    }

    /**
     * Search Case Law (CourtListener API)
     */
    async searchCaseLaw(query, jurisdiction = 'all') {
        try {
            const cacheKey = `caselaw_${query}_${jurisdiction}`;
            if (this.cache.has(cacheKey)) {
                return this.cache.get(cacheKey);
            }

            // CourtListener API search
            const response = await axios.get(`${this.apis.courtListener}/search/`, {
                params: {
                    q: query,
                    type: 'o',  // opinions
                    court: jurisdiction !== 'all' ? jurisdiction : undefined,
                    order_by: 'score desc'
                },
                timeout: 10000
            });

            const cases = response.data.results || [];
            const formatted = cases.map(c => ({
                title: c.caseName || c.case_name,
                citation: c.citation || 'No citation',
                court: c.court,
                date: c.dateFiled || c.date_filed,
                url: `https://www.courtlistener.com${c.absolute_url || ''}`,
                snippet: c.snippet || c.text?.substring(0, 200),
                relevance: c.score || 0
            }));

            this.cache.set(cacheKey, formatted);
            return formatted;
        } catch (error) {
            console.error('Case law search error:', error.message);
            return this.fallbackCaseLawSearch(query);
        }
    }

    /**
     * Fallback case law search using Case.law API
     */
    async fallbackCaseLawSearch(query) {
        try {
            const response = await axios.get(`${this.apis.caselaw}/cases/`, {
                params: {
                    search: query,
                    ordering: '-decision_date',
                    page_size: 20
                },
                timeout: 10000
            });

            return response.data.results?.map(c => ({
                title: c.name_abbreviation || c.name,
                citation: c.citations?.[0]?.cite || 'No citation',
                court: c.court?.name || 'Unknown Court',
                date: c.decision_date,
                url: c.url || c.frontend_url,
                snippet: c.preview?.[0] || '',
                relevance: 1.0
            })) || [];
        } catch (error) {
            console.error('Fallback search also failed:', error.message);
            return [];
        }
    }

    /**
     * Search Federal and State Statutes
     */
    async searchStatutes(query, jurisdiction) {
        const statutes = [];

        // Federal statutes (USC)
        try {
            const fedResults = await this.searchUSCode(query);
            statutes.push(...fedResults);
        } catch (error) {
            console.error('USC search error:', error.message);
        }

        // State statutes
        if (jurisdiction && jurisdiction !== 'federal') {
            try {
                const stateResults = await this.searchStateStatutes(query, jurisdiction);
                statutes.push(...stateResults);
            } catch (error) {
                console.error('State statute search error:', error.message);
            }
        }

        return statutes;
    }

    /**
     * Search US Code (Federal Statutes)
     */
    async searchUSCode(query) {
        try {
            // Use Congress.gov API
            const response = await axios.get(`${this.apis.congress}/bill`, {
                params: {
                    q: query,
                    format: 'json',
                    limit: 20
                },
                headers: {
                    'X-API-Key': process.env.CONGRESS_API_KEY || 'DEMO_KEY'
                },
                timeout: 10000
            });

            return response.data.bills?.map(bill => ({
                title: bill.title,
                citation: `${bill.type} ${bill.number}`,
                text: bill.number,
                url: bill.url || `https://www.congress.gov/bill/${bill.congress}th-congress/${bill.type}/${bill.number}`,
                date: bill.updateDate,
                type: 'federal_statute'
            })) || [];
        } catch (error) {
            console.error('US Code search error:', error.message);
            return this.scrapeUSCodeGov(query);
        }
    }

    /**
     * Scrape US Code from uscode.house.gov
     */
    async scrapeUSCodeGov(query) {
        try {
            const searchUrl = `https://uscode.house.gov/search.xhtml?searchString=${encodeURIComponent(query)}`;
            const response = await axios.get(searchUrl, { timeout: 10000 });
            const $ = cheerio.load(response.data);
            
            const results = [];
            $('.search-result').each((i, elem) => {
                if (i < 20) {
                    results.push({
                        title: $(elem).find('.title').text().trim(),
                        citation: $(elem).find('.citation').text().trim(),
                        text: $(elem).find('.text-snippet').text().trim(),
                        url: 'https://uscode.house.gov' + $(elem).find('a').attr('href'),
                        type: 'federal_statute'
                    });
                }
            });
            
            return results;
        } catch (error) {
            console.error('USC scraping error:', error.message);
            return [];
        }
    }

    /**
     * Search State Statutes
     */
    async searchStateStatutes(query, state) {
        try {
            // OpenStates GraphQL API
            const graphqlQuery = `
                query {
                    bills(
                        jurisdiction: "${state}"
                        searchQuery: "${query}"
                        first: 20
                    ) {
                        edges {
                            node {
                                identifier
                                title
                                classification
                                updatedAt
                            }
                        }
                    }
                }
            `;

            const response = await axios.post(this.apis.openStates, {
                query: graphqlQuery
            }, {
                headers: {
                    'X-API-Key': process.env.OPENSTATES_API_KEY || 'demo'
                },
                timeout: 10000
            });

            return response.data.data?.bills?.edges?.map(edge => ({
                title: edge.node.title,
                citation: edge.node.identifier,
                state: state,
                classification: edge.node.classification,
                updated: edge.node.updatedAt,
                type: 'state_statute',
                url: `https://openstates.org/${state}/bills/${edge.node.identifier}/`
            })) || [];
        } catch (error) {
            console.error('State statute search error:', error.message);
            return [];
        }
    }

    /**
     * Search Federal Regulations (CFR)
     */
    async searchRegulations(query) {
        try {
            const response = await axios.get(`${this.apis.federalRegister}/documents.json`, {
                params: {
                    conditions: {
                        term: query
                    },
                    per_page: 20,
                    order: 'relevance'
                },
                timeout: 10000
            });

            return response.data.results?.map(doc => ({
                title: doc.title,
                citation: doc.citation,
                agency: doc.agencies?.[0]?.name,
                date: doc.publication_date,
                url: doc.html_url,
                type: 'regulation',
                cfr_references: doc.cfr_references || []
            })) || [];
        } catch (error) {
            console.error('Regulations search error:', error.message);
            return [];
        }
    }

    /**
     * Search Federal Law (comprehensive)
     */
    async searchFederalLaw(query) {
        const results = [];
        
        // USC
        const usc = await this.searchUSCode(query);
        results.push(...usc);

        // CFR
        const cfr = await this.searchRegulations(query);
        results.push(...cfr);

        return results;
    }

    /**
     * Search State Law (comprehensive)
     */
    async searchStateLaw(query, state) {
        if (!state || state === 'all' || state === 'federal') {
            return [];
        }

        const results = [];

        // State statutes
        const statutes = await this.searchStateStatutes(query, state);
        results.push(...statutes);

        // State regulations (if available)
        // Most states don't have easy API access, so we note the source
        results.push({
            title: `${state} State Regulations`,
            citation: 'State Administrative Code',
            note: `Search manually at ${state} state government website`,
            type: 'state_regulation'
        });

        return results;
    }

    /**
     * Get specific statute by citation
     */
    async getStatuteByCitation(citation) {
        console.log(`📖 Retrieving statute: ${citation}`);
        
        try {
            // Parse citation (e.g., "15 USC 1601" or "Cal. Civ. Code § 1942")
            if (citation.includes('USC') || citation.includes('U.S.C.')) {
                return await this.getUSCodeSection(citation);
            } else {
                return await this.getStateCodeSection(citation);
            }
        } catch (error) {
            console.error('Statute retrieval error:', error.message);
            return null;
        }
    }

    /**
     * Get US Code section
     */
    async getUSCodeSection(citation) {
        // Parse citation like "15 USC 1601"
        const match = citation.match(/(\d+)\s*U\.?S\.?C\.?\s*§?\s*(\d+)/i);
        if (!match) return null;

        const [, title, section] = match;
        const url = `https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title${title}-section${section}`;

        try {
            const response = await axios.get(url, { timeout: 10000 });
            const $ = cheerio.load(response.data);
            
            return {
                citation,
                title: title,
                section: section,
                text: $('.statute-content').text().trim() || $('body').text().trim(),
                url: url
            };
        } catch (error) {
            return {
                citation,
                title: title,
                section: section,
                url: url,
                note: 'Full text retrieval failed - visit URL'
            };
        }
    }

    /**
     * Get state code section
     */
    async getStateCodeSection(citation) {
        // This would need state-specific parsing
        // For now, return reference info
        return {
            citation,
            note: 'Visit state-specific legal code website',
            searchSuggestion: `Search for "${citation}" on state legal code site`
        };
    }

    /**
     * Find relevant case law for specific issue
     */
    async findRelevantCases(issue, jurisdiction, minYear = 2000) {
        console.log(`⚖️ Finding cases relevant to: ${issue}`);
        
        const cases = await this.searchCaseLaw(issue, jurisdiction);
        
        // Filter by year and relevance
        return cases.filter(c => {
            const year = new Date(c.date).getFullYear();
            return year >= minYear && c.relevance > 0.5;
        }).sort((a, b) => b.relevance - a.relevance);
    }

    /**
     * Build citation string
     */
    buildCitation(caseData) {
        if (caseData.type === 'case') {
            return `${caseData.title}, ${caseData.citation} (${caseData.court} ${new Date(caseData.date).getFullYear()})`;
        } else if (caseData.type === 'statute') {
            return `${caseData.citation}`;
        } else {
            return `${caseData.title} (${caseData.type})`;
        }
    }

    /**
     * Generate legal brief with citations
     */
    async generateLegalBrief(issue, jurisdiction) {
        console.log(`📝 Generating legal brief for: ${issue}`);
        
        const research = await this.searchAllLaws(issue, jurisdiction);
        
        const brief = {
            issue: issue,
            jurisdiction: jurisdiction,
            generatedDate: new Date().toISOString(),
            
            legalAuthority: {
                cases: research.caseLaw.slice(0, 10),
                statutes: research.statutes.slice(0, 5),
                regulations: research.regulations.slice(0, 5)
            },
            
            citations: [
                ...research.caseLaw.slice(0, 10).map(c => this.buildCitation({...c, type: 'case'})),
                ...research.statutes.slice(0, 5).map(s => this.buildCitation({...s, type: 'statute'}))
            ],
            
            summary: this.generateSummary(research),
            keyFindings: this.extractKeyFindings(research)
        };

        return brief;
    }

    /**
     * Generate research summary
     */
    generateSummary(research) {
        const totalResults = 
            research.caseLaw.length + 
            research.statutes.length + 
            research.regulations.length;

        return {
            totalResults,
            caseLawCount: research.caseLaw.length,
            statutesCount: research.statutes.length,
            regulationsCount: research.regulations.length,
            topCases: research.caseLaw.slice(0, 3).map(c => c.title),
            topStatutes: research.statutes.slice(0, 3).map(s => s.citation)
        };
    }

    /**
     * Extract key findings
     */
    extractKeyFindings(research) {
        const findings = [];

        // Analyze case law patterns
        if (research.caseLaw.length > 0) {
            findings.push({
                type: 'caselaw',
                finding: `Found ${research.caseLaw.length} relevant cases`,
                mostRelevant: research.caseLaw[0]?.title,
                citation: research.caseLaw[0]?.citation
            });
        }

        // Analyze statutory authority
        if (research.statutes.length > 0) {
            findings.push({
                type: 'statute',
                finding: `Found ${research.statutes.length} applicable statutes`,
                primary: research.statutes[0]?.citation
            });
        }

        // Analyze regulations
        if (research.regulations.length > 0) {
            findings.push({
                type: 'regulation',
                finding: `Found ${research.regulations.length} relevant regulations`,
                primary: research.regulations[0]?.citation
            });
        }

        return findings;
    }

    /**
     * Export research results
     */
    exportResearch(format = 'json') {
        if (format === 'json') {
            return JSON.stringify(this.researchHistory, null, 2);
        } else if (format === 'markdown') {
            return this.formatMarkdown(this.researchHistory);
        }
    }

    /**
     * Format as Markdown
     */
    formatMarkdown(history) {
        let md = '# Legal Research History\n\n';
        
        history.forEach((research, i) => {
            md += `## Search ${i + 1}: ${research.query}\n`;
            md += `*Date: ${research.timestamp}*\n\n`;
            
            md += `### Case Law (${research.caseLaw.length} results)\n`;
            research.caseLaw.slice(0, 5).forEach(c => {
                md += `- **${c.title}**\n`;
                md += `  - Citation: ${c.citation}\n`;
                md += `  - Court: ${c.court}\n`;
                md += `  - [Link](${c.url})\n\n`;
            });
            
            md += `### Statutes (${research.statutes.length} results)\n`;
            research.statutes.slice(0, 5).forEach(s => {
                md += `- **${s.citation}**: ${s.title}\n`;
            });
            
            md += '\n---\n\n';
        });
        
        return md;
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
        console.log('🧹 Cache cleared');
    }

    /**
     * Get research statistics
     */
    getStats() {
        return {
            totalSearches: this.researchHistory.length,
            cacheSize: this.cache.size,
            apiEndpoints: Object.keys(this.apis).length
        };
    }
}

module.exports = LegalResearchEngine;
