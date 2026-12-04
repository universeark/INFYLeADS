import React, { useEffect, useState } from 'react';
import { Inbox, Send, Sparkles, UserCheck } from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, Button, Card, EmptyState, PageTitle } from '../components/ui/Primitives';

export const InboxPage: React.FC = () => {
  const { threads, sendThreadReply } = useApp();
  const [selectedId, setSelectedId] = useState(threads[0]?.id || '');
  const activeThread = threads.find((t) => t.id === selectedId) || threads[0];
  const [draft, setDraft] = useState(activeThread?.ai_draft_reply || '');

  useEffect(() => {
    if (activeThread) {
      setDraft(activeThread.ai_draft_reply || '');
    }
  }, [activeThread?.id]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim()) return;
    sendThreadReply(activeThread.id, draft.trim());
    setDraft('');
  };

  if (threads.length === 0) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">Unified Reply Inbox</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Chatwoot-inspired 3-column inbox with AI sentiment classification and Sellbird reply drafting.
          </p>
        </div>
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title="Inbox is empty"
          description="Replies from your approved outreach sequences and connected mailboxes will appear here."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageTitle
        title="Unified Reply"
        accent="inbox"
        subtitle="3-column omnichannel inbox with AI sentiment classification and smart reply drafting."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Column 1: Conversation List */}
        <Card className="lg:col-span-4 divide-y divide-[var(--border-subtle)] overflow-hidden">
          {threads.map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => setSelectedId(t.id)}
              className={`w-full p-3.5 text-left transition-colors cursor-pointer ${
                activeThread?.id === t.id
                  ? 'bg-[var(--accent-soft)]'
                  : 'hover:bg-[var(--bg-hover)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {t.contact_name}
                </span>
                <Badge variant={t.sentiment === 'positive' ? 'success' : 'default'}>
                  {t.sentiment}
                </Badge>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">{t.company_name}</p>
              <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                {t.last_message_preview}
              </p>
            </button>
          ))}
        </Card>

        {/* Column 2: Message Thread + Reply Box */}
        <Card className="lg:col-span-5 flex flex-col justify-between p-4 min-h-[420px]">
          {activeThread && (
            <>
              <div>
                <div className="border-b border-[var(--border-subtle)] pb-3">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    {activeThread.subject}
                  </h2>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {activeThread.contact_name} &lt;{activeThread.contact_email}&gt;
                  </p>
                </div>

                <div className="my-4 space-y-3 max-h-60 overflow-y-auto pr-1">
                  {activeThread.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3 text-xs ${
                        m.sender === 'me'
                          ? 'ml-8 bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'mr-8 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                    >
                      <p className="leading-relaxed">{m.body}</p>
                      <p className="mt-1 text-[10px] text-[var(--text-muted)]">{m.timestamp}</p>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSend} className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)]">
                    <Sparkles className="h-3 w-3" /> InfinityLeads AI Draft (Editable)
                  </span>
                  <button
                    type="button"
                    onClick={() => setDraft(activeThread.ai_draft_reply)}
                    className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Regenerate
                  </button>
                </div>
                <textarea
                  aria-label="Reply message draft"
                  rows={3}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm">
                    <Send className="h-3.5 w-3.5" /> Approve & Send Reply
                  </Button>
                </div>
              </form>
            </>
          )}
        </Card>

        {/* Column 3: Contact Context */}
        <Card className="lg:col-span-3 p-4 space-y-4">
          {activeThread && (
            <>
              <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    {activeThread.contact_name}
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {activeThread.company_name}
                  </p>
                </div>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Sentiment:</span>
                  <Badge variant="success">{activeThread.sentiment}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Channel:</span>
                  <span className="capitalize text-[var(--text-primary)]">
                    {activeThread.channel}
                  </span>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-[11px] text-[var(--text-secondary)]">
                  Auto-paused active outreach sequence upon reply detection.
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
};
