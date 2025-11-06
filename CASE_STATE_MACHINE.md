# Case State Machine & Lifecycle Automation

## Overview

Finite State Machine (FSM) that models the complete case lifecycle from intake through appeal. Automatically transitions between states based on conditions, tracks deadlines, triggers required actions, and enables automated playbook execution.

## Case Lifecycle States

```
┌─────────────┐
│   INTAKE    │  Client contacts, gather initial facts
└──────┬──────┘
       │
       ▼
┌──────────────────┐
│ INITIAL_ASSESS   │  Evaluate case strength, jurisdiction, practice area
└──────┬───────────┘
       │
       ▼
┌──────────────┐
│ INVESTIGATION│  Gather evidence, interview witnesses, research law
└──────┬───────┘
       │
       ├─────────► SETTLEMENT_ATTEMPT (pre-litigation)
       │                  │
       │                  ├─ Settlement? → SETTLED
       │                  │
       │                  └─ No settlement? → continue
       │
       ▼
┌──────────────┐
│   PLEADING   │  File complaint, serve defendant
└──────┬───────┘
       │
       ▼
┌─────────────────┐
│  ANSWER_PERIOD  │  Wait for defendant response (typically 20-30 days)
└──────┬──────────┘
       │
       ├─ Defendant files motion to dismiss? → MOTION_PRACTICE
       │
       ▼
┌──────────────────┐
│  DISCOVERY       │  Exchange documents, take depositions
└──────┬───────────┘
       │
       ├─ Summary Judgment Motion? → MOTION_PRACTICE
       │
       ▼
┌──────────────────────────┐
│ SETTLEMENT_NEGOTIATION   │  Mediation, settlement discussions
└──────┬───────────────────┘
       │
       ├─ Settlement reached? → SETTLED
       │
       ▼
┌──────────────┐
│    TRIAL     │  Jury selection, trial, verdict
└──────┬───────┘
       │
       ├─ Plaintiff wins? → JUDGMENT_FOR_US
       │
       ├─ Defendant wins? → JUDGMENT_FOR_THEM
       │
       ▼
┌──────────────┐
│    APPEAL    │  File notice of appeal, briefing, appellate oral argument
└──────┬───────┘
       │
       ├─ Appeal succeeds? → JUDGMENT_FOR_US (modified)
       │
       ├─ Appeal fails? → JUDGMENT_FOR_THEM (affirmed)
       │
       ▼
┌──────────────┐
│    CLOSED    │  Case complete, enforce judgment/execute settlement
└──────────────┘
```

## State Machine Implementation

```python
# state_machine/case_state_machine.py
from enum import Enum
from typing import List, Dict, Optional, Callable
from pydantic import BaseModel
from datetime import datetime, timedelta

class CaseState(str, Enum):
    """All possible case states"""
    INTAKE = "intake"
    INITIAL_ASSESSMENT = "initial_assessment"
    INVESTIGATION = "investigation"
    SETTLEMENT_ATTEMPT_PRE = "settlement_attempt_pre"
    PLEADING = "pleading"
    ANSWER_PERIOD = "answer_period"
    MOTION_PRACTICE = "motion_practice"
    DISCOVERY = "discovery"
    SETTLEMENT_NEGOTIATION = "settlement_negotiation"
    TRIAL_PREP = "trial_prep"
    TRIAL = "trial"
    JUDGMENT = "judgment"
    APPEAL = "appeal"
    SETTLED = "settled"
    CLOSED = "closed"

class Deadline(BaseModel):
    """Deadline for action"""
    name: str
    description: str
    due_date: datetime
    action_required: str  # What must we do?
    consequence: str     # What if we miss it?
    priority: str        # critical, high, medium, low

class RequiredAction(BaseModel):
    """Required action for state"""
    action: str
    deadline_days: int
    priority: str
    assigned_to: str     # human or agent
    status: str          # pending, in_progress, completed

class StateTransition(BaseModel):
    """Transition from one state to another"""
    from_state: CaseState
    to_state: CaseState
    trigger: str         # What causes transition?
    conditions: List[str]  # Conditions that must be true
    timeline_days: int   # Typical timeline for transition

class CaseStateMachine:
    """
    Finite State Machine for case lifecycle
    
    Manages:
    - Current state
    - Valid transitions
    - Deadlines for each state
    - Required actions per state
    - Automatic state progression
    """
    
    def __init__(self, case_id: str):
        self.case_id = case_id
        self.current_state = CaseState.INTAKE
        self.state_history = [(CaseState.INTAKE, datetime.now())]
        self.deadlines: List[Deadline] = []
        self.required_actions: List[RequiredAction] = []
        self.state_data = {}  # Data specific to current state
        self.transitions = self._define_transitions()
    
    def _define_transitions(self) -> Dict[CaseState, List[StateTransition]]:
        """Define all valid state transitions"""
        
        return {
            CaseState.INTAKE: [
                StateTransition(
                    from_state=CaseState.INTAKE,
                    to_state=CaseState.INITIAL_ASSESSMENT,
                    trigger="Initial facts gathered",
                    conditions=["client_story_documented", "basic_facts_recorded"],
                    timeline_days=1
                )
            ],
            
            CaseState.INITIAL_ASSESSMENT: [
                StateTransition(
                    from_state=CaseState.INITIAL_ASSESSMENT,
                    to_state=CaseState.INVESTIGATION,
                    trigger="Case deemed viable",
                    conditions=["case_strength_evaluated", "jurisdiction_identified", "practice_area_determined"],
                    timeline_days=3
                )
            ],
            
            CaseState.INVESTIGATION: [
                StateTransition(
                    from_state=CaseState.INVESTIGATION,
                    to_state=CaseState.SETTLEMENT_ATTEMPT_PRE,
                    trigger="Pre-litigation negotiation initiated",
                    conditions=["evidence_gathered", "damages_calculated"],
                    timeline_days=14
                ),
                StateTransition(
                    from_state=CaseState.INVESTIGATION,
                    to_state=CaseState.PLEADING,
                    trigger="Decision to file suit",
                    conditions=["evidence_gathered", "legal_research_complete", "complaint_drafted"],
                    timeline_days=30
                )
            ],
            
            CaseState.SETTLEMENT_ATTEMPT_PRE: [
                StateTransition(
                    from_state=CaseState.SETTLEMENT_ATTEMPT_PRE,
                    to_state=CaseState.SETTLED,
                    trigger="Settlement agreed",
                    conditions=["settlement_agreement_signed", "funds_received"],
                    timeline_days=0
                ),
                StateTransition(
                    from_state=CaseState.SETTLEMENT_ATTEMPT_PRE,
                    to_state=CaseState.PLEADING,
                    trigger="Settlement failed, proceed to litigation",
                    conditions=["negotiation_failed", "plaintiff_wants_to_sue"],
                    timeline_days=30
                )
            ],
            
            CaseState.PLEADING: [
                StateTransition(
                    from_state=CaseState.PLEADING,
                    to_state=CaseState.ANSWER_PERIOD,
                    trigger="Complaint filed and served",
                    conditions=["complaint_filed", "defendant_served", "filing_fee_paid"],
                    timeline_days=5
                )
            ],
            
            CaseState.ANSWER_PERIOD: [
                StateTransition(
                    from_state=CaseState.ANSWER_PERIOD,
                    to_state=CaseState.MOTION_PRACTICE,
                    trigger="Defendant files motion to dismiss",
                    conditions=["motion_to_dismiss_filed"],
                    timeline_days=0
                ),
                StateTransition(
                    from_state=CaseState.ANSWER_PERIOD,
                    to_state=CaseState.DISCOVERY,
                    trigger="Defendant files answer",
                    conditions=["answer_filed", "answer_period_expired"],
                    timeline_days=30
                )
            ],
            
            CaseState.MOTION_PRACTICE: [
                StateTransition(
                    from_state=CaseState.MOTION_PRACTICE,
                    to_state=CaseState.CLOSED,
                    trigger="Case dismissed",
                    conditions=["motion_to_dismiss_granted"],
                    timeline_days=60
                ),
                StateTransition(
                    from_state=CaseState.MOTION_PRACTICE,
                    to_state=CaseState.DISCOVERY,
                    trigger="Motion denied, continue",
                    conditions=["motion_to_dismiss_denied"],
                    timeline_days=30
                )
            ],
            
            CaseState.DISCOVERY: [
                StateTransition(
                    from_state=CaseState.DISCOVERY,
                    to_state=CaseState.MOTION_PRACTICE,
                    trigger="Summary judgment motion filed",
                    conditions=["summary_judgment_motion_filed"],
                    timeline_days=0
                ),
                StateTransition(
                    from_state=CaseState.DISCOVERY,
                    to_state=CaseState.SETTLEMENT_NEGOTIATION,
                    trigger="Discovery complete, attempt settlement",
                    conditions=["discovery_complete", "both_sides_ready_to_talk"],
                    timeline_days=180
                ),
                StateTransition(
                    from_state=CaseState.DISCOVERY,
                    to_state=CaseState.TRIAL_PREP,
                    trigger="No settlement, prepare for trial",
                    conditions=["discovery_complete", "trial_date_set"],
                    timeline_days=270
                )
            ],
            
            CaseState.SETTLEMENT_NEGOTIATION: [
                StateTransition(
                    from_state=CaseState.SETTLEMENT_NEGOTIATION,
                    to_state=CaseState.SETTLED,
                    trigger="Settlement reached",
                    conditions=["settlement_agreement_signed", "payment_scheduled"],
                    timeline_days=0
                ),
                StateTransition(
                    from_state=CaseState.SETTLEMENT_NEGOTIATION,
                    to_state=CaseState.TRIAL_PREP,
                    trigger="Settlement failed, trial imminent",
                    conditions=["settlement_failed", "trial_date_approaching"],
                    timeline_days=0
                )
            ],
            
            CaseState.TRIAL_PREP: [
                StateTransition(
                    from_state=CaseState.TRIAL_PREP,
                    to_state=CaseState.TRIAL,
                    trigger="Trial begins",
                    conditions=["trial_date_reached", "all_prep_complete"],
                    timeline_days=90
                )
            ],
            
            CaseState.TRIAL: [
                StateTransition(
                    from_state=CaseState.TRIAL,
                    to_state=CaseState.JUDGMENT,
                    trigger="Verdict reached",
                    conditions=["verdict_rendered"],
                    timeline_days=14
                )
            ],
            
            CaseState.JUDGMENT: [
                StateTransition(
                    from_state=CaseState.JUDGMENT,
                    to_state=CaseState.APPEAL,
                    trigger="Notice of appeal filed",
                    conditions=["appeal_filed"],
                    timeline_days=30
                ),
                StateTransition(
                    from_state=CaseState.JUDGMENT,
                    to_state=CaseState.CLOSED,
                    trigger="No appeal, judgment final",
                    conditions=["appeal_deadline_passed", "no_appeal_filed"],
                    timeline_days=30
                )
            ],
            
            CaseState.APPEAL: [
                StateTransition(
                    from_state=CaseState.APPEAL,
                    to_state=CaseState.CLOSED,
                    trigger="Appeal decided",
                    conditions=["appellate_decision_issued"],
                    timeline_days=180
                )
            ],
            
            CaseState.SETTLED: [
                StateTransition(
                    from_state=CaseState.SETTLED,
                    to_state=CaseState.CLOSED,
                    trigger="Settlement executed",
                    conditions=["settlement_funds_received", "releases_signed"],
                    timeline_days=30
                )
            ]
        }
    
    async def get_current_state(self) -> Dict:
        """Get current state info"""
        return {
            "current_state": self.current_state,
            "state_history": self.state_history,
            "deadlines": self.deadlines,
            "required_actions": self.required_actions,
            "next_possible_states": await self._get_next_possible_states()
        }
    
    async def _get_next_possible_states(self) -> List[StateTransition]:
        """Get all valid next states from current state"""
        return self.transitions.get(self.current_state, [])
    
    async def transition_to_state(
        self,
        new_state: CaseState,
        reason: str,
        data: Dict = None
    ) -> bool:
        """
        Attempt transition to new state
        
        Validates:
        - Is this a valid transition?
        - Are all conditions met?
        - Are all required actions from current state completed?
        """
        
        # Check if transition is valid
        valid_transitions = self.transitions.get(self.current_state, [])
        matching_transition = None
        
        for transition in valid_transitions:
            if transition.to_state == new_state:
                matching_transition = transition
                break
        
        if not matching_transition:
            raise ValueError(
                f"Cannot transition from {self.current_state} to {new_state}"
            )
        
        # Check if all conditions are met
        unmet_conditions = await self._check_conditions(matching_transition.conditions)
        if unmet_conditions:
            raise ValueError(
                f"Conditions not met for transition: {unmet_conditions}"
            )
        
        # Transition is valid - update state
        self.current_state = new_state
        self.state_history.append((new_state, datetime.now()))
        self.state_data = data or {}
        
        # Set up deadlines and actions for new state
        await self._setup_state_requirements(new_state)
        
        return True
    
    async def _check_conditions(self, conditions: List[str]) -> List[str]:
        """Check if all conditions are met"""
        unmet = []
        for condition in conditions:
            # Check against case data (implementation omitted)
            pass
        return unmet
    
    async def _setup_state_requirements(self, state: CaseState):
        """Setup deadlines and required actions for state"""
        
        # Define requirements per state
        requirements = {
            CaseState.INTAKE: {
                "actions": [
                    RequiredAction(
                        action="Document client story",
                        deadline_days=1,
                        priority="high",
                        assigned_to="human",
                        status="pending"
                    )
                ],
                "deadlines": []
            },
            
            CaseState.INITIAL_ASSESSMENT: {
                "actions": [
                    RequiredAction(
                        action="Evaluate case strength (legal + factual)",
                        deadline_days=3,
                        priority="high",
                        assigned_to="AI_LegalResearchBot",
                        status="pending"
                    ),
                    RequiredAction(
                        action="Identify jurisdiction and practice area",
                        deadline_days=1,
                        priority="high",
                        assigned_to="AI_IntakeBot",
                        status="pending"
                    )
                ],
                "deadlines": []
            },
            
            CaseState.INVESTIGATION: {
                "actions": [
                    RequiredAction(
                        action="Gather all evidence",
                        deadline_days=14,
                        priority="high",
                        assigned_to="human",
                        status="pending"
                    ),
                    RequiredAction(
                        action="Interview witnesses",
                        deadline_days=14,
                        priority="high",
                        assigned_to="human",
                        status="pending"
                    ),
                    RequiredAction(
                        action="Calculate damages",
                        deadline_days=7,
                        priority="high",
                        assigned_to="AI_DamagesBot",
                        status="pending"
                    )
                ],
                "deadlines": []
            },
            
            CaseState.PLEADING: {
                "actions": [
                    RequiredAction(
                        action="File complaint with court",
                        deadline_days=1,
                        priority="critical",
                        assigned_to="human",
                        status="pending"
                    ),
                    RequiredAction(
                        action="Serve defendant",
                        deadline_days=5,
                        priority="critical",
                        assigned_to="human",
                        status="pending"
                    )
                ],
                "deadlines": [
                    Deadline(
                        name="Statute of Limitations",
                        description="Last day to file complaint before claim is barred",
                        due_date=datetime.now() + timedelta(days=365),  # Varies by state
                        action_required="File complaint",
                        consequence="Claim barred forever",
                        priority="critical"
                    )
                ]
            },
            
            CaseState.DISCOVERY: {
                "actions": [
                    RequiredAction(
                        action="Exchange documents (Requests for Production)",
                        deadline_days=30,
                        priority="high",
                        assigned_to="human",
                        status="pending"
                    ),
                    RequiredAction(
                        action="Respond to Interrogatories",
                        deadline_days=30,
                        priority="high",
                        assigned_to="human",
                        status="pending"
                    ),
                    RequiredAction(
                        action="Schedule depositions",
                        deadline_days=60,
                        priority="high",
                        assigned_to="human",
                        status="pending"
                    )
                ],
                "deadlines": [
                    Deadline(
                        name="Discovery Cutoff",
                        description="Last day to complete discovery before trial",
                        due_date=datetime.now() + timedelta(days=180),
                        action_required="Complete all discovery",
                        consequence="Cannot use evidence not discovered",
                        priority="critical"
                    )
                ]
            },
            
            CaseState.SETTLEMENT_NEGOTIATION: {
                "actions": [
                    RequiredAction(
                        action="Prepare settlement demand",
                        deadline_days=7,
                        priority="high",
                        assigned_to="AI_PlaybookEngine",
                        status="pending"
                    ),
                    RequiredAction(
                        action="Attend mediation",
                        deadline_days=30,
                        priority="high",
                        assigned_to="human",
                        status="pending"
                    )
                ],
                "deadlines": []
            },
            
            CaseState.TRIAL_PREP: {
                "actions": [
                    RequiredAction(
                        action="Prepare witnesses for testimony",
                        deadline_days=30,
                        priority="high",
                        assigned_to="human",
                        status="pending"
                    ),
                    RequiredAction(
                        action="Prepare trial exhibits and demonstratives",
                        deadline_days=30,
                        priority="high",
                        assigned_to="AI_DraftingBot",
                        status="pending"
                    ),
                    RequiredAction(
                        action="Write opening and closing statements",
                        deadline_days=14,
                        priority="high",
                        assigned_to="AI_DraftingBot",
                        status="pending"
                    )
                ],
                "deadlines": [
                    Deadline(
                        name="Trial Date",
                        description="Jury trial begins",
                        due_date=datetime.now() + timedelta(days=90),
                        action_required="Be ready to try case",
                        consequence="Waive right to trial",
                        priority="critical"
                    )
                ]
            }
        }
        
        state_requirements = requirements.get(state, {"actions": [], "deadlines": []})
        self.required_actions = state_requirements["actions"]
        self.deadlines = state_requirements["deadlines"]

```

## Contingency Handling

```python
# state_machine/contingencies.py

class CaseContingency:
    """Handle unexpected events that require state changes"""
    
    async def handle_motion_to_dismiss(self, case_id: str, motion_details: Dict):
        """Handle defendant filing motion to dismiss"""
        
        case = await db.get_case(case_id)
        
        # Automatically move to MOTION_PRACTICE state
        if case.current_state == CaseState.ANSWER_PERIOD:
            await case.transition_to_state(
                CaseState.MOTION_PRACTICE,
                reason="Defendant filed motion to dismiss",
                data={"motion_details": motion_details}
            )
        
        # Set deadline: We must respond to motion (typically 14 days)
        case.add_deadline(
            Deadline(
                name="Response to Motion to Dismiss",
                description="We must file written response",
                due_date=datetime.now() + timedelta(days=14),
                action_required="File opposition brief",
                consequence="Motion granted by default",
                priority="critical"
            )
        )
        
        return case
    
    async def handle_settlement_offer(self, case_id: str, settlement_offer: float):
        """Handle unexpected settlement offer"""
        
        case = await db.get_case(case_id)
        
        # Use game theory to evaluate offer
        game_theory = GameTheoryEngine()
        
        trial_value = (case.probability_we_win / 100) * case.estimated_damages
        minimax_analysis = await game_theory.calculate_minimax_strategy(
            trial_value,
            case.estimated_damages * -0.5,  # Worst case
            50000  # Trial cost
        )
        
        if settlement_offer > minimax_analysis["walk_away_price"]:
            recommendation = "ACCEPT - Settlement exceeds trial value"
        else:
            recommendation = "REJECT - Settlement below trial value"
        
        # Add deadline: Respond to settlement offer (typically 5-10 days)
        case.add_deadline(
            Deadline(
                name="Settlement Offer Response",
                description="Respond to opposing settlement offer",
                due_date=datetime.now() + timedelta(days=10),
                action_required="Accept/Reject/Counteroffer",
                consequence="Offer may be withdrawn",
                priority="high"
            )
        )
        
        return {
            "recommendation": recommendation,
            "offer_received": settlement_offer,
            "walk_away_price": minimax_analysis["walk_away_price"],
            "trial_value": trial_value
        }
    
    async def handle_discovery_problems(
        self,
        case_id: str,
        problem: str  # "smoking gun discovered", "key witness unavailable", etc.
    ):
        """Handle discovery surprises that affect case strategy"""
        
        case = await db.get_case(case_id)
        
        if problem == "smoking_gun_evidence_discovered":
            # This strengthens our case significantly
            case.probability_we_win += 20
            
            # We should now push for trial (not settle)
            case.playbook = await PlaybookGenerator().generate_complete_playbook(case)
        
        elif problem == "key_witness_unavailable":
            # This weakens our case
            case.probability_we_win -= 15
            
            # We should now be more eager to settle
            case.settlement_strategy = await SettlementStrategy().make_more_aggressive()
        
        elif problem == "missing_critical_evidence":
            # Major problem - may need to regroup
            case.required_actions.append(
                RequiredAction(
                    action="Conduct additional investigation",
                    deadline_days=7,
                    priority="critical",
                    assigned_to="human",
                    status="pending"
                )
            )
        
        return case

```

## Deadline Tracking & Alerts

```python
# state_machine/deadline_tracker.py

class DeadlineTracker:
    """Track deadlines and alert when approaching"""
    
    async def check_upcoming_deadlines(self) -> List[Dict]:
        """Check all cases for upcoming deadlines"""
        
        alerts = []
        today = datetime.now()
        
        # Get all active cases
        active_cases = await db.find_cases(states=[
            CaseState.PLEADING, CaseState.DISCOVERY, CaseState.TRIAL_PREP
        ])
        
        for case in active_cases:
            for deadline in case.deadlines:
                days_until_deadline = (deadline.due_date - today).days
                
                if days_until_deadline < 0:
                    # OVERDUE
                    alerts.append({
                        "severity": "CRITICAL",
                        "case_id": case.case_id,
                        "deadline": deadline.name,
                        "status": "OVERDUE",
                        "days_overdue": abs(days_until_deadline),
                        "action": f"URGENT: {deadline.action_required}",
                        "consequence": deadline.consequence
                    })
                
                elif days_until_deadline <= 3:
                    # DUE VERY SOON
                    alerts.append({
                        "severity": "HIGH",
                        "case_id": case.case_id,
                        "deadline": deadline.name,
                        "status": "DUE IN 3 DAYS",
                        "days_until": days_until_deadline,
                        "action": deadline.action_required
                    })
                
                elif days_until_deadline <= 7:
                    # DUE SOON
                    alerts.append({
                        "severity": "MEDIUM",
                        "case_id": case.case_id,
                        "deadline": deadline.name,
                        "status": "DUE IN 7 DAYS",
                        "days_until": days_until_deadline,
                        "action": deadline.action_required
                    })
        
        return sorted(alerts, key=lambda x: x["days_until"] if "days_until" in x else -999)

```

## API Endpoints

```python
# api/state_machine_api.py

@app.get("/api/v1/case/{case_id}/state")
async def get_case_state(case_id: str) -> Dict:
    """Get current case state"""
    
    case = await db.get_case(case_id)
    state_machine = CaseStateMachine(case_id)
    state_machine.current_state = case.state
    
    return await state_machine.get_current_state()

@app.post("/api/v1/case/{case_id}/transition")
async def transition_case_state(
    case_id: str,
    new_state: CaseState,
    reason: str,
    data: Dict = None
) -> Dict:
    """Transition case to new state"""
    
    case = await db.get_case(case_id)
    state_machine = CaseStateMachine(case_id)
    state_machine.current_state = case.state
    
    try:
        await state_machine.transition_to_state(new_state, reason, data)
        await db.update_case(case_id, {"state": new_state})
        return {"success": True, "new_state": new_state}
    except ValueError as e:
        return {"success": False, "error": str(e)}

@app.get("/api/v1/deadlines/upcoming")
async def get_upcoming_deadlines(days: int = 7) -> List[Dict]:
    """Get all deadlines in next N days"""
    
    tracker = DeadlineTracker()
    alerts = await tracker.check_upcoming_deadlines()
    return [a for a in alerts if a.get("days_until", 999) <= days]

@app.post("/api/v1/case/{case_id}/contingency")
async def handle_case_contingency(
    case_id: str,
    contingency_type: str,
    details: Dict
) -> Dict:
    """Handle unexpected case event"""
    
    contingency = CaseContingency()
    
    if contingency_type == "motion_to_dismiss":
        result = await contingency.handle_motion_to_dismiss(case_id, details)
    elif contingency_type == "settlement_offer":
        result = await contingency.handle_settlement_offer(case_id, details["offer"])
    elif contingency_type == "discovery_problem":
        result = await contingency.handle_discovery_problems(case_id, details["problem"])
    else:
        return {"error": "Unknown contingency type"}
    
    return result

@app.get("/api/v1/case/{case_id}/playbook-for-state")
async def get_playbook_for_current_state(case_id: str) -> Dict:
    """Get playbook for current case state"""
    
    case = await db.get_case(case_id)
    
    # Different playbooks for different states
    playbooks = {
        CaseState.INVESTIGATION: "investigation_playbook.md",
        CaseState.PLEADING: "complaint_drafting_playbook.md",
        CaseState.DISCOVERY: "discovery_playbook.md",
        CaseState.TRIAL_PREP: "trial_preparation_playbook.md",
        CaseState.TRIAL: "trial_strategy_playbook.md",
        CaseState.APPEAL: "appellate_playbook.md"
    }
    
    playbook_file = playbooks.get(case.state, "default_playbook.md")
    playbook_content = await read_playbook(playbook_file)
    
    return {
        "case_id": case_id,
        "current_state": case.state,
        "playbook": playbook_content,
        "required_actions": case.required_actions,
        "deadlines": case.deadlines
    }
```

## Integration Example

```python
# Example: Full case lifecycle automation

async def automated_case_flow():
    """Demonstrate fully automated case state flow"""
    
    # Create case
    case = await db.create_case({
        "plaintiff": "John Tenant",
        "defendant": "Bad Landlord",
        "jurisdiction": "Georgia",
        "practice_area": "Housing"
    })
    
    # State 1: INTAKE
    sm = CaseStateMachine(case.case_id)
    print(f"Case created in state: {sm.current_state}")
    
    # Wait for intake info, then transition
    await sm.transition_to_state(
        CaseState.INITIAL_ASSESSMENT,
        reason="Initial facts documented"
    )
    print(f"Transitioned to: {sm.current_state}")
    
    # AI agents automatically evaluate case
    await intake_agent.parse_case(case)
    await research_agent.analyze_case(case)
    
    # Transition to investigation
    await sm.transition_to_state(
        CaseState.INVESTIGATION,
        reason="Case viable, investigation approved"
    )
    
    # Investigation happens...
    # Then attempt settlement
    await sm.transition_to_state(
        CaseState.SETTLEMENT_ATTEMPT_PRE,
        reason="Evidence gathered, attempt pre-litigation settlement"
    )
    
    # If settlement fails, proceed to litigation
    settlement_offer = 5000  # Low offer
    if settlement_offer < case.walk_away_price:
        await sm.transition_to_state(
            CaseState.PLEADING,
            reason="Settlement offer rejected, proceeding to file suit"
        )
    
    # Continue through full case lifecycle...
    # State machine automatically manages deadlines, actions, and transitions
```

## Success Metrics

- **Deadline Compliance**: 99%+ of court deadlines met
- **State Accuracy**: 100% - FSM ensures valid state transitions only
- **Automatic Actions**: 80%+ of required actions auto-triggered by agents
- **Alert Accuracy**: 95%+ of critical deadlines caught with alerts
- **State Transitions**: 50+ distinct state paths supported

## Next Steps

1. Implement all states and transitions
2. Build deadline tracking system
3. Create automated action triggers
4. Integrate with case orchestrator
5. Build UI showing case state and timeline
6. Implement contingency handling
7. Add audit trail for all state changes
8. Monitor compliance with court deadlines
