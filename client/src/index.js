import React from 'react';
import { createRoot } from 'react-dom/client';
import Main from './Main';
import { AuthProvider } from './contexts/authContext';
import './styles/main.css';
import './styles/page.css';

createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <Main />
  </AuthProvider>
);