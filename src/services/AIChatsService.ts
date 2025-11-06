// ============================================================================
// PHASE 2: AI CHATBOT SERVICE
// Handles conversation management and message processing
// ============================================================================

import { supabase } from '../lib/supabase';

export interface AIMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agentType?: string;
  tokensUsed?: number;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface AIConversation {
  id: string;
  userId: string;
  tenantDomainId?: string;
  caseId?: string;
  title?: string;
  summary?: string;
  isArchived: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface UserAIContext {
  caseCount: number;
  recentCases: any[];
  extractedFacts: Record<string, any>;
  keyDates: Record<string, any>;
  conversationHistory: AIMessage[];
  preferences: Record<string, any>;
}

/**
 * Service for managing AI chatbot conversations
 */
export class AIChatsService {
  /**
   * Create a new conversation
   */
  static async createConversation(
    userId: string,
    tenantDomainId: string,
    caseId?: string,
    title?: string
  ): Promise<AIConversation> {
    const { data, error } = await supabase
      .from('ai_conversations')
      .insert({
        user_id: userId,
        tenant_domain_id: tenantDomainId,
        case_id: caseId,
        title: title || `Conversation ${new Date().toLocaleDateString()}`,
      })
      .select()
      .single();

    if (error) throw error;

    return this.mapConversation(data);
  }

  /**
   * Get all conversations for a user
   */
  static async getConversations(
    userId: string,
    tenantDomainId?: string,
    includeArchived = false
  ): Promise<AIConversation[]> {
    let query = supabase
      .from('ai_conversations')
      .select('*')
      .eq('user_id', userId);

    if (tenantDomainId) {
      query = query.eq('tenant_domain_id', tenantDomainId);
    }

    if (!includeArchived) {
      query = query.eq('is_archived', false);
    }

    const { data, error } = await query.order('updated_at', { ascending: false });

    if (error) throw error;

    return (data || []).map((c) => this.mapConversation(c));
  }

  /**
   * Get a specific conversation
   */
  static async getConversation(conversationId: string): Promise<AIConversation | null> {
    const { data, error } = await supabase
      .from('ai_conversations')
      .select('*')
      .eq('id', conversationId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }

    return this.mapConversation(data);
  }

  /**
   * Get all messages in a conversation
   */
  static async getMessages(
    conversationId: string,
    limit = 50,
    offset = 0
  ): Promise<AIMessage[]> {
    const { data, error } = await supabase
      .from('ai_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return (data || []).map((m) => this.mapMessage(m));
  }

  /**
   * Get recent context for AI prompt injection
   */
  static async getRecentContext(
    conversationId: string,
    maxMessages = 20
  ): Promise<AIMessage[]> {
    const { data, error } = await supabase.rpc('get_recent_context', {
      conversation_id: conversationId,
      max_messages: maxMessages,
    });

    if (error) throw error;

    return (data || []).map((m) => this.mapMessage(m));
  }

  /**
   * Get user AI context for prompt injection
   */
  static async getUserContext(
    userId: string,
    tenantDomainId: string
  ): Promise<UserAIContext> {
    const { data, error } = await supabase.rpc('get_user_context_for_ai', {
      user_id: userId,
      tenant_domain_id: tenantDomainId,
    });

    if (error) throw error;

    if (!data || data.length === 0) {
      return {
        caseCount: 0,
        recentCases: [],
        extractedFacts: {},
        keyDates: {},
        conversationHistory: [],
        preferences: {},
      };
    }

    const contextData = data[0];
    return {
      caseCount: contextData.case_count || 0,
      recentCases: contextData.recent_cases || [],
      extractedFacts: contextData.extracted_facts || {},
      keyDates: contextData.key_dates || {},
      conversationHistory: (contextData.conversation_history || []).map((m: any) =>
        this.mapMessage(m)
      ),
      preferences: contextData.preferences || {},
    };
  }

  /**
   * Add a message to a conversation
   */
  static async addMessage(
    conversationId: string,
    role: 'user' | 'assistant' | 'system',
    content: string,
    agentType?: string,
    tokensUsed?: number,
    metadata?: Record<string, any>
  ): Promise<AIMessage> {
    const { data, error } = await supabase
      .from('ai_messages')
      .insert({
        conversation_id: conversationId,
        role,
        content,
        agent_type: agentType,
        tokens_used: tokensUsed,
        metadata: metadata || {},
      })
      .select()
      .single();

    if (error) throw error;

    // Update conversation timestamp
    await supabase
      .from('ai_conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    return this.mapMessage(data);
  }

  /**
   * Extract and store context from a message
   */
  static async extractContext(
    conversationId: string,
    messageId: string,
    extractions: Array<{
      type: string;
      value: string;
      confidence?: number;
    }>
  ): Promise<void> {
    const rows = extractions.map((e) => ({
      conversation_id: conversationId,
      message_id: messageId,
      extraction_type: e.type,
      value: e.value,
      confidence: e.confidence || 1.0,
    }));

    const { error } = await supabase
      .from('ai_context_extractions')
      .insert(rows);

    if (error) throw error;
  }

  /**
   * Update user AI context
   */
  static async updateUserContext(
    userId: string,
    tenantDomainId: string,
    updates: Partial<{
      preferred_communication_style: string;
      case_summary: string;
      key_dates: Record<string, any>;
      key_facts: Record<string, any>;
      preferences: Record<string, any>;
    }>
  ): Promise<void> {
    // First try to update existing record
    const { error: updateError } = await supabase
      .from('user_ai_context')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('tenant_domain_id', tenantDomainId);

    if (updateError) {
      // If not found, try to create new record
      if (updateError.code === 'PGRST116') {
        const { error: createError } = await supabase
          .from('user_ai_context')
          .insert({
            user_id: userId,
            tenant_domain_id: tenantDomainId,
            ...updates,
          });

        if (createError) throw createError;
      } else {
        throw updateError;
      }
    }
  }

  /**
   * Archive a conversation
   */
  static async archiveConversation(conversationId: string): Promise<void> {
    const { error } = await supabase
      .from('ai_conversations')
      .update({ is_archived: true })
      .eq('id', conversationId);

    if (error) throw error;
  }

  /**
   * Delete a conversation
   */
  static async deleteConversation(conversationId: string): Promise<void> {
    const { error } = await supabase
      .from('ai_conversations')
      .delete()
      .eq('id', conversationId);

    if (error) throw error;
  }

  /**
   * Get conversation summary
   */
  static async getConversationSummary(conversationId: string): Promise<{
    messageCount: number;
    latestMessageAt: string;
    hasFiles: boolean;
    estimatedTokens: number;
  }> {
    const { data, error } = await supabase.rpc('get_conversation_summary', {
      conversation_id: conversationId,
    });

    if (error) throw error;

    if (!data || data.length === 0) {
      return {
        messageCount: 0,
        latestMessageAt: new Date().toISOString(),
        hasFiles: false,
        estimatedTokens: 0,
      };
    }

    const summary = data[0];
    return {
      messageCount: summary.message_count || 0,
      latestMessageAt: summary.latest_message_at || new Date().toISOString(),
      hasFiles: summary.has_files || false,
      estimatedTokens: summary.estimated_tokens || 0,
    };
  }

  /**
   * Search messages by content
   */
  static async searchMessages(
    userId: string,
    query: string,
    limit = 10
  ): Promise<AIMessage[]> {
    const { data, error } = await supabase
      .from('ai_messages')
      .select(
        `
        id,
        conversation_id,
        role,
        content,
        agent_type,
        tokens_used,
        metadata,
        created_at
      `
      )
      .in(
        'conversation_id',
        // Get conversations for this user
        (await supabase
          .from('ai_conversations')
          .select('id')
          .eq('user_id', userId)).data?.map((c) => c.id) || []
      )
      .textSearch('content', query)
      .limit(limit);

    if (error) throw error;

    return (data || []).map((m) => this.mapMessage(m));
  }

  // ========================================================================
  // Private helper methods
  // ========================================================================

  private static mapConversation(data: any): AIConversation {
    return {
      id: data.id,
      userId: data.user_id,
      tenantDomainId: data.tenant_domain_id,
      caseId: data.case_id,
      title: data.title,
      summary: data.summary,
      isArchived: data.is_archived,
      metadata: data.metadata,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  private static mapMessage(data: any): AIMessage {
    return {
      id: data.id,
      conversationId: data.conversation_id,
      role: data.role,
      content: data.content,
      agentType: data.agent_type,
      tokensUsed: data.tokens_used,
      metadata: data.metadata,
      createdAt: data.created_at,
    };
  }
}

export default AIChatsService;
