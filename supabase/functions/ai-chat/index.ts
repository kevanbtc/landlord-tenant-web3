// ============================================================================
// PHASE 2: SUPABASE EDGE FUNCTION - AI Chat Handler
// Processes chat messages and coordinates with Lovable AI
// ============================================================================

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.0';

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const lovableApiKey = Deno.env.get('LOVABLE_API_KEY') || '';

const supabase = createClient(supabaseUrl, supabaseKey);

interface ChatRequest {
  conversationId: string;
  message: string;
  userId: string;
}

interface ChatResponse {
  success: boolean;
  message?: string;
  error?: string;
}

serve(async (req: Request) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, content-type',
      },
    });
  }

  try {
    const body = await req.json() as ChatRequest;
    const { conversationId, message, userId } = body;

    // 1. Store user message
    const { data: userMsg, error: msgError } = await supabase
      .from('ai_messages')
      .insert({
        conversation_id: conversationId,
        role: 'user',
        content: message,
      })
      .select()
      .single();

    if (msgError) throw msgError;

    // 2. Get conversation context
    const { data: contextData, error: contextError } = await supabase.rpc(
      'get_recent_context',
      {
        conversation_id: conversationId,
        max_messages: 10,
      }
    );

    if (contextError) throw contextError;

    // 3. Get user context for AI
    const conversation = await supabase
      .from('ai_conversations')
      .select('tenant_domain_id, case_id')
      .eq('id', conversationId)
      .single();

    const userContext = await supabase.rpc('get_user_context_for_ai', {
      user_id: userId,
      tenant_domain_id: conversation.data?.tenant_domain_id,
    });

    // 4. Build system prompt with context
    const systemPrompt = buildSystemPrompt(userContext.data?.[0] || {});

    // 5. Format conversation history
    const messages = formatMessages(contextData || [], systemPrompt);

    // 6. Call Lovable AI (or your chosen LLM)
    const aiResponse = await callLovableAI(messages, message);

    // 7. Store assistant response
    const { data: assistantMsg, error: assistantError } = await supabase
      .from('ai_messages')
      .insert({
        conversation_id: conversationId,
        role: 'assistant',
        content: aiResponse.content,
        agent_type: 'chatbot',
        tokens_used: aiResponse.tokens_used,
      })
      .select()
      .single();

    if (assistantError) throw assistantError;

    // 8. Extract and store context
    if (aiResponse.extractions && aiResponse.extractions.length > 0) {
      await supabase
        .from('ai_context_extractions')
        .insert(
          aiResponse.extractions.map((e: any) => ({
            conversation_id: conversationId,
            message_id: userMsg.id,
            extraction_type: e.type,
            value: e.value,
            confidence: e.confidence,
          }))
        );
    }

    // 9. Update conversation summary if needed
    const summary = await supabase.rpc('get_conversation_summary', {
      conversation_id: conversationId,
    });

    if (summary.data?.[0]?.message_count % 10 === 0) {
      await updateConversationSummary(conversationId);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: assistantMsg.content,
      } as ChatResponse),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  } catch (error) {
    console.error('Chat error:', error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      } as ChatResponse),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
});

// ============================================================================
// Helper Functions
// ============================================================================

function buildSystemPrompt(userContext: any): string {
  return `You are a personal legal AI assistant for a tenant in the Legal AI Swarm system.

USER CONTEXT:
- Active Cases: ${userContext.case_count || 0}
- Recent Cases: ${JSON.stringify(userContext.recent_cases || []).substring(0, 200)}
- Key Facts: ${JSON.stringify(userContext.extracted_facts || {}).substring(0, 200)}
- Key Dates: ${JSON.stringify(userContext.key_dates || {}).substring(0, 200)}

INSTRUCTIONS:
1. Provide helpful legal information (NOT legal advice)
2. Reference the user's specific case when relevant
3. Always remind user to consult a licensed attorney before taking action
4. Maintain consistency with previous conversation history
5. Extract and remember key facts for future reference
6. Be empathetic and professional

IMPORTANT DISCLAIMERS:
- This is NOT legal advice
- You are NOT a substitute for a licensed attorney
- Consult an attorney before taking legal action
- Communications are stored and encrypted
- Not covered by attorney-client privilege`;
}

function formatMessages(
  contextData: any[],
  systemPrompt: string
): Array<{ role: string; content: string }> {
  const messages: Array<{ role: string; content: string }> = [
    { role: 'system', content: systemPrompt },
  ];

  // Add recent conversation history
  if (Array.isArray(contextData)) {
    for (const msg of contextData) {
      messages.push({
        role: msg.role,
        content: msg.content,
      });
    }
  }

  return messages;
}

async function callLovableAI(
  messages: Array<{ role: string; content: string }>,
  userMessage: string
): Promise<{
  content: string;
  tokens_used: number;
  extractions: Array<{ type: string; value: string; confidence: number }>;
}> {
  // TODO: Implement actual Lovable AI API call
  // For now, return a placeholder response

  // Example Lovable AI implementation:
  // const response = await fetch('https://api.lovable.dev/v1/chat', {
  //   method: 'POST',
  //   headers: {
  //     'Authorization': `Bearer ${lovableApiKey}`,
  //     'Content-Type': 'application/json',
  //   },
  //   body: JSON.stringify({
  //     messages,
  //     model: 'gemini-2.5-flash',
  //     temperature: 0.7,
  //   }),
  // });

  // Placeholder response
  const tokenEstimate = Math.ceil((userMessage.length + 500) / 4);

  return {
    content: `I've received your message about your legal case. To provide the best assistance, I would need to be connected to Lovable AI or another LLM service. 

Your message: "${userMessage}"

I'm ready to help once the AI backend is configured. In the meantime, here are some general suggestions:
1. Document everything related to your case
2. Keep copies of all communications
3. Consult with a licensed attorney for legal advice
4. Use the other tools in this system to organize your evidence`,
    tokens_used: tokenEstimate,
    extractions: [
      {
        type: 'entity',
        value: 'legal_case',
        confidence: 0.9,
      },
    ],
  };
}

async function updateConversationSummary(conversationId: string): Promise<void> {
  // Get all messages for conversation
  const { data: messages } = await supabase
    .from('ai_messages')
    .select('content, role')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (!messages || messages.length === 0) return;

  // Create summary (simplified - in production use AI to generate)
  const userMessages = messages.filter((m) => m.role === 'user');
  const summary = `Conversation with ${userMessages.length} user questions. Last updated: ${new Date().toISOString()}`;

  // Update conversation
  await supabase
    .from('ai_conversations')
    .update({ summary })
    .eq('id', conversationId);
}
