// ============================================================================
// PHASE 2: AI CHATBOT - React Chat Interface Component
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import { Send, Loader, AlertCircle, Archive, Trash2, Copy, Check } from 'lucide-react';
import AIChatsService, { AIMessage, AIConversation } from '../../services/AIChatsService';

interface AIChatbotProps {
  conversationId?: string;
  caseId?: string;
  tenantDomainId: string;
  userId: string;
  onConversationCreated?: (conversation: AIConversation) => void;
  compact?: boolean;
}

export const AIChatbot: React.FC<AIChatbotProps> = ({
  conversationId,
  caseId,
  tenantDomainId,
  userId,
  onConversationCreated,
  compact = false,
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [conversation, setConversation] = useState<AIConversation | null>(null);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load initial conversation
  useEffect(() => {
    const initConversation = async () => {
      try {
        setError(null);

        let conv: AIConversation | null = null;

        if (conversationId) {
          conv = await AIChatsService.getConversation(conversationId);
        } else {
          // Create new conversation
          conv = await AIChatsService.createConversation(
            userId,
            tenantDomainId,
            caseId,
            undefined
          );
          onConversationCreated?.(conv);
        }

        setConversation(conv);

        if (conv) {
          const msgs = await AIChatsService.getMessages(conv.id, 50);
          setMessages(msgs);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load conversation');
      }
    };

    initConversation();
  }, [conversationId, userId, tenantDomainId, caseId, onConversationCreated]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-grow textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 120) + 'px';
    }
  }, [input]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!input.trim() || !conversation || loading) return;

    try {
      setLoading(true);
      setError(null);

      const userMessage = input.trim();
      setInput('');

      // Add user message
      const userMsg = await AIChatsService.addMessage(
        conversation.id,
        'user',
        userMessage
      );

      setMessages((prev) => [...prev, userMsg]);

      // TODO: Call Lovable AI API (or your chosen LLM)
      // For now, we'll simulate a response
      const assistantMsg = await AIChatsService.addMessage(
        conversation.id,
        'assistant',
        `I received your message: "${userMessage}"\n\nThis is a placeholder response. Integrate with Lovable AI or your chosen LLM to generate actual responses.`,
        'chatbot'
      );

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyMessage = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleArchiveConversation = async () => {
    if (!conversation) return;

    try {
      setLoading(true);
      await AIChatsService.archiveConversation(conversation.id);
      setConversation({ ...conversation, isArchived: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to archive conversation');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConversation = async () => {
    if (!conversation || !window.confirm('Delete this conversation?')) return;

    try {
      setLoading(true);
      await AIChatsService.deleteConversation(conversation.id);
      // Trigger parent to reload list
      window.dispatchEvent(new Event('conversationDeleted'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete conversation');
    } finally {
      setLoading(false);
    }
  };

  if (!conversation) {
    return (
      <div className={`flex items-center justify-center ${compact ? 'p-4' : 'p-8'}`}>
        <Loader className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col bg-white rounded-lg border border-gray-200 ${
        compact ? 'h-96' : 'h-full max-h-96'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h2 className="font-semibold text-gray-900">{conversation.title}</h2>
        <div className="flex gap-2">
          <button
            onClick={handleArchiveConversation}
            disabled={loading || conversation.isArchived}
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg disabled:opacity-50"
            title="Archive"
          >
            <Archive className="w-5 h-5" />
          </button>
          <button
            onClick={handleDeleteConversation}
            disabled={loading}
            className="p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 rounded-lg disabled:opacity-50"
            title="Delete"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-3 bg-red-50 border-b border-red-200 flex gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <p>No messages yet. Start typing to begin.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >
                <p className="text-sm break-words">{msg.content}</p>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="text-xs opacity-70">
                    {msg.agentType && `(${msg.agentType})`}
                  </span>
                  <button
                    onClick={() => handleCopyMessage(msg.id, msg.content)}
                    className="opacity-70 hover:opacity-100"
                    title="Copy message"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg">
              <div className="flex gap-2 items-center">
                <Loader className="w-4 h-4 animate-spin" />
                <span className="text-sm">AI is thinking...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSendMessage}
        className="p-4 border-t border-gray-200 flex gap-2"
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !loading) {
              handleSendMessage(e as any);
            }
          }}
          placeholder="Ask me anything about your case... (Shift+Enter for new line)"
          disabled={loading}
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm disabled:opacity-50"
          rows={1}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 self-end"
        >
          {loading ? (
            <Loader className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </form>
    </div>
  );
};

// ============================================================================
// Floating Chat Widget
// ============================================================================

interface FloatingChatWidgetProps {
  userId: string;
  tenantDomainId: string;
  caseId?: string;
}

export const FloatingChatWidget: React.FC<FloatingChatWidgetProps> = ({
  userId,
  tenantDomainId,
  caseId,
}) => {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 flex items-center justify-center z-40"
        title="Open chat"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      </button>

      {/* Chat Window */}
      {open && (
        <div className="fixed bottom-24 right-6 w-96 h-96 bg-white rounded-lg shadow-2xl border border-gray-200 z-40 flex flex-col">
          <AIChatbot
            conversationId={conversationId || undefined}
            caseId={caseId}
            tenantDomainId={tenantDomainId}
            userId={userId}
            onConversationCreated={(conv) => setConversationId(conv.id)}
            compact={true}
          />
        </div>
      )}
    </>
  );
};
