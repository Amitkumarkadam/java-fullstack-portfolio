import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Typography, Button, Paper, Chip, Divider,
  IconButton, Tooltip, Skeleton,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  ArrowBack as ArrowBackIcon,
  CalendarToday as CalendarIcon,
  Update as UpdateIcon,
  Category as CategoryIcon,
  AttachFile as AttachFileIcon,
  Download as DownloadIcon,
  OpenInNew as OpenInNewIcon,
  Image as ImageIcon,
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';

import ConfirmDialog from '../../components/ConfirmDialog';
import { getNoteById, deleteNote } from '../../services/api';
import { useNotification } from '../../App';
import { CATEGORY_COLORS, formatDateTime, isImageUrl } from '../../utils/helpers';

export default function NoteDetails() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const notify     = useNotification();

  const [note,     setNote]     = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [delOpen,  setDelOpen]  = useState(false);
  const [deleting, setDeleting] = useState(false);

  /* ─── Fetch ─────────────────────────────────────────────── */
  const fetchNote = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getNoteById(id);
      setNote(data);
    } catch (err) {
      notify(err.message, 'error');
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, notify]);

  useEffect(() => { fetchNote(); }, [fetchNote]);

  /* ─── Delete ─────────────────────────────────────────────── */
  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteNote(id);
      notify(`"${note.title}" deleted`, 'success');
      navigate('/');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', background: '#0F0E17', py: 5 }}>
        <Container maxWidth="md">
          <Skeleton variant="rectangular" height={60} sx={{ borderRadius: 2, mb: 3, background: 'rgba(255,255,255,0.05)' }} />
          <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 3, background: 'rgba(255,255,255,0.04)' }} />
        </Container>
      </Box>
    );
  }

  if (!note) return null;

  const catStyle = CATEGORY_COLORS[note.category] || CATEGORY_COLORS['Other'];
  const hasImage = note.attachmentUrl && isImageUrl(note.attachmentUrl);

  return (
    <Box sx={{ minHeight: '100vh', background: '#0F0E17', py: 5 }}>
      <Container maxWidth="md">
        {/* Top bar */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(-1)}
            sx={{ color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
          >
            Back
          </Button>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Edit Note">
              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => navigate(`/notes/${id}/edit`)}
                sx={{ borderColor: 'rgba(108,99,255,0.4)', color: 'primary.light' }}
              >
                Edit
              </Button>
            </Tooltip>
            <Tooltip title="Delete Note">
              <Button
                variant="outlined"
                color="error"
                startIcon={<DeleteIcon />}
                onClick={() => setDelOpen(true)}
                sx={{ borderColor: 'rgba(244,67,54,0.4)' }}
              >
                Delete
              </Button>
            </Tooltip>
          </Box>
        </Box>

        {/* Note card */}
        <Paper
          className="fade-in-up"
          sx={{
            background: '#1A1929',
            border: '1px solid rgba(108,99,255,0.18)',
            borderRadius: 3,
            overflow: 'hidden',
          }}
        >
          {/* Attachment image preview */}
          {hasImage && (
            <Box
              component="img"
              src={note.attachmentUrl}
              alt="Note attachment"
              sx={{
                width: '100%',
                maxHeight: 320,
                objectFit: 'cover',
                display: 'block',
              }}
            />
          )}

          <Box sx={{ p: { xs: 3, md: 4 } }}>
            {/* Category badge */}
            <Chip
              icon={<CategoryIcon sx={{ fontSize: '14px !important' }} />}
              label={note.category}
              size="small"
              sx={{
                background: catStyle.bg,
                color: catStyle.color,
                border: `1px solid ${catStyle.border}`,
                fontWeight: 600,
                mb: 2,
              }}
            />

            {/* Title */}
            <Typography
              variant="h4"
              sx={{
                fontFamily: "'Outfit', sans-serif",
                fontWeight: 800,
                lineHeight: 1.3,
                mb: 2,
              }}
            >
              {note.title}
            </Typography>

            {/* Meta row */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7 }}>
                <CalendarIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Created {formatDateTime(note.createdAt)}
                </Typography>
              </Box>
              {note.updatedAt && note.updatedAt !== note.createdAt && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7 }}>
                  <UpdateIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Updated {formatDateTime(note.updatedAt)}
                  </Typography>
                </Box>
              )}
            </Box>

            <Divider sx={{ mb: 3, borderColor: 'rgba(108,99,255,0.1)' }} />

            {/* Content */}
            <Typography
              variant="body1"
              sx={{
                lineHeight: 1.9,
                color: 'text.primary',
                whiteSpace: 'pre-wrap',
                mb: 3,
              }}
            >
              {note.content}
            </Typography>

            {/* Tags */}
            {Array.isArray(note.tags) && note.tags.length > 0 && (
              <>
                <Divider sx={{ mb: 2.5, borderColor: 'rgba(108,99,255,0.1)' }} />
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1, display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Tags
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                    {note.tags.map((tag) => (
                      <Chip
                        key={tag}
                        label={`#${tag}`}
                        size="small"
                        variant="outlined"
                        sx={{
                          borderColor: 'rgba(108,99,255,0.4)',
                          color: 'primary.light',
                          fontSize: '0.78rem',
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              </>
            )}

            {/* Attachment */}
            {note.attachmentUrl && !hasImage && (
              <>
                <Divider sx={{ my: 3, borderColor: 'rgba(108,99,255,0.1)' }} />
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Attachment
                  </Typography>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      p: 2,
                      background: 'rgba(108,99,255,0.07)',
                      border: '1px solid rgba(108,99,255,0.2)',
                      borderRadius: 2,
                    }}
                  >
                    <AttachFileIcon sx={{ color: 'primary.main' }} />
                    <Typography variant="body2" sx={{ flex: 1, wordBreak: 'break-all' }}>
                      {note.attachmentUrl.split('/').pop()}
                    </Typography>
                    <Tooltip title="Open in new tab">
                      <IconButton
                        size="small"
                        component="a"
                        href={note.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{ color: 'primary.main' }}
                      >
                        <OpenInNewIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Download">
                      <IconButton
                        size="small"
                        component="a"
                        href={note.attachmentUrl}
                        download
                        sx={{ color: 'primary.main' }}
                      >
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              </>
            )}

            {/* Image attachment actions */}
            {hasImage && (
              <Box sx={{ display: 'flex', gap: 1, mt: 3 }}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<ImageIcon />}
                  component="a"
                  href={note.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ borderColor: 'rgba(108,99,255,0.4)', color: 'primary.light' }}
                >
                  View Full Image
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<DownloadIcon />}
                  component="a"
                  href={note.attachmentUrl}
                  download
                  sx={{ borderColor: 'rgba(108,99,255,0.4)', color: 'primary.light' }}
                >
                  Download
                </Button>
              </Box>
            )}
          </Box>
        </Paper>
      </Container>

      <ConfirmDialog
        open={delOpen}
        title="Delete Note"
        message={`Are you sure you want to permanently delete "${note.title}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDelOpen(false)}
        loading={deleting}
      />
    </Box>
  );
}
