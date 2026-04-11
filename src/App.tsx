import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Study from './pages/Study';
import Dictation from './pages/Dictation';
import Review from './pages/Review';
import Exam from './pages/Exam';
import Speaking from './pages/Speaking';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="lc" element={<Study type="LC" />} />
              <Route path="rc" element={<Study type="RC" />} />
              <Route path="dictation" element={<Dictation />} />
              <Route path="speaking" element={<Speaking />} />
              <Route path="review" element={<Review />} />
              <Route path="exam" element={<Exam />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
