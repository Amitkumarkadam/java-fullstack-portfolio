import React, { useState, useRef, useEffect } from 'react';
import { InputBase, Box, IconButton, Tooltip } from '@mui/material';
import { Search as SearchIcon, Close as CloseIcon } from '@mui/icons-material';

export default function SearchBar({ value, onChange, placeholder = 'Search notes…' }) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  // Keyboard shortcut: Ctrl+K or /
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey && e.key === 'k') || (e.key === '/' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA')) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        background: focused ? 'rgba(108, 99, 255, 0.08)' : 'rgba(255,255,255,0.04)',
        border: `1.5px solid ${focused ? 'rgba(108,99,255,0.6)' : 'rgba(255,255,255,0.08)'}`,
        borderRadius: 3,
        px: 1.5,
        py: 0.5,
        transition: 'all 0.22s ease',
        boxShadow: focused ? '0 0 0 3px rgba(108,99,255,0.12)' : 'none',
        width: '100%',
      }}
    >
      <SearchIcon sx={{ color: focused ? 'primary.main' : 'text.secondary', mr: 1, fontSize: 20 }} />
      <InputBase
        inputRef={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        fullWidth
        inputProps={{ 'aria-label': 'search notes' }}
        sx={{ fontSize: '0.95rem', color: 'text.primary' }}
      />
      {value && (
        <Tooltip title="Clear">
          <IconButton size="small" onClick={() => onChange('')} sx={{ color: 'text.secondary', ml: 0.5 }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );
}
