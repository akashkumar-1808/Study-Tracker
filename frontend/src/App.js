import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from './components/ui/sonner';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import HabitsTable from './pages/HabitsTable';
import Layout from './components/Layout';
import AIAssistantPanel from './components/AIAssistantPanel';
import './App.css';

const ProtectedRoute = ({ children }) => {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="font-sans text-base text-zinc-600">Loading...</p>
      </div>
    );
  }

  return token ? children : <Navigate to="/" replace />;
};

const AppContent = () => {
  const { token } = useAuth();
  const [isAIPanelOpen, setIsAIPanelOpen] = useState(false);

  return (
    <>
      <Routes>
        <Route path="/" element={token ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Layout onOpenAI={() => setIsAIPanelOpen(true)}>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/habits"
          element={
            <ProtectedRoute>
              <Layout onOpenAI={() => setIsAIPanelOpen(true)}>
                <HabitsTable />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <AIAssistantPanel isOpen={isAIPanelOpen} onClose={() => setIsAIPanelOpen(false)} />
      <Toaster position="top-right" />
    </>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;