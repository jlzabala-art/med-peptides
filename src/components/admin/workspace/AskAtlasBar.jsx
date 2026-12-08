"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useWorkspace } from './WorkspaceContext';
import { Sparkles, ArrowRight, Mic, MicOff, Layers, RefreshCw } from '@/lib/icons';
import { useVoiceDictation } from '@/hooks/useVoiceDictation';
import StatusBadge from '@/components/ui/StatusBadge';
import notifier from '@/services/NotificationService';

const PIPELINE_ACTIONS = [
  { type: 'catalog_audit', label: 'Run Catalog Audit' },
  { type: 'protocol_enrichment_scan', label: 'Scan Protocols' },
  { type: 'ask_atlas_brief', label: 'Executive Brief' },
];

export default function AskAtlasBar() {
  const { setActiveWorkspaceId } = useWorkspace();
  const [query, setQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const [launchingJob, setLaunchingJob] = useState(null);

  const voice = useVoiceDictation({
    lang: 'en-US',
    onTranscript: (chunk) => {
      setQuery((prev) => (prev ? `${prev.trimEnd()} ${chunk}` : chunk));
    },
  });

  // Poll active background job while status === 'processing'
  useEffect(() => {
    if (!activeJob?.id || activeJob.status !== 'processing') return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/ai-jobs?id=${encodeURIComponent(activeJob.id)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.job) {
          setActiveJob(data.job);
          if (data.job.status === 'completed') {
            notifier.success(`Atlas pipeline "${data.job.type}" completed.`);
          } else if (data.job.status === 'failed') {
            notifier.error(`Atlas pipeline "${data.job.type}" failed.`);
          }
        }
      } catch {
        // ignore transient poll errors
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [activeJob?.id, activeJob?.status]);

  const launchBackgroundJob = async (type, params = {}) => {
    if (launchingJob) return;
    setLaunchingJob(type);
    try {
      const res = await fetch('/api/ai-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, params }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not queue background job');
      setActiveJob(data.job);
      notifier.info(`Background job "${type}" queued. You can continue working.`);
    } catch (err) {
      notifier.error(err?.message || 'Failed to launch background pipeline');
    } finally {
      setLaunchingJob(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isProcessing) return;
    if (voice.isListening) voice.stop();

    setIsProcessing(true);
    try {
      const res = await fetch('/api/admin/ask-atlas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Ask Atlas request failed');

      if (data.workspaceId) setActiveWorkspaceId(data.workspaceId);
      setAnswer({
        text: data.answer,
        workspaceId: data.workspaceId,
        suggestedJobType: data.suggestedJobType || null,
      });
      setQuery('');
    } catch (err) {
      notifier.error(err?.message || 'Could not reach Atlas Admin intelligence');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div style={{ backgroundColor: 'var(--color-bg-app)', border: '1px solid var(--border)', borderRadius: '16px', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'white', border: '1px solid var(--border)', borderRadius: '30px', padding: '0.35rem 0.45rem 0.35rem 1.15rem', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' }}>
        <Sparkles size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
        <input
          type="text"
          placeholder={voice.isListening ? 'Listening… speak your admin query' : "Ask Atlas: 'What requires my attention today?' or 'Audit catalog'"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={isProcessing}
          style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: '0.95rem', color: 'var(--text-main)', background: 'transparent' }}
        />
        {voice.isSupported && (
          <button
            type="button"
            onClick={voice.toggle}
            disabled={isProcessing}
            aria-label={voice.isListening ? 'Stop voice dictation' : 'Start voice dictation'}
            title={voice.isListening ? 'Stop voice dictation' : 'Dictate query'}
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              backgroundColor: voice.isListening ? '#fef2f2' : 'transparent',
              color: voice.isListening ? '#dc2626' : '#5f6368',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: `1px solid ${voice.isListening ? '#fecaca' : 'transparent'}`,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            {voice.isListening ? <MicOff size={17} /> : <Mic size={17} />}
          </button>
        )}
        <button
          type="submit"
          disabled={isProcessing || !query.trim()}
          aria-label="Ask Atlas"
          style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            backgroundColor: isProcessing || !query.trim() ? '#cbd5e1' : 'var(--primary)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            cursor: isProcessing || !query.trim() ? 'default' : 'pointer',
            transition: 'all 0.2s',
            flexShrink: 0,
          }}
        >
          {isProcessing ? <RefreshCw size={17} className="animate-spin" /> : <ArrowRight size={18} />}
        </button>
      </form>

      {answer && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ fontSize: '0.84rem', color: '#0f172a', lineHeight: 1.45, flex: '1 1 240px' }}>
            {answer.text}
          </div>
          {answer.suggestedJobType && (
            <button
              type="button"
              onClick={() => launchBackgroundJob(answer.suggestedJobType)}
              disabled={Boolean(launchingJob)}
              className="gcp-btn-secondary"
              style={{ fontSize: '0.76rem', minHeight: '36px', padding: '0 12px', cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              Launch {answer.suggestedJobType.replace(/_/g, ' ')}
            </button>
          )}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Suggested:</span>
          {[
            'Which orders or prescriptions are pending?',
            'Switch to finance & revenue overview',
            'Which protocols need review?',
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setQuery(prompt)}
              style={{ border: '1px solid var(--border)', padding: '5px 12px', borderRadius: '20px', fontSize: '0.75rem', color: 'var(--text-main)', cursor: 'pointer', backgroundColor: 'white', minHeight: '32px' }}
            >
              {prompt}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Layers size={13} /> Pipelines:
          </span>
          {PIPELINE_ACTIONS.map((p) => (
            <button
              key={p.type}
              type="button"
              disabled={Boolean(launchingJob)}
              onClick={() => launchBackgroundJob(p.type)}
              style={{
                border: '1px solid #dadce0',
                backgroundColor: '#ffffff',
                color: '#5f6368',
                borderRadius: '8px',
                padding: '5px 10px',
                fontSize: '0.74rem',
                fontWeight: 600,
                cursor: launchingJob ? 'default' : 'pointer',
                minHeight: '34px',
                opacity: launchingJob === p.type ? 0.6 : 1,
              }}
            >
              {launchingJob === p.type ? 'Queuing…' : p.label}
            </button>
          ))}
        </div>
      </div>

      {activeJob && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.75rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
                Background Pipeline · {activeJob.type.replace(/_/g, ' ')}
              </span>
              <StatusBadge status={activeJob.status} />
            </div>
            <span style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#64748b' }}>
              {activeJob.progress ?? 0}%
            </span>
            <Link
              href="/admin/atlas-ai?view=jobs"
              style={{ fontSize: '0.72rem', fontWeight: 700, color: '#003666', textDecoration: 'underline' }}
            >
              View History
            </Link>
          </div>

          {Array.isArray(activeJob.steps) && activeJob.steps.length > 0 && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {activeJob.steps.map((s) => (
                <div
                  key={s.id}
                  style={{
                    fontSize: '0.72rem',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#f8fafc',
                    color: '#334155',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <StatusBadge status={s.status} />
                  <span>{s.label}</span>
                  {s.detail && <span style={{ color: '#64748b' }}>({s.detail})</span>}
                </div>
              ))}
            </div>
          )}

          {activeJob.result?.summary && (
            <div style={{ fontSize: '0.78rem', color: '#334155', lineHeight: 1.45, borderTop: '1px solid #f1f5f9', paddingTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
              {activeJob.result.summary}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
