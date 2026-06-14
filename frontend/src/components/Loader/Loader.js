import React from 'react';
import { Box, CircularProgress, Typography, Backdrop } from '@mui/material';
import { AutoAwesome as AutoAwesomeIcon } from '@mui/icons-material';

/* ─── Full-page overlay loader ─────────────────────────────── */
export function FullLoader({ message = 'Loading…' }) {
  return (
    <Backdrop
      open
      sx={{
        zIndex: 9999,
        background: 'rgba(15, 14, 23, 0.85)',
        backdropFilter: 'blur(8px)',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <CircularProgress size={56} thickness={3} sx={{ color: '#6C63FF' }} />
      <Typography variant="body1" sx={{ color: 'text.secondary' }}>
        {message}
      </Typography>
    </Backdrop>
  );
}

/* ─── Inline loader ────────────────────────────────────────── */
export function InlineLoader({ message = 'Loading…', height = 300 }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        height,
      }}
    >
      <Box
        sx={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress size={52} thickness={2.5} sx={{ color: '#6C63FF' }} />
        <AutoAwesomeIcon sx={{ position: 'absolute', fontSize: 20, color: 'primary.main' }} />
      </Box>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {message}
      </Typography>
    </Box>
  );
}

/* ─── Skeleton card grid ───────────────────────────────────── */
export function SkeletonGrid({ count = 6 }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: 3,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <Box
          key={i}
          sx={{
            height: 220,
            borderRadius: 3,
            background: 'linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(108,99,255,0.06) 50%, rgba(255,255,255,0.04) 75%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.6s infinite',
            border: '1px solid rgba(108,99,255,0.1)',
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}
    </Box>
  );
}

/* Default export = inline loader */
export default InlineLoader;
