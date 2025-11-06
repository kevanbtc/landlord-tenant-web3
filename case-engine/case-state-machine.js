/**
 * CASE STATE MACHINE
 * Manages case progression through different stages
 * Tracks state transitions, deadlines, and required actions
 * Automates workflow and ensures nothing is missed
 */

const EventEmitter = require('events');

class CaseStateMachine extends EventEmitter {
    constructor(caseId) {
        super();
        this.caseId = caseId;
        this.currentState = 'intake';
        this.history = [];
        this.deadlines = [];
        this.actions = [];
        this.metadata = {};
        
        // Define all possible states
        this.states = {
            intake: {
                name: 'Case Intake',
                description: 'Initial case information gathering',
                requiredActions: ['collect_facts', 'gather_evidence', 'identify_parties'],
                nextStates: ['research', 'rejected'],
                duration: '1-2 weeks'
            },
            research: {
                name: 'Legal Research',
                description: 'Research applicable laws and precedents',
                requiredActions: ['legal_research', 'case_law_search', 'statute_analysis'],
                nextStates: ['strategy', 'intake'],
                duration: '1-2 weeks'
            },
            strategy: {
                name: 'Strategy Development',
                description: 'Develop legal strategy and approach',
                requiredActions: ['analyze_strengths', 'analyze_weaknesses', 'opponent_research', 'game_theory_analysis'],
                nextStates: ['demand_letter', 'direct_filing'],
                duration: '1 week'
            },
            demand_letter: {
                name: 'Demand Letter',
                description: 'Send pre-litigation demand',
                requiredActions: ['draft_letter', 'calculate_damages', 'send_certified_mail'],
                nextStates: ['negotiation', 'filing', 'settlement'],
                duration: '2-4 weeks',
                deadline: '30 days for response'
            },
            negotiation: {
                name: 'Settlement Negotiation',
                description: 'Negotiate settlement before filing',
                requiredActions: ['exchange_offers', 'counter_demands', 'evaluate_offers'],
                nextStates: ['settlement', 'filing', 'mediation'],
                duration: '2-8 weeks'
            },
            mediation: {
                name: 'Mediation',
                description: 'Formal mediation process',
                requiredActions: ['select_mediator', 'prepare_brief', 'attend_mediation'],
                nextStates: ['settlement', 'filing'],
                duration: '4-8 weeks'
            },
            filing: {
                name: 'Court Filing',
                description: 'File complaint and serve defendant',
                requiredActions: ['finalize_complaint', 'file_court', 'serve_defendant'],
                nextStates: ['service', 'amended_filing'],
                duration: '1-2 weeks'
            },
            service: {
                name: 'Service of Process',
                description: 'Serve defendant with complaint',
                requiredActions: ['attempt_service', 'file_proof_of_service'],
                nextStates: ['answer_period', 'alternative_service'],
                duration: '2-4 weeks',
                deadline: 'Service within 90 days of filing'
            },
            answer_period: {
                name: 'Answer Period',
                description: 'Wait for defendant response',
                requiredActions: ['monitor_deadline', 'prepare_for_motions'],
                nextStates: ['answer_filed', 'motion_to_dismiss', 'default'],
                duration: '20-30 days',
                deadline: 'Defendant must answer within 20-30 days'
            },
            motion_to_dismiss: {
                name: 'Motion to Dismiss',
                description: 'Respond to dismissal motion',
                requiredActions: ['draft_opposition', 'research_law', 'file_response'],
                nextStates: ['discovery', 'dismissed', 'amended_filing'],
                duration: '4-8 weeks'
            },
            discovery: {
                name: 'Discovery',
                description: 'Exchange evidence and information',
                requiredActions: ['send_discovery_requests', 'respond_to_requests', 'depositions'],
                nextStates: ['summary_judgment', 'settlement_conference', 'trial_prep'],
                duration: '3-12 months',
                deadline: 'Discovery cutoff date'
            },
            depositions: {
                name: 'Depositions',
                description: 'Conduct witness depositions',
                requiredActions: ['schedule_depositions', 'prepare_witness', 'attend_depositions'],
                nextStates: ['discovery', 'expert_discovery'],
                duration: '2-6 months'
            },
            expert_discovery: {
                name: 'Expert Discovery',
                description: 'Expert witness disclosure and depositions',
                requiredActions: ['retain_experts', 'expert_reports', 'expert_depositions'],
                nextStates: ['summary_judgment', 'trial_prep'],
                duration: '3-6 months',
                deadline: 'Expert disclosure deadline'
            },
            summary_judgment: {
                name: 'Summary Judgment Motion',
                description: 'Motion for judgment without trial',
                requiredActions: ['file_motion', 'brief_preparation', 'hearing'],
                nextStates: ['trial_prep', 'judgment', 'settlement'],
                duration: '2-4 months'
            },
            settlement_conference: {
                name: 'Settlement Conference',
                description: 'Court-ordered settlement discussion',
                requiredActions: ['prepare_brief', 'calculate_settlement', 'attend_conference'],
                nextStates: ['settlement', 'trial_prep'],
                duration: '1-2 months'
            },
            trial_prep: {
                name: 'Trial Preparation',
                description: 'Prepare for trial',
                requiredActions: ['witness_prep', 'exhibit_preparation', 'trial_brief', 'jury_instructions'],
                nextStates: ['trial'],
                duration: '2-4 months',
                deadline: 'Pretrial conference'
            },
            trial: {
                name: 'Trial',
                description: 'Court trial',
                requiredActions: ['jury_selection', 'opening_statements', 'present_case', 'closing_arguments'],
                nextStates: ['verdict', 'mistrial'],
                duration: '1-4 weeks'
            },
            verdict: {
                name: 'Verdict/Judgment',
                description: 'Court decision',
                requiredActions: ['receive_verdict', 'file_judgment'],
                nextStates: ['appeal', 'collection', 'closed'],
                duration: '1-2 weeks'
            },
            appeal: {
                name: 'Appeal',
                description: 'Appellate process',
                requiredActions: ['notice_of_appeal', 'appellate_brief', 'oral_argument'],
                nextStates: ['appellate_decision'],
                duration: '12-24 months'
            },
            collection: {
                name: 'Collection',
                description: 'Collect judgment',
                requiredActions: ['demand_payment', 'wage_garnishment', 'asset_seizure'],
                nextStates: ['closed', 'bankruptcy'],
                duration: '3-12 months'
            },
            settlement: {
                name: 'Settlement Reached',
                description: 'Case settled',
                requiredActions: ['execute_agreement', 'dismiss_case', 'receive_payment'],
                nextStates: ['closed'],
                duration: '2-4 weeks'
            },
            default: {
                name: 'Default Judgment',
                description: 'Defendant failed to respond',
                requiredActions: ['file_default', 'prove_damages', 'obtain_judgment'],
                nextStates: ['collection', 'closed'],
                duration: '4-8 weeks'
            },
            dismissed: {
                name: 'Case Dismissed',
                description: 'Case dismissed by court',
                requiredActions: ['evaluate_options', 'consider_appeal'],
                nextStates: ['appeal', 'amended_filing', 'closed'],
                duration: '1-2 weeks'
            },
            closed: {
                name: 'Case Closed',
                description: 'Case concluded',
                requiredActions: ['final_report', 'archive_files'],
                nextStates: [],
                duration: 'Final'
            }
        };
        
        this.recordTransition('initialized', 'intake');
    }

    /**
     * Transition to new state
     */
    transition(newState, reason = '') {
        const currentStateObj = this.states[this.currentState];
        
        // Validate transition
        if (!currentStateObj.nextStates.includes(newState) && newState !== 'closed') {
            throw new Error(`Invalid transition from ${this.currentState} to ${newState}`);
        }

        const previousState = this.currentState;
        this.currentState = newState;
        
        this.recordTransition(previousState, newState, reason);
        
        // Emit events
        this.emit('stateChange', {
            from: previousState,
            to: newState,
            reason: reason,
            timestamp: new Date()
        });

        // Set up deadlines for new state
        this.setupDeadlines(newState);
        
        // Generate actions for new state
        this.generateActions(newState);

        console.log(`📊 Case ${this.caseId} transitioned: ${previousState} → ${newState}`);
        
        return this.getCurrentStatus();
    }

    /**
     * Record state transition in history
     */
    recordTransition(from, to, reason = '') {
        this.history.push({
            from: from,
            to: to,
            reason: reason,
            timestamp: new Date().toISOString(),
            durationInState: this.calculateDurationInState(from)
        });
    }

    /**
     * Calculate how long case was in previous state
     */
    calculateDurationInState(state) {
        if (this.history.length === 0) return 0;
        
        const lastEntry = this.history[this.history.length - 1];
        const now = new Date();
        const then = new Date(lastEntry.timestamp);
        
        return Math.floor((now - then) / (1000 * 60 * 60 * 24)); // Days
    }

    /**
     * Setup deadlines for state
     */
    setupDeadlines(state) {
        const stateObj = this.states[state];
        
        if (stateObj.deadline) {
            this.deadlines.push({
                state: state,
                description: stateObj.deadline,
                dueDate: this.calculateDeadline(stateObj.deadline),
                critical: true
            });
        }
    }

    /**
     * Calculate deadline date from description
     */
    calculateDeadline(description) {
        const now = new Date();
        
        if (description.includes('30 days')) {
            return new Date(now.setDate(now.getDate() + 30));
        } else if (description.includes('20 days')) {
            return new Date(now.setDate(now.getDate() + 20));
        } else if (description.includes('90 days')) {
            return new Date(now.setDate(now.getDate() + 90));
        }
        
        return new Date(now.setMonth(now.getMonth() + 3)); // Default 3 months
    }

    /**
     * Generate required actions for state
     */
    generateActions(state) {
        const stateObj = this.states[state];
        
        stateObj.requiredActions.forEach(action => {
            this.actions.push({
                action: action,
                state: state,
                status: 'pending',
                priority: this.calculatePriority(action, state),
                createdAt: new Date().toISOString()
            });
        });
    }

    /**
     * Calculate action priority
     */
    calculatePriority(action, state) {
        const highPriorityActions = ['file_court', 'serve_defendant', 'file_opposition', 'attend_trial'];
        const mediumPriorityActions = ['draft_letter', 'send_discovery', 'prepare_brief'];
        
        if (highPriorityActions.includes(action)) return 'high';
        if (mediumPriorityActions.includes(action)) return 'medium';
        return 'normal';
    }

    /**
     * Complete an action
     */
    completeAction(actionId) {
        const action = this.actions[actionId];
        if (action) {
            action.status = 'completed';
            action.completedAt = new Date().toISOString();
            
            this.emit('actionCompleted', action);
            
            // Check if all required actions completed
            this.checkStateCompletion();
        }
    }

    /**
     * Check if all required actions for state are complete
     */
    checkStateCompletion() {
        const stateActions = this.actions.filter(a => 
            a.state === this.currentState && a.status === 'pending'
        );
        
        if (stateActions.length === 0) {
            this.emit('stateReady', {
                state: this.currentState,
                message: 'All actions completed - ready for next state'
            });
        }
    }

    /**
     * Get current status
     */
    getCurrentStatus() {
        const stateObj = this.states[this.currentState];
        const pendingActions = this.actions.filter(a => a.status === 'pending');
        const upcomingDeadlines = this.deadlines.filter(d => 
            new Date(d.dueDate) > new Date()
        ).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

        return {
            caseId: this.caseId,
            currentState: this.currentState,
            stateName: stateObj.name,
            stateDescription: stateObj.description,
            estimatedDuration: stateObj.duration,
            possibleNextStates: stateObj.nextStates,
            pendingActions: pendingActions,
            upcomingDeadlines: upcomingDeadlines.slice(0, 5),
            progressPercentage: this.calculateProgress(),
            daysInCurrentState: this.calculateDaysInCurrentState(),
            totalCaseDuration: this.calculateTotalDuration()
        };
    }

    /**
     * Calculate overall case progress
     */
    calculateProgress() {
        const stateOrder = [
            'intake', 'research', 'strategy', 'demand_letter', 'negotiation',
            'filing', 'service', 'discovery', 'trial_prep', 'trial', 'verdict'
        ];
        
        const currentIndex = stateOrder.indexOf(this.currentState);
        if (currentIndex === -1) return 0;
        
        return Math.round((currentIndex / stateOrder.length) * 100);
    }

    /**
     * Calculate days in current state
     */
    calculateDaysInCurrentState() {
        if (this.history.length === 0) return 0;
        
        const lastTransition = this.history[this.history.length - 1];
        const now = new Date();
        const then = new Date(lastTransition.timestamp);
        
        return Math.floor((now - then) / (1000 * 60 * 60 * 24));
    }

    /**
     * Calculate total case duration
     */
    calculateTotalDuration() {
        if (this.history.length === 0) return 0;
        
        const firstEntry = this.history[0];
        const now = new Date();
        const start = new Date(firstEntry.timestamp);
        
        return Math.floor((now - start) / (1000 * 60 * 60 * 24));
    }

    /**
     * Get state history
     */
    getHistory() {
        return this.history;
    }

    /**
     * Get all pending actions
     */
    getPendingActions() {
        return this.actions.filter(a => a.status === 'pending');
    }

    /**
     * Get all deadlines
     */
    getDeadlines() {
        return this.deadlines.sort((a, b) => 
            new Date(a.dueDate) - new Date(b.dueDate)
        );
    }

    /**
     * Check for overdue deadlines
     */
    getOverdueDeadlines() {
        const now = new Date();
        return this.deadlines.filter(d => new Date(d.dueDate) < now);
    }

    /**
     * Add custom deadline
     */
    addDeadline(description, dueDate, critical = false) {
        this.deadlines.push({
            state: this.currentState,
            description: description,
            dueDate: dueDate,
            critical: critical,
            custom: true
        });
    }

    /**
     * Add custom action
     */
    addAction(actionDescription, priority = 'normal') {
        this.actions.push({
            action: actionDescription,
            state: this.currentState,
            status: 'pending',
            priority: priority,
            createdAt: new Date().toISOString(),
            custom: true
        });
    }

    /**
     * Get suggested next state
     */
    suggestNextState() {
        const stateObj = this.states[this.currentState];
        const pendingActions = this.getPendingActions().filter(a => a.state === this.currentState);
        
        if (pendingActions.length > 0) {
            return {
                readyForTransition: false,
                suggestion: null,
                reason: `${pendingActions.length} pending actions must be completed first`,
                pendingActions: pendingActions
            };
        }

        // Default to first possible next state
        const nextState = stateObj.nextStates[0];
        
        return {
            readyForTransition: true,
            suggestion: nextState,
            reason: 'All required actions completed',
            stateInfo: this.states[nextState]
        };
    }

    /**
     * Export state machine data
     */
    export() {
        return {
            caseId: this.caseId,
            currentState: this.currentState,
            history: this.history,
            deadlines: this.deadlines,
            actions: this.actions,
            metadata: this.metadata,
            status: this.getCurrentStatus()
        };
    }

    /**
     * Import state machine data
     */
    import(data) {
        this.caseId = data.caseId;
        this.currentState = data.currentState;
        this.history = data.history || [];
        this.deadlines = data.deadlines || [];
        this.actions = data.actions || [];
        this.metadata = data.metadata || {};
    }
}

module.exports = CaseStateMachine;
