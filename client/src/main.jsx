import React from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import App from './App';
import './index.css';
import { configureNotifications } from "./lib/notifications";
import { AuthProvider } from './context/AuthContext';

configureNotifications();

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const tree = (
  <AuthProvider>
    <App />
  </AuthProvider>
);

createRoot(document.getElementById('root')).render(
  googleClientId ? <GoogleOAuthProvider clientId={googleClientId}>{tree}</GoogleOAuthProvider> : tree
);
