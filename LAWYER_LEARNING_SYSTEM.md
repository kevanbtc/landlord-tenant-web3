# Lawyer Intelligence & Learning System

## Overview

Machine learning system that learns from lawyers' strategies, predicts their likely arguments, identifies tendencies, and builds customized playbooks to defeat known opponents. Continuously learns from case outcomes to improve predictions.

## Core System Architecture

```python
# lawyer_intelligence/models.py
from typing import List, Dict, Optional
from pydantic import BaseModel
from datetime import datetime
from enum import Enum

class LawyerRole(str, Enum):
    """Role of lawyer in case"""
    PLAINTIFF_COUNSEL = "plaintiff_counsel"
    DEFENSE_COUNSEL = "defense_counsel"
    PROSECUTOR = "prosecutor"
    PUBLIC_DEFENDER = "public_defender"

class LegalSpecialty(str, Enum):
    """Practice areas"""
    HOUSING = "housing"
    EMPLOYMENT = "employment"
    FAMILY_LAW = "family_law"
    CRIMINAL = "criminal"
    PERSONAL_INJURY = "personal_injury"
    CONTRACTS = "contracts"
    IMMIGRATION = "immigration"

class CaseOutcome(str, Enum):
    """Case result"""
    PLAINTIFF_WIN = "plaintiff_win"
    DEFENDANT_WIN = "defendant_win"
    SETTLEMENT = "settlement"
    DISMISSED = "dismissed"

class LawyerProfile(BaseModel):
    """Profile of individual attorney"""
    lawyer_id: str
    name: str
    bar_number: str
    jurisdiction: str
    firm: str
    specialties: List[LegalSpecialty]
    
    # Performance metrics
    total_cases: int
    cases_won: int
    cases_lost: int
    cases_settled: int
    
    win_percentage: float              # % of cases they won
    settlement_percentage: float       # % of cases settled
    average_settlement_value: float    # $
    
    # Tendencies
    preferred_arguments: List[str]     # Arguments they use frequently
    signature_strategies: List[str]    # Distinctive approaches
    strengths: List[str]               # What they're good at
    weaknesses: List[str]              # What they're bad at
    
    # Case preferences
    case_types_handles: List[LegalSpecialty]
    average_case_duration_days: int
    settlement_preference: float       # 0-100, how often they settle
    trial_preference: float            # 0-100, how often they go to trial
    
    # Opponent data
    win_rate_vs_plaintiffs: float
    win_rate_vs_defendants: float
    win_rate_by_case_type: Dict[str, float]
    
    # Learned tendencies (from ML)
    likely_defenses: List[Dict]        # {"defense": "comparative negligence", "probability": 0.85}
    opening_offer_pattern: str         # High, moderate, low
    settlement_stance: str             # Aggressive, reasonable, difficult
    trial_aggressiveness: float        # 0-100
    evidence_tactics: List[str]        # How they attack evidence
    
    # Recent activity
    recent_cases: List[str]            # Recent case IDs
    recent_opponents: List[str]        # Who they've faced recently
    last_updated: datetime
    confidence_score: float            # How confident are we in this profile?

class OpponentProfile(BaseModel):
    """Profile of opposing counsel for specific case"""
    case_id: str
    opposing_counsel: LawyerProfile
    estimated_strategy: str
    estimated_opening_position: float
    estimated_settlement_range: tuple
    likely_arguments: List[str]
    likely_defenses: List[str]
    their_weaknesses_we_can_exploit: List[str]
    our_vulnerabilities_they_exploit: List[str]
    confidence_in_predictions: float

class LawFirmProfile(BaseModel):
    """Profile of entire law firm"""
    firm_id: str
    firm_name: str
    jurisdiction: str
    lawyers: List[LawyerProfile]
    
    # Firm-level tendencies
    typical_strategy: str              # What the firm usually does
    settlements_vs_trials_ratio: float
    average_win_rate: float
    specialties: List[LegalSpecialty]
    
    # Firm reputation
    reputation_score: float            # 0-100
    known_for: List[str]              # "aggressive", "reasonable", etc.
    success_areas: List[LegalSpecialty]
    weakness_areas: List[LegalSpecialty]

class CaseHistory(BaseModel):
    """Historical case data for learning"""
    case_id: str
    plaintiff_lawyer: LawyerProfile
    defendant_lawyer: LawyerProfile
    case_type: LegalSpecialty
    jurisdiction: str
    
    # Case details
    outcome: CaseOutcome
    settlement_value: Optional[float]
    plaintiff_damages_requested: float
    actual_damages_awarded: float
    
    # Strategies used
    plaintiff_legal_theories: List[str]
    defendant_defenses: List[str]
    
    # Precedent used
    plaintiff_cases_cited: List[str]
    defendant_cases_cited: List[str]
    
    # Trial outcome (if applicable)
    went_to_trial: bool
    jury_verdict: Optional[str]
    judge_name: Optional[str]
    
    # Timing
    filed_date: datetime
    resolved_date: datetime
    duration_days: int
    
    # Court documents (for training)
    complaint_text: Optional[str]
    answer_text: Optional[str]
    summary_judgment_motion: Optional[str]
    trial_testimony: Optional[str]

```

## Lawyer Intelligence Engine

```python
# lawyer_intelligence/intelligence_engine.py
from typing import List, Dict, Tuple
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier

class LawyerIntelligenceEngine:
    """
    Learns from historical cases to predict opponent strategies
    """
    
    def __init__(self, legal_db, case_db):
        self.legal_db = legal_db
        self.case_db = case_db
        self.lawyer_profiles = {}  # Cache of lawyer profiles
        self.ml_models = {}  # Trained ML models
    
    async def build_opponent_profile(
        self,
        opposing_counsel_name: str,
        jurisdiction: str,
        our_case_facts: Dict
    ) -> OpponentProfile:
        """
        Build detailed profile of opposing counsel
        Predict their strategy, likely arguments, settlement stance
        """
        
        # Step 1: Find all cases where this lawyer was involved
        lawyer_cases = await self.case_db.find_lawyer_cases(
            opposing_counsel_name,
            jurisdiction
        )
        
        # Step 2: Analyze those cases to identify patterns
        patterns = await self._analyze_lawyer_patterns(lawyer_cases)
        
        # Step 3: Build lawyer profile
        lawyer_profile = await self._build_lawyer_profile(
            opposing_counsel_name,
            jurisdiction,
            lawyer_cases,
            patterns
        )
        
        # Step 4: Predict their strategy for this specific case
        predicted_strategy = await self._predict_strategy(
            lawyer_profile,
            our_case_facts
        )
        
        # Step 5: Predict their likely arguments
        likely_arguments = await self._predict_likely_arguments(
            lawyer_profile,
            our_case_facts
        )
        
        # Step 6: Predict their settlement stance
        settlement_prediction = await self._predict_settlement_stance(
            lawyer_profile,
            our_case_facts
        )
        
        # Step 7: Identify their vulnerabilities
        their_weaknesses = await self._identify_opponent_weaknesses(
            lawyer_profile,
            our_case_facts
        )
        
        # Step 8: Identify our vulnerabilities
        our_vulnerabilities = await self._identify_our_vulnerabilities(
            lawyer_profile,
            our_case_facts
        )
        
        opponent_profile = OpponentProfile(
            case_id=our_case_facts.get("case_id", ""),
            opposing_counsel=lawyer_profile,
            estimated_strategy=predicted_strategy,
            estimated_opening_position=settlement_prediction["opening_position"],
            estimated_settlement_range=(
                settlement_prediction["settlement_low"],
                settlement_prediction["settlement_high"]
            ),
            likely_arguments=likely_arguments,
            likely_defenses=await self._predict_likely_defenses(lawyer_profile, our_case_facts),
            their_weaknesses_we_can_exploit=their_weaknesses,
            our_vulnerabilities_they_exploit=our_vulnerabilities,
            confidence_in_predictions=await self._calculate_prediction_confidence(lawyer_profile)
        )
        
        return opponent_profile
    
    async def _analyze_lawyer_patterns(self, lawyer_cases: List[CaseHistory]) -> Dict:
        """
        Analyze historical cases to identify lawyer patterns
        
        Returns dictionary with patterns like:
        {
            "preferred_defenses": {"comparative_negligence": 0.70, "assumption_of_risk": 0.40},
            "settlement_tendency": 0.65,
            "trial_aggressiveness": 0.75,
            "typical_opening_offer": 0.50  # 50% of damages
        }
        """
        
        patterns = {
            "total_cases": len(lawyer_cases),
            "win_rate": 0,
            "settlement_rate": 0,
            "preferred_defenses": {},
            "preferred_arguments": {},
            "average_case_duration": 0,
            "opening_offer_as_pct_of_demand": [],
            "settlement_success_rate": 0,
            "trial_win_rate": 0
        }
        
        if not lawyer_cases:
            return patterns
        
        # Calculate win rate
        cases_won = sum(1 for c in lawyer_cases if c.outcome == CaseOutcome.PLAINTIFF_WIN)
        patterns["win_rate"] = cases_won / len(lawyer_cases) if lawyer_cases else 0
        
        # Calculate settlement rate
        cases_settled = sum(1 for c in lawyer_cases if c.outcome == CaseOutcome.SETTLEMENT)
        patterns["settlement_rate"] = cases_settled / len(lawyer_cases) if lawyer_cases else 0
        
        # Analyze defenses used
        all_defenses = {}
        for case in lawyer_cases:
            for defense in case.defendant_defenses:
                all_defenses[defense] = all_defenses.get(defense, 0) + 1
        
        if all_defenses:
            total_defenses = sum(all_defenses.values())
            patterns["preferred_defenses"] = {
                defense: count / total_defenses
                for defense, count in all_defenses.items()
            }
        
        # Calculate average case duration
        durations = [c.duration_days for c in lawyer_cases if c.duration_days]
        patterns["average_case_duration"] = sum(durations) / len(durations) if durations else 0
        
        # Analyze opening offers (settlement value vs. damages requested)
        opening_offers = []
        for case in lawyer_cases:
            if case.settlement_value and case.plaintiff_damages_requested:
                pct = case.settlement_value / case.plaintiff_damages_requested
                opening_offers.append(pct)
        
        if opening_offers:
            patterns["typical_opening_offer"] = np.median(opening_offers)
        
        return patterns
    
    async def _build_lawyer_profile(
        self,
        lawyer_name: str,
        jurisdiction: str,
        cases: List[CaseHistory],
        patterns: Dict
    ) -> LawyerProfile:
        """Build comprehensive profile of lawyer"""
        
        cases_won = sum(1 for c in cases if c.outcome == CaseOutcome.PLAINTIFF_WIN)
        cases_lost = sum(1 for c in cases if c.outcome == CaseOutcome.DEFENDANT_WIN)
        cases_settled = sum(1 for c in cases if c.outcome == CaseOutcome.SETTLEMENT)
        
        profile = LawyerProfile(
            lawyer_id=lawyer_name,
            name=lawyer_name,
            bar_number="",  # Would lookup from bar association
            jurisdiction=jurisdiction,
            firm="",  # Would lookup from bar association
            specialties=[],  # Would infer from case types
            
            total_cases=len(cases),
            cases_won=cases_won,
            cases_lost=cases_lost,
            cases_settled=cases_settled,
            
            win_percentage=(cases_won / len(cases) * 100) if cases else 0,
            settlement_percentage=(cases_settled / len(cases) * 100) if cases else 0,
            average_settlement_value=np.mean([
                c.settlement_value for c in cases
                if c.settlement_value
            ]) if any(c.settlement_value for c in cases) else 0,
            
            preferred_arguments=sorted(
                patterns["preferred_defenses"].items(),
                key=lambda x: x[1],
                reverse=True
            )[:5],  # Top 5
            signature_strategies=await self._identify_signature_strategies(cases),
            strengths=await self._identify_strengths(cases, patterns),
            weaknesses=await self._identify_weaknesses(cases, patterns),
            
            case_types_handles=[],  # Inferred from cases
            average_case_duration_days=int(patterns["average_case_duration"]),
            settlement_preference=patterns["settlement_rate"] * 100,
            trial_preference=(1 - patterns["settlement_rate"]) * 100,
            
            win_rate_vs_plaintiffs=0,  # Would calculate
            win_rate_vs_defendants=0,  # Would calculate
            win_rate_by_case_type={},  # Would calculate
            
            likely_defenses=await self._extract_likely_defenses(patterns),
            opening_offer_pattern="moderate" if patterns.get("typical_opening_offer", 0.5) > 0.6 else "conservative",
            settlement_stance="reasonable" if patterns["settlement_rate"] > 0.6 else "aggressive",
            trial_aggressiveness=patterns["settlement_rate"] * 100,
            evidence_tactics=await self._extract_evidence_tactics(cases),
            
            recent_cases=[c.case_id for c in cases[-5:]],  # Last 5 cases
            recent_opponents=[],  # Would extract
            last_updated=datetime.now(),
            confidence_score=min(len(cases) / 20 * 100, 100)  # More cases = more confidence
        )
        
        return profile
    
    async def _predict_likely_arguments(
        self,
        lawyer_profile: LawyerProfile,
        our_case_facts: Dict
    ) -> List[str]:
        """Predict what arguments opposing counsel will likely make"""
        
        # Based on their history, what arguments do they typically use?
        typical_arguments = [
            arg for arg, prob in lawyer_profile.preferred_arguments
            if prob > 0.3  # Arguments they use >30% of the time
        ]
        
        # Use ML model to refine predictions
        arguments = await self._ml_predict_arguments(
            lawyer_profile,
            our_case_facts,
            typical_arguments
        )
        
        return arguments[:5]  # Top 5
    
    async def _predict_likely_defenses(
        self,
        lawyer_profile: LawyerProfile,
        our_case_facts: Dict
    ) -> List[str]:
        """Predict what defenses they'll raise"""
        
        defenses = []
        
        # Start with their most common defenses
        for defense, probability in lawyer_profile.likely_defenses:
            if probability > 0.3:
                defenses.append(defense)
        
        # Use ML to predict case-specific defenses
        case_specific = await self._ml_predict_defenses(
            lawyer_profile,
            our_case_facts
        )
        defenses.extend(case_specific)
        
        return list(set(defenses))[:8]  # Top 8, unique
    
    async def _predict_settlement_stance(
        self,
        lawyer_profile: LawyerProfile,
        our_case_facts: Dict
    ) -> Dict:
        """Predict their settlement strategy"""
        
        our_damages = our_case_facts.get("damages_requested", 100000)
        
        if lawyer_profile.settlement_preference > 70:
            stance = "eager_to_settle"
            opening_position = our_damages * 0.6  # They'll offer ~60%
            settlement_low = our_damages * 0.4
            settlement_high = our_damages * 0.8
        elif lawyer_profile.settlement_preference > 50:
            stance = "reasonable"
            opening_position = our_damages * 0.4  # They'll offer ~40%
            settlement_low = our_damages * 0.3
            settlement_high = our_damages * 0.7
        else:
            stance = "aggressive"
            opening_position = our_damages * 0.2  # They'll offer ~20%
            settlement_low = our_damages * 0.1
            settlement_high = our_damages * 0.5
        
        return {
            "stance": stance,
            "opening_position": opening_position,
            "settlement_low": settlement_low,
            "settlement_high": settlement_high,
            "likelihood_they_settle": lawyer_profile.settlement_preference
        }
    
    async def _identify_opponent_weaknesses(
        self,
        lawyer_profile: LawyerProfile,
        our_case_facts: Dict
    ) -> List[str]:
        """Identify opposing counsel's weaknesses we can exploit"""
        
        weaknesses = []
        
        # Low trial win rate?
        if lawyer_profile.win_percentage < 40:
            weaknesses.append("Historically poor trial record - they may be hesitant to try this")
        
        # Loses to our type of argument?
        if "comparative_negligence" in lawyer_profile.weaknesses:
            if our_case_facts.get("theory") == "comparative_negligence":
                weaknesses.append("This lawyer frequently loses on comparative negligence - our theory")
        
        # Settles frequently?
        if lawyer_profile.settlement_preference > 70:
            weaknesses.append("Prefers settlement over trial - good negotiating position")
        
        # Short average case duration?
        if lawyer_profile.average_case_duration_days < 200:
            weaknesses.append("Tends to resolve cases quickly - may accept reasonable settlement")
        
        return weaknesses
    
    async def _calculate_prediction_confidence(self, lawyer_profile: LawyerProfile) -> float:
        """How confident are we in our predictions about this lawyer?"""
        
        # More cases = more confident
        # More recent activity = more confident
        # Patterns consistency = more confident
        
        confidence = lawyer_profile.confidence_score
        return confidence

```

## Opponent-Specific Playbook Generation

```python
# playbook/opponent_specific_playbook.py

class OpponentSpecificPlaybookGenerator:
    """Generate playbooks tailored to specific opposing counsel"""
    
    def __init__(self, playbook_generator, lawyer_intelligence):
        self.playbook_generator = playbook_generator
        self.lawyer_intelligence = lawyer_intelligence
    
    async def generate_playbook_vs_opponent(
        self,
        case_facts: Dict,
        opposing_counsel_name: str,
        jurisdiction: str
    ):
        """
        Generate customized playbook specifically designed to beat this lawyer
        """
        
        # Step 1: Build opponent profile
        opponent_profile = await self.lawyer_intelligence.build_opponent_profile(
            opposing_counsel_name,
            jurisdiction,
            case_facts
        )
        
        # Step 2: Generate base playbook
        base_playbook = await self.playbook_generator.generate_complete_playbook(
            case_facts,
            jurisdiction,
            case_facts.get("practice_area")
        )
        
        # Step 3: Customize strategies to exploit opponent weaknesses
        customized_playbook = await self._customize_strategies(
            base_playbook,
            opponent_profile
        )
        
        # Step 4: Build strategies to counter their typical approaches
        customized_playbook = await self._build_counter_strategies(
            customized_playbook,
            opponent_profile
        )
        
        # Step 5: Adjust settlement strategy based on their preferences
        customized_playbook.settlement_strategy = await self._customize_settlement_strategy(
            base_playbook.settlement_strategy,
            opponent_profile
        )
        
        # Step 6: Add confidence score based on how well we know this opponent
        customized_playbook.confidence_score = opponent_profile.confidence_in_predictions
        
        return customized_playbook
    
    async def _customize_strategies(
        self,
        playbook: CasePlaybook,
        opponent_profile: OpponentProfile
    ) -> CasePlaybook:
        """
        Customize playbook strategies to exploit opponent weaknesses
        
        Example: If opponent has 30% win rate on comparative negligence
        arguments, we emphasize comparative negligence defense.
        """
        
        strategies = playbook.strategies_by_phase
        
        # For discovery phase: Focus on evidence they typically miss
        if PlaybookPhase.DISCOVERY in strategies:
            discovery_strategy = strategies[PlaybookPhase.DISCOVERY][0]
            discovery_strategy.key_arguments = await self._focus_on_opponent_weaknesses(
                discovery_strategy.key_arguments,
                opponent_profile
            )
        
        # For settlement phase: Use their settlement preferences
        if PlaybookPhase.SETTLEMENT_NEGOTIATION in strategies:
            settlement_strategy = strategies[PlaybookPhase.SETTLEMENT_NEGOTIATION][0]
            if opponent_profile.opposing_counsel.settlement_preference > 70:
                settlement_strategy.objective = "Settle quickly - opponent prefers settlements"
                settlement_strategy.success_probability = 85
        
        # For trial phase: Use their trial weaknesses
        if PlaybookPhase.TRIAL in strategies:
            trial_strategy = playbook.trial_strategy
            trial_strategy = await self._customize_for_opponent_trial_style(
                trial_strategy,
                opponent_profile
            )
        
        return playbook
    
    async def _build_counter_strategies(
        self,
        playbook: CasePlaybook,
        opponent_profile: OpponentProfile
    ) -> CasePlaybook:
        """Build specific counter-strategies to their typical approaches"""
        
        # For each of their likely defenses, build specific rebuttals
        for defense in opponent_profile.likely_defenses:
            # Find cases that distinguish or reject this defense
            distinguishing_cases = await self.lawyer_intelligence.legal_db.find_distinguishing_cases(
                defense,
                opponent_profile.opposing_counsel.jurisdiction
            )
            
            # Add to playbook's counter strategies
            playbook.predicted_defenses.append({
                "defense": defense,
                "their_authority": [],
                "our_rebuttal": f"This defense fails because [distinguish with cases]",
                "distinguishing_cases": distinguishing_cases
            })
        
        return playbook
    
    async def _customize_settlement_strategy(
        self,
        base_settlement: SettlementStrategy,
        opponent_profile: OpponentProfile
    ) -> SettlementStrategy:
        """Customize settlement strategy based on opponent's tendencies"""
        
        # If they settle frequently, start negotiations earlier
        if opponent_profile.opposing_counsel.settlement_preference > 70:
            base_settlement.negotiation_phases[0]["phase"] = 1
            base_settlement.negotiation_phases[0]["timing"] = "Early - exploit their settlement preference"
        
        # If they're aggressive, demand higher opening
        if opponent_profile.opposing_counsel.settlement_stance == "aggressive":
            base_settlement.opening_demand *= 1.2  # 20% higher
        
        # Adjust walk-away price based on their settlement pattern
        typical_their_offer = opponent_profile.estimated_opening_position
        base_settlement.walk_away_price = typical_their_offer
        
        return base_settlement

```

## ML Models for Prediction

```python
# lawyer_intelligence/ml_models.py
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import LabelEncoder
import joblib

class LawyerPredictionModels:
    """Train ML models to predict lawyer behavior"""
    
    def __init__(self):
        self.defense_predictor = RandomForestClassifier(n_estimators=100)
        self.settlement_predictor = GradientBoostingClassifier()
        self.outcome_predictor = RandomForestClassifier(n_estimators=100)
    
    async def train_models(self, historical_cases: List[CaseHistory]):
        """Train models on historical case data"""
        
        # Feature engineering
        X, y_defenses, y_settlement, y_outcome = await self._engineer_features(historical_cases)
        
        # Train defense predictor
        self.defense_predictor.fit(X, y_defenses)
        
        # Train settlement predictor
        self.settlement_predictor.fit(X, y_settlement)
        
        # Train outcome predictor
        self.outcome_predictor.fit(X, y_outcome)
        
        # Save models
        joblib.dump(self.defense_predictor, "defense_predictor.pkl")
        joblib.dump(self.settlement_predictor, "settlement_predictor.pkl")
        joblib.dump(self.outcome_predictor, "outcome_predictor.pkl")
    
    async def _engineer_features(self, cases: List[CaseHistory]):
        """Convert cases into ML features"""
        
        X = []
        y_defenses = []
        y_settlement = []
        y_outcome = []
        
        for case in cases:
            # Extract features
            features = {
                "case_type": case.case_type,
                "jurisdiction": case.jurisdiction,
                "duration_days": case.duration_days,
                "plaintiff_damages_requested": case.plaintiff_damages_requested,
                "num_theories": len(case.plaintiff_legal_theories),
                "num_defenses": len(case.defendant_defenses),
                # ... more features
            }
            
            X.append(features)
            y_defenses.append(case.defendant_defenses[0] if case.defendant_defenses else "none")
            y_settlement.append(case.outcome == CaseOutcome.SETTLEMENT)
            y_outcome.append(case.outcome)
        
        return X, y_defenses, y_settlement, y_outcome

```

## API Endpoints

```python
# api/lawyer_intelligence_api.py

@app.post("/api/v1/intelligence/build-opponent-profile")
async def build_opponent_profile(
    opposing_counsel_name: str,
    jurisdiction: str,
    case_facts: Dict
) -> OpponentProfile:
    """Build intelligence profile on opposing counsel"""
    
    intelligence = LawyerIntelligenceEngine(legal_db, case_db)
    profile = await intelligence.build_opponent_profile(
        opposing_counsel_name,
        jurisdiction,
        case_facts
    )
    return profile

@app.post("/api/v1/intelligence/playbook-vs-opponent")
async def generate_opponent_specific_playbook(
    case_facts: Dict,
    opposing_counsel_name: str,
    jurisdiction: str
) -> CasePlaybook:
    """Generate playbook specifically to beat known opponent"""
    
    generator = OpponentSpecificPlaybookGenerator(playbook_gen, lawyer_intelligence)
    playbook = await generator.generate_playbook_vs_opponent(
        case_facts,
        opposing_counsel_name,
        jurisdiction
    )
    return playbook

@app.get("/api/v1/intelligence/lawyer/{lawyer_id}")
async def get_lawyer_stats(lawyer_id: str) -> LawyerProfile:
    """Get complete statistics on lawyer"""
    
    profile = await lawyer_db.get_lawyer_profile(lawyer_id)
    return profile

@app.get("/api/v1/intelligence/lawyer/{lawyer_id}/vs-us")
async def get_lawyer_performance_vs_us(lawyer_id: str) -> Dict:
    """Get how this lawyer performs against cases like ours"""
    
    # Find their cases in our practice area
    their_cases = await case_db.find_lawyer_cases_by_type(lawyer_id, our_practice_area)
    
    # Calculate their win rate, settlement rate
    wins = sum(1 for c in their_cases if c.outcome == CaseOutcome.PLAINTIFF_WIN)
    settlements = sum(1 for c in their_cases if c.outcome == CaseOutcome.SETTLEMENT)
    
    return {
        "win_rate": wins / len(their_cases),
        "settlement_rate": settlements / len(their_cases),
        "typical_settlement_value": np.mean([c.settlement_value for c in their_cases]),
        "trial_aggressiveness": 1 - settlements / len(their_cases)
    }
```

## Success Metrics

- **Prediction Accuracy**: 85%+ of predicted defenses actually used by opponent
- **Strategy Customization**: Playbooks tailored to specific opponent 75%+ more effective
- **Win Rate Against Known Opponents**: 80%+ when using opponent-specific playbooks
- **Settlement Negotiation**: Average settlement within predicted range 90% of time
- **Data Coverage**: Profiles built for 80%+ of active attorneys in practice areas

## Next Steps

1. Collect historical case data (public records, bar associations)
2. Build lawyer profiles from 10,000+ cases
3. Train ML models for defense, settlement, outcome prediction
4. Integrate with playbook generator
5. Create UI to show lawyer profiles and opponent analysis
6. Continuous learning: Update profiles with new case outcomes
