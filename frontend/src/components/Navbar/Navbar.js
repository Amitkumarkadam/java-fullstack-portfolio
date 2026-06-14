import React, { useState } from 'react';
import {
  AppBar, Toolbar, Typography, Button, IconButton,
  Box, Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  useMediaQuery, useTheme, Avatar, Tooltip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  NoteAdd as NoteAddIcon,
  Dashboard as DashboardIcon,
  Notes as NotesIcon,
  Close as CloseIcon,
  AutoAwesome as AutoAwesomeIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';

const NAV_LINKS = [
  { label: 'Dashboard', path: '/',       icon: <DashboardIcon /> },
  { label: 'All Notes', path: '/',       icon: <NotesIcon /> },
];

export default function Navbar() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const theme     = useTheme();
  const isMobile  = useMediaQuery(theme.breakpoints.down('md'));
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          background: 'rgba(15, 14, 23, 0.85)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(108, 99, 255, 0.18)',
          zIndex: 1200,
        }}
      >
        <Toolbar sx={{ px: { xs: 2, md: 4 }, minHeight: { xs: 64, md: 72 } }}>
          {/* Logo */}
          <Box
            onClick={() => navigate('/')}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.2,
              cursor: 'pointer',
              flex: { xs: 1, md: 'unset' },
            }}
          >
            <Avatar
              sx={{
                width: 38,
                height: 38,
                background: 'linear-gradient(135deg, #6C63FF 0%, #43CBFF 100%)',
                boxShadow: '0 0 16px rgba(108,99,255,0.5)',
              }}
            >
              <AutoAwesomeIcon sx={{ fontSize: 20 }} />
            </Avatar>
            <Typography
              variant="h6"
              sx={{
                fontFamily: "'Outfit', sans-serif",
                fontWeight: 800,
                background: 'linear-gradient(135deg, #6C63FF, #43CBFF)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                letterSpacing: '-0.3px',
              }}
            >
              Smart Notes
            </Typography>
          </Box>

          {/* Desktop nav links */}
          {!isMobile && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 4, flex: 1 }}>
              {NAV_LINKS.map((link) => (
                <Button
                  key={link.label}
                  onClick={() => navigate(link.path)}
                  startIcon={link.icon}
                  sx={{
                    color: isActive(link.path) ? 'primary.light' : 'text.secondary',
                    background: isActive(link.path) ? 'rgba(108,99,255,0.12)' : 'transparent',
                    '&:hover': {
                      background: 'rgba(108,99,255,0.08)',
                      color: 'primary.light',
                    },
                    borderRadius: 2,
                    px: 2,
                  }}
                >
                  {link.label}
                </Button>
              ))}
            </Box>
          )}

          {/* CTA Button */}
          {!isMobile ? (
            <Tooltip title="Create a new note">
              <Button
                variant="contained"
                startIcon={<NoteAddIcon />}
                onClick={() => navigate('/create')}
                sx={{ ml: 2 }}
              >
                New Note
              </Button>
            </Tooltip>
          ) : (
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Tooltip title="New Note">
                <IconButton
                  onClick={() => navigate('/create')}
                  sx={{
                    background: 'linear-gradient(135deg, #6C63FF 0%, #5a52e0 100%)',
                    color: '#fff',
                    '&:hover': { background: 'linear-gradient(135deg, #7d75ff 0%, #6C63FF 100%)' },
                  }}
                >
                  <NoteAddIcon />
                </IconButton>
              </Tooltip>
              <IconButton
                onClick={() => setDrawerOpen(true)}
                sx={{ color: 'text.secondary' }}
              >
                <MenuIcon />
              </IconButton>
            </Box>
          )}
        </Toolbar>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: {
            width: 280,
            background: '#1A1929',
            borderLeft: '1px solid rgba(108,99,255,0.18)',
            p: 2,
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6" sx={{ fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}>
            Menu
          </Typography>
          <IconButton onClick={() => setDrawerOpen(false)} sx={{ color: 'text.secondary' }}>
            <CloseIcon />
          </IconButton>
        </Box>

        <List disablePadding>
          {NAV_LINKS.map((link) => (
            <ListItem key={link.label} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => { navigate(link.path); setDrawerOpen(false); }}
                sx={{
                  borderRadius: 2,
                  background: isActive(link.path) ? 'rgba(108,99,255,0.15)' : 'transparent',
                  color: isActive(link.path) ? 'primary.light' : 'text.secondary',
                  '&:hover': { background: 'rgba(108,99,255,0.1)', color: 'primary.light' },
                }}
              >
                <ListItemIcon sx={{ color: 'inherit', minWidth: 36 }}>{link.icon}</ListItemIcon>
                <ListItemText primary={link.label} />
              </ListItemButton>
            </ListItem>
          ))}
          <ListItem disablePadding sx={{ mt: 2 }}>
            <Button
              fullWidth
              variant="contained"
              startIcon={<NoteAddIcon />}
              onClick={() => { navigate('/create'); setDrawerOpen(false); }}
            >
              New Note
            </Button>
          </ListItem>
        </List>
      </Drawer>
    </>
  );
}
