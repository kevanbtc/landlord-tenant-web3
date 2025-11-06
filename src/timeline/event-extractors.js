/**
 * SPECIALIZED EVENT EXTRACTORS
 * Extract timeline events from various document types
 */

class BaseEventExtractor {
    constructor() {
        this.confidenceThreshold = 0.7;
    }

    async extract(document) {
        console.log(`Extracting events from ${document.name}...`);
        return [];
    }

    /**
     * Parse dates using NLP
     */
    findDates(text) {
        const dates = [];
        
        // Common date patterns
        const patterns = [
            /(\d{1,2}\/\d{1,2}\/\d{4})/g,
            /(\d{4}-\d{1,2}-\d{1,2})/g,
            /(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})/gi,
            /(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/gi,
            /today|tomorrow|yesterday/gi,
            /last\s+(week|month|year)/gi,
            /\b(morning|afternoon|evening|night)\b/gi
        ];

        for (const pattern of patterns) {
            let match;
            while ((match = pattern.exec(text)) !== null) {
                dates.push({
                    raw: match[0],
                    index: match.index
                });
            }
        }

        return dates;
    }

    /**
     * Find names and entities
     */
    findEntities(text) {
        const entities = {
            people: [],
            organizations: [],
            locations: [],
            dates: []
        };

        // Simple capitalization-based detection
        const words = text.match(/\b[A-Z][a-z]+\b/g) || [];
        
        // Look for titles
        const titles = ['Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Prof.', 'Attorney', 'Judge'];
        const titlePattern = new RegExp(`(${titles.join('|')})\\s+([A-Z][a-z]+\\s+[A-Z][a-z]+)`, 'g');
        
        let match;
        while ((match = titlePattern.exec(text)) !== null) {
            entities.people.push(match[2]);
        }

        // Look for companies/orgs
        const orgPattern = /\b([A-Z][a-z]+\s+(?:Corp|Inc|LLC|Ltd|Company|Inc\.|Co\.))\b/g;
        while ((match = orgPattern.exec(text)) !== null) {
            entities.organizations.push(match[1]);
        }

        return entities;
    }

    /**
     * Classify importance
     */
    classifyImportance(text, eventType) {
        let score = 0.5;
        
        const highImportanceKeywords = [
            'lawsuit', 'filed', 'complaint', 'judgment', 'verdict',
            'settlement', 'injury', 'death', 'critical', 'severe',
            'emergency', 'denied', 'refused', 'breach', 'violated'
        ];

        const lowImportanceKeywords = [
            'routine', 'normal', 'standard', 'regular', 'usual',
            'minor', 'small', 'brief', 'short'
        ];

        const lowerText = text.toLowerCase();

        highImportanceKeywords.forEach(keyword => {
            if (lowerText.includes(keyword)) score += 0.15;
        });

        lowImportanceKeywords.forEach(keyword => {
            if (lowerText.includes(keyword)) score -= 0.1;
        });

        score = Math.max(0, Math.min(1, score));

        return score > 0.7 ? 'high' : score < 0.4 ? 'low' : 'medium';
    }
}

/**
 * EMAIL EVENT EXTRACTOR
 */
class EmailEventExtractor extends BaseEventExtractor {
    async extract(document) {
        const events = [];
        const email = this.parseEmail(document.content);

        // Extract date
        const date = this.parseDate(email.date);

        // Main email event
        const mainEvent = {
            date: date,
            time: this.extractTime(email.date),
            title: `Email: ${email.subject}`,
            description: email.body.substring(0, 300),
            participants: [email.from, ...email.to, ...email.cc],
            source: 'email',
            sourceDocument: document.name,
            type: this.classifyEmailType(email),
            importance: this.classifyImportance(email.body, 'communication'),
            confidence: 0.85,
            evidence: [`Email ID: ${email.messageId}`, `From: ${email.from}`, `Date: ${email.date}`]
        };

        events.push(mainEvent);

        // Extract key facts from body
        const bodyFacts = this.extractEmailFacts(email.body);
        
        for (const fact of bodyFacts) {
            events.push({
                date: date,
                title: fact.title,
                description: fact.description,
                participants: [email.from, ...email.to],
                source: 'email_extracted',
                sourceDocument: document.name,
                type: fact.type,
                importance: 'medium',
                confidence: 0.75,
                evidence: [`Referenced in email: ${email.subject}`]
            });
        }

        return events;
    }

    parseEmail(content) {
        const lines = content.split('\n');
        const email = {
            from: '',
            to: [],
            cc: [],
            subject: '',
            date: '',
            body: '',
            messageId: ''
        };

        let bodyStart = 0;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];

            if (line.startsWith('From:')) {
                email.from = line.replace('From:', '').trim();
            } else if (line.startsWith('To:')) {
                email.to.push(line.replace('To:', '').trim());
            } else if (line.startsWith('Cc:')) {
                email.cc.push(line.replace('Cc:', '').trim());
            } else if (line.startsWith('Subject:')) {
                email.subject = line.replace('Subject:', '').trim();
            } else if (line.startsWith('Date:')) {
                email.date = line.replace('Date:', '').trim();
            } else if (line.startsWith('Message-ID:')) {
                email.messageId = line.replace('Message-ID:', '').trim();
            } else if (line.trim() === '' && bodyStart === 0) {
                bodyStart = i + 1;
            }
        }

        email.body = lines.slice(bodyStart).join('\n');
        return email;
    }

    classifyEmailType(email) {
        const keywords = {
            'complaint': ['complaint', 'issue', 'problem', 'not working', 'broken', 'failed'],
            'response': ['re:', 'regarding', 'in response', 'following up'],
            'acknowledgment': ['received', 'confirmed', 'acknowledged', 'noted'],
            'demand': ['demand', 'require', 'must', 'demand letter'],
            'legal_notice': ['attorney', 'notice', 'cease', 'desist', 'legal']
        };

        const text = `${email.subject} ${email.body}`.toLowerCase();

        for (const [type, kws] of Object.entries(keywords)) {
            if (kws.some(kw => text.includes(kw))) {
                return type;
            }
        }

        return 'communication';
    }

    extractTime(dateString) {
        const timePattern = /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?/i;
        const match = dateString.match(timePattern);
        return match ? match[0] : null;
    }

    extractEmailFacts(body) {
        const facts = [];
        const lines = body.split('\n');

        for (const line of lines) {
            // Look for complaint/issue statements
            if (line.includes('problem') || line.includes('issue') || line.includes('complaint')) {
                facts.push({
                    title: 'Issue Reported',
                    description: line,
                    type: 'communication'
                });
            }

            // Look for dates mentioned
            const dates = this.findDates(line);
            for (const date of dates) {
                facts.push({
                    title: `Referenced Date: ${date.raw}`,
                    description: line,
                    type: 'communication'
                });
            }

            // Look for action items
            if (line.includes('please') || line.includes('will') || line.includes('shall')) {
                facts.push({
                    title: 'Action Required',
                    description: line,
                    type: 'communication'
                });
            }
        }

        return facts.slice(0, 5); // Limit to 5 facts
    }

    parseDate(dateString) {
        // Simple date parser
        const date = new Date(dateString);
        return isValid(date) ? date : new Date();
    }
}

/**
 * DEPOSITION TRANSCRIPT EXTRACTOR
 */
class DepositionEventExtractor extends BaseEventExtractor {
    async extract(document) {
        const events = [];
        const deposition = this.parseDeposition(document.content);

        // Main deposition event
        const depEvent = {
            date: this.parseDate(deposition.date),
            time: deposition.time,
            title: `Deposition of ${deposition.witness}`,
            description: `Deposition testimony by ${deposition.witness}. Taken by: ${deposition.takenBy}`,
            participants: [deposition.witness, deposition.takenBy, ...deposition.attorneys],
            source: 'deposition',
            sourceDocument: document.name,
            type: 'deposition',
            importance: 'high',
            confidence: 0.95,
            evidence: [`Deposition Date: ${deposition.date}`, `Witness: ${deposition.witness}`]
        };

        events.push(depEvent);

        // Extract key testimony
        const testimony = this.extractKeyTestimony(deposition.qa);

        for (const t of testimony) {
            events.push({
                date: this.parseDate(deposition.date),
                title: `Testimony: ${t.subject}`,
                description: t.answer,
                participants: [deposition.witness],
                source: 'deposition_testimony',
                sourceDocument: document.name,
                type: 'witness_statement',
                importance: this.classifyImportance(t.answer, 'witness_statement'),
                confidence: 0.90,
                evidence: [`Q: ${t.question.substring(0, 100)}...`]
            });
        }

        return events;
    }

    parseDeposition(content) {
        const deposition = {
            date: '',
            time: '',
            location: '',
            witness: '',
            takenBy: '',
            attorneys: [],
            qa: []
        };

        const lines = content.split('\n');
        let currentQ = '';
        let currentA = '';
        let inQuestion = false;

        for (const line of lines) {
            // Header parsing
            if (line.includes('Date:')) {
                deposition.date = line.replace('Date:', '').trim();
            } else if (line.includes('Time:')) {
                deposition.time = line.replace('Time:', '').trim();
            } else if (line.includes('Witness:')) {
                deposition.witness = line.replace('Witness:', '').trim();
            } else if (line.includes('Taken By:')) {
                deposition.takenBy = line.replace('Taken By:', '').trim();
            }

            // Q&A parsing
            if (line.match(/^\s*Q\./)) {
                if (currentQ && currentA) {
                    deposition.qa.push({ question: currentQ, answer: currentA });
                }
                currentQ = line.replace(/^\s*Q\./, '').trim();
                currentA = '';
                inQuestion = true;
            } else if (line.match(/^\s*A\./)) {
                currentA = line.replace(/^\s*A\./, '').trim();
                inQuestion = false;
            } else if (!inQuestion && currentA) {
                currentA += ' ' + line;
            } else if (inQuestion && currentQ) {
                currentQ += ' ' + line;
            }
        }

        if (currentQ && currentA) {
            deposition.qa.push({ question: currentQ, answer: currentA });
        }

        return deposition;
    }

    extractKeyTestimony(qa) {
        const keyTerms = [
            'saw', 'observed', 'noticed', 'found', 'discovered',
            'when', 'date', 'time', 'happened', 'occurred',
            'damaged', 'broken', 'injury', 'health', 'sick'
        ];

        const important = [];

        for (const item of qa) {
            const answerLower = item.answer.toLowerCase();
            
            if (keyTerms.some(term => answerLower.includes(term))) {
                important.push({
                    question: item.question,
                    answer: item.answer,
                    subject: this.extractSubject(item.question)
                });
            }
        }

        return important.slice(0, 10); // Top 10 important testimonies
    }

    extractSubject(question) {
        // Extract the main subject from a question
        const words = question.split(/\s+/).slice(0, 5).join(' ');
        return words.length > 0 ? words : 'testimony';
    }

    parseDate(dateString) {
        const date = new Date(dateString);
        return isValid(date) ? date : new Date();
    }
}

/**
 * DOCUMENT EVENT EXTRACTOR (Generic)
 */
class DocumentEventExtractor extends BaseEventExtractor {
    async extract(document) {
        const events = [];
        const docType = this.classifyDocumentType(document.content);

        // Main document event
        const mainEvent = {
            date: this.findDocumentDate(document.content),
            title: document.name,
            description: document.content.substring(0, 300),
            participants: this.findDocumentParties(document.content),
            source: 'document',
            sourceDocument: document.name,
            type: docType,
            importance: this.classifyImportance(document.content, docType),
            confidence: 0.80,
            evidence: [`Document: ${document.name}`]
        };

        events.push(mainEvent);

        // Extract secondary facts
        const facts = this.extractDocumentFacts(document.content);
        for (const fact of facts) {
            events.push(fact);
        }

        return events;
    }

    classifyDocumentType(content) {
        const keywords = {
            'complaint': ['complaint', 'plaintiff', 'defendant', 'alleges', 'wherefore'],
            'motion': ['motion', 'movant', 'pursuant'],
            'demand_letter': ['demand', 'letter', 'claim', 'liability'],
            'notice': ['notice', 'hereby', 'notified'],
            'agreement': ['agreement', 'contract', 'party', 'parties', 'executed'],
            'inspection_report': ['inspection', 'findings', 'observations', 'defects'],
            'expert_report': ['expert', 'analysis', 'conclusions', 'opine']
        };

        const contentLower = content.toLowerCase();
        
        for (const [type, kws] of Object.entries(keywords)) {
            const matches = kws.filter(kw => contentLower.includes(kw)).length;
            if (matches >= 2) return type;
        }

        return 'document';
    }

    findDocumentDate(content) {
        const dates = this.findDates(content);
        if (dates.length > 0) {
            return new Date(dates[0].raw);
        }
        return new Date();
    }

    findDocumentParties(content) {
        const parties = [];
        
        const patterns = [
            /between\s+(.+?)\s+and\s+(.+?)(?:\.|,)/i,
            /plaintiff:?\s*(.+?)(?:\n|,)/i,
            /defendant:?\s*(.+?)(?:\n|,)/i
        ];

        for (const pattern of patterns) {
            const match = content.match(pattern);
            if (match) {
                parties.push(...match.slice(1).map(p => p.trim()));
            }
        }

        return [...new Set(parties)];
    }

    extractDocumentFacts(content) {
        const facts = [];
        const sentences = content.match(/[^.!?]+[.!?]+/g) || [];

        for (const sentence of sentences.slice(0, 10)) {
            const cleanSentence = sentence.trim();
            
            if (cleanSentence.length > 30) {
                facts.push({
                    date: new Date(),
                    title: 'Documented Fact',
                    description: cleanSentence,
                    type: 'document',
                    source: 'document',
                    importance: 'medium',
                    confidence: 0.75
                });
            }
        }

        return facts;
    }
}

/**
 * INSPECTION REPORT EXTRACTOR
 */
class InspectionReportExtractor extends BaseEventExtractor {
    async extract(document) {
        const events = [];
        const report = this.parseInspectionReport(document.content);

        // Main inspection event
        const inspectionEvent = {
            date: this.parseDate(report.date),
            title: `Property Inspection: ${report.property}`,
            description: `Inspection by ${report.inspector}. Findings: ${report.summary}`,
            location: report.property,
            participants: [report.inspector],
            source: 'inspection_report',
            sourceDocument: document.name,
            type: 'inspection',
            importance: 'high',
            confidence: 0.90,
            evidence: report.findings.map(f => `${f.category}: ${f.description}`)
        };

        events.push(inspectionEvent);

        // Extract individual findings as events
        for (const finding of report.findings) {
            events.push({
                date: this.parseDate(report.date),
                title: `Finding: ${finding.category}`,
                description: finding.description,
                location: report.property,
                source: 'inspection_finding',
                sourceDocument: document.name,
                type: 'inspection',
                importance: finding.severity === 'critical' ? 'high' : 'medium',
                confidence: 0.85,
                evidence: [`Severity: ${finding.severity}`]
            });
        }

        return events;
    }

    parseInspectionReport(content) {
        const report = {
            date: '',
            inspector: '',
            property: '',
            summary: '',
            findings: []
        };

        const lines = content.split('\n');

        for (const line of lines) {
            if (line.includes('Date:')) {
                report.date = line.replace('Date:', '').trim();
            } else if (line.includes('Inspector:')) {
                report.inspector = line.replace('Inspector:', '').trim();
            } else if (line.includes('Property:')) {
                report.property = line.replace('Property:', '').trim();
            }
        }

        // Extract findings
        const findingPattern = /(?:Finding|Issue|Defect|Observation):\s*(.+?)(?:\n|$)/gi;
        let match;

        while ((match = findingPattern.exec(content)) !== null) {
            report.findings.push({
                description: match[1],
                category: this.categorizeFinding(match[1]),
                severity: this.determineSeverity(match[1])
            });
        }

        report.summary = report.findings.map(f => f.category).join(', ');

        return report;
    }

    categorizeFinding(finding) {
        const categories = {
            'mold': ['mold', 'fungal', 'spore'],
            'water_damage': ['water', 'leak', 'moisture', 'flood'],
            'structural': ['crack', 'foundation', 'beam', 'wall'],
            'electrical': ['electrical', 'outlet', 'wire', 'panel'],
            'plumbing': ['plumbing', 'pipe', 'water', 'drain']
        };

        const lower = finding.toLowerCase();
        for (const [cat, kws] of Object.entries(categories)) {
            if (kws.some(kw => lower.includes(kw))) {
                return cat;
            }
        }

        return 'general';
    }

    determineSeverity(finding) {
        const critical = ['critical', 'severe', 'dangerous', 'hazardous', 'immediate'];
        const major = ['major', 'significant', 'important'];
        
        const lower = finding.toLowerCase();

        if (critical.some(word => lower.includes(word))) return 'critical';
        if (major.some(word => lower.includes(word))) return 'major';

        return 'minor';
    }

    parseDate(dateString) {
        const date = new Date(dateString);
        return isValid(date) ? date : new Date();
    }
}

// Helper function
function isValid(date) {
    return date instanceof Date && !isNaN(date);
}

module.exports = {
    BaseEventExtractor,
    EmailEventExtractor,
    DepositionEventExtractor,
    DocumentEventExtractor,
    InspectionReportExtractor
};
