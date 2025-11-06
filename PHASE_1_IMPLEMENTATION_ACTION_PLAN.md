# 🚀 PHASE 1 IMPLEMENTATION - ACTION PLAN

**Priority**: 🔴 CRITICAL
**Timeline**: 1-2 weeks
**Team**: 1-2 developers
**Goal**: AI Swarm operational + Chat with Memory + Legal Compliance

---

## 📋 DAY-BY-DAY IMPLEMENTATION SCHEDULE

### DAY 1: FOUNDATION & AI AGENTS SETUP

#### Task 1: Create Base Agent Architecture (3 hours)
```bash
# Create file structure
mkdir -p backend/app/agents
mkdir -p backend/app/services/chat
mkdir -p backend/app/models/conversation
```

**File: `backend/app/agents/base_agent.py`** (120 lines)
```python
from abc import ABC, abstractmethod
from enum import Enum
from typing import Any, Dict, List, Optional
from langchain.llms.base import LLM
from langchain.memory import ConversationBufferMemory
from datetime import datetime

class AgentStatus(Enum):
    IDLE = "idle"
    RUNNING = "running"
    COMPLETED = "completed"
    ERROR = "error"

class BaseAgent(ABC):
    """Base class for all Legal AI Agents"""
    
    def __init__(self, name: str, llm: LLM, case_id: str):
        self.name = name
        self.llm = llm
        self.case_id = case_id
        self.memory = ConversationBufferMemory()
        self.status = AgentStatus.IDLE
        self.tools = []
        self.execution_history = []
        
    @abstractmethod
    async def execute(self, input_text: str) -> Dict[str, Any]:
        """Execute agent with given input"""
        pass
    
    async def log_execution(self, input_text: str, output: Dict, duration: float):
        """Log agent execution for audit trail"""
        self.execution_history.append({
            "timestamp": datetime.utcnow(),
            "input": input_text,
            "output": output,
            "duration": duration,
            "status": self.status
        })
        
    def get_memory_context(self) -> str:
        """Get conversation memory for context"""
        return self.memory.buffer
    
    def add_to_memory(self, text: str, speaker: str = "user"):
        """Add message to agent memory"""
        self.memory.chat_memory.add_message({
            "role": speaker,
            "content": text
        })
```

**File: `backend/app/agents/case_orchestrator.py`** (150 lines)
```python
from typing import Dict, List, Any, Optional
import asyncio
from datetime import datetime
from .base_agent import BaseAgent

class CaseOrchestrator:
    """Orchestrates all agents for a case"""
    
    def __init__(self, case_id: str):
        self.case_id = case_id
        self.agents: Dict[str, BaseAgent] = {}
        self.case_context: Dict[str, Any] = {}
        self.execution_log: List[Dict] = []
        self.current_agent: Optional[str] = None
        
    def register_agent(self, agent_name: str, agent: BaseAgent):
        """Register an agent with orchestrator"""
        self.agents[agent_name] = agent
        
    def set_case_context(self, context: Dict[str, Any]):
        """Set case-level context available to all agents"""
        self.case_context = context
        
    async def route_to_agent(self, agent_name: str, user_input: str) -> Dict[str, Any]:
        """Route user input to appropriate agent"""
        if agent_name not in self.agents:
            return {"error": f"Agent {agent_name} not found"}
            
        agent = self.agents[agent_name]
        self.current_agent = agent_name
        
        # Inject case context
        agent.case_context = self.case_context
        
        # Execute agent
        result = await agent.execute(user_input)
        
        # Log execution
        self.execution_log.append({
            "timestamp": datetime.utcnow(),
            "agent": agent_name,
            "input": user_input,
            "result": result
        })
        
        return result
    
    async def execute_agent_chain(self, chain: List[str], input_text: str) -> Dict[str, Any]:
        """Execute multiple agents in sequence"""
        current_input = input_text
        results = {}
        
        for agent_name in chain:
            result = await self.route_to_agent(agent_name, current_input)
            results[agent_name] = result
            
            # Use agent output as input for next agent
            if "output" in result:
                current_input = result["output"]
                
        return results
    
    def get_case_summary(self) -> Dict[str, Any]:
        """Get summary of all agent activity for case"""
        return {
            "case_id": self.case_id,
            "agents_available": list(self.agents.keys()),
            "execution_count": len(self.execution_log),
            "last_execution": self.execution_log[-1] if self.execution_log else None,
            "case_context": self.case_context
        }
```

#### Task 2: Create Individual Agents (2 hours)

**File: `backend/app/agents/intake_bot.py`** (80 lines)
```python
from .base_agent import BaseAgent
from typing import Dict, Any
import asyncio

class IntakeBotAgent(BaseAgent):
    """Interviews tenant, collects case information"""
    
    def __init__(self, llm, case_id: str):
        super().__init__("IntakeBot", llm, case_id)
        self.name = "IntakeBot"
        self.questions = [
            "What is your property address?",
            "When did the problem start?",
            "What is the main issue (mold, repairs, habitability)?",
            "Have you contacted your landlord?",
            "Do you have documentation of the issue?"
        ]
        self.current_question = 0
        
    async def execute(self, input_text: str) -> Dict[str, Any]:
        """Process tenant intake interview"""
        self.status = "running"
        
        # Extract information from input
        case_info = {
            "tenant_statement": input_text,
            "timestamp": datetime.utcnow()
        }
        
        # Use LLM to extract structured data
        prompt = f"""
        Extract the following from the tenant's statement:
        - Property address
        - Issue type
        - Issue start date
        - Landlord name (if mentioned)
        - Documentation available
        
        Statement: {input_text}
        """
        
        response = await self.llm.apredict(prompt)
        
        self.status = "completed"
        return {
            "status": "success",
            "case_info": case_info,
            "extracted_data": response,
            "next_question": self.get_next_question()
        }
    
    def get_next_question(self) -> str:
        """Get next intake question"""
        if self.current_question < len(self.questions):
            q = self.questions[self.current_question]
            self.current_question += 1
            return q
        return None
```

**Create Similar Files For:**
- `backend/app/agents/timeline_bot.py`
- `backend/app/agents/law_mapping_bot.py`
- `backend/app/agents/research_bot.py`
- `backend/app/agents/damages_bot.py`
- `backend/app/agents/drafting_bot.py`
- `backend/app/agents/defense_sim_bot.py`
- `backend/app/agents/rebuttal_bot.py`

---

### DAY 2: CHAT SERVICE & PERSISTENCE

#### Task 1: Chat Service Implementation (2 hours)

**File: `backend/app/services/chat_service.py`** (150 lines)
```python
from typing import Dict, List, Any, Optional
from datetime import datetime
import json
from sqlalchemy.orm import Session

class ChatService:
    """Manages chat interactions with AI assistant"""
    
    def __init__(self, llm, db: Session, orchestrator):
        self.llm = llm
        self.db = db
        self.orchestrator = orchestrator
        self.conversation_history = []
        
    async def send_message(self, conversation_id: str, user_id: str, 
                          message: str, case_id: str) -> Dict[str, Any]:
        """Send message and get AI response"""
        
        # Store user message
        user_msg = {
            "role": "user",
            "content": message,
            "timestamp": datetime.utcnow()
        }
        self.conversation_history.append(user_msg)
        
        # Load case context
        case = self.db.query(Case).filter(Case.id == case_id).first()
        self.orchestrator.set_case_context({
            "case_id": case_id,
            "timeline": case.timeline if case else None,
            "laws": case.applicable_laws if case else None,
            "tenant_name": case.tenant_name if case else None
        })
        
        # Route to appropriate agent
        agent_name = await self.determine_agent(message)
        
        # Get AI response
        response = await self.orchestrator.route_to_agent(agent_name, message)
        
        # Store assistant message
        assistant_msg = {
            "role": "assistant",
            "content": response.get("output", ""),
            "agent": agent_name,
            "timestamp": datetime.utcnow()
        }
        self.conversation_history.append(assistant_msg)
        
        # Save to database
        await self.save_message(conversation_id, user_msg)
        await self.save_message(conversation_id, assistant_msg)
        
        return {
            "status": "success",
            "message": response.get("output", ""),
            "agent_used": agent_name,
            "conversation_id": conversation_id
        }
    
    async def determine_agent(self, message: str) -> str:
        """Determine which agent should handle message"""
        # Keywords to agent mapping
        keywords = {
            "timeline": "timeline_bot",
            "law": "law_mapping_bot",
            "research": "research_bot",
            "damage": "damages_bot",
            "draft": "drafting_bot",
            "defense": "defense_sim_bot"
        }
        
        message_lower = message.lower()
        for keyword, agent in keywords.items():
            if keyword in message_lower:
                return agent
                
        return "intake_bot"  # Default
    
    async def save_message(self, conversation_id: str, message: Dict):
        """Save message to database"""
        # Implementation with database
        pass
    
    def get_conversation_history(self, conversation_id: str) -> List[Dict]:
        """Get full conversation history"""
        return self.conversation_history
```

#### Task 2: Database Schema (1 hour)

**File: `backend/app/models/conversation.py`** (120 lines)
```python
from sqlalchemy import Column, String, DateTime, JSON, Text, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime
import uuid

class Conversation(Base):
    """Stores conversation metadata"""
    __tablename__ = "conversations"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    case_id = Column(UUID(as_uuid=True), ForeignKey("cases.id"), nullable=False)
    title = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    is_archived = Column(Boolean, default=False)

class Message(Base):
    """Stores individual messages"""
    __tablename__ = "messages"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    conversation_id = Column(UUID(as_uuid=True), ForeignKey("conversations.id"), nullable=False)
    role = Column(String(50), nullable=False)  # 'user', 'assistant', 'agent'
    content = Column(Text, nullable=False)
    agent_type = Column(String(100), nullable=True)  # Which agent responded
    embedding = Column(Text, nullable=True)  # Vector embedding for similarity search
    metadata = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
```

---

### DAY 3: CONVERSATION MEMORY & CONTEXT

#### Task: Personal AI Memory System (2 hours)

**File: `backend/app/services/ai_memory.py`** (130 lines)
```python
from typing import Dict, List, Any
from datetime import datetime, timedelta

class AIMemory:
    """Maintains persistent memory for personal AI assistant"""
    
    def __init__(self, db: Session, user_id: str, case_id: str):
        self.db = db
        self.user_id = user_id
        self.case_id = case_id
        self.short_term_memory = []  # Current conversation
        self.long_term_memory = {}   # Case history
        self.facts = {}              # Extracted facts
        
    async def load_memory(self):
        """Load all previous conversations for user"""
        conversations = self.db.query(Conversation).filter(
            Conversation.user_id == self.user_id,
            Conversation.case_id == self.case_id
        ).all()
        
        for conv in conversations:
            messages = self.db.query(Message).filter(
                Message.conversation_id == conv.id
            ).order_by(Message.created_at).all()
            
            self.long_term_memory[conv.id] = [
                {
                    "role": m.role,
                    "content": m.content,
                    "timestamp": m.created_at
                }
                for m in messages
            ]
    
    def add_short_term(self, message: Dict[str, Any]):
        """Add message to current conversation"""
        self.short_term_memory.append(message)
        
        # Extract and store facts
        if message["role"] == "user":
            self.extract_facts(message["content"])
    
    def extract_facts(self, text: str):
        """Extract key facts from conversation"""
        # Use NLP to identify dates, entities, issues
        facts = {
            "dates": self.find_dates(text),
            "entities": self.find_entities(text),
            "issues": self.find_legal_issues(text)
        }
        self.facts.update(facts)
    
    def get_context_for_assistant(self) -> str:
        """Generate context for AI assistant"""
        context = f"""
CONVERSATION HISTORY:
{self.format_recent_messages(5)}

KEY FACTS FROM CASE:
{self.format_facts()}

PREVIOUS SESSIONS SUMMARY:
{self.summarize_previous_sessions()}
        """
        return context
    
    def format_recent_messages(self, count: int) -> str:
        """Format recent messages for context"""
        recent = self.short_term_memory[-count:]
        return "\n".join([
            f"{m['role'].upper()}: {m['content'][:200]}..."
            for m in recent
        ])
    
    def format_facts(self) -> str:
        """Format extracted facts"""
        return json.dumps(self.facts, indent=2, default=str)
    
    def summarize_previous_sessions(self) -> str:
        """Summarize key points from previous conversations"""
        summary = []
        for conv_id, messages in self.long_term_memory.items():
            if len(messages) > 0:
                first = messages[0]["timestamp"]
                summary.append(f"Session from {first}: {len(messages)} messages")
        return "\n".join(summary)
```

---

### DAY 4: LEGAL COMPLIANCE FRAMEWORK

#### Task 1: Compliance Service (1.5 hours)

**File: `backend/app/services/compliance_service.py`** (120 lines)
```python
from typing import Dict, List, Tuple
from enum import Enum

class ComplianceLevel(Enum):
    FULL_COMPLIANCE = "full_compliance"
    PARTIAL_COMPLIANCE = "partial_compliance"
    NON_COMPLIANT = "non_compliant"

class ComplianceService:
    """Manages legal compliance across jurisdictions"""
    
    JURISDICTION_REQUIREMENTS = {
        "US_CA": {
            "requires_disclaimer": True,
            "requires_gdpr_mention": False,
            "ai_bias_audit_required": True,
            "requires_data_deletion": True,
            "max_retention_days": 2555,
            "laws": ["California Tenant Rights", "California CCPA"]
        },
        "US_NY": {
            "requires_disclaimer": True,
            "requires_gdpr_mention": False,
            "ai_bias_audit_required": False,
            "requires_data_deletion": True,
            "max_retention_days": 2555,
            "laws": ["NY Tenant Rights", "NY Housing Laws"]
        },
        "EU_UK": {
            "requires_disclaimer": True,
            "requires_gdpr_mention": True,
            "ai_bias_audit_required": False,
            "requires_data_deletion": True,
            "max_retention_days": 365,
            "laws": ["GDPR", "UK Tenant Rights"]
        }
    }
    
    STANDARD_DISCLAIMERS = {
        "ai_not_legal_advice": "This AI system provides legal information, not legal advice. Always consult a licensed attorney.",
        "ai_accuracy": "AI systems may make errors. Verify all information independently.",
        "no_attorney_privilege": "Communications with this AI are NOT protected by attorney-client privilege.",
        "no_work_product": "This system does NOT create work product immunity.",
        "data_collected": "Your data will be collected and may be used to improve the system.",
        "encryption": "Your conversations are encrypted but not unbreakable."
    }
    
    async def check_jurisdiction_compliance(self, jurisdiction: str) -> Tuple[ComplianceLevel, List[str]]:
        """Check compliance requirements for jurisdiction"""
        if jurisdiction not in self.JURISDICTION_REQUIREMENTS:
            return ComplianceLevel.NON_COMPLIANT, ["Unknown jurisdiction"]
        
        reqs = self.JURISDICTION_REQUIREMENTS[jurisdiction]
        issues = []
        
        # Check requirements (implementation per jurisdiction)
        if reqs["requires_disclaimer"] and not self.has_disclaimers():
            issues.append("Missing required disclaimers")
        
        if reqs["requires_gdpr_mention"]:
            issues.append("GDPR compliance required")
        
        level = ComplianceLevel.FULL_COMPLIANCE if not issues else ComplianceLevel.PARTIAL_COMPLIANCE
        return level, issues
    
    def has_disclaimers(self) -> bool:
        """Check if all required disclaimers are shown"""
        # Implementation checks UI for disclaimers
        pass
    
    async def log_compliance_check(self, user_id: str, jurisdiction: str, result: str):
        """Log compliance checks for audit"""
        # Save to database for audit trail
        pass
    
    async def get_required_disclaimers(self, jurisdiction: str) -> List[str]:
        """Get disclaimers required for jurisdiction"""
        reqs = self.JURISDICTION_REQUIREMENTS.get(jurisdiction, {})
        disclaimers = []
        
        for key, value in reqs.items():
            if value is True and key in self.STANDARD_DISCLAIMERS:
                disclaimers.append(self.STANDARD_DISCLAIMERS[key])
        
        return disclaimers
```

#### Task 2: Create Legal Pages (1.5 hours)

**Files to Create:**
- `legal/DISCLAIMERS.md` (50 lines)
- `legal/PRIVACY_POLICY.md` (100 lines)
- `legal/TERMS_OF_SERVICE.md` (120 lines)
- `frontend/src/pages/Disclaimers.tsx` (80 lines)
- `frontend/src/pages/PrivacyPolicy.tsx` (60 lines)

---

### DAY 5: WEB3 IDENTITY & ENCRYPTION

#### Task: Web3 Identity Integration (2 hours)

**File: `backend/app/services/web3_identity.py`** (130 lines)
```python
from typing import Dict, Optional
from web3 import Web3
from eth_account import Account
from cryptography.fernet import Fernet
import json

class Web3Identity:
    """Manages Web3 identity and encryption for users"""
    
    def __init__(self, private_key: str, contract_address: str):
        self.w3 = Web3(Web3.HTTPProvider(os.getenv("BLOCKCHAIN_RPC_URL")))
        self.account = Account.from_key(private_key)
        self.contract_address = contract_address
        
    async def register_tenant_domain(self, user_id: str, domain_name: str) -> Dict:
        """Register .tenant domain for user"""
        # Call smart contract to mint NFT
        # Returns domain info
        pass
    
    async def verify_identity(self, address: str) -> bool:
        """Verify user owns tenant domain"""
        # Check smart contract for domain ownership
        pass
    
    def generate_encryption_key(self) -> str:
        """Generate encryption key for user"""
        key = Fernet.generate_key()
        return key.decode()
    
    def encrypt_conversation(self, message: str, encryption_key: str) -> str:
        """Encrypt conversation with user's key"""
        fernet = Fernet(encryption_key.encode())
        encrypted = fernet.encrypt(message.encode())
        return encrypted.decode()
    
    def decrypt_conversation(self, encrypted_message: str, encryption_key: str) -> str:
        """Decrypt conversation with user's key"""
        fernet = Fernet(encryption_key.encode())
        decrypted = fernet.decrypt(encrypted_message.encode())
        return decrypted.decode()
```

---

### DAY 6: PERSONAL AI ASSISTANT

#### Task: Personal AI System (2.5 hours)

**File: `backend/app/services/personal_ai_assistant.py`** (150 lines)
```python
from typing import Dict, Any
import json

class PersonalAIAssistant:
    """Personal AI assistant with persistent memory"""
    
    def __init__(self, user_id: str, case_id: str, llm, db, memory_service):
        self.user_id = user_id
        self.case_id = case_id
        self.llm = llm
        self.db = db
        self.memory = memory_service
        self.system_prompt = ""
        
    async def initialize(self):
        """Load user context and memory"""
        await self.memory.load_memory()
        self.system_prompt = self.generate_system_prompt()
    
    def generate_system_prompt(self) -> str:
        """Generate dynamic system prompt with user context"""
        # Load case information
        case = self.db.query(Case).filter(Case.id == self.case_id).first()
        
        prompt = f"""
You are a Personal Legal AI Assistant for a tenant.

TENANT CONTEXT:
- Name: {case.tenant_name if case else "Anonymous"}
- Case Type: {case.case_type if case else "Unknown"}
- Case Status: {case.status if case else "New"}

CASE TIMELINE:
{self.format_timeline(case.timeline if case else [])}

APPLICABLE LAWS:
{self.format_laws(case.applicable_laws if case else [])}

PREVIOUS CONVERSATION SUMMARY:
{self.memory.summarize_previous_sessions()}

YOUR ROLE:
1. Provide legal information (NOT legal advice)
2. Remember all previous conversations
3. Reference applicable laws and precedents
4. Suggest next steps in the case process
5. Remind user to consult with licensed attorney
6. Maintain empathy and professionalism

IMPORTANT DISCLAIMERS:
- You are NOT the attorney
- This is NOT legal advice
- Consult a licensed attorney before taking action
- Your communications are NOT privileged
- Conversations are stored and encrypted
"""
        return prompt
    
    async def chat(self, user_message: str) -> Dict[str, Any]:
        """Process user message with full context"""
        # Add to short-term memory
        self.memory.add_short_term({
            "role": "user",
            "content": user_message
        })
        
        # Get context
        context = self.memory.get_context_for_assistant()
        
        # Build prompt
        full_prompt = f"{self.system_prompt}\n\n{context}\n\nUSER: {user_message}"
        
        # Get response
        response = await self.llm.apredict(full_prompt)
        
        # Add to memory
        self.memory.add_short_term({
            "role": "assistant",
            "content": response
        })
        
        return {
            "status": "success",
            "message": response,
            "memory_context": context[:500]  # Preview
        }
    
    def format_timeline(self, timeline: List) -> str:
        """Format case timeline for context"""
        return "\n".join([f"- {e['date']}: {e['event']}" for e in timeline])
    
    def format_laws(self, laws: List) -> str:
        """Format applicable laws for context"""
        return "\n".join([f"- {law['name']}: {law['summary']}" for law in laws])
```

---

### DAY 7: INTEGRATION & TESTING

#### Task 1: API Endpoints (1.5 hours)

**File: `backend/app/api/chat_routes.py`** (100 lines)
```python
from fastapi import APIRouter, WebSocket, Depends
from pydantic import BaseModel
import asyncio

router = APIRouter(prefix="/api/chat", tags=["chat"])

class MessageRequest(BaseModel):
    conversation_id: str
    case_id: str
    message: str

class MessageResponse(BaseModel):
    status: str
    message: str
    agent_used: str
    timestamp: str

@router.post("/send")
async def send_message(req: MessageRequest, user=Depends(get_current_user)) -> MessageResponse:
    """Send message to personal AI assistant"""
    service = ChatService(llm, db, orchestrator)
    result = await service.send_message(
        req.conversation_id,
        user.id,
        req.message,
        req.case_id
    )
    return result

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, user=Depends(get_current_user)):
    """WebSocket for real-time chat"""
    await websocket.accept()
    
    while True:
        data = await websocket.receive_json()
        result = await chat_service.send_message(
            data["conversation_id"],
            user.id,
            data["message"],
            data["case_id"]
        )
        await websocket.send_json(result)

@router.get("/conversations/{case_id}")
async def get_conversations(case_id: str, user=Depends(get_current_user)):
    """Get all conversations for case"""
    conversations = db.query(Conversation).filter(
        Conversation.case_id == case_id,
        Conversation.user_id == user.id
    ).all()
    return conversations

@router.get("/messages/{conversation_id}")
async def get_messages(conversation_id: str, user=Depends(get_current_user)):
    """Get all messages in conversation"""
    messages = db.query(Message).filter(
        Message.conversation_id == conversation_id
    ).order_by(Message.created_at).all()
    return messages
```

#### Task 2: Frontend Chat Component (1.5 hours)

**File: `frontend/src/components/ChatInterface.tsx`** (150 lines)
```typescript
import React, { useState, useEffect, useRef } from 'react';
import { chatService } from '../services/chatService';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  agent?: string;
}

export const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date().toISOString()
    };

    setMessages([...messages, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await chatService.sendMessage({
        message: input,
        caseId: 'current_case_id',
        conversationId: 'current_conversation_id'
      });

      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: response.message,
        timestamp: new Date().toISOString(),
        agent: response.agent_used
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="messages">
        {messages.map(msg => (
          <div key={msg.id} className={`message message-${msg.role}`}>
            <div className="message-content">{msg.content}</div>
            {msg.agent && <small className="agent-tag">{msg.agent}</small>}
            <small className="timestamp">{new Date(msg.timestamp).toLocaleTimeString()}</small>
          </div>
        ))}
        {loading && <div className="message message-assistant">Thinking...</div>}
        <div ref={messagesEndRef} />
      </div>
      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder="Ask me about your case..."
          disabled={loading}
        />
        <button onClick={handleSendMessage} disabled={loading}>Send</button>
      </div>
    </div>
  );
};
```

---

#### Task 3: Testing Suite (1 hour)

**File: `backend/tests/test_agents.py`** (80 lines)
```python
import pytest
from app.agents.case_orchestrator import CaseOrchestrator
from app.agents.intake_bot import IntakeBotAgent

@pytest.mark.asyncio
async def test_intake_agent():
    """Test intake bot agent"""
    llm = MockLLM()
    agent = IntakeBotAgent(llm, "test_case_id")
    
    result = await agent.execute("I live at 123 Main St and have mold issues")
    
    assert result["status"] == "success"
    assert "extracted_data" in result
    assert result["next_question"] is not None

@pytest.mark.asyncio
async def test_case_orchestrator():
    """Test case orchestrator routing"""
    llm = MockLLM()
    orchestrator = CaseOrchestrator("test_case_id")
    
    intake_agent = IntakeBotAgent(llm, "test_case_id")
    orchestrator.register_agent("intake", intake_agent)
    
    result = await orchestrator.route_to_agent("intake", "Test input")
    assert result["status"] == "success"

@pytest.mark.asyncio
async def test_chat_service():
    """Test chat service"""
    service = ChatService(llm, db, orchestrator)
    
    result = await service.send_message(
        "conv_123",
        "user_123",
        "What are my rights?",
        "case_123"
    )
    
    assert result["status"] == "success"
    assert "message" in result
    assert "agent_used" in result
```

---

## 📦 DELIVERABLES BY END OF WEEK 1

### Code
- ✅ Base agent architecture (BaseAgent, CaseOrchestrator)
- ✅ 8 specialized agents (all coded)
- ✅ Chat service with persistence
- ✅ AI memory system
- ✅ Personal AI assistant
- ✅ Web3 identity integration
- ✅ Compliance service
- ✅ Chat API endpoints
- ✅ React chat component
- ✅ Test suite

### Configuration
- ✅ Updated .env.example with all options
- ✅ Privacy & anonymity settings
- ✅ Compliance requirements
- ✅ Agent configuration

### Documentation
- ✅ API documentation
- ✅ Agent architecture docs
- ✅ Privacy policy
- ✅ Terms of service
- ✅ Disclaimers

### Testing
- ✅ Unit tests for all agents
- ✅ Integration tests
- ✅ Chat service tests
- ✅ Web3 tests

---

## ✅ SUCCESS CRITERIA

By end of Week 1:
- [ ] Ai swarm agents operational
- [ ] Chat interface accepting messages
- [ ] Conversations persisting
- [ ] User identity preserved
- [ ] Legal disclaimers shown
- [ ] Privacy options working
- [ ] Tests passing (80%+ coverage)
- [ ] Documentation complete

---

## 📞 NEXT STEPS

**Immediate**: Pick one developer to start with Day 1 tasks
**Blocked by**: Approval to proceed + LangChain/OpenAI API keys

**Questions**:
1. Should we use GPT-4, Claude 3, or both?
2. How many agents to implement Day 1? (All 8 or prioritize?)
3. Database ready (PostgreSQL with Pgvector)?
4. Development environment setup complete?

