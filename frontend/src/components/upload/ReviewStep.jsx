import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SUPPORTED_LANGUAGES } from '../../constants/languages';
import { PERSONA_OPTIONS } from '../../constants/upload';
import { analyzeDocument } from '../../services/api';

function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

const LOADING_STAGES = [
  'Extracting & indexing document text...',
  'AI evaluating legal risks & clauses...',
  'Generating plain-language breakdown & recommendations...',
  'Structuring verified legal intelligence dashboard...',
];

export default function ReviewStep({
  file,
  persona,
  customPersona,
  language,
  onGoToStep,
}) {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStageIndex, setLoadingStageIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState(null);

  // Advance loading stage text smoothly while awaiting Gemini response
  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(() => {
      setLoadingStageIndex((prev) => (prev < LOADING_STAGES.length - 1 ? prev + 1 : prev));
    }, 2400);
    return () => clearInterval(interval);
  }, [isLoading]);

  // Lookups
  const personaObj = PERSONA_OPTIONS.find((p) => p.id === persona) || {
    title: persona || 'Not specified',
    subtitle: 'Custom Perspective',
    description: '',
  };

  const languageObj = SUPPORTED_LANGUAGES.find((l) => l.code === language) || {
    label: language,
    nativeLabel: '',
    flag: '🌐',
  };

  const handleAnalyzeClick = async () => {
    if (!file) return;

    setIsLoading(true);
    setErrorMessage(null);
    setLoadingStageIndex(0);

    try {
      const realAnalysisData = await analyzeDocument({
        file,
        persona,
        customPersona,
        language,
      });

      setIsLoading(false);
      navigate('/analysis', {
        state: {
          analysis: realAnalysisData,
          isRealAi: true,
        },
      });
    } catch (err) {
      console.error('[Document Analysis Failed]:', err);
      setIsLoading(false);
      setErrorMessage(
        err.message || 'Analysis could not be completed. Please verify the document and try again.'
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Step Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Review & Configure Analysis
        </h2>
        <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
          Verify your document parameters, perspective, and output language before initiating the real AI analysis pipeline.
        </p>
      </div>

      {/* Error Banner if analysis fails */}
      {errorMessage && (
        <div
          role="alert"
          className="max-w-3xl mx-auto p-5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs sm:text-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="flex-1 space-y-1">
              <span className="font-bold text-red-300 block text-sm sm:text-base">
                Analysis could not be completed
              </span>
              <p className="text-red-200/90 leading-relaxed">
                {errorMessage}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-red-500/20">
            <button
              type="button"
              onClick={() => onGoToStep(1)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-zinc-300 hover:text-white bg-zinc-900 border border-zinc-700/80 transition-colors cursor-pointer"
            >
              Choose Different PDF
            </button>
            <button
              type="button"
              onClick={handleAnalyzeClick}
              className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-500 shadow-md transition-all cursor-pointer"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Review Summary Grid */}
      <div className="max-w-3xl mx-auto space-y-4">
        
        {/* Row 1: Document Details */}
        <div className="rounded-2xl bg-zinc-900/40 border border-white/[0.08] p-5 sm:p-6 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-zinc-700/80 transition-colors">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-red-950/50 border border-red-500/30 flex items-center justify-center shrink-0">
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 13h6m-6 4h4" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mb-0.5">
                01 • Selected Document
              </div>
              <div className="text-sm sm:text-base font-bold text-white truncate" title={file?.name}>
                {file?.name || 'No file selected'}
              </div>
              <div className="text-xs text-zinc-400 font-mono mt-0.5">
                {formatFileSize(file?.size || 0)} • Validated PDF
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onGoToStep(1)}
            className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-indigo-300 hover:text-white bg-indigo-950/40 hover:bg-indigo-900/60 border border-indigo-500/30 transition-colors self-start sm:self-center cursor-pointer disabled:opacity-40"
          >
            Change
          </button>
        </div>

        {/* Row 2: Persona Details */}
        <div className="rounded-2xl bg-zinc-900/40 border border-white/[0.08] p-5 sm:p-6 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-zinc-700/80 transition-colors">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-indigo-950/50 border border-indigo-500/30 flex items-center justify-center shrink-0">
              <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mb-0.5">
                02 • Analysis Perspective
              </div>
              <div className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <span>{personaObj.title}</span>
                {persona === 'other' && customPersona && (
                  <span className="text-xs font-normal text-indigo-300 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-500/30">
                    "{customPersona}"
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-400 mt-0.5 truncate">
                {personaObj.description || personaObj.subtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onGoToStep(2)}
            className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-indigo-300 hover:text-white bg-indigo-950/40 hover:bg-indigo-900/60 border border-indigo-500/30 transition-colors self-start sm:self-center cursor-pointer disabled:opacity-40"
          >
            Change
          </button>
        </div>

        {/* Row 3: Language Details */}
        <div className="rounded-2xl bg-zinc-900/40 border border-white/[0.08] p-5 sm:p-6 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-zinc-700/80 transition-colors">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-sky-950/50 border border-sky-500/30 flex items-center justify-center shrink-0 text-2xl">
              {languageObj.flag}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mb-0.5">
                03 • Output Language
              </div>
              <div className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <span>{languageObj.label}</span>
                {languageObj.nativeLabel && (
                  <span className="text-xs font-normal text-zinc-400 font-sans">
                    ({languageObj.nativeLabel})
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Plain-language briefings & clause breakdowns will be rendered in {languageObj.label}.
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onGoToStep(3)}
            className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-indigo-300 hover:text-white bg-indigo-950/40 hover:bg-indigo-900/60 border border-indigo-500/30 transition-colors self-start sm:self-center cursor-pointer disabled:opacity-40"
          >
            Change
          </button>
        </div>

      </div>

      {/* Prominent Analyze Document Button Action */}
      <div className="max-w-3xl mx-auto flex flex-col items-center pt-4">
        <button
          type="button"
          onClick={handleAnalyzeClick}
          disabled={isLoading || !file}
          className="group relative inline-flex items-center justify-center gap-3 px-10 py-4 w-full sm:w-auto rounded-xl font-bold text-base text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-600 hover:from-indigo-500 hover:to-sky-500 shadow-[0_0_35px_rgba(99,102,241,0.45)] hover:shadow-[0_0_45px_rgba(99,102,241,0.65)] transition-all duration-300 transform active:scale-98 border border-indigo-400/40 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <div className="flex items-center gap-3">
              <svg className="animate-spin w-5 h-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <span>{LOADING_STAGES[loadingStageIndex]}</span>
            </div>
          ) : (
            <>
              {/* Sparkle / Lens Icon */}
              <svg className="w-5 h-5 text-indigo-200 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>Analyze Document</span>
              <svg className="w-4 h-4 text-indigo-200 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
              </svg>
            </>
          )}
        </button>

        <p className="mt-3 text-xs text-zinc-500 text-center font-mono">
          {isLoading
            ? 'Processing in-memory • Secure analysis via AI pipeline'
            : 'Initiates real AI extraction and legal risk analysis'}
        </p>
      </div>
    </div>
  );
}
