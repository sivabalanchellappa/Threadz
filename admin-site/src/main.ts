import React from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import './react-admin.css';
import App from './App';
createRoot(document.getElementById('app')!).render(<React.StrictMode><App /></React.StrictMode>);