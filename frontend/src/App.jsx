import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthModal from './components/auth/AuthModal';
import LandingPage from './pages/LandingPage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import UploadPage from './pages/UploadPage';
import AnalysisPage from './pages/AnalysisPage';
import ComparePage from './pages/ComparePage';

function App() {
  const [currentLanguage, setCurrentLanguage] = useState('en');

  const handleLanguageChange = (langCode) => {
    setCurrentLanguage(langCode);
  };

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-[#08090c] text-zinc-100 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
          {/* Top Navigation Bar */}
          <Navbar
            currentLanguage={currentLanguage}
            onLanguageChange={handleLanguageChange}
          />

          {/* Main Routed Content */}
          <main className="flex-1 flex flex-col">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/subscriptions" element={<SubscriptionsPage />} />
              <Route
                path="/upload"
                element={
                  <UploadPage
                    currentLanguage={currentLanguage}
                    onLanguageChange={handleLanguageChange}
                  />
                }
              />
              <Route path="/analysis" element={<AnalysisPage />} />
              <Route path="/compare" element={<ComparePage />} />
              
              {/* Future Route Placeholders */}
              <Route path="/chat" element={<Navigate to="/" replace />} />
              <Route path="/profile" element={<Navigate to="/" replace />} />
              <Route path="/settings" element={<Navigate to="/" replace />} />
              
              {/* Catch-all fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          {/* Authentication Modal */}
          <AuthModal />

          {/* Footer */}
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;