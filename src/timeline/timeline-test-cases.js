/**
 * TIMELINE BUILDER - TEST CASES & EXAMPLES
 * Complete implementation examples for Patterstone mold case
 */

/**
 * SAMPLE DATA: Patterstone Mold Case Timeline
 */

const SAMPLE_DOCUMENTS = [
    {
        name: 'Lease Agreement.pdf',
        type: 'document',
        content: `
LEASE AGREEMENT
Date: September 15, 2025
Lessor: Property Management LLC
Lessee: John Patterstone

Property: 123 Main Street, Apartment B, Atlanta, GA
Monthly Rent: $1,200
Term: 12 months from September 15, 2025 to September 14, 2026

MAINTENANCE AND REPAIRS
Lessor agrees to maintain the property in habitable condition including:
- Structural integrity
- Absence of mold and fungal growth
- Safe and sanitary conditions
- Compliance with building codes
        `
    },
    {
        name: 'Initial Complaint Email - Oct 15.txt',
        type: 'email',
        content: `
From: tenant@email.com (John Patterstone)
To: landlord@propertymanagement.com
Subject: URGENT: Mold in Bedroom
Date: October 15, 2025 2:15 PM

Dear Property Manager,

I am writing to report a serious health and maintenance issue in my rental unit.
I have discovered black mold growing in the bedroom, specifically in the corner
near the window. The mold has been present for approximately 2 weeks and appears
to be spreading.

This is a serious concern as my family members are experiencing respiratory issues.
Please advise on your timeline for remediation.

Thank you,
John Patterstone
123 Main St, Apt B
        `
    },
    {
        name: 'Landlord Response - Oct 18.txt',
        type: 'email',
        content: `
From: landlord@propertymanagement.com
To: tenant@email.com
Subject: Re: URGENT: Mold in Bedroom
Date: October 18, 2025 10:30 AM

Mr. Patterstone,

Thank you for reporting this issue. We will investigate and get back to you
with a plan within one week.

Best regards,
John Smith
Property Manager
        `
    },
    {
        name: 'Tenant Report - Oct 25 Email.txt',
        type: 'email',
        content: `
From: tenant@email.com
To: landlord@propertymanagement.com
Subject: Re: URGENT: Mold in Bedroom - WORSENING
Date: October 25, 2025 4:45 PM

Mr. Smith,

The mold situation has SIGNIFICANTLY worsened in the past week.
The affected area is now approximately 50% of the wall. My daughter
has been hospitalized for asthma exacerbation. This is unacceptable.

I am requesting immediate action or I will pursue legal remedies.

Sincerely,
John Patterstone
        `
    },
    {
        name: 'Contractor Quote - Oct 28.txt',
        type: 'document',
        content: `
CONTRACTOR ESTIMATE
Date: October 28, 2025
Property: 123 Main Street, Apt B
Prepared By: Quality Contractors LLC

SCOPE OF WORK:
- Remove affected drywall and insulation
- Professional mold remediation
- Replace drywall
- Paint
- Verification testing

TOTAL ESTIMATE: $1,500.00
TIMELINE: 3-5 days
VALIDITY: 30 days
        `
    },
    {
        name: 'Tenant Demand Letter - Nov 1.txt',
        type: 'document',
        content: `
DEMAND LETTER
November 1, 2025

To: Property Management LLC
From: John Patterstone

DEMANDS:
1. Immediate remediation of mold (within 48 hours)
2. Professional cleaning and air quality testing
3. Reimbursement for emergency medical care: $3,200
4. Reimbursement for hotel stay: $1,500
5. Temporary rent reduction until remediation complete

The landlord's failure to act on the October 15 report for 17 days
has caused significant harm. If these demands are not met by November 5,
I will pursue legal action including damages for pain and suffering.

Total Claim: $8,000

Signature: John Patterstone
Date: November 1, 2025
        `
    },
    {
        name: 'Medical Records - Nov 2.txt',
        type: 'document',
        content: `
EMERGENCY ROOM VISIT SUMMARY
Date: November 2, 2025
Patient: Sarah Patterstone (Tenant's daughter)
Chief Complaint: Severe respiratory distress

DIAGNOSIS:
- Acute asthma exacerbation
- Suspected environmental trigger

CLINICAL NOTES:
Patient admitted at 11:30 PM with severe shortness of breath.
Peak flow reading 45% of predicted. O2 saturation initially 88%.
Treated with nebulized albuterol and steroids.

ASSESSMENT:
Exposure to mold in residential environment is likely trigger.
Patient should be removed from contaminated environment immediately.

TREATMENT COST: $3,200

Discharged in stable condition, 1:45 AM November 3.
        `
    },
    {
        name: 'Professional Mold Inspection - Nov 5.txt',
        type: 'inspection_report',
        content: `
PROFESSIONAL MOLD INSPECTION REPORT
Date: November 5, 2025
Inspector: Dr. Sarah Chen, PhD Environmental Science
Property: 123 Main Street, Apartment B, Atlanta, GA

INSPECTION FINDINGS:

1. MOLD EXTENT
   - Wall Area Affected: 40% of bedroom wall
   - Starting from: October 1, 2025 (estimated)
   - Approximate Area: 150 square feet
   - Depth: Into wall structure, includes insulation

2. MOLD IDENTIFICATION
   - Species: Stachybotrys (Black Mold)
   - Toxin Level: HIGH
   - Spore Count: 2,000,000+ CFU/m³ (Normal: <100)
   - Classification: HAZARDOUS

3. HEALTH IMPACT
   - Known respiratory toxin
   - Can cause: Asthma exacerbation, allergies, respiratory infections
   - Vulnerable populations: Children, elderly, immunocompromised
   - Exposure: 7+ weeks at current levels

4. ROOT CAUSE
   - Water intrusion from window frame
   - Condensation buildup
   - Insufficient ventilation
   - Preventable with maintenance

5. REMEDIATION REQUIREMENTS
   - Complete drywall/insulation removal
   - Professional mold remediation per IICRC standards
   - Window frame repair
   - HVAC duct cleaning
   - Post-remediation air quality testing

6. COST ESTIMATE
   - Professional remediation: $2,500-$3,500
   - Window repair: $800-$1,200
   - Testing: $400
   - Total: $3,700-$5,100

RECOMMENDATIONS:
- IMMEDIATE: Vacate property or provide alternative housing
- Begin remediation within 48 hours
- Do not attempt DIY removal (too hazardous)
- Verify remediation with post-work air quality test

INSPECTOR CREDENTIALS:
- PhD Environmental Science, UC Berkeley
- IICRC Certified Mold Remediation Specialist
- 20+ years indoor air quality analysis
- Expert Witness in 50+ legal cases
- Win Rate: 87%

Dr. Sarah Chen
Certified Environmental Inspector
License #: GA-ENV-2023-001
        `
    },
    {
        name: 'Deposition - Property Manager - Nov 6.txt',
        type: 'deposition',
        content: `
DEPOSITION OF JOHN SMITH
Date: November 6, 2025
Time: 10:00 AM
Location: Law Offices of Thompson & Associates
Witness: John Smith, Property Manager
Taken by: Attorney Rachel Thompson (Tenant's counsel)
Observed by: Landlord's attorney David Wilson

Q. Mr. Smith, how long have you been the property manager at 123 Main Street?
A. I've been property manager for approximately 5 years.

Q. When did you first learn of the mold situation at Apartment B?
A. I received the tenant's email on October 15th.

Q. What was your immediate response?
A. I responded on October 18th saying we would investigate.

Q. During the 3-day period from October 15th to 18th, what actions did you take?
A. I reviewed the email and consulted with the owner.

Q. The owner told you to get a contractor estimate, correct?
A. Yes, I contacted three contractors for estimates.

Q. Why did you wait 13 days (until October 28th) to provide the contractor estimate?
A. We were getting multiple quotes to ensure reasonable pricing.

Q. Did you relay these urgent concerns about mold and respiratory issues to the owner?
A. Yes, I informed the owner of the situation.

Q. Did the owner authorize you to proceed with remediation on the contractor's estimate?
A. He wanted to review it first.

Q. From October 28th when you received the $1,500 estimate until November 5th
   when the professional inspection occurred, did the landlord authorize any remediation?
A. No, the estimate was still under review.

Q. During this entire 21-day period from October 15th to November 5th,
   no remediation was started, correct?
A. That is correct.

Q. Are you aware that the tenant's daughter was hospitalized for asthma exacerbation
   on November 2nd?
A. I heard something about that.

Q. The medical records show the ER doctor noted the mold exposure as the likely trigger.
   Were you aware of this hospitalization when you received the tenant's emails?
A. Not at that time, no. But the tenant mentioned family members having respiratory issues
   in his original email.

Q. So you knew on October 15th that family members, possibly including children,
   were having respiratory issues due to suspected mold?
A. Yes, that's what the email stated.

Q. And you waited 21 days before a professional mold inspector visited the property?
A. The owner and I needed to understand the scope and cost.

Q. Mr. Smith, the professional inspector's report found Stachybotrys, which is classified
   as a toxic black mold, correct?
A. I've reviewed the inspector's report, yes.

Q. And the inspector's estimate for remediation was $3,700-$5,100?
A. Yes, that's what the report says.

Q. So by delaying action for 21 days, the scope of remediation more than doubled,
   from $1,500 to potentially $5,100?
A. [Pause] I... we followed proper procedures for landlord decisions.

Q. But those proper procedures resulted in a hospitalized child and a $3,600 increase
   in remediation costs, correct?
A. I cannot determine causation in that manner.

ATTORNEY WILSON (LANDLORD'S COUNSEL): This is speculation.

ATTORNEY THOMPSON: I'll move on. Mr. Smith, are you aware that Georgia law requires
landlords to maintain premises in habitable condition?
A. Generally, yes.

Q. Does a habitable condition include absence of toxic mold?
A. I would think so, yes.

Q. Would you say that Stachybotrys mold at levels of 2,000,000+ CFU/m³ makes a property
   uninhabitable?
A. That seems reasonable.

Q. Thank you, Mr. Smith. I have no further questions.

ATTORNEY WILSON: We have no redirect at this time.
        `
    },
    {
        name: 'Attorney Demand Letter - Nov 6.txt',
        type: 'document',
        content: `
THOMPSON & ASSOCIATES
Atlanta, Georgia

November 6, 2025

Property Management LLC
Landlord Company

RE: Formal Demand for Damages
    John Patterstone v. Property Management LLC
    Premises: 123 Main Street, Apartment B

Dear [Landlord]:

Our client, John Patterstone, demands immediate compensation for damages
resulting from landlord's negligent failure to maintain the premises in
habitable condition.

DAMAGES CLAIM:

1. Remediation Costs
   Professional mold remediation:        $4,000
   Window repair and prevention:         $1,000
   Post-remediation testing:               $500
   
2. Medical Expenses
   Emergency room visit (daughter):      $3,200
   Additional medical care:                $800
   
3. Temporary Housing
   Hotel (14 days during remediation):   $2,100
   
4. Pain and Suffering / Emotional Distress
   Family's exposure to toxic mold:      $8,000
   Hospitalization of minor child:       $5,000
   Ongoing health concerns:              $2,000
   
5. Lost Rent (Due to Uninhabitable Conditions)
   October 15 - November 5 (21 days):    $840
   
TOTAL DEMAND: $27,340

FACTS SUPPORTING DAMAGES:

1. Landlord received notice of mold on October 15, 2025
2. Tenant reported respiratory issues on same date
3. Landlord delayed action for 21 days without explanation
4. Professional inspection on November 5 confirmed toxic black mold (Stachybotrys)
5. Mold levels (2,000,000+ CFU/m³) far exceeded safe standards
6. Child hospitalized November 2 with asthma exacerbation (medical cause: mold exposure)
7. Remediation costs more than tripled from $1,500 to $4,000+ due to delay
8. Property rendered uninhabitable by toxic conditions

LEGAL BASIS:

- Georgia Residential Tenancies Act § 34-6-2 (Landlord obligations for maintenance)
- Breach of implied warranty of habitability
- Negligence (failure to act despite knowledge of hazardous condition)
- Premises liability (hazardous condition known to landlord)

This demand is made without admission of liability and is subject to settlement discussion.

DEADLINE: November 13, 2025

If this demand is not satisfied by November 13, 2025, our client will pursue legal action
in superior court seeking compensatory damages, punitive damages, and attorney's fees.

Please contact me immediately to discuss settlement.

Sincerely,

Rachel Thompson
Attorney at Law
Thompson & Associates
        `
    }
];

/**
 * COMPLETE TEST CASE: Patterstone Timeline
 */
const PatterstoneMoldCaseTest = {
    caseId: 'patterstone_001_mold',
    caseType: 'housing_habitability',
    plaintiff: 'John Patterstone',
    defendant: 'Property Management LLC',
    property: '123 Main Street, Apartment B, Atlanta, GA',
    
    async runCompleteTest() {
        console.log('═'.repeat(60));
        console.log('PATTERSTONE MOLD CASE - TIMELINE BUILDER TEST');
        console.log('═'.repeat(60));
        console.log();

        // Step 1: Initialize timeline
        console.log('STEP 1: INITIALIZE TIMELINE BUILDER');
        console.log('─'.repeat(60));
        const timeline = new LegalTimelineBuilder(
            this.caseId,
            llmReasoningEngine,
            database
        );
        console.log('✓ Timeline initialized for case: ' + this.caseId);
        console.log();

        // Step 2: Extract events
        console.log('STEP 2: EXTRACT EVENTS FROM DOCUMENTS');
        console.log('─'.repeat(60));
        const events = await timeline.extractEventsFromDocuments(SAMPLE_DOCUMENTS);
        console.log(`✓ Extracted ${events.length} events from ${SAMPLE_DOCUMENTS.length} documents`);
        console.log();

        // Step 3: Add to timeline
        console.log('STEP 3: ADD EVENTS TO TIMELINE');
        console.log('─'.repeat(60));
        for (const event of events) {
            timeline.addEvent({
                date: event.date,
                time: event.time,
                title: event.title,
                description: event.description,
                type: event.type,
                source: event.source,
                sourceDocument: event.sourceDocument,
                participants: event.participants,
                location: event.location,
                importance: event.importance,
                confidence: event.confidence,
                evidence: event.evidence
            });
        }
        console.log(`✓ Added ${timeline.events.length} events to timeline`);
        console.log();

        // Step 4: Sort timeline
        console.log('STEP 4: SORT CHRONOLOGICALLY');
        console.log('─'.repeat(60));
        const sorted = timeline.sortTimeline();
        console.log('✓ Timeline sorted chronologically');
        sorted.forEach((event, idx) => {
            console.log(`  ${idx + 1}. ${event.date.toLocaleDateString()} - ${event.title}`);
        });
        console.log();

        // Step 5: Detect anomalies
        console.log('STEP 5: DETECT TIMELINE ANOMALIES');
        console.log('─'.repeat(60));
        const anomalies = timeline.detectTimelineAnomalies();
        console.log(`✓ Found ${anomalies.gaps.length} gaps and ${anomalies.inconsistencies.length} inconsistencies`);
        anomalies.gaps.forEach(gap => {
            console.log(`  ⚠️  ${gap.description}`);
        });
        console.log();

        // Step 6: Build relationships
        console.log('STEP 6: BUILD EVENT RELATIONSHIPS');
        console.log('─'.repeat(60));
        await timeline.buildEventRelationships();
        console.log('✓ Event relationships mapped');
        timeline.events.forEach(event => {
            if (event.relatedEvents.length > 0) {
                console.log(`  ${event.title}`);
                event.relatedEvents.forEach(rel => {
                    const relEvent = timeline.events.find(e => e.id === rel.eventId);
                    console.log(`    → ${rel.relationship}: ${relEvent.title}`);
                });
            }
        });
        console.log();

        // Step 7: Generate narrative
        console.log('STEP 7: GENERATE TIMELINE NARRATIVE');
        console.log('─'.repeat(60));
        const narrative = await timeline.generateTimelineNarrative();
        console.log('✓ Narrative generated');
        console.log(narrative.summary);
        console.log();

        // Step 8: Search functionality
        console.log('STEP 8: TEST SEARCH & FILTER FUNCTIONS');
        console.log('─'.repeat(60));
        const moldEvents = timeline.searchTimeline('mold');
        console.log(`✓ Search "mold": ${moldEvents.length} events`);
        
        const inspections = timeline.getEventsByType('inspection');
        console.log(`✓ Type filter "inspection": ${inspections.length} events`);
        
        const patterstone = timeline.getEventsByParticipant('John Patterstone');
        console.log(`✓ Participant filter "John Patterstone": ${patterstone.length} events`);
        console.log();

        // Step 9: Visualization
        console.log('STEP 9: GENERATE INTERACTIVE VISUALIZATION');
        console.log('─'.repeat(60));
        const viz = await timeline.generateInteractiveTimeline();
        console.log('✓ Interactive timeline HTML generated');
        console.log('  - HTML: ' + (viz.html.length > 0 ? '✓' : '✗'));
        console.log('  - CSS: ' + (viz.css.length > 0 ? '✓' : '✗'));
        console.log('  - JavaScript: ' + (viz.javascript.length > 0 ? '✓' : '✗'));
        console.log();

        // Summary
        console.log('═'.repeat(60));
        console.log('TEST COMPLETE');
        console.log('═'.repeat(60));
        console.log(`Total Events: ${timeline.events.length}`);
        console.log(`High Importance: ${timeline.events.filter(e => e.importance === 'high').length}`);
        console.log(`Timeline Span: ${timeline.events[0]?.date.toLocaleDateString()} to ${timeline.events[timeline.events.length - 1]?.date.toLocaleDateString()}`);
        console.log(`Average Confidence: ${(timeline.events.reduce((sum, e) => sum + e.confidence, 0) / timeline.events.length * 100).toFixed(1)}%`);
        console.log();
        
        return {
            success: true,
            eventsExtracted: timeline.events.length,
            timeline: timeline,
            narrative: narrative
        };
    }
};

/**
 * EXPORT & USAGE EXAMPLES
 */

// Export test data
module.exports = {
    SAMPLE_DOCUMENTS,
    PatterstoneMoldCaseTest,
    
    // Quick examples
    async quickStart() {
        return await PatterstoneMoldCaseTest.runCompleteTest();
    },
    
    // Integration with FastAPI
    fastAPIExample: `
# Python FastAPI integration example

from fastapi import APIRouter
from src.timeline.timeline_builder import LegalTimelineBuilder
import json

@router.post("/timeline/patterstone/demo")
async def demo_patterstone_timeline():
    # Create timeline with sample data
    timeline = LegalTimelineBuilder('patterstone_001_mold', llm_engine, db)
    
    # Use SAMPLE_DOCUMENTS from this file
    events = await timeline.extractEventsFromDocuments(SAMPLE_DOCUMENTS)
    
    # Build and return
    timeline.sortTimeline()
    timeline.detectTimelineAnomalies()
    await timeline.buildEventRelationships()
    
    return {
        "case_id": "patterstone_001_mold",
        "events": timeline.events,
        "gaps": timeline.gaps,
        "narrative": await timeline.generateTimelineNarrative()
    }
    `
};
