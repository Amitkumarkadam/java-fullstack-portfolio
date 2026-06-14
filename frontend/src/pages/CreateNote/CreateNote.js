import React, { useState, useRef } from 'react';
import {
  Box, Container, Typography, TextField, Button,
  Select, MenuItem, FormControl, InputLabel,
  Paper, Divider, LinearProgress, Alert, IconButton, Tooltip,
} from '@mui/material';
import {
  Save as SaveIcon,
  ArrowBack as ArrowBackIcon,
  CloudUpload as CloudUploadIcon,
  Close as CloseIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import TagInput from '../../components/TagInput';
import { createNote, getUploadUrl, uploadFileToS3 } from '../../services/api';
import { useNotification } from '../../App';
import { CATEGORIES, validateFile } from '../../utils/helpers';

const INITIAL_FORM = {
  title: '', content: '', category: 'Personal', tags: [],
};

export default function CreateNote() {
  const navigate = useNavigate();
  const notify   = useNotification();
  const fileRef  = useRef(null);

  const [form,        setForm]       = useState(INITIAL_FORM);
  const [errors,      setErrors]     = useState({});
  const [file,        setFile]       = useState(null);
  const [fileError,   setFileError]  = useState('');
  const [uploadPct,   setUploadPct]  = useState(0);
  const [uploading,   setUploading]  = useState(false);
  const [saving,      setSaving]     = useState(false);

  /* ─── Validation ────────────────────────────────────────── */
  const validate = () => {
    const errs = {};
    if (!form.title.trim())            errs.title   = 'Title is required';
    if (form.title.length > 100)       errs.title   = 'Title must be 100 characters or fewer';
    if (!form.content.trim())          errs.content = 'Content is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* ─── Field handlers ─────────────────────────────────────── */
  const handleChange = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }));
  };

  /* ─── File pick ──────────────────────────────────────────── */
  const handleFilePick = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    const err = validateFile(picked);
    if (err) { setFileError(err); return; }
    setFile(picked);
    setFileError('');
  };

  const removeFile = () => {
    setFile(null);
    setFileError('');
    if (fileRef.current) fileRef.current.value = '';
  };

  /* ─── Submit ─────────────────────────────────────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    let attachmentUrl = '';

    // Upload file first if present
    if (file) {
      setUploading(true);
      try {
        const { uploadUrl, fileUrl } = await getUploadUrl(file.name, file.type);
        await uploadFileToS3(uploadUrl, file, setUploadPct);
        attachmentUrl = fileUrl;
        notify('File uploaded successfully', 'info');
      } catch (err) {
        notify(`Upload failed: ${err.message}`, 'error');
        setUploading(false);
        return;
      } finally {
        setUploading(false);
        setUploadPct(0);
      }
    }

    // Create note
    setSaving(true);
    try {
      const payload = {
        title:         form.title.trim(),
        content:       form.content.trim(),
        category:      form.category,
        tags:          form.tags,
        attachmentUrl: attachmentUrl || undefined,
      };
      const created = await createNote(payload);
      notify(`"${created.title || form.title}" created!`, 'success');
      navigate('/');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const busy = uploading || saving;

  return (
    <Box sx={{ minHeight: '100vh', background: '#0F0E17', py: 5 }}>
      <Container maxWidth="md">
        {/* Back button */}
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
          sx={{ color: 'text.secondary', mb: 3, '&:hover': { color: 'primary.main' } }}
        >
          Back
        </Button>

        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h4"
            sx={{
              fontFamily: "'Outfit', sans-serif",
              fontWeight: 800,
              background: 'linear-gradient(135deg, #FFFFFE 30%, #A7A9BE)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Create New Note
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Capture your thoughts, ideas, and tasks
          </Typography>
        </Box>

        <Paper
          component="form"
          onSubmit={handleSubmit}
          noValidate
          sx={{
            background: '#1A1929',
            border: '1px solid rgba(108,99,255,0.18)',
            borderRadius: 3,
            p: { xs: 3, md: 4 },
          }}
        >
          {/* Title */}
          <TextField
            id="note-title"
            label="Note Title"
            value={form.title}
            onChange={handleChange('title')}
            error={!!errors.title}
            helperText={errors.title || `${form.title.length}/100 characters`}
            fullWidth
            required
            inputProps={{ maxLength: 100 }}
            sx={{ mb: 3 }}
            placeholder="Enter a descriptive title…"
          />

          {/* Category + Tags row */}
          <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
            <FormControl sx={{ minWidth: 180 }} required>
              <InputLabel id="category-label">Category</InputLabel>
              <Select
                labelId="category-label"
                id="note-category"
                value={form.category}
                label="Category"
                onChange={handleChange('category')}
              >
                {CATEGORIES.map((c) => (
                  <MenuItem key={c} value={c}>{c}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <Box sx={{ flex: 1, minWidth: 240 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', mb: 0.5, display: 'block' }}>
                Tags (optional)
              </Typography>
              <TagInput
                tags={form.tags}
                onChange={(tags) => setForm((p) => ({ ...p, tags }))}
              />
            </Box>
          </Box>

          {/* Content */}
          <TextField
            id="note-content"
            label="Note Content"
            value={form.content}
            onChange={handleChange('content')}
            error={!!errors.content}
            helperText={errors.content || 'Write your note content here'}
            fullWidth
            required
            multiline
            minRows={8}
            maxRows={20}
            sx={{ mb: 3 }}
            placeholder="Start writing your note here…"
          />

          <Divider sx={{ mb: 3, borderColor: 'rgba(108,99,255,0.1)' }} />

          {/* Attachment */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5, color: 'text.secondary', fontWeight: 600 }}>
              Attachment (optional)
            </Typography>

            {!file ? (
              <Box
                onClick={() => fileRef.current?.click()}
                sx={{
                  border: '2px dashed rgba(108,99,255,0.3)',
                  borderRadius: 2,
                  p: 4,
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.22s ease',
                  '&:hover': {
                    borderColor: 'rgba(108,99,255,0.6)',
                    background: 'rgba(108,99,255,0.05)',
                  },
                }}
              >
                <CloudUploadIcon sx={{ fontSize: 40, color: 'primary.main', opacity: 0.6, mb: 1 }} />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Click to upload or drag & drop
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', opacity: 0.7 }}>
                  Images, PDF, DOCX, TXT — max 10 MB
                </Typography>
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  p: 2,
                  background: 'rgba(108,99,255,0.08)',
                  border: '1px solid rgba(108,99,255,0.25)',
                  borderRadius: 2,
                }}
              >
                <CheckCircleIcon sx={{ color: 'success.main' }} />
                <Box sx={{ flex: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{file.name}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {(file.size / 1024).toFixed(1)} KB · {file.type}
                  </Typography>
                </Box>
                <Tooltip title="Remove file">
                  <IconButton size="small" onClick={removeFile} sx={{ color: 'text.secondary' }}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            )}

            <input
              ref={fileRef}
              type="file"
              hidden
              accept="image/*,.pdf,.doc,.docx,.txt"
              onChange={handleFilePick}
            />
            {fileError && <Alert severity="error" sx={{ mt: 1 }}>{fileError}</Alert>}
          </Box>

          {/* Upload progress */}
          {uploading && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', mb: 0.5, display: 'block' }}>
                Uploading… {uploadPct}%
              </Typography>
              <LinearProgress variant="determinate" value={uploadPct} sx={{ borderRadius: 2, height: 6 }} />
            </Box>
          )}

          {/* Actions */}
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
            <Button
              variant="outlined"
              onClick={() => navigate(-1)}
              disabled={busy}
              sx={{ borderColor: 'rgba(255,255,255,0.15)', color: 'text.secondary' }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              startIcon={<SaveIcon />}
              disabled={busy}
              sx={{ minWidth: 140 }}
            >
              {saving ? 'Saving…' : uploading ? 'Uploading…' : 'Save Note'}
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
