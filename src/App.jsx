import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import { ToastProvider } from './components/Admin/ui/ToastProvider';

import PublicLayout from './components/Layout/PublicLayout';
import AdminLayout from './components/Admin/AdminLayout';
import ProtectedRoute from './components/Admin/ProtectedRoute';

import PersonDetail from './components/PersonDetail/PersonDetail';
import NewsDetail from './components/NewsDetail/NewsDetail';
import { Home, About, People, News, Publications } from './pages';
import NotFound from './pages/NotFound/NotFound';

import AdminLogin from './pages/Admin/AdminLogin';
import AdminDashboard from './pages/Admin/AdminDashboard';
import AdminPeople from './pages/Admin/AdminPeople';
import AdminPublications from './pages/Admin/AdminPublications';
import AdminNews from './pages/Admin/AdminNews';
import AdminSettings from './pages/Admin/AdminSettings';
import AdminUsers from './pages/Admin/AdminUsers';

import './App.css';
import './styles/global.css';
import './styles/background.css';

function App() {
  return (
    <AuthProvider>
      <SiteSettingsProvider>
        <ToastProvider>
          <Router>
            <Routes>
              {/* Public Website */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/news" element={<News />} />
                <Route path="/news/:id" element={<NewsDetail />} />
                <Route path="/publications" element={<Publications />} />
                <Route path="/people" element={<People />} />
                <Route path="/people/:id" element={<PersonDetail />} />
                <Route path="/about" element={<About />} />
                <Route path="*" element={<NotFound />} />
              </Route>

              {/* Admin Authentication */}
              <Route path="/admin/login" element={<AdminLogin />} />

              {/* Protected Admin Dashboard */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="people" element={<AdminPeople />} />
                <Route path="publications" element={<AdminPublications />} />
                <Route path="news" element={<AdminNews />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="users" element={<AdminUsers />} />
              </Route>
            </Routes>
          </Router>
        </ToastProvider>
      </SiteSettingsProvider>
    </AuthProvider>
  );
}

export default App;
