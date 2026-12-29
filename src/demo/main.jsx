import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { HashRouter, Navigate, Route, Routes, useMatch } from 'react-router-dom';
import { CssBaseline, Fab, ThemeProvider } from '@mui/material';
import DarkIcon from '@mui/icons-material/DarkMode';
import LightIcon from '@mui/icons-material/LightMode';
import { FormBuilderModule, formBuilderReducer } from '../features/formBuilder';
import { createAppTheme } from '../theme/muiTheme';
import { useHostThemeMode } from '../theme/useHostThemeMode';
import '../theme/gofox-text-theme.css';
import '../theme/host-theme-dark.css';

const store = configureStore({ reducer: { formBuilder: formBuilderReducer } });
const themes = { light: createAppTheme('light'), dark: createAppTheme('dark') };

/** The editor has its own sun/moon switch. */
function OutsideEditor({ children }) {
  return useMatch('/forms/:formId') ? null : children;
}

function App() {
  const [mode, toggle] = useHostThemeMode();
  return (
    <ThemeProvider theme={themes[mode]}>
      <CssBaseline />
      <HashRouter>
        <Routes>
          <Route path="/forms/*" element={<FormBuilderModule />} />
          <Route path="*" element={<Navigate to="/forms" replace />} />
        </Routes>
        {/* Remove this button if your CRM controls the theme. */}
        <OutsideEditor>
          <Fab size="small" onClick={toggle} aria-label={mode === 'dark' ? 'Use light theme' : 'Use dark theme'}
            sx={{ position: 'fixed', right: 16, bottom: 16 }}>
            {mode === 'dark' ? <LightIcon fontSize="small" /> : <DarkIcon fontSize="small" />}
          </Fab>
        </OutsideEditor>
      </HashRouter>
    </ThemeProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <App />
  </Provider>,
);
