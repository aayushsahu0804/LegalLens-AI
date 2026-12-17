import React, { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getAnalysisData } from '../constants/demoAnalysisData';
import { translateAnalysis } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { generateAnalysisPdf } from '../utils/pdfGenerator';
import AnalysisHeader from '../components/analysis/AnalysisHeader';
import RiskScoreCard from '../components/analysis/RiskScoreCard';
import ExecutiveSummary from '../components/analysis/ExecutiveSummary';
import FlaggedClauses from '../components/analysis/FlaggedClauses';
import KeyObligations from '../components/analysis/KeyObligations';
import ImportantTerms from '../components/analysis/ImportantTerms';
import RecommendedActions from '../components/analysis/RecommendedActions';
import DocumentEvidence from '../components/analysis/DocumentEvidence';
import AskDocument from '../components/analysis/AskDocument';
import AnalysisFooter from '../components/analysis/AnalysisFooter';

export default function AnalysisPage() {
  const location = useLocation();
  const { isAuthenticated, recordAnalysis } = useAuth();

  // Initial analysis from navigation state or demo fallback
  const initialAnalysis = useMemo(() => {
    if (location.state?.analysis) {
      return location.state.analysis;
    }
    return getAnalysisData(location.state || {});
  }, [location.state]);

  const initialLangCode = initialAnalysis?.language?.code || 'en';

  // Active displayed analysis and translation state
  const [displayedAnalysis, setDisplayedAnalysis] = useState(initialAnalysis);
  const [currentLanguage, setCurrentLanguage] = useState(initialLangCode);
  const [translationsCache, setTranslationsCache] = useState({
    [initialLangCode]: initialAnalysis,
  });
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState(null);

  // Sync state if location.state changes
  useEffect(() => {
    setDisplayedAnalysis(initialAnalysis);
    const lang = initialAnalysis?.language?.code || 'en';
    setCurrentLanguage(lang);
    setTranslationsCache({ [lang]: initialAnalysis });
    setTranslationError(null);
  }, [initialAnalysis]);

  // Record analysis in user history if authenticated
  useEffect(() => {
    if (isAuthenticated && initialAnalysis && !initialAnalysis.isDemoMode) {
      recordAnalysis({
        name: initialAnalysis.document?.name,
        riskScore: initialAnalysis.overallRisk?.score,
        riskLevel: initialAnalysis.overallRisk?.level,
        persona: initialAnalysis.persona?.title,
        language: initialAnalysis.language?.code,
      });
    }
  }, [isAuthenticated, initialAnalysis]);

  // In-place post-analysis language translation handler
  const handleLanguageChange = async (targetLangCode) => {
    if (targetLangCode === currentLanguage || isTranslating) return;

    // 1. Check client-side translation cache
    if (translationsCache[targetLangCode]) {
      setDisplayedAnalysis(translationsCache[targetLangCode]);
      setCurrentLanguage(targetLangCode);
      setTranslationError(null);
      return;
    }

    // 2. Call backend Gemini translation endpoint
    setIsTranslating(true);
    setTranslationError(null);

    try {
      const translatedData = await translateAnalysis({
        analysis: displayedAnalysis,
        targetLanguage: targetLangCode,
      });

      // Update displayed analysis and cache
      setDisplayedAnalysis(translatedData);
      setCurrentLanguage(targetLangCode);
      setTranslationsCache((prev) => ({
        ...prev,
        [targetLangCode]: translatedData,
      }));
    } catch (err) {
      console.error('[Post-Analysis Translation Failed]:', err);
      // Non-destructive: Preserve current displayed analysis and language
      setTranslationError(
        err.message || 'Failed to translate analysis into the selected language. Original view preserved.'
      );
    } finally {
      setIsTranslating(false);
    }
  };

  // Real Vector Color PDF report download generator
  const handleDownloadReport = async () => {
    try {
      await generateAnalysisPdf(displayedAnalysis);
    } catch (err) {
      console.error('[PDF Generation Error]:', err);
      setTranslationError(
        'Failed to generate PDF analysis report. Please try again.'
      );
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Compile full analysis context string for grounded Q&A
  const analysisContextString = useMemo(() => {
    const analysis = displayedAnalysis;
    return `Document: ${analysis.document.name}
Overall Risk: ${analysis.overallRisk.score}/100 (${analysis.overallRisk.level}) - ${analysis.overallRisk.summary}
Executive Summary: ${analysis.executiveSummary.overview}
What user is agreeing to: ${analysis.executiveSummary.whatYouAreAgreeingTo}
Key Responsibilities: ${(analysis.executiveSummary.keyResponsibilities || []).join('; ')}
Major Concerns: ${(analysis.executiveSummary.majorConcerns || []).join('; ')}
Flagged Clauses:
${(analysis.flaggedClauses || [])
  .map(
    (c) =>
      `Clause ${c.clauseNumber} (${c.title}): Risk: ${c.riskLevel}. Original: "${c.originalText}". Plain: ${c.plainLanguage}`
  )
  .join('\n')}
Obligations: ${(analysis.obligations || []).map((o) => `${o.title}: ${o.description}`).join('; ')}
`;
  }, [displayedAnalysis]);

  const analysis = displayedAnalysis;

  return (
    <div className="flex-1 py-8 sm:py-12 lg:py-16 relative overflow-hidden bg-[#08090c]">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-indigo-600/15 via-sky-500/10 to-transparent blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute top-1/3 left-1/4 w-80 h-80 bg-indigo-900/10 blur-[110px] pointer-events-none rounded-full" />
      <div className="absolute top-2/3 right-1/4 w-96 h-96 bg-amber-900/10 blur-[120px] pointer-events-none rounded-full" />

      {/* Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative space-y-10">
        
        {/* Translation Error Non-destructive Toast Banner */}
        {translationError && (
          <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs sm:text-sm flex items-start justify-between gap-3.5 backdrop-blur-md animate-in fade-in duration-200">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div className="space-y-0.5">
                <span className="font-bold text-red-300 block">Translation Notice</span>
                <p className="text-red-200/90 leading-relaxed">{translationError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTranslationError(null)}
              className="px-2 py-1 rounded bg-zinc-900/80 border border-zinc-750 text-zinc-400 hover:text-white text-xs cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Demo Mode Notice Banner - ONLY shown when running in demo fallback */}
        {analysis.isDemoMode ? (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs sm:text-sm flex items-start gap-3.5 backdrop-blur-md">
            <svg className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1 space-y-0.5">
              <span className="font-bold text-amber-300 block">
                Demonstration Mode Active
              </span>
              <p className="text-amber-200/90 leading-relaxed text-xs">
                {analysis.demoNotice} Upload a document at <a href="/upload" className="text-white underline underline-offset-2 hover:text-amber-200">/upload</a> to run a real Gemini AI analysis.
              </p>
            </div>
          </div>
        ) : (
          /* Verified AI Analysis Confirmation Badge */
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-center justify-between gap-3 backdrop-blur-md animate-in fade-in duration-300">
            <div className="flex items-center gap-2.5">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                <strong className="text-white font-medium">Real AI Analysis Verified:</strong> Extracted directly from <span className="font-mono text-emerald-300 font-semibold">{analysis.document.name}</span> via Google Gemini.
              </span>
            </div>
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/20">
              Grounded Model
            </span>
          </div>
        )}

        {/* 1. Header with Metadata, Post-Analysis Translation Selector and Actions */}
        <AnalysisHeader
          analysis={analysis}
          onDownloadReport={handleDownloadReport}
          currentLanguage={currentLanguage}
          onLanguageChange={handleLanguageChange}
          isTranslating={isTranslating}
        />

        {/* 2. Overall Risk Scorecard */}
        <RiskScoreCard
          overallRisk={analysis.overallRisk}
          isDemoMode={analysis.isDemoMode}
        />

        {/* 3. Executive Summary */}
        <ExecutiveSummary
          executiveSummary={analysis.executiveSummary}
          isDemoMode={analysis.isDemoMode}
        />

        {/* 4. Flagged Clauses */}
        <FlaggedClauses
          clauses={analysis.flaggedClauses}
          isDemoMode={analysis.isDemoMode}
        />

        {/* 5. Key Obligations */}
        <KeyObligations
          obligations={analysis.obligations}
          isDemoMode={analysis.isDemoMode}
        />

        {/* 6. Important Terms & Timeline */}
        <ImportantTerms
          importantTerms={analysis.importantTerms}
          isDemoMode={analysis.isDemoMode}
        />

        {/* 7. Recommended Actions & Counter-Proposals */}
        <RecommendedActions
          recommendedActions={analysis.recommendedActions}
          isDemoMode={analysis.isDemoMode}
        />

        {/* 8. Document-Grounded Evidence */}
        <DocumentEvidence
          evidence={analysis.evidence}
          isDemoMode={analysis.isDemoMode}
        />

        {/* 9. Ask Questions About This Document */}
        <AskDocument
          sampleQuestions={analysis.sampleQuestions}
          analysisContext={analysisContextString}
          persona={analysis.persona.title}
          language={analysis.language.code}
          fileName={analysis.document.name}
          isDemoMode={analysis.isDemoMode}
        />

        {/* 10. Footer & Privacy Notice */}
        <AnalysisFooter
          onScrollToTop={scrollToTop}
        />

      </div>
    </div>
  );
}

