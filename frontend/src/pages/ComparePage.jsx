import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { compareDocumentsApi } from '../services/api';
import { generateComparisonPdf } from '../utils/pdfGenerator';

const COMPARE_PERSONAS = [
  { id: 'business', title: 'General Business & Commercial' },
  { id: 'contractor', title: 'Contractor / Service Provider' },
  { id: 'client', title: 'Client / Buyer / Customer' },
  { id: 'employee', title: 'Employee / Executive' },
  { id: 'software', title: 'Software / IP Vendor' },
];

const LOADING_STAGES = [
  'Extracting text from Document A & Document B...',
  'AI analyzing semantic & legal contractual differences...',
  'Evaluating liability shifts & risk alterations...',
  'Compiling structured differential comparison report...',
];

export default function ComparePage() {
  const { user, token, isAuthenticated, openAuthModal } = useAuth();
  const navigate = useNavigate();

  const userTier = (user?.subscription?.tier || 'free').toLowerCase();
  const isPaidUser = isAuthenticated && (userTier === 'pro' || userTier === 'premium');

  // File states
  const [fileA, setFileA] = useState(null);
  const [fileB, setFileB] = useState(null);
  const [fileErrorA, setFileErrorA] = useState(null);
  const [fileErrorB, setFileErrorB] = useState(null);
  const [persona, setPersona] = useState('General Business & Commercial');

  // Comparison execution states
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStageIndex, setLoadingStageIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState(null);
  const [comparisonResult, setComparisonResult] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');

  const fileInputRefA = useRef(null);
  const fileInputRefB = useRef(null);

  // File selection validators
  const handleFileChange = (e, target) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.name.toLowerCase().endsWith('.pdf')) {
      if (target === 'A') setFileErrorA('Please select a valid PDF document.');
      else setFileErrorB('Please select a valid PDF document.');
      return;
    }

    if (selected.size > 25 * 1024 * 1024) {
      if (target === 'A') setFileErrorA('File size exceeds 25 MB limit.');
      else setFileErrorB('File size exceeds 25 MB limit.');
      return;
    }

    if (target === 'A') {
      setFileA(selected);
      setFileErrorA(null);
    } else {
      setFileB(selected);
      setFileErrorB(null);
    }
  };

  // Trigger comparison analysis
  const handleCompareClick = async () => {
    if (!isPaidUser) {
      if (!isAuthenticated) {
        openAuthModal('login');
      } else {
        navigate('/subscriptions');
      }
      return;
    }

    if (!fileA || !fileB) {
      setErrorMessage('Please upload both Document A (Base) and Document B (Revised).');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setLoadingStageIndex(0);

    const interval = setInterval(() => {
      setLoadingStageIndex((prev) => (prev < LOADING_STAGES.length - 1 ? prev + 1 : prev));
    }, 2800);

    try {
      const data = await compareDocumentsApi(token, {
        fileA,
        fileB,
        persona,
        language: 'en',
      });

      clearInterval(interval);
      setIsLoading(false);
      setComparisonResult(data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      clearInterval(interval);
      setIsLoading(false);
      console.error('[Document Comparison Error]:', err);
      setErrorMessage(
        err.message || 'Failed to complete document comparison. Please verify files and try again.'
      );
    }
  };

  const handleExportPdf = async () => {
    if (!comparisonResult) return;
    try {
      await generateComparisonPdf(comparisonResult);
    } catch (err) {
      console.error('[PDF Export Error]:', err);
    }
  };

  const handleReset = () => {
    setComparisonResult(null);
    setFileA(null);
    setFileB(null);
    setErrorMessage(null);
  };

  // Filter material changes based on user selection
  const filteredChanges = (comparisonResult?.materialChanges || []).filter((change) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'high') return change.riskLevel?.toLowerCase() === 'high';
    if (activeFilter === 'modified') return change.changeType?.toLowerCase() === 'modified';
    if (activeFilter === 'added') return change.changeType?.toLowerCase() === 'added';
    if (activeFilter === 'removed') return change.changeType?.toLowerCase() === 'removed';
    return true;
  });

  return (
    <div className="flex-1 py-10 sm:py-16 lg:py-20 relative overflow-hidden bg-[#08090c]">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-indigo-600/15 via-sky-500/10 to-transparent blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute top-1/3 left-1/4 w-80 h-80 bg-indigo-900/10 blur-[110px] pointer-events-none rounded-full" />

      {/* Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative space-y-10">
        
        {/* Top Breadcrumb */}
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Back to LegalLens Overview</span>
          </Link>

          <span className="font-mono text-[11px] text-zinc-500">
            Feature: Semantic Contract Comparison & Differential Analysis
          </span>
        </div>

        {/* ---------------------------------------------------- */}
        {/* FREE / UNPAID USER LOCKED EXPERIENCE */}
        {/* ---------------------------------------------------- */}
        {!isPaidUser && (
          <div className="rounded-3xl bg-zinc-950/80 border border-indigo-500/30 p-8 sm:p-12 shadow-2xl backdrop-blur-2xl relative overflow-hidden text-center space-y-6">
            <div className="absolute -top-24 -right-24 w-72 h-72 bg-indigo-600/20 blur-3xl pointer-events-none rounded-full" />
            
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-sky-500/20 border border-indigo-500/40 flex items-center justify-center mx-auto shadow-inner text-2xl">
              🔒
            </div>

            <div className="space-y-3 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider">
                <span>Premium Feature</span>
                <span>•</span>
                <span>Pro & Premium Plans</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Document Comparison
              </h1>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                Compare two legal contracts side-by-side to identify meaningful contractual modifications, hidden liability shifts, deleted protective terms, and newly added clauses with AI intelligence.
              </p>
            </div>

            {/* Feature Highlights Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto pt-4 text-left">
              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/[0.06] space-y-1.5">
                <div className="text-indigo-400 font-bold text-sm">⚖️ Semantic Legal Diff</div>
                <p className="text-xs text-zinc-400">
                  Identifies actual legal risk and liability shifts rather than superficial character changes.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/[0.06] space-y-1.5">
                <div className="text-amber-400 font-bold text-sm">⚠️ Risk Shift Scoring</div>
                <p className="text-xs text-zinc-400">
                  Calculates overall risk delta and flags high-risk alterations across contracts.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/[0.06] space-y-1.5">
                <div className="text-emerald-400 font-bold text-sm">📄 Export Comparison PDF</div>
                <p className="text-xs text-zinc-400">
                  Download a publication-grade color PDF comparison report for client or counsel review.
                </p>
              </div>
            </div>

            {/* CTA Button */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
              {isAuthenticated ? (
                <Link
                  to="/subscriptions"
                  className="w-full sm:w-auto px-8 py-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-600 hover:from-indigo-500 hover:to-sky-500 shadow-lg shadow-indigo-600/30 transition-all transform active:scale-98 border border-indigo-400/40 inline-flex items-center justify-center gap-2.5"
                >
                  <svg className="w-5 h-5 text-indigo-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>Upgrade to Compare (From ₹499/mo)</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="w-full sm:w-auto px-8 py-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-600 hover:from-indigo-500 hover:to-sky-500 shadow-lg shadow-indigo-600/30 transition-all transform active:scale-98 border border-indigo-400/40 inline-flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <span>Log In / Register to Unlock</span>
                </button>
              )}

              <Link
                to="/upload"
                className="w-full sm:w-auto px-6 py-4 rounded-xl text-sm font-semibold text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 transition-colors"
              >
                Analyze Single Document (Free)
              </Link>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* PRO / PREMIUM COMPARISON INTERFACE */}
        {/* ---------------------------------------------------- */}
        {isPaidUser && !comparisonResult && (
          <div className="space-y-8 animate-in fade-in duration-300">
            
            {/* Header Title */}
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
                <span>{user?.subscription?.tierName || 'Pro'} Plan Active</span>
                <span>•</span>
                <span>Document Comparison</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Compare Two Legal Contracts
              </h1>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                Upload the original base draft and the revised draft to detect material legal alterations, added liabilities, and counter-proposals.
              </p>
            </div>

            {/* Error Notification */}
            {errorMessage && (
              <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs sm:text-sm flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span>{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Dual Upload Grid (Document A vs Document B) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Document A Upload Card */}
              <div className="rounded-3xl bg-zinc-950/70 border border-white/[0.08] p-6 sm:p-8 space-y-4 shadow-xl backdrop-blur-xl hover:border-zinc-700/80 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 flex items-center justify-center font-bold text-xs">
                      A
                    </span>
                    <span className="text-sm font-bold text-white uppercase tracking-wider">
                      Document A (Original / Base)
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500">Base Draft</span>
                </div>

                <input
                  ref={fileInputRefA}
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => handleFileChange(e, 'A')}
                  className="hidden"
                />

                {fileA ? (
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-indigo-500/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-indigo-950/60 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                        📄
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{fileA.name}</p>
                        <p className="text-xs text-zinc-400 font-mono">
                          {(fileA.size / (1024 * 1024)).toFixed(2)} MB • PDF
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFileA(null)}
                      className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded bg-red-950/30 border border-red-500/20"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRefA.current?.click()}
                    className="border-2 border-dashed border-zinc-800 hover:border-indigo-500/50 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-zinc-900/30 hover:bg-zinc-900/50 space-y-2"
                  >
                    <div className="text-2xl">📥</div>
                    <p className="text-xs sm:text-sm font-semibold text-zinc-200">
                      Click to upload Document A
                    </p>
                    <p className="text-[11px] text-zinc-500">PDF up to 25 MB</p>
                  </div>
                )}

                {fileErrorA && (
                  <p className="text-xs text-red-400">{fileErrorA}</p>
                )}
              </div>

              {/* Document B Upload Card */}
              <div className="rounded-3xl bg-zinc-950/70 border border-white/[0.08] p-6 sm:p-8 space-y-4 shadow-xl backdrop-blur-xl hover:border-zinc-700/80 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-500/30 text-sky-300 flex items-center justify-center font-bold text-xs">
                      B
                    </span>
                    <span className="text-sm font-bold text-white uppercase tracking-wider">
                      Document B (Revised / Counterpart)
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500">New Revision</span>
                </div>

                <input
                  ref={fileInputRefB}
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => handleFileChange(e, 'B')}
                  className="hidden"
                />

                {fileB ? (
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-sky-500/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-sky-950/60 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                        📄
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{fileB.name}</p>
                        <p className="text-xs text-zinc-400 font-mono">
                          {(fileB.size / (1024 * 1024)).toFixed(2)} MB • PDF
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFileB(null)}
                      className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded bg-red-950/30 border border-red-500/20"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRefB.current?.click()}
                    className="border-2 border-dashed border-zinc-800 hover:border-sky-500/50 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-zinc-900/30 hover:bg-zinc-900/50 space-y-2"
                  >
                    <div className="text-2xl">📥</div>
                    <p className="text-xs sm:text-sm font-semibold text-zinc-200">
                      Click to upload Document B
                    </p>
                    <p className="text-[11px] text-zinc-500">PDF up to 25 MB</p>
                  </div>
                )}

                {fileErrorB && (
                  <p className="text-xs text-red-400">{fileErrorB}</p>
                )}
              </div>

            </div>

            {/* Persona Perspective Options */}
            <div className="rounded-3xl bg-zinc-950/70 border border-white/[0.08] p-6 sm:p-8 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Evaluation Perspective
              </label>
              <div className="flex flex-wrap gap-2.5">
                {COMPARE_PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPersona(p.title)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      persona === p.title
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-800'
                    }`}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Compare Action Button */}
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={handleCompareClick}
                disabled={isLoading || !fileA || !fileB}
                className="group inline-flex items-center justify-center gap-3 px-10 py-4 w-full sm:w-auto rounded-xl font-bold text-base text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-600 hover:from-indigo-500 hover:to-sky-500 shadow-[0_0_35px_rgba(99,102,241,0.45)] hover:shadow-[0_0_45px_rgba(99,102,241,0.65)] transition-all duration-300 transform active:scale-98 border border-indigo-400/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
                    <span>Compare Documents</span>
                    <svg className="w-4 h-4 text-indigo-200 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </button>
            </div>

          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* COMPARISON RESULTS DASHBOARD */}
        {/* ---------------------------------------------------- */}
        {isPaidUser && comparisonResult && (
          <div className="space-y-10 animate-in fade-in duration-300">
            
            {/* Header & Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-zinc-800/80">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
                    Differential Comparison
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Analysis Complete
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  {comparisonResult.summary?.headline || 'Contract Comparison Report'}
                </h1>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-zinc-400 font-mono">
                  <span>Doc A: <strong className="text-zinc-200">{comparisonResult.documentA?.name}</strong></span>
                  <span>vs</span>
                  <span>Doc B: <strong className="text-zinc-200">{comparisonResult.documentB?.name}</strong></span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 shadow-sm transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Download Comparison PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 shadow-md transition-all cursor-pointer"
                >
                  <span>Compare New Documents</span>
                </button>
              </div>
            </div>

            {/* Executive Comparison Summary Card */}
            <div className="rounded-3xl bg-zinc-950/70 border border-white/[0.08] p-6 sm:p-8 space-y-6 shadow-2xl backdrop-blur-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-white tracking-tight uppercase">
                    Risk Shift Assessment
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Evaluation of contractual changes from Document A to Document B.
                  </p>
                </div>

                {/* Risk Shift Badge */}
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-sm">
                  <span>⚠️</span>
                  <span>{comparisonResult.summary?.overallRiskShift || 'Moderate Risk Shift'}</span>
                </div>
              </div>

              {/* Overview Text */}
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                {comparisonResult.summary?.overview}
              </p>

              {/* Key Takeaways */}
              {Array.isArray(comparisonResult.summary?.keyTakeaways) && comparisonResult.summary.keyTakeaways.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-zinc-800/60">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    Key Differences & Insights
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {comparisonResult.summary.keyTakeaways.map((takeaway, idx) => (
                      <div key={idx} className="p-3.5 rounded-2xl bg-zinc-900/50 border border-white/[0.05] text-xs text-zinc-300 flex items-start gap-2.5">
                        <span className="text-indigo-400 font-bold shrink-0">•</span>
                        <span>{takeaway}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Statistics Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 text-center space-y-1">
                <div className="text-2xl font-black text-white">
                  {comparisonResult.statistics?.totalChanges || comparisonResult.materialChanges?.length || 0}
                </div>
                <div className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">Total Changes</div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-red-500/20 text-center space-y-1">
                <div className="text-2xl font-black text-red-400">
                  {comparisonResult.statistics?.highRiskChanges || 0}
                </div>
                <div className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">High Risk Changes</div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-indigo-500/20 text-center space-y-1">
                <div className="text-2xl font-black text-indigo-400">
                  {comparisonResult.statistics?.addedClausesCount || 0}
                </div>
                <div className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">Added Clauses</div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-amber-500/20 text-center space-y-1">
                <div className="text-2xl font-black text-amber-400">
                  {comparisonResult.statistics?.removedClausesCount || 0}
                </div>
                <div className="text-[11px] text-zinc-400 uppercase tracking-wider font-mono">Removed Clauses</div>
              </div>
            </div>

            {/* Material Changes Filter Tabs */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  Material Contractual Differences ({filteredChanges.length})
                </h2>
                
                <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
                  {[
                    { id: 'all', label: 'All Changes' },
                    { id: 'high', label: 'High Risk Only' },
                    { id: 'modified', label: 'Modified' },
                    { id: 'added', label: 'Added' },
                    { id: 'removed', label: 'Removed' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        activeFilter === tab.id
                          ? 'bg-indigo-600 text-white font-semibold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Changes List */}
              <div className="space-y-4">
                {filteredChanges.length === 0 ? (
                  <div className="p-8 text-center text-zinc-500 rounded-2xl bg-zinc-950/40 border border-zinc-800">
                    No changes matching the selected filter.
                  </div>
                ) : (
                  filteredChanges.map((change, idx) => {
                    const isHighRisk = change.riskLevel?.toLowerCase() === 'high';
                    return (
                      <div
                        key={change.id || idx}
                        className={`rounded-3xl bg-zinc-950/70 border p-6 sm:p-8 space-y-5 backdrop-blur-xl transition-all ${
                          isHighRisk
                            ? 'border-red-500/30 hover:border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.1)]'
                            : 'border-white/[0.08] hover:border-zinc-700/80'
                        }`}
                      >
                        {/* Card Top Row */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                                isHighRisk
                                  ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                                  : 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
                              }`}
                            >
                              {change.riskLevel || 'Moderate'} Risk
                            </span>

                            <span className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                              {change.changeType || 'Modified'}
                            </span>

                            <span className="text-xs text-zinc-500 font-mono">
                              {change.category}
                            </span>
                          </div>

                          <div className="text-xs font-mono font-bold text-white">
                            {change.clauseRef}
                          </div>
                        </div>

                        {/* What Changed Headline */}
                        <div className="space-y-1">
                          <h3 className="text-base font-bold text-white">
                            {change.whatChanged}
                          </h3>
                          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                            {change.plainLanguage}
                          </p>
                        </div>

                        {/* Side-by-Side Excerpts (Document A vs Document B) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                          
                          {/* Document A Excerpt */}
                          <div className="p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800/80 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono">
                              <span>DOCUMENT A (ORIGINAL)</span>
                              <span className="text-zinc-600">Base</span>
                            </div>
                            <p className="text-xs text-zinc-300 font-mono leading-relaxed italic">
                              {change.docAExcerpt ? `"${change.docAExcerpt}"` : '(Clause was not present in Document A)'}
                            </p>
                          </div>

                          {/* Document B Excerpt */}
                          <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-500/20 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-indigo-400 font-mono">
                              <span>DOCUMENT B (REVISED)</span>
                              <span className="text-indigo-500">New Draft</span>
                            </div>
                            <p className="text-xs text-zinc-200 font-mono leading-relaxed italic">
                              {change.docBExcerpt ? `"${change.docBExcerpt}"` : '(Clause removed in Document B)'}
                            </p>
                          </div>

                        </div>

                        {/* Why It Matters */}
                        {change.whyItMatters && (
                          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 flex items-start gap-2.5">
                            <span className="text-amber-400 font-bold shrink-0">⚠️ Why It Matters:</span>
                            <span className="text-amber-200/90">{change.whyItMatters}</span>
                          </div>
                        )}

                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Actionable Recommendations & Counter-Proposals */}
            {Array.isArray(comparisonResult.actionableRecommendations) && comparisonResult.actionableRecommendations.length > 0 && (
              <div className="rounded-3xl bg-zinc-950/70 border border-white/[0.08] p-6 sm:p-8 space-y-6 shadow-2xl backdrop-blur-2xl">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-white tracking-tight uppercase">
                    Strategic Counter-Proposals & Negotiation Advice
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Recommended positions to mitigate unfavorable modifications before contract execution.
                  </p>
                </div>

                <div className="space-y-4">
                  {comparisonResult.actionableRecommendations.map((rec, i) => (
                    <div key={rec.id || i} className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs sm:text-sm font-bold text-white">
                          {i + 1}. {rec.title}
                        </h4>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-500/20 text-indigo-300">
                          {rec.priority || 'Action'} Priority
                        </span>
                      </div>

                      {rec.counterProposal && (
                        <div className="p-3 rounded-xl bg-zinc-950/80 border border-indigo-500/20 text-xs text-indigo-200 font-mono">
                          <strong className="text-indigo-400 block mb-1">Suggested Counter-Clause:</strong>
                          "{rec.counterProposal}"
                        </div>
                      )}

                      {rec.rationale && (
                        <p className="text-xs text-zinc-400">
                          <strong>Rationale:</strong> {rec.rationale}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
