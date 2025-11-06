# 📡 LEGAL TIMELINE BUILDER - API DOCUMENTATION
## FastAPI REST Endpoints and Integration Guide

---

## BASE URL
```
http://localhost:8000/timeline
```

---

## ENDPOINTS

### 1. EXTRACT EVENTS FROM DOCUMENTS
**Extract timeline events from uploaded documents**

```http
POST /timeline/extract
Content-Type: multipart/form-data

Parameters:
  case_id: string (required)
    The case ID for storing events
  files: File[] (required)
    Array of documents to process
    Supported: .txt, .pdf, .doc, .docx, .eml

Response (200 OK):
{
  "case_id": "case_001",
  "documents_processed": 10,
  "events_extracted": 34,
  "events": [
    {
      "id": "event_001",
      "date": "2025-10-15",
      "time": "14:30",
      "title": "Tenant reports mold via email",
      "type": "complaint",
      "source": "email",
      "importance": "high",
      "confidence": 0.90,
      "participants": ["John Patterstone", "John Smith"],
      "description": "Email to landlord requesting mold removal...",
      "evidence": ["Email from tenant@email.com dated Oct 15"],
      "location": "123 Main St, Apt B"
    },
    ...
  ],
  "processing_time_ms": 1250,
  "timestamp": "2025-11-06T15:30:00Z"
}

Error (400 Bad Request):
{
  "error": "No files provided or invalid case_id",
  "details": "..."
}

Error (413 Payload Too Large):
{
  "error": "File size exceeds limit (max 50MB per file)"
}
```

### 2. GET SORTED TIMELINE
**Retrieve case timeline sorted chronologically**

```http
GET /timeline/case/{case_id}

Path Parameters:
  case_id: string
    The case ID

Query Parameters:
  format: string (optional, default: "json")
    Response format: "json", "html", "pdf", "csv"
  min_importance: string (optional)
    Filter: "high", "medium", "low"
  start_date: string (optional)
    ISO format: 2025-10-01
  end_date: string (optional)
    ISO format: 2025-11-01

Response (200 OK):
{
  "case_id": "case_001",
  "total_events": 14,
  "time_span_days": 52,
  "events": [
    {
      "sequence_number": 1,
      "date": "2025-09-15",
      "title": "Lease signed",
      "type": "agreement",
      "importance": "medium",
      "confidence": 0.95,
      ...
    },
    {
      "sequence_number": 2,
      "date": "2025-10-01",
      "title": "Mold first observed",
      "type": "inspection",
      "importance": "high",
      "confidence": 0.88,
      ...
    },
    ...
  ],
  "statistics": {
    "high_importance": 4,
    "medium_importance": 6,
    "low_importance": 4,
    "unique_participants": 5,
    "average_confidence": 0.87
  }
}

Error (404 Not Found):
{
  "error": "Case not found",
  "case_id": "case_001"
}
```

### 3. VISUALIZE TIMELINE (Interactive HTML)
**Generate interactive timeline visualization**

```http
GET /timeline/case/{case_id}/visualize

Path Parameters:
  case_id: string
    The case ID

Query Parameters:
  theme: string (optional, default: "light")
    "light" or "dark"
  include_sidebar: boolean (optional, default: true)
    Include statistics sidebar

Response (200 OK):
{
  "case_id": "case_001",
  "format": "html",
  "html": "<!DOCTYPE html><html>...[full HTML document]...</html>",
  "css": "[CSS styling]",
  "javascript": "[JavaScript interactivity]",
  "file_size_bytes": 150000,
  "rendering_time_ms": 250
}

Response as file:
Accept: text/html
Response: Content-Type: text/html
Body: [Standalone HTML file ready to open in browser]
```

### 4. GET TIMELINE NARRATIVE
**Generate text narrative from timeline**

```http
GET /timeline/case/{case_id}/narrative

Path Parameters:
  case_id: string

Query Parameters:
  include_analysis: boolean (optional, default: true)
    Include AI analysis and conclusions
  format: string (optional, default: "text")
    "text", "markdown", "json"

Response (200 OK):
{
  "case_id": "case_001",
  "title": "Case Chronology - Patterstone v. Landlord",
  "summary": "CASE CHRONOLOGY SUMMARY\n================================\n...",
  "sections": [
    {
      "phase": "Pre-Dispute",
      "narrative": "Sep 15: Lease signed\n  New lease begins at 123 Main St, Apt B\n...",
      "event_count": 1,
      "duration_days": 0,
      "key_events": ["Lease signed"]
    },
    {
      "phase": "Problem Discovery",
      "narrative": "Oct 1: Initial mold observation\n  Tenant notices black spots...\nOct 15: Tenant reports...",
      "event_count": 2,
      "duration_days": 14,
      "key_events": ["Mold observed", "Reported to landlord"]
    },
    ...
  ],
  "timeline_analysis": {
    "total_duration_days": 52,
    "critical_gap": "21 days from Oct 15 to Nov 5 without professional action",
    "causality_chain": "Mold exposure → Family illness → Emergency hospitalization",
    "case_strength": "9/10 - Strong timeline evidence"
  },
  "recommendations": [
    "Highlight 21-day delay in settlement negotiations",
    "Use hospitalization as emotional anchor",
    "Expert inspection validates health concerns"
  ]
}
```

### 5. DETECT TIMELINE ANOMALIES
**Find gaps, inconsistencies, and suspicious patterns**

```http
GET /timeline/case/{case_id}/anomalies

Path Parameters:
  case_id: string

Query Parameters:
  min_gap_days: integer (optional, default: 30)
    Minimum gap in days to report
  include_analysis: boolean (optional, default: true)

Response (200 OK):
{
  "case_id": "case_001",
  "anomalies_detected": true,
  "gaps": [
    {
      "gap_days": 21,
      "between_events": [
        {
          "id": "event_001",
          "date": "2025-10-15",
          "title": "Tenant reports mold"
        },
        {
          "id": "event_008",
          "date": "2025-11-05",
          "title": "Professional inspection"
        }
      ],
      "significance": "CRITICAL - 21 days without professional evaluation despite urgent health concerns",
      "impact": "Damages increased 2.7x due to delayed remediation"
    },
    {
      "gap_days": 7,
      "between_events": [...],
      "significance": "MAJOR - Week-long silence after mold worsened",
      "impact": "Suggests landlord negligence/indifference"
    }
  ],
  "inconsistencies": [
    {
      "type": "chronological_error",
      "event1": "Email sent Nov 2",
      "event2": "Medical visit Nov 1",
      "description": "Timeline conflict: Medical visit precedes email",
      "severity": "HIGH",
      "explanation": "Likely data entry error - dates should be verified"
    }
  ],
  "suspicious_patterns": [
    {
      "pattern": "No response after urgent complaint",
      "events_involved": 3,
      "time_range": "Oct 15 - Oct 25",
      "implication": "Possible negligence or avoidance"
    }
  ],
  "recommendations": [
    "Request documents explaining 21-day delay",
    "Use gaps as evidence of negligence in settlement",
    "Investigate date discrepancies",
    "Highlight pattern of non-response"
  ]
}

Response (404 Not Found):
{
  "error": "Case not found",
  "case_id": "case_001"
}
```

### 6. SEARCH EVENTS
**Search timeline events by keyword**

```http
GET /timeline/case/{case_id}/search

Path Parameters:
  case_id: string

Query Parameters:
  query: string (required)
    Search term
  fields: string (optional, default: "all")
    Search in: "all", "title", "description", "participants"
  limit: integer (optional, default: 50)

Response (200 OK):
{
  "case_id": "case_001",
  "query": "mold",
  "results_count": 5,
  "results": [
    {
      "id": "event_002",
      "date": "2025-10-01",
      "title": "Mold first observed",
      "description": "Tenant notices small black spots in bedroom corner",
      "match_fields": ["title", "description"],
      "relevance_score": 0.98
    },
    {
      "id": "event_003",
      "date": "2025-10-15",
      "title": "Tenant reports mold via email",
      "description": "Email to landlord requesting mold removal",
      "match_fields": ["title"],
      "relevance_score": 0.95
    },
    ...
  ],
  "search_time_ms": 45
}
```

### 7. FILTER BY TYPE
**Get events filtered by type**

```http
GET /timeline/case/{case_id}/by-type/{event_type}

Path Parameters:
  case_id: string
  event_type: string
    Values: "complaint", "inspection", "communication", 
            "repair_request", "health_impact", "deposition",
            "settlement", "judgment", etc.

Query Parameters:
  sort: string (optional, default: "date")
    Sort by: "date", "importance", "confidence"

Response (200 OK):
{
  "case_id": "case_001",
  "type": "inspection",
  "count": 2,
  "events": [
    {
      "id": "event_002",
      "date": "2025-10-01",
      "title": "Mold first observed (tenant)",
      "importance": "high",
      ...
    },
    {
      "id": "event_008",
      "date": "2025-11-05",
      "title": "Professional mold inspection by Dr. Chen",
      "importance": "high",
      ...
    }
  ]
}
```

### 8. FILTER BY PARTICIPANT
**Get events involving specific person or organization**

```http
GET /timeline/case/{case_id}/by-participant

Query Parameters:
  participant: string (required)
    Name of person or organization
  role: string (optional)
    "plaintiff", "defendant", "witness", "expert", "attorney"

Response (200 OK):
{
  "case_id": "case_001",
  "participant": "John Smith",
  "total_events": 8,
  "events": [
    {
      "id": "event_003",
      "date": "2025-10-18",
      "title": "Landlord acknowledges complaint",
      "description": "John Smith responds to tenant email",
      "role": "defendant",
      ...
    },
    ...
  ]
}
```

### 9. EXPORT TIMELINE
**Export timeline in various formats**

```http
GET /timeline/case/{case_id}/export

Query Parameters:
  format: string (required)
    "json", "csv", "pdf", "html"
  include_relationships: boolean (optional, default: true)
  include_analysis: boolean (optional, default: true)

Response (200 OK - JSON):
{
  "format": "json",
  "data": {
    "case_id": "case_001",
    "events": [...],
    "relationships": [...],
    "analysis": {...}
  }
}

Response (200 OK - CSV):
Content-Type: text/csv
Content-Disposition: attachment; filename="timeline_case_001.csv"

date,sequence,title,type,importance,confidence,participants
2025-09-15,1,"Lease signed","agreement","medium",0.95,"Tenant, Landlord"
2025-10-01,2,"Mold first observed","inspection","high",0.88,"Tenant"
...

Response (200 OK - PDF):
Content-Type: application/pdf
Content-Disposition: attachment; filename="timeline_case_001.pdf"
[PDF document with formatted timeline narrative]
```

### 10. ADD MANUAL EVENT
**Manually add event to timeline**

```http
POST /timeline/case/{case_id}/events

Path Parameters:
  case_id: string

Request Body:
{
  "date": "2025-11-01",
  "time": "14:30",
  "title": "Demand letter sent",
  "description": "Attorney sends formal demand for $27,340",
  "type": "legal_action",
  "participants": ["Tenant", "Landlord", "Attorney"],
  "location": "Attorney office",
  "importance": "high",
  "evidence": ["Copy of demand letter"],
  "source": "manual_entry"
}

Response (201 Created):
{
  "success": true,
  "event": {
    "id": "event_015",
    "case_id": "case_001",
    "date": "2025-11-01",
    "title": "Demand letter sent",
    "created_at": "2025-11-06T15:30:00Z"
  }
}

Error (400 Bad Request):
{
  "error": "Invalid event data",
  "details": "Date field is required"
}
```

### 11. GET EVENT DETAILS
**Get full details of single event**

```http
GET /timeline/case/{case_id}/events/{event_id}

Path Parameters:
  case_id: string
  event_id: string

Response (200 OK):
{
  "event": {
    "id": "event_008",
    "case_id": "case_001",
    "date": "2025-11-05",
    "time": "10:00",
    "title": "Professional mold inspection",
    "description": "Dr. Sarah Chen conducts expert inspection",
    "type": "inspection",
    "source": "inspection_report",
    "source_document": "inspection_report_2025.txt",
    "location": "123 Main St, Apt B",
    "participants": ["Dr. Sarah Chen", "Tenant"],
    "importance": "high",
    "confidence": 0.95,
    "evidence": [
      "Mold species: Stachybotrys (black mold)",
      "Toxin level: HIGH",
      "Spore count: 2,000,000+ CFU/m³",
      "Health hazard classification: CRITICAL",
      "Remediation cost estimate: $3,700-$5,100"
    ],
    "relationships": [
      {
        "related_event_id": "event_003",
        "relationship": "response_to",
        "description": "Response to tenant's Oct 15 complaint"
      },
      {
        "related_event_id": "event_009",
        "relationship": "preceded",
        "description": "Led to deposition of property manager"
      }
    ],
    "created_at": "2025-11-06T10:00:00Z",
    "last_modified": "2025-11-06T10:00:00Z"
  }
}

Error (404 Not Found):
{
  "error": "Event not found",
  "event_id": "event_999"
}
```

### 12. UPDATE EVENT
**Update existing event**

```http
PUT /timeline/case/{case_id}/events/{event_id}

Path Parameters:
  case_id: string
  event_id: string

Request Body:
{
  "importance": "medium",  // Change from high to medium
  "notes": ["Updated after reviewing source document"],
  "confidence": 0.92  // Adjust confidence
}

Response (200 OK):
{
  "success": true,
  "event": {
    "id": "event_008",
    "updated_fields": ["importance", "confidence"],
    "updated_at": "2025-11-06T16:00:00Z"
  }
}
```

### 13. DELETE EVENT
**Remove event from timeline**

```http
DELETE /timeline/case/{case_id}/events/{event_id}

Path Parameters:
  case_id: string
  event_id: string

Response (200 OK):
{
  "success": true,
  "message": "Event deleted successfully",
  "event_id": "event_008"
}
```

### 14. GET STATISTICS
**Get timeline statistics**

```http
GET /timeline/case/{case_id}/statistics

Path Parameters:
  case_id: string

Response (200 OK):
{
  "case_id": "case_001",
  "statistics": {
    "total_events": 14,
    "date_range": {
      "start": "2025-09-15",
      "end": "2025-11-06",
      "duration_days": 52
    },
    "event_types": {
      "inspection": 2,
      "communication": 6,
      "health_impact": 1,
      "legal_action": 2,
      "agreement": 1,
      "witness_statement": 1,
      "other": 1
    },
    "importance_distribution": {
      "high": 4,
      "medium": 6,
      "low": 4
    },
    "confidence_analysis": {
      "average": 0.87,
      "min": 0.75,
      "max": 0.98,
      "high_confidence_events": 11
    },
    "participants": {
      "total_unique": 5,
      "top_participants": [
        {"name": "Tenant", "event_count": 8},
        {"name": "Landlord", "event_count": 6},
        {"name": "Dr. Sarah Chen", "event_count": 2}
      ]
    },
    "gaps": {
      "total": 2,
      "average_days": 15,
      "longest_gap_days": 21
    }
  }
}
```

---

## ERROR RESPONSES

### 400 Bad Request
```json
{
  "error": "Invalid request",
  "details": "Detailed error message",
  "timestamp": "2025-11-06T15:30:00Z"
}
```

### 401 Unauthorized
```json
{
  "error": "Authentication required",
  "details": "Invalid or missing API key"
}
```

### 403 Forbidden
```json
{
  "error": "Access denied",
  "details": "You don't have permission to access this resource"
}
```

### 404 Not Found
```json
{
  "error": "Resource not found",
  "resource": "case",
  "id": "case_999"
}
```

### 413 Payload Too Large
```json
{
  "error": "Payload too large",
  "max_size_mb": 50,
  "received_mb": 75
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error",
  "details": "An unexpected error occurred",
  "error_id": "error_20251106_001"
}
```

---

## RATE LIMITING

- **Tier 1** (Free): 100 requests/hour
- **Tier 2** (Pro): 1,000 requests/hour
- **Tier 3** (Enterprise): Unlimited

Headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 2025-11-06T16:30:00Z
```

---

## AUTHENTICATION

All endpoints require API key in header:
```
Authorization: Bearer YOUR_API_KEY
```

---

## PAGINATION

For list endpoints:
```
GET /timeline/case/{case_id}/events?page=2&per_page=25

Response includes:
{
  "data": [...],
  "pagination": {
    "page": 2,
    "per_page": 25,
    "total": 100,
    "total_pages": 4
  }
}
```

---

## WEBHOOKS

Subscribe to timeline events:
```http
POST /timeline/webhooks/subscribe

Request Body:
{
  "url": "https://your-app.com/timeline-webhook",
  "events": ["event.created", "event.updated", "anomaly.detected"],
  "case_id": "case_001"
}

Webhook Payload:
{
  "event": "event.created",
  "timestamp": "2025-11-06T15:30:00Z",
  "case_id": "case_001",
  "data": {
    "event_id": "event_015",
    "title": "New event created"
  }
}
```

---

## SDKs & CLIENT LIBRARIES

### Python
```python
from timeline_sdk import TimelineClient

client = TimelineClient(api_key="your_api_key")
events = client.extract_events(case_id="case_001", files=files)
timeline = client.get_timeline(case_id="case_001")
```

### JavaScript/Node.js
```javascript
const TimelineClient = require('timeline-sdk');

const client = new TimelineClient({apiKey: 'your_api_key'});
const events = await client.extractEvents('case_001', files);
const timeline = await client.getTimeline('case_001');
```

### cURL
```bash
curl -X POST http://localhost:8000/timeline/extract \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -F "case_id=case_001" \
  -F "files=@document1.txt" \
  -F "files=@document2.eml"
```

---

**API Status:** ✅ PRODUCTION READY  
**Version:** 1.0  
**Last Updated:** November 6, 2025
