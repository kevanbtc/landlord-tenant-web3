/**
 * LEGAL TIMELINE BUILDER
 * AI-powered fact extraction and interactive timeline visualization
 * Extracts events from documents, emails, depositions
 * Builds chronological case narratives
 */

class LegalTimelineBuilder {
    constructor(caseId, llmReasoning, database) {
        this.caseId = caseId;
        this.llmReasoning = llmReasoning;
        this.db = database;
        
        // Store timeline events
        this.events = [];
        this.relationships = new Map(); // Event-to-event relationships
        this.gaps = []; // Timeline gaps to investigate
        this.inconsistencies = []; // Conflicting dates/facts
        
        // Configuration
        this.config = {
            minConfidenceThreshold: 0.7,
            defaultEventType: 'other',
            autoGroupByDays: true,
            detectAnomalies: true
        };
    }

    /**
     * STEP 1: Extract Events from Multiple Sources
     */
    async extractEventsFromDocuments(documents) {
        console.log('📄 Extracting events from documents...\n');
        
        const extractedEvents = [];
        
        for (const doc of documents) {
            console.log(`Processing: ${doc.name}`);
            
            const events = await this.extractFromDocument(doc);
            extractedEvents.push(...events);
            
            console.log(`  Found ${events.length} events\n`);
        }
        
        return extractedEvents;
    }

    /**
     * Extract events from single document
     */
    async extractFromDocument(document) {
        const docType = this.identifyDocumentType(document);
        
        let extractor;
        switch (docType) {
            case 'email':
                extractor = new EmailEventExtractor();
                break;
            case 'deposition':
                extractor = new DepositionEventExtractor();
                break;
            case 'document':
                extractor = new DocumentEventExtractor();
                break;
            case 'inspection_report':
                extractor = new InspectionReportExtractor();
                break;
            default:
                extractor = new DocumentEventExtractor();
        }
        
        return await extractor.extract(document);
    }

    /**
     * Identify document type using AI
     */
    identifyDocumentType(document) {
        const keywords = {
            email: ['from:', 'to:', 'subject:', 'date:', 'forwarded'],
            deposition: ['deposition', 'sworn', 'transcript', 'q.', 'a.'],
            inspection_report: ['inspection', 'findings', 'report', 'defects', 'observed'],
            letter: ['re:', 'dear', 'sincerely', 'regards'],
            contract: ['agreement', 'contract', 'parties', 'dated', 'executed']
        };
        
        const text = document.content.toLowerCase();
        
        for (const [type, keywords_list] of Object.entries(keywords)) {
            const matches = keywords_list.filter(kw => text.includes(kw)).length;
            if (matches >= 2) return type;
        }
        
        return 'document';
    }

    /**
     * Parse dates from various formats
     */
    parseDate(dateString) {
        const patterns = [
            // ISO format: 2025-11-06
            /^(\d{4})-(\d{2})-(\d{2})$/,
            // US format: 11/06/2025
            /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
            // Long format: November 6, 2025
            /^([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})$/,
            // Format: 06 November 2025
            /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/,
            // Relative: Yesterday, Today, Tomorrow
            /^(yesterday|today|tomorrow)$/i,
            // Month year: November 2025
            /^([A-Za-z]+)\s+(\d{4})$/
        ];
        
        for (const pattern of patterns) {
            const match = dateString.match(pattern);
            if (match) {
                try {
                    return this.parseMatchedDate(match, pattern);
                } catch (e) {
                    console.error(`Failed to parse date: ${dateString}`, e);
                }
            }
        }
        
        return null;
    }

    /**
     * Parse matched date groups
     */
    parseMatchedDate(match, pattern) {
        const months = {
            'january': 0, 'february': 1, 'march': 2, 'april': 3,
            'may': 4, 'june': 5, 'july': 6, 'august': 7,
            'september': 8, 'october': 9, 'november': 10, 'december': 11
        };
        
        // ISO format: 2025-11-06
        if (pattern.source.includes('\\d{4}.*\\d{2}.*\\d{2}')) {
            return new Date(match[1], match[2] - 1, match[3]);
        }
        
        // US format: 11/06/2025
        if (match.length === 4 && match[3].length === 4) {
            return new Date(match[3], match[1] - 1, match[2]);
        }
        
        // Month-based formats
        const month = months[match[1].toLowerCase()] ?? months[match[2]?.toLowerCase()];
        const day = parseInt(match[2]) || parseInt(match[1]) || 1;
        const year = match[3] || match[4];
        
        return new Date(year, month, day);
    }

    /**
     * STEP 2: AI Fact Extraction
     */
    async extractFactsFromEvent(eventText) {
        console.log('🤖 Extracting facts from event using AI...\n');
        
        const reasoning = await this.llmReasoning.chainOfThoughtReasoning(
            'Extract chronological facts from event',
            {
                event: eventText,
                task: 'Extract specific dates, times, places, people, and actions'
            }
        );
        
        return {
            factExtraction: reasoning,
            structuredFacts: this.parseReasoningToFacts(reasoning)
        };
    }

    /**
     * Convert reasoning to structured facts
     */
    parseReasoningToFacts(reasoning) {
        const facts = {
            dates: [],
            places: [],
            people: [],
            actions: [],
            evidence: [],
            significance: []
        };
        
        // Extract from reasoning analysis
        const analysisText = JSON.stringify(reasoning.thoughts);
        
        // Look for dates
        const datePattern = /(\d{1,2}\/\d{1,2}\/\d{4}|[A-Za-z]+\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})/g;
        facts.dates = [...new Set((analysisText.match(datePattern) || []))];
        
        // Look for locations
        const locPattern = /(?:at|in|from|to)\s+([A-Z][a-zA-Z\s]+(?:street|avenue|road|building|apartment|office|home|residence))/gi;
        facts.places = [...new Set((analysisText.match(locPattern) || []).map(m => m.replace(/^(at|in|from|to)\s+/i, '')))];
        
        // Look for people
        const peoplePattern = /(?:Mr\.|Ms\.|Dr\.|\\b[A-Z][a-z]+\s+[A-Z][a-z]+)(?:\s+(?:said|stated|testified|confirmed|denied))?/g;
        facts.people = [...new Set((analysisText.match(peoplePattern) || []))];
        
        return facts;
    }

    /**
     * STEP 3: Timeline Event Object Creation
     */
    createTimelineEvent(data) {
        const event = {
            id: this.generateEventId(),
            caseId: this.caseId,
            date: this.parseDate(data.date),
            time: data.time || null,
            title: data.title,
            description: data.description,
            type: this.classifyEventType(data),
            source: data.source, // 'email', 'deposition', 'document', etc.
            sourceDocument: data.sourceDocument,
            participants: data.participants || [],
            location: data.location,
            importance: data.importance || 'medium', // 'high', 'medium', 'low'
            confidence: data.confidence || 0.7,
            evidence: data.evidence || [],
            
            // Relationships
            relatedEvents: [],
            causedBy: null,
            causedOther: null,
            
            // Metadata
            createdAt: new Date(),
            lastModified: new Date(),
            notes: [],
            tags: []
        };
        
        return event;
    }

    /**
     * Classify event importance
     */
    classifyEventType(data) {
        const keywords = {
            'complaint': ['filed', 'complaint', 'lawsuit', 'sued'],
            'inspection': ['inspection', 'visited', 'observed', 'found'],
            'communication': ['email', 'call', 'spoke', 'told', 'said'],
            'repair_request': ['requested', 'complained', 'reported', 'asked'],
            'repair_completion': ['fixed', 'repaired', 'completed', 'resolved'],
            'health_impact': ['sick', 'illness', 'injury', 'hospitalized', 'medical'],
            'property_damage': ['damage', 'destroyed', 'broken', 'ruined'],
            'witness_statement': ['witnessed', 'saw', 'observed', 'testified'],
            'deposition': ['deposition', 'sworn', 'transcript'],
            'settlement': ['settlement', 'agreed', 'resolved', 'dismissed'],
            'judgment': ['judgment', 'verdict', 'decision', 'ruled']
        };
        
        const text = `${data.title} ${data.description}`.toLowerCase();
        
        for (const [type, keywords_list] of Object.entries(keywords)) {
            if (keywords_list.some(kw => text.includes(kw))) {
                return type;
            }
        }
        
        return 'other';
    }

    /**
     * Generate unique event ID
     */
    generateEventId() {
        return `event_${this.caseId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * STEP 4: Timeline Sorting & Organization
     */
    sortTimeline() {
        // Sort by date ascending
        this.events.sort((a, b) => {
            if (!a.date) return 1;
            if (!b.date) return -1;
            return a.date.getTime() - b.date.getTime();
        });
        
        // Assign sequence numbers
        this.events.forEach((event, index) => {
            event.sequenceNumber = index + 1;
        });
        
        console.log(`📊 Timeline sorted: ${this.events.length} events`);
        return this.events;
    }

    /**
     * STEP 5: Detect Timeline Gaps & Anomalies
     */
    detectTimelineAnomalies() {
        console.log('🔍 Detecting timeline anomalies...\n');
        
        this.gaps = [];
        this.inconsistencies = [];
        
        for (let i = 0; i < this.events.length - 1; i++) {
            const current = this.events[i];
            const next = this.events[i + 1];
            
            if (!current.date || !next.date) continue;
            
            const daysDiff = (next.date - current.date) / (1000 * 60 * 60 * 24);
            
            // Detect large gaps
            if (daysDiff > 30) {
                this.gaps.push({
                    gap: daysDiff,
                    between: [current.id, next.id],
                    description: `${daysDiff.toFixed(0)} days gap between "${current.title}" and "${next.title}"`
                });
            }
            
            // Detect logical inconsistencies
            if (daysDiff < 0) {
                this.inconsistencies.push({
                    type: 'chronological_error',
                    event1: current.title,
                    event2: next.title,
                    description: 'Events appear out of chronological order'
                });
            }
        }
        
        console.log(`Found ${this.gaps.length} gaps and ${this.inconsistencies.length} inconsistencies\n`);
        
        return {
            gaps: this.gaps,
            inconsistencies: this.inconsistencies
        };
    }

    /**
     * STEP 6: Build Event Relationships
     */
    async buildEventRelationships() {
        console.log('🔗 Building event relationships...\n');
        
        for (let i = 0; i < this.events.length; i++) {
            const current = this.events[i];
            
            // Find causally related events
            for (let j = i - 1; j >= 0; j--) {
                const potential = this.events[j];
                
                const relationship = await this.findRelationship(potential, current);
                
                if (relationship) {
                    current.relatedEvents.push({
                        eventId: potential.id,
                        relationship: relationship,
                        strength: this.calculateRelationshipStrength(potential, current)
                    });
                    
                    this.relationships.set(`${potential.id}_${current.id}`, relationship);
                    
                    console.log(`  ${potential.title} → ${current.title} (${relationship})`);
                }
            }
        }
    }

    /**
     * Find relationship between two events
     */
    async findRelationship(eventA, eventB) {
        const timeDiff = (eventB.date - eventA.date) / (1000 * 60 * 60 * 24);
        
        // Quick causality patterns
        const patterns = {
            'caused_by': /caused|resulted from|due to|because/i,
            'response_to': /responded|replied|answer|reaction/i,
            'preceded': /happened before|prior to|earlier/i,
            'immediate_consequence': timeDiff < 7,
            'related_topic': this.topicSimilarity(eventA, eventB) > 0.6
        };
        
        for (const [rel, condition] of Object.entries(patterns)) {
            if (typeof condition === 'boolean' ? condition : condition.test(`${eventA.title} ${eventB.title}`)) {
                return rel;
            }
        }
        
        return null;
    }

    /**
     * Calculate relationship strength
     */
    calculateRelationshipStrength(eventA, eventB) {
        let strength = 0.5;
        
        // Same type events are related
        if (eventA.type === eventB.type) strength += 0.2;
        
        // Same participants
        const commonParticipants = eventA.participants.filter(p => 
            eventB.participants.includes(p)
        ).length;
        
        strength += (commonParticipants / Math.max(eventA.participants.length, 1)) * 0.3;
        
        return Math.min(strength, 1.0);
    }

    /**
     * Calculate topic similarity
     */
    topicSimilarity(eventA, eventB) {
        const textA = `${eventA.title} ${eventA.description}`.toLowerCase();
        const textB = `${eventB.title} ${eventB.description}`.toLowerCase();
        
        const wordsA = new Set(textA.split(/\s+/));
        const wordsB = new Set(textB.split(/\s+/));
        
        const intersection = new Set([...wordsA].filter(x => wordsB.has(x)));
        const union = new Set([...wordsA, ...wordsB]);
        
        return intersection.size / union.size;
    }

    /**
     * STEP 7: Generate Timeline Narrative
     */
    async generateTimelineNarrative() {
        console.log('📖 Generating timeline narrative...\n');
        
        const narrative = {
            caseId: this.caseId,
            title: 'Case Chronology',
            summary: '',
            sections: [],
            timeline: this.events
        };
        
        // Group events by phases
        const phases = this.groupEventsByPhase();
        
        for (const phase of phases) {
            const section = await this.generatePhaseNarrative(phase);
            narrative.sections.push(section);
        }
        
        // Generate executive summary
        narrative.summary = await this.generateExecutiveSummary(phases);
        
        return narrative;
    }

    /**
     * Group events into case phases
     */
    groupEventsByPhase() {
        const phases = [];
        const phaseKeywords = {
            'Pre-Dispute': ['before', 'initial', 'first'],
            'Problem Discovery': ['found', 'discovered', 'observed', 'reported'],
            'Communication': ['email', 'call', 'message', 'notification'],
            'Action': ['filed', 'complaint', 'lawsuit', 'demand'],
            'Investigation': ['inspection', 'investigation', 'expert'],
            'Resolution': ['settlement', 'trial', 'judgment']
        };
        
        let currentPhase = 'Pre-Dispute';
        let phaseEvents = [];
        
        for (const event of this.events) {
            const phaseText = `${event.title} ${event.description}`.toLowerCase();
            
            for (const [phase, keywords] of Object.entries(phaseKeywords)) {
                if (keywords.some(kw => phaseText.includes(kw))) {
                    if (phase !== currentPhase && phaseEvents.length > 0) {
                        phases.push({
                            name: currentPhase,
                            events: phaseEvents
                        });
                        phaseEvents = [];
                    }
                    currentPhase = phase;
                    break;
                }
            }
            
            phaseEvents.push(event);
        }
        
        if (phaseEvents.length > 0) {
            phases.push({
                name: currentPhase,
                events: phaseEvents
            });
        }
        
        return phases;
    }

    /**
     * Generate narrative for phase
     */
    async generatePhaseNarrative(phase) {
        const events = phase.events;
        
        let narrative = `${phase.name}\n`;
        narrative += '═'.repeat(phase.name.length) + '\n\n';
        
        for (const event of events) {
            narrative += `${event.date.toLocaleDateString()}: ${event.title}\n`;
            
            if (event.description) {
                narrative += `  ${event.description}\n`;
            }
            
            if (event.participants.length > 0) {
                narrative += `  Parties: ${event.participants.join(', ')}\n`;
            }
            
            narrative += '\n';
        }
        
        return {
            phase: phase.name,
            narrative: narrative,
            eventCount: events.length,
            timespan: {
                start: events[0]?.date,
                end: events[events.length - 1]?.date
            }
        };
    }

    /**
     * Generate executive summary
     */
    async generateExecutiveSummary(phases) {
        let summary = 'CASE CHRONOLOGY SUMMARY\n';
        summary += '═'.repeat(30) + '\n\n';
        
        summary += `Total Events: ${this.events.length}\n`;
        summary += `Timeline Span: ${this.events[0]?.date?.toLocaleDateString()} to ${this.events[this.events.length - 1]?.date?.toLocaleDateString()}\n\n`;
        
        summary += 'Case Phases:\n';
        for (const phase of phases) {
            const daysSpan = phase.events.length > 1 
                ? Math.round((phase.events[phase.events.length - 1].date - phase.events[0].date) / (1000 * 60 * 60 * 24))
                : 0;
            summary += `  • ${phase.name}: ${phase.events.length} events (${daysSpan} days)\n`;
        }
        
        return summary;
    }

    /**
     * STEP 8: Add Event to Timeline
     */
    addEvent(eventData) {
        const event = this.createTimelineEvent(eventData);
        this.events.push(event);
        console.log(`✅ Added event: ${event.title}`);
        return event;
    }

    /**
     * STEP 9: Search Timeline
     */
    searchTimeline(query) {
        const results = this.events.filter(event => {
            const searchText = `${event.title} ${event.description} ${event.participants.join(' ')}`.toLowerCase();
            return searchText.includes(query.toLowerCase());
        });
        
        return results;
    }

    /**
     * Get events by type
     */
    getEventsByType(type) {
        return this.events.filter(event => event.type === type);
    }

    /**
     * Get events by date range
     */
    getEventsByDateRange(startDate, endDate) {
        return this.events.filter(event => 
            event.date >= startDate && event.date <= endDate
        );
    }

    /**
     * Get events by participant
     */
    getEventsByParticipant(participant) {
        return this.events.filter(event => 
            event.participants.includes(participant)
        );
    }

    /**
     * VISUALIZATION: Generate Interactive Timeline HTML
     */
    async generateInteractiveTimeline() {
        const html = this.buildTimelineHTML();
        const css = this.buildTimelineCSS();
        const js = this.buildTimelineJavaScript();
        
        return {
            html: html,
            css: css,
            javascript: js
        };
    }

    /**
     * Build timeline HTML
     */
    buildTimelineHTML() {
        let html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Legal Timeline - Case ${this.caseId}</title>
    <link rel="stylesheet" href="timeline.css">
</head>
<body>
    <div class="timeline-container">
        <header class="timeline-header">
            <h1>Case Chronology Timeline</h1>
            <p class="case-id">Case ID: ${this.caseId}</p>
        </header>

        <div class="timeline-filters">
            <input type="text" id="searchInput" placeholder="Search events..." class="search-bar">
            <select id="typeFilter" class="filter-select">
                <option value="">All Types</option>
                ${[...new Set(this.events.map(e => e.type))].map(type => 
                    `<option value="${type}">${type.replace(/_/g, ' ')}</option>`
                ).join('')}
            </select>
            <select id="importanceFilter" class="filter-select">
                <option value="">All Importance Levels</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
            </select>
        </div>

        <div class="timeline-content">
            <div class="timeline-main">
                ${this.events.map((event, index) => this.buildEventHTML(event, index)).join('')}
            </div>
            
            <div class="timeline-sidebar">
                <div class="sidebar-section">
                    <h3>Timeline Statistics</h3>
                    <div class="stats">
                        <div class="stat">
                            <span class="stat-label">Total Events:</span>
                            <span class="stat-value">${this.events.length}</span>
                        </div>
                        <div class="stat">
                            <span class="stat-label">Time Span:</span>
                            <span class="stat-value">${Math.round((this.events[this.events.length - 1]?.date - this.events[0]?.date) / (1000 * 60 * 60 * 24))} days</span>
                        </div>
                        <div class="stat">
                            <span class="stat-label">High Importance:</span>
                            <span class="stat-value">${this.events.filter(e => e.importance === 'high').length}</span>
                        </div>
                    </div>
                </div>

                <div class="sidebar-section">
                    <h3>Key Participants</h3>
                    <div class="participants">
                        ${[...new Set(this.events.flatMap(e => e.participants))]
                            .map(p => `<div class="participant">${p}</div>`)
                            .join('')}
                    </div>
                </div>

                <div class="sidebar-section">
                    <h3>Timeline Gaps</h3>
                    <div class="gaps">
                        ${this.gaps.length > 0 
                            ? this.gaps.map(gap => `<div class="gap">${gap.description}</div>`).join('')
                            : '<p>No significant gaps detected</p>'
                        }
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script src="timeline.js"></script>
</body>
</html>
        `;
        
        return html;
    }

    /**
     * Build individual event HTML
     */
    buildEventHTML(event, index) {
        const importance = event.importance === 'high' ? 'timeline-event-high' : 
                          event.importance === 'low' ? 'timeline-event-low' : 'timeline-event-medium';
        
        return `
            <div class="timeline-event ${importance}" data-event-id="${event.id}" data-event-type="${event.type}">
                <div class="event-marker">
                    <span class="event-number">${event.sequenceNumber}</span>
                </div>
                
                <div class="event-content">
                    <div class="event-date">
                        <strong>${event.date.toLocaleDateString('en-US', { 
                            weekday: 'short', 
                            year: 'numeric', 
                            month: 'short', 
                            day: 'numeric' 
                        })}</strong>
                        ${event.time ? `<span class="event-time">${event.time}</span>` : ''}
                    </div>
                    
                    <div class="event-type">
                        <span class="type-badge">${event.type.replace(/_/g, ' ')}</span>
                        ${event.importance === 'high' ? '<span class="importance-badge high">HIGH</span>' : ''}
                    </div>
                    
                    <h3 class="event-title">${event.title}</h3>
                    
                    <p class="event-description">${event.description}</p>
                    
                    ${event.participants.length > 0 ? `
                        <div class="event-participants">
                            <strong>Participants:</strong>
                            ${event.participants.map(p => `<span class="participant-tag">${p}</span>`).join('')}
                        </div>
                    ` : ''}
                    
                    ${event.location ? `
                        <div class="event-location">
                            <strong>Location:</strong> ${event.location}
                        </div>
                    ` : ''}
                    
                    ${event.evidence.length > 0 ? `
                        <div class="event-evidence">
                            <strong>Evidence:</strong>
                            <ul>
                                ${event.evidence.map(e => `<li>${e}</li>`).join('')}
                            </ul>
                        </div>
                    ` : ''}
                    
                    <div class="event-metadata">
                        <span class="confidence">Confidence: ${(event.confidence * 100).toFixed(0)}%</span>
                        <span class="source">Source: ${event.source}</span>
                    </div>
                </div>
                
                <div class="event-actions">
                    <button class="btn-expand">📌</button>
                    <button class="btn-edit">✏️</button>
                    <button class="btn-note">📝</button>
                </div>
            </div>
        `;
    }

    /**
     * Build timeline CSS
     */
    buildTimelineCSS() {
        return `
/* LEGAL TIMELINE STYLES */

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
    color: #2c3e50;
}

.timeline-container {
    max-width: 1400px;
    margin: 0 auto;
    padding: 20px;
}

.timeline-header {
    background: white;
    padding: 30px;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    margin-bottom: 30px;
    text-align: center;
}

.timeline-header h1 {
    font-size: 2.5em;
    color: #1a5490;
    margin-bottom: 10px;
}

.case-id {
    color: #7f8c8d;
    font-size: 0.9em;
}

.timeline-filters {
    display: flex;
    gap: 15px;
    margin-bottom: 30px;
    background: white;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.search-bar, .filter-select {
    padding: 10px 15px;
    border: 1px solid #bdc3c7;
    border-radius: 4px;
    font-size: 1em;
    flex: 1;
}

.search-bar:focus, .filter-select:focus {
    outline: none;
    border-color: #1a5490;
    box-shadow: 0 0 5px rgba(26, 84, 144, 0.3);
}

.timeline-content {
    display: grid;
    grid-template-columns: 1fr 350px;
    gap: 20px;
}

.timeline-main {
    background: white;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    position: relative;
    padding-left: 60px;
}

.timeline-main::before {
    content: '';
    position: absolute;
    left: 25px;
    top: 0;
    bottom: 0;
    width: 2px;
    background: linear-gradient(180deg, #1a5490, #e74c3c);
}

.timeline-event {
    position: relative;
    padding: 20px;
    margin-bottom: 20px;
    background: #f8f9fa;
    border-radius: 6px;
    border-left: 4px solid #bdc3c7;
    transition: all 0.3s ease;
}

.timeline-event:hover {
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    transform: translateX(5px);
}

.timeline-event-high {
    border-left-color: #e74c3c;
    background: #fadbd8;
}

.timeline-event-medium {
    border-left-color: #f39c12;
    background: #fef5e7;
}

.timeline-event-low {
    border-left-color: #27ae60;
    background: #eafaf1;
}

.event-marker {
    position: absolute;
    left: -50px;
    top: 20px;
    width: 30px;
    height: 30px;
    background: white;
    border: 3px solid #1a5490;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
    color: #1a5490;
    z-index: 10;
}

.event-number {
    font-size: 0.8em;
}

.event-date {
    font-size: 1.1em;
    font-weight: bold;
    color: #1a5490;
    margin-bottom: 8px;
}

.event-time {
    display: inline-block;
    margin-left: 10px;
    font-size: 0.85em;
    color: #7f8c8d;
}

.event-type {
    margin-bottom: 10px;
}

.type-badge {
    display: inline-block;
    background: #1a5490;
    color: white;
    padding: 4px 10px;
    border-radius: 20px;
    font-size: 0.85em;
    font-weight: 600;
    margin-right: 8px;
}

.importance-badge {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 20px;
    font-size: 0.85em;
    font-weight: 600;
}

.importance-badge.high {
    background: #e74c3c;
    color: white;
}

.event-title {
    font-size: 1.2em;
    color: #2c3e50;
    margin-bottom: 10px;
}

.event-description {
    color: #555;
    line-height: 1.6;
    margin-bottom: 12px;
}

.event-participants {
    margin-bottom: 10px;
    font-size: 0.95em;
}

.participant-tag {
    display: inline-block;
    background: #ecf0f1;
    padding: 4px 10px;
    border-radius: 4px;
    margin-right: 8px;
    margin-bottom: 4px;
}

.event-location {
    margin-bottom: 10px;
    font-size: 0.95em;
    color: #555;
}

.event-evidence {
    background: #ecf0f1;
    padding: 12px;
    border-radius: 4px;
    margin-bottom: 10px;
    font-size: 0.9em;
}

.event-evidence ul {
    margin-left: 20px;
    margin-top: 8px;
}

.event-metadata {
    display: flex;
    gap: 20px;
    font-size: 0.85em;
    color: #7f8c8d;
    border-top: 1px solid #bdc3c7;
    padding-top: 10px;
}

.event-actions {
    position: absolute;
    right: 10px;
    top: 10px;
    display: flex;
    gap: 5px;
}

.event-actions button {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 1.2em;
    opacity: 0.6;
    transition: opacity 0.2s;
}

.event-actions button:hover {
    opacity: 1;
}

.timeline-sidebar {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.sidebar-section {
    background: white;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.sidebar-section h3 {
    color: #1a5490;
    margin-bottom: 15px;
    font-size: 1.1em;
}

.stats {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.stat {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    border-bottom: 1px solid #ecf0f1;
}

.stat-label {
    color: #7f8c8d;
}

.stat-value {
    font-weight: bold;
    color: #1a5490;
}

.participants {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.participant {
    background: #ecf0f1;
    padding: 8px 12px;
    border-radius: 4px;
    font-size: 0.9em;
}

.gaps {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.gap {
    background: #fef5e7;
    border-left: 3px solid #f39c12;
    padding: 10px;
    border-radius: 4px;
    font-size: 0.85em;
}

@media (max-width: 1024px) {
    .timeline-content {
        grid-template-columns: 1fr;
    }

    .timeline-main {
        padding-left: 40px;
    }

    .timeline-main::before {
        left: 15px;
    }

    .event-marker {
        left: -40px;
        width: 25px;
        height: 25px;
        font-size: 0.8em;
    }
}

@media (max-width: 768px) {
    .timeline-filters {
        flex-direction: column;
    }

    .search-bar, .filter-select {
        flex: 1;
    }

    .event-actions {
        position: static;
        margin-top: 10px;
        justify-content: flex-start;
    }
}
        `;
    }

    /**
     * Build timeline JavaScript
     */
    buildTimelineJavaScript() {
        return `
// LEGAL TIMELINE INTERACTIVE FEATURES

document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('searchInput');
    const typeFilter = document.getElementById('typeFilter');
    const importanceFilter = document.getElementById('importanceFilter');
    const timelineEvents = document.querySelectorAll('.timeline-event');

    // Search functionality
    searchInput.addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        filterTimeline();
    });

    // Type filter
    typeFilter.addEventListener('change', filterTimeline);

    // Importance filter
    importanceFilter.addEventListener('change', filterTimeline);

    function filterTimeline() {
        const searchTerm = searchInput.value.toLowerCase();
        const selectedType = typeFilter.value;
        const selectedImportance = importanceFilter.value;

        timelineEvents.forEach(event => {
            let show = true;

            // Search filter
            if (searchTerm) {
                const eventText = event.textContent.toLowerCase();
                show = eventText.includes(searchTerm);
            }

            // Type filter
            if (show && selectedType) {
                const eventType = event.getAttribute('data-event-type');
                show = eventType === selectedType;
            }

            // Importance filter
            if (show && selectedImportance) {
                const hasImportance = 
                    (selectedImportance === 'high' && event.classList.contains('timeline-event-high')) ||
                    (selectedImportance === 'medium' && event.classList.contains('timeline-event-medium')) ||
                    (selectedImportance === 'low' && event.classList.contains('timeline-event-low'));
                show = hasImportance;
            }

            event.style.display = show ? 'block' : 'none';
        });
    }

    // Event expansion
    document.querySelectorAll('.btn-expand').forEach(btn => {
        btn.addEventListener('click', function() {
            const eventContent = this.closest('.timeline-event').querySelector('.event-content');
            eventContent.classList.toggle('expanded');
            this.textContent = eventContent.classList.contains('expanded') ? '📌' : '📍';
        });
    });

    // Event notes
    document.querySelectorAll('.btn-note').forEach(btn => {
        btn.addEventListener('click', function() {
            const eventId = this.closest('.timeline-event').getAttribute('data-event-id');
            const note = prompt('Add a note to this event:');
            if (note) {
                console.log('Note added to event ' + eventId + ': ' + note);
            }
        });
    });

    // Smooth scroll to event
    document.querySelectorAll('.timeline-event').forEach(event => {
        event.addEventListener('click', function() {
            this.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    });
});
        `;
    }
}

module.exports = LegalTimelineBuilder;
