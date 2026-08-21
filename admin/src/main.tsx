import React, { Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';
import './i18n'; // Initialize i18n

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <Suspense
      fallback={
        <div className="min-h-screen w-screen bg-slate-950 flex items-center justify-center text-slate-400">
          <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin mr-3" />
          <span>جارٍ تحميل الواجهة...</span>
        </div>
      }
    >
      <App />
    </Suspense>
  </React.StrictMode>
);