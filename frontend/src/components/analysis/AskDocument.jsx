import React, { useState } from 'react';
import { askDocumentQuestion } from '../../services/api';

export default function AskDocument({
  sampleQuestions = [],
  analysisContext = '',
  persona = 'General',
  language = 'en',
  fileName = 'document.pdf',
  isDemoMode = false,
}) {
  const [query, setQuery] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState('');
  const [answerData, setAnswerData] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleAsk = async (questionText) => {
    const textToAsk = questionText || query;
    if (!textToAsk.trim() || isAsking) return;

    setActiveQuestion(textToAsk);
    setErrorMessage(null);

    // If running in demo mode, show the preview notification
    if (isDemoMode) {
      setAnswerData({
        question: textToAsk,
        answer:
          'This is a preview demonstration of Document Q&A. When analyzing your uploaded PDF with a configured GEMINI_API_KEY, your question will be evaluated directly against the indexed clauses of your document.',
        isDemo: true,
      });
      return;
    }

    setIsAsking(true);
    try {
      const response = await askDocumentQuestion({
        analysisContext,
        question: textToAsk,
        persona,
        language,
        fileName,
      });
      setAnswerData(response);
    } catch (err) {
      console.error('[Ask Document Error]:', err);
      setErrorMessage(err.message || 'Failed to generate answer for this question.');
    } finally {
      setIsAsking(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAsk();
    }
  };

  return (
    <section aria-labelledby="ask-document-heading" className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <div>
            <h2 id="ask-document-heading" className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Ask Questions About This Document
            </h2>
            <p className="text-xs text-zinc-400">
              Query specific clauses, cross-examine liabilities, or seek clarification on complex contract provisions.
            </p>
          </div>
        </div>

        <span className="text-[11px] font-mono text-zinc-500 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-full self-start sm:self-auto">
          {isDemoMode ? 'Q&A Preview Mode' : 'Live Document Grounding'}
        </span>
      </div>

      {/* Main Interactive Chat Box Container */}
      <div className="rounded-3xl bg-gradient-to-b from-zinc-900/70 to-zinc-950/80 border border-white/[0.08] p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
        
        {/* Chat Input Bar */}
        <div className="relative flex items-center">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isAsking}
            placeholder="Ask anything about this document (e.g. 'Can they terminate me without pay?')..."
            className="w-full pl-12 pr-28 sm:pr-32 py-4 rounded-2xl bg-zinc-950 border border-zinc-700/80 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition-all shadow-inner disabled:opacity-50"
          />

          <button
            type="button"
            onClick={() => handleAsk()}
            disabled={isAsking || !query.trim()}
            className="absolute right-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 shadow-md shadow-indigo-600/30 transition-all active:scale-95 cursor-pointer border border-indigo-400/30 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isAsking ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <span>Analyzing...</span>
              </span>
            ) : (
              'Ask AI'
            )}
          </button>
        </div>

        {/* Sample Question Chips */}
        <div className="space-y-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold block">
            Suggested Contract Inquiries:
          </span>
          <div className="flex flex-wrap gap-2">
            {sampleQuestions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isAsking}
                onClick={() => {
                  setQuery(q);
                  handleAsk(q);
                }}
                className="px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-xs text-zinc-300 hover:text-white transition-all text-left flex items-center gap-2 cursor-pointer group active:scale-98 disabled:opacity-50"
              >
                <span className="text-indigo-400 group-hover:translate-x-0.5 transition-transform">→</span>
                <span>{q}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Error Banner if Q&A fails */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs sm:text-sm flex items-start gap-3">
            <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="flex-1">
              <span className="font-bold block mb-0.5">Could not generate answer</span>
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-xs font-mono text-zinc-400 hover:text-white px-2 py-0.5 rounded bg-zinc-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* AI Answer Bubble */}
        {answerData && (
          <div className="p-5 sm:p-6 rounded-2xl bg-zinc-950/90 border border-indigo-500/30 space-y-3 animate-in fade-in zoom-in-95 duration-200 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                <span>{answerData.isDemo ? 'Document Q&A Preview' : 'Document-Grounded Answer'}</span>
              </div>
              <button
                type="button"
                onClick={() => setAnswerData(null)}
                className="text-xs font-mono text-zinc-400 hover:text-white px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 cursor-pointer"
              >
                Dismiss
              </button>
            </div>

            <div className="text-xs text-zinc-400 font-mono">
              Inquiry: <strong className="text-zinc-200 font-sans font-semibold">"{answerData.question || activeQuestion}"</strong>
            </div>

            <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20 text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-line">
              {answerData.answer}
            </div>

            <div className="text-[11px] text-zinc-500 font-mono flex items-center justify-between pt-2 border-t border-zinc-800">
              <span>Grounded in document context</span>
              <span>Informational only • Not legal advice</span>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
