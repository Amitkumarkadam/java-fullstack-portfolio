import React, { useState, createContext, useContext, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { Snackbar, Alert } from '@mui/material';

import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import CreateNote from './pages/CreateNote';
import NoteDetails from './pages/NoteDetails';
import EditNote from './pages/EditNote';

/* ─── MUI dark theme ──────────────────────────────────────── */
const theme = createTheme({
  palette: {
    mode: 'dark',
    primary:   { main: '#6C63FF', dark: '#5a52e0', light: '#8f89ff' },
    secondary: { main: '#FF6584' },
    info:      { main: '#43CBFF' },
    success:   { main: '#4CAF50' },
    background: {
      default: '#0F0E17',
      paper:   '#1A1929',
    },
    text: {
      primary:   '#FFFFFE',
      secondary: '#A7A9BE',
    },
    divider: 'rgba(108, 99, 255, 0.18)',
  },
  typography: {
    fontFamily: "'Inter', 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    h1: { fontFamily: "'Outfit', sans-serif", fontWeight: 800 },
    h2: { fontFamily: "'Outfit', sans-serif", fontWeight: 700 },
    h3: { fontFamily: "'Outfit', sans-serif", fontWeight: 700 },
    h4: { fontFamily: "'Outfit', sans-serif", fontWeight: 700 },
    h5: { fontFamily: "'Outfit', sans-serif", fontWeight: 600 },
    h6: { fontFamily: "'Outfit', sans-serif", fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          background: '#1A1929',
          border: '1px solid rgba(108, 99, 255, 0.18)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.36)',
          transition: 'transform 0.22s ease, box-shadow 0.22s ease',
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: '0 16px 48px rgba(108,99,255,0.22)',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '8px 20px',
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, #6C63FF 0%, #5a52e0 100%)',
          '&:hover': {
            background: 'linear-gradient(135deg, #7d75ff 0%, #6C63FF 100%)',
            boxShadow: '0 4px 20px rgba(108,99,255,0.5)',
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            background: 'rgba(255,255,255,0.04)',
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: '#6C63FF',
            },
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 6 },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
  },
});

/* ─── Notification context ────────────────────────────────── */
export const NotificationContext = createContext(null);

export const useNotification = () => useContext(NotificationContext);

function NotificationProvider({ children }) {
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  const notify = useCallback((message, severity = 'success') => {
    setSnack({ open: true, message, severity });
  }, []);

  const handleClose = (_, reason) => {
    if (reason === 'clickaway') return;
    setSnack(prev => ({ ...prev, open: false }));
  };

  return (
    <NotificationContext.Provider value={notify}>
      {children}
      <Snackbar
        open={snack.open}
        autoHideDuration={4000}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleClose} severity={snack.severity} variant="filled" sx={{ minWidth: 280 }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  );
}

/* ─── App root ────────────────────────────────────────────── */
export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <NotificationProvider>
        <Router>
          <Navbar />
          <Routes>
            <Route path="/"                   element={<Dashboard />} />
            <Route path="/create"             element={<CreateNote />} />
            <Route path="/notes/:id"          element={<NoteDetails />} />
            <Route path="/notes/:id/edit"     element={<EditNote />} />
            <Route path="*"                   element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </NotificationProvider>
    </ThemeProvider>
  );
}
