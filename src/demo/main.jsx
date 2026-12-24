import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { FormBuilderModule, formBuilderReducer } from '../features/formBuilder';

const store = configureStore({ reducer: { formBuilder: formBuilderReducer } });
const theme = createTheme({ palette: { primary: { main: '#4f46e5' } }, typography: { fontFamily: 'Inter, system-ui, sans-serif' }, shape: { borderRadius: 8 } });

createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <HashRouter>
        <Routes>
          <Route path="/forms/*" element={<FormBuilderModule />} />
          <Route path="*" element={<Navigate to="/forms" replace />} />
        </Routes>
      </HashRouter>
    </ThemeProvider>
  </Provider>,
);
