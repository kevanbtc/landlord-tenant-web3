# 🎯 QUICK IMPLEMENTATION REFERENCE

**Quick Start Guide for Developers**  
**Last Updated**: November 6, 2025

---

## 📁 File Structure Overview

```
legal-ai-swarm/
├── supabase/
│   ├── migrations/
│   │   ├── 20250106_create_roles_infrastructure.sql
│   │   ├── 20250106_create_ai_chatbot_tables.sql
│   │   ├── 20250106_create_ai_swarm_orchestration.sql
│   │   └── 20250106_create_compliance_framework.sql
│   └── functions/
│       └── ai-chat/
│           └── index.ts
├── src/
│   ├── types/
│   │   └── roles.ts
│   ├── contexts/
│   │   └── RoleContext.tsx
│   ├── components/
│   │   ├── RoleComponents.tsx
│   │   └── AIChatbot.tsx
│   └── services/
│       └── AIChatsService.ts
└── documentation/
    └── PHASE_1_4_COMPLETE_IMPLEMENTATION.md
```

---

## 🚀 5-Minute Quick Setup

### Step 1: Deploy Migrations
```bash
# Using Supabase CLI
cd supabase
supabase migration up

# Or manually paste into Supabase SQL Editor
# supabase/migrations/20250106_create_roles_infrastructure.sql
# supabase/migrations/20250106_create_ai_chatbot_tables.sql
# supabase/migrations/20250106_create_ai_swarm_orchestration.sql
# supabase/migrations/20250106_create_compliance_framework.sql
```

### Step 2: Deploy Edge Function
```bash
supabase functions deploy ai-chat
```

### Step 3: Copy TypeScript Files
```bash
# Copy to your project
cp src/types/roles.ts your-project/src/types/
cp src/contexts/RoleContext.tsx your-project/src/contexts/
cp src/components/RoleComponents.tsx your-project/src/components/
cp src/components/AIChatbot.tsx your-project/src/components/
cp src/services/AIChatsService.ts your-project/src/services/
```

### Step 4: Install Dependency
```bash
npm install lucide-react
```

### Step 5: Wrap App with RoleProvider
```tsx
// src/main.tsx or src/App.tsx
import { RoleProvider } from './contexts/RoleContext';

export default function App() {
  return (
    <RoleProvider>
      {/* Your app components */}
    </RoleProvider>
  );
}
```

**Done! ✅**

---

## 💡 Common Usage Patterns

### 1. Check if User Can Access Feature
```tsx
import { useRole } from './contexts/RoleContext';

function MyComponent() {
  const { canAccess } = useRole();
  
  if (!canAccess('ai_chatbot', 'use')) {
    return <p>You don't have access to this feature.</p>;
  }
  
  return <div>Chat Interface Here</div>;
}
```

### 2. Protect Route by Role
```tsx
import { withRoleProtection } from './contexts/RoleContext';
import { UserRole } from './types/roles';

const AdminPanel = () => <div>Admin content</div>;

export const ProtectedAdminPanel = withRoleProtection(
  AdminPanel,
  [UserRole.ADMIN]
);
```

### 3. Create New Conversation
```tsx
import AIChatsService from './services/AIChatsService';

const conversation = await AIChatsService.createConversation(
  userId,
  tenantDomainId,
  caseId,
  'Case Discussion'
);
```

### 4. Send Message to Chatbot
```tsx
const message = await AIChatsService.addMessage(
  conversationId,
  'user',
  'What are my tenant rights?',
  undefined,
  undefined,
  { file_url: 'evidence.pdf' }
);
```

### 5. Get User Context for AI
```tsx
const context = await AIChatsService.getUserContext(userId, tenantDomainId);
console.log(context.extractedFacts);
console.log(context.recentCases);
```

### 6. Check Jurisdiction Compliance
```tsx
const { data } = await supabase.rpc('check_jurisdiction_compliance', {
  user_id: userId,
  jurisdiction_code: 'US_CA',
  resource_type: 'ai_chatbot'
});

if (data.is_compliant) {
  // User can use feature
} else {
  console.log('Missing agreements:', data.missing_agreements);
}
```

### 7. Start AI Swarm Task
```tsx
const { data: task } = await supabase.rpc('create_swarm_task', {
  case_id: caseId,
  user_id: userId,
  task_type: 'full_case_analysis',
  workflow_id: 'workflow_full_case_analysis_v1'
});

// Task created with ID: task.task_id
```

### 8. Grant User Role (Admin Only)
```tsx
import { useRole } from './contexts/RoleContext';
import { UserRole } from './types/roles';

function AdminRoleManagement() {
  const { grantRole, hasRole } = useRole();
  
  if (!hasRole(UserRole.ADMIN)) {
    return <p>Not authorized</p>;
  }
  
  const handleGrantLawyer = async (userId: string) => {
    try {
      await grantRole(userId, UserRole.LAWYER);
      alert('Role granted successfully');
    } catch (error) {
      console.error('Failed to grant role:', error);
    }
  };
  
  return (
    <button onClick={() => handleGrantLawyer(someUserId)}>
      Grant Lawyer Role
    </button>
  );
}
```

---

## 🛠️ Component Integration Examples

### Full Page: Cases with Chat
```tsx
import { AIChatbot } from './components/AIChatbot';
import { CaseList } from './components/CaseList';

export function CasePage() {
  const caseId = 'case_123';
  const userId = 'user_456';
  const tenantDomainId = 'domain_789';

  return (
    <div className="flex gap-4">
      <div className="flex-1">
        <CaseList />
      </div>
      <div className="w-96">
        <AIChatbot
          caseId={caseId}
          userId={userId}
          tenantDomainId={tenantDomainId}
          compact={true}
        />
      </div>
    </div>
  );
}
```

### Floating Chat Widget
```tsx
import { FloatingChatWidget } from './components/AIChatbot';

export function App() {
  return (
    <>
      {/* Your app */}
      <FloatingChatWidget
        userId={userId}
        tenantDomainId={tenantDomainId}
        caseId={caseId}
      />
    </>
  );
}
```

### Role Badge
```tsx
import { RoleBadge } from './components/RoleComponents';
import { UserRole } from './types/roles';

export function UserProfile() {
  return (
    <div>
      <h1>User Profile</h1>
      <RoleBadge role={UserRole.LAWYER} size="lg" showDescription={true} />
    </div>
  );
}
```

### Admin Role Management
```tsx
import { RoleGrantForm, UserRolesDisplay } from './components/RoleComponents';

export function UserManagement() {
  const userId = 'user_123';
  const email = 'user@example.com';
  const roles = ['tenant', 'paralegal'];
  const primaryRole = 'paralegal';

  return (
    <div className="space-y-6">
      <UserRolesDisplay
        userId={userId}
        email={email}
        roles={roles}
        primaryRole={primaryRole}
      />
      
      <RoleGrantForm
        userId={userId}
        currentRoles={roles}
        onGrantRole={async (role) => {
          // Grant role logic
        }}
        onRevokeRole={async (role) => {
          // Revoke role logic
        }}
      />
    </div>
  );
}
```

---

## 📊 Database Query Examples

### Get All User Roles
```sql
SELECT * FROM user_roles WHERE user_id = $1;
```

### Get User With Roles
```sql
SELECT u.id, u.email, u.primary_role,
       jsonb_agg(ur.role) as roles
FROM users u
LEFT JOIN user_roles ur ON u.id = ur.user_id
WHERE u.id = $1
GROUP BY u.id;
```

### Get Conversation History
```sql
SELECT * FROM ai_messages
WHERE conversation_id = $1
ORDER BY created_at ASC;
```

### Get Active Swarm Tasks
```sql
SELECT * FROM ai_swarm_tasks
WHERE user_id = $1 AND status != 'completed'
ORDER BY created_at DESC;
```

### Check User Jurisdiction
```sql
SELECT * FROM user_jurisdiction_verification
WHERE user_id = $1 AND is_verified = TRUE;
```

---

## 🔍 Troubleshooting

### RLS Policy Blocking Access
**Problem**: Getting permission denied errors

**Solution**:
```sql
-- Check if RLS is enabled
SELECT schemaname, tablename 
FROM pg_tables 
WHERE rowsecurity = true;

-- Check policies
SELECT * FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'user_roles';
```

### Edge Function Not Working
**Problem**: 500 errors from edge function

**Solution**:
```bash
# Check logs
supabase functions show ai-chat

# Redeploy
supabase functions deploy ai-chat --force
```

### Roles Not Appearing
**Problem**: User role not showing in query results

**Solution**:
```sql
-- Ensure trigger is working
SELECT * FROM user_roles WHERE user_id = 'user_id_here';

-- Manually add role if needed
INSERT INTO user_roles (user_id, role) 
VALUES ('user_id_here', 'tenant')
ON CONFLICT (user_id, role) DO NOTHING;
```

### No Compliance Rules Found
**Problem**: Jurisdiction compliance checks returning empty

**Solution**:
```sql
-- Check if jurisdiction exists
SELECT * FROM supported_jurisdictions WHERE code = 'US_CA';

-- Check if rules are inserted
SELECT * FROM jurisdiction_compliance_rules 
WHERE jurisdiction_id IN (
  SELECT id FROM supported_jurisdictions WHERE code = 'US_CA'
);
```

---

## 🧪 Testing Checklist

- [ ] Run migrations successfully
- [ ] Deploy edge function
- [ ] Create test user
- [ ] Assign tenant role
- [ ] Create conversation
- [ ] Send test message
- [ ] Check message in database
- [ ] Verify RLS policies working
- [ ] Test admin role grant/revoke
- [ ] Check jurisdiction compliance
- [ ] Test swarm task creation
- [ ] Verify audit logging
- [ ] Test UI components render
- [ ] Verify chat widget appears
- [ ] Test role protection on routes

---

## 📈 Performance Optimization

### Add Indexes
```sql
-- Already included in migrations, but verify
CREATE INDEX idx_ai_messages_conversation_id ON ai_messages(conversation_id);
CREATE INDEX idx_user_jurisdiction_verification_user_id ON user_jurisdiction_verification(user_id);
```

### Cache User Roles
```tsx
// In RoleContext
const [rolesCache, setRolesCache] = useState(new Map());

// Check cache before API call
const hasRole = (role: UserRole) => {
  const cached = rolesCache.get(userId);
  return cached?.includes(role) ?? false;
};
```

### Batch Compliance Checks
```tsx
// Check all requirements at once, not individually
const compliance = await supabase.rpc('check_jurisdiction_compliance', {
  user_id: userId,
  jurisdiction_code: code
});
```

---

## 🔐 Security Best Practices

✅ **Always verify roles server-side**
- Never trust client-side role checks alone
- Use RLS policies on all queries

✅ **Log all sensitive actions**
- Every role change is logged
- Every compliance check is recorded

✅ **Encrypt conversation data**
- Messages stored with encryption
- Embeddings for semantic search

✅ **Validate jurisdiction compliance**
- Check before allowing feature access
- Require user consent

---

## 📞 API Reference

### RoleContext Methods
```tsx
// Permission checking
hasRole(role: UserRole): boolean
hasAnyRole(roles: UserRole[]): boolean
hasAllRoles(roles: UserRole[]): boolean
canAccess(resource: string, action: string): boolean

// Role management (admin only)
grantRole(userId: string, role: UserRole): Promise<void>
revokeRole(userId: string, role: UserRole): Promise<void>
refetchRoles(): Promise<void>
```

### AIChatsService Methods
```tsx
// Conversation management
createConversation(...): Promise<AIConversation>
getConversations(...): Promise<AIConversation[]>
getConversation(id: string): Promise<AIConversation | null>
archiveConversation(id: string): Promise<void>
deleteConversation(id: string): Promise<void>

// Messages
getMessages(conversationId: string): Promise<AIMessage[]>
addMessage(...): Promise<AIMessage>
searchMessages(query: string): Promise<AIMessage[]>

// Context
getRecentContext(conversationId: string): Promise<AIMessage[]>
getUserContext(userId: string, domainId: string): Promise<UserAIContext>
extractContext(...): Promise<void>
updateUserContext(...): Promise<void>
```

---

**Ready to code? Start with the 5-Minute Quick Setup above! 🚀**

