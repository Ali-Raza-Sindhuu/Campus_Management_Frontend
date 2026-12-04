import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { QueryClientProvider } from '@tanstack/react-query';
import { store } from '@/store';
import { queryClient } from '@/lib/queryClient';
import { ThemeProvider } from '@/lib/theme-provider';
import { Toaster } from 'sonner';
import App from './App';
import '@fontsource-variable/montserrat';
import './index.css';

const fontPreconnect = document.createElement('link');
fontPreconnect.rel = 'preconnect';
fontPreconnect.href = 'https://fonts.googleapis.com';
document.head.appendChild(fontPreconnect);
const fontPreconnectStatic = document.createElement('link');
fontPreconnectStatic.rel = 'preconnect';
fontPreconnectStatic.href = 'https://fonts.gstatic.com';
fontPreconnectStatic.crossOrigin = 'anonymous';
document.head.appendChild(fontPreconnectStatic);
const fontStylesheet = document.createElement('link');
fontStylesheet.rel = 'stylesheet';
fontStylesheet.href = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap';
document.head.appendChild(fontStylesheet);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <BrowserRouter>
            <App />
            <Toaster position="top-right" richColors closeButton toastOptions={{ className: 'font-sans' }} />
          </BrowserRouter>
        </ThemeProvider>
      </QueryClientProvider>
    </Provider>
  </StrictMode>,
);
