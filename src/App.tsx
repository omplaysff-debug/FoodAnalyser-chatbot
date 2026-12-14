import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import { AuthProvider } from './context/AuthContext';
import About from './pages/About';
import Analyze from './pages/Analyze';
import Chatbot from './pages/Chatbot';
import Compare from './pages/Compare';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import Login from './pages/Login';
import Results from './pages/Results';
import Signup from './pages/Signup';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard & Overview',
  '/analyze': 'Food Label Scanner',
  '/compare': 'Product Comparison',
  '/chat': 'FoodLens AI Assistant',
  '/history': 'Analysis History',
  '/about': 'About FoodLens AI',
  '/login': 'Sign In',
  '/signup': 'Create Account',
};

function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const pageTitle = location.pathname.startsWith('/results/')
    ? 'Ingredient & Nutrition Report'
    : ROUTE_TITLES[location.pathname] || 'FoodLens AI';

  return (
    <div className="min-h-screen flex bg-[#F7FAF7] text-[#0F2417]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          pageTitle={pageTitle}
        />

        <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/dashboard" element={<Navigate to="/" replace />} />
            <Route path="/analyze" element={<Analyze />} />
            <Route path="/results/:id" element={<Results />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/chat" element={<Chatbot />} />
            <Route path="/history" element={<History />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
