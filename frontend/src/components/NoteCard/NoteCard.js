import React from 'react';
import {
  Card, CardContent, CardActions, Box, Typography,
  Chip, IconButton, Tooltip, Divider,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  AttachFile as AttachFileIcon,
  CalendarToday as CalendarIcon,
  ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { truncate, formatRelative, CATEGORY_COLORS } from '../../utils/helpers';

export default function NoteCard({ note, onDelete }) {
  const navigate = useNavigate();
  const catStyle = CATEGORY_COLORS[note.category] || CATEGORY_COLORS['Other'];

  return (
    <Card
      className="fade-in-up"
      sx={{ height: '100%', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
      onClick={() => navigate(`/notes/${note.noteId}`)}
    >
      <CardContent sx={{ flex: 1, p: 2.5 }}>
        {/* Category + attachment badge */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
          <Chip
            label={note.category}
            size="small"
            sx={{
              background: catStyle.bg,
              color: catStyle.color,
              border: `1px solid ${catStyle.border}`,
              fontWeight: 600,
              fontSize: '0.72rem',
              height: 24,
            }}
          />
          {note.attachmentUrl && (
            <Tooltip title="Has attachment">
              <AttachFileIcon sx={{ fontSize: 16, color: 'text.secondary', opacity: 0.7 }} />
            </Tooltip>
          )}
        </Box>

        {/* Title */}
        <Typography
          variant="h6"
          sx={{
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 700,
            fontSize: '1.05rem',
            mb: 1,
            lineHeight: 1.35,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {note.title}
        </Typography>

        {/* Content preview */}
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', lineHeight: 1.65, mb: 1.5, minHeight: 48 }}
        >
          {truncate(note.content, 130)}
        </Typography>

        {/* Tags */}
        {Array.isArray(note.tags) && note.tags.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
            {note.tags.slice(0, 3).map((tag) => (
              <Chip
                key={tag}
                label={`#${tag}`}
                size="small"
                variant="outlined"
                sx={{
                  fontSize: '0.68rem',
                  height: 20,
                  borderColor: 'rgba(108,99,255,0.35)',
                  color: 'primary.light',
                }}
              />
            ))}
            {note.tags.length > 3 && (
              <Typography variant="caption" sx={{ color: 'text.secondary', alignSelf: 'center' }}>
                +{note.tags.length - 3}
              </Typography>
            )}
          </Box>
        )}
      </CardContent>

      <Divider sx={{ borderColor: 'rgba(108,99,255,0.1)' }} />

      {/* Footer */}
      <CardActions sx={{ px: 2.5, py: 1.2, justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <CalendarIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {formatRelative(note.createdAt)}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 0.5 }} onClick={(e) => e.stopPropagation()}>
          <Tooltip title="Edit">
            <IconButton
              size="small"
              onClick={() => navigate(`/notes/${note.noteId}/edit`)}
              sx={{ color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton
              size="small"
              onClick={() => onDelete(note)}
              sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="View">
            <IconButton
              size="small"
              onClick={() => navigate(`/notes/${note.noteId}`)}
              sx={{ color: 'text.secondary', '&:hover': { color: 'info.main' } }}
            >
              <ArrowForwardIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </CardActions>
    </Card>
  );
}
