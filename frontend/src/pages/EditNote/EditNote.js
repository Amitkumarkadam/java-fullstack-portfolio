import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box, Container, Typography, TextField, Button,
  Select, MenuItem, FormControl, InputLabel,
  Paper, Divider, LinearProgress, Alert, IconButton, Tooltip, Skeleton,
} from '@mui/material';
import {
  Save as SaveIcon,
  ArrowBack as ArrowBackIcon,
  CloudUpload as CloudUploadIcon,
  Close as CloseIcon,
  CheckCircle as CheckCircleIcon,
  AttachFile as AttachFileIcon,
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';

import TagInput from '../../components/TagInput';
import { getNoteById, updateNote, getUploadUrl, uploadFileToS3 } from '../../services/api';
import { useNotification } from '../../App';
import { CATEGORIES, validateFile } from '../../utils/helpers';

export default function EditNote() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const notify   = useNotification();
  const fileRef  = useRef(null);

  const [form,      setForm]      = useState({ title: '', content: '', category: 'Personal', tags: [] });
  const [origNote,  setOrigNote]  = useState(null);
  const [errors,    setErrors]    = useState({});
  const [file,      setFile]      = useState(null);
  const [fileError, setFileError] = useState('');
  const [uploadPct, setUploadPct] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [loading,   setLoading]   = useState(true);

  /* ─── Load existing note ─────────────────────────────────── */
  const fetchNote = useCallback(async () => {
    try {
      const data = await getNoteById(id);
      setOrigNote(data);
      setForm({
        title:    data.title    || '',
        content:  data.content  || '',
        category: data.category || 'Personal',
        tags:     data.tags     || [],
      });
    } catch (err) {
      notify(err.message, 'error');
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, notify]);

  useEffect(() => { fetchNote(); }, [fetchNote]);

  /* ─── Validation ─────────────────────────────────────────── */
  const validate = () => {
    const errs = {};
    if (!form.title.trim())      errs.title   = 'Title is required';
    if (form.title.length > 100) errs.title   = 'Title must be 100 characters or fewer';
    if (!form.content.trim())    errs.content = 'Content is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }));
  };

  /* ─── File handlers ──────────────────────────────────────── */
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

    let attachmentUrl = origNote?.attachmentUrl || '';

    if (file) {
      setUploading(true);
      try {
        const { uploadUrl, fileUrl } = await getUploadUrl(file.name, file.type);
        await uploadFileToS3(uploadUrl, file, setUploadPct);
        attachmentUrl = fileUrl;
        notify('New file uploaded', 'info');
      } catch (err) {
        notify(`Upload failed: ${err.message}`, 'error');
        setUploading(false);
        return;
      } finally {
        setUploading(false);
        setUploadPct(0);
      }
    }

    setSaving(true);
    try {
      await updateNote(id, {
        title:         form.title.trim(),
        content:       form.content.trim(),
        category:      form.category,
        tags:          form.tags,
        attachmentUrl: attachmentUrl || undefined,
      });
      notify('Note updated successfully', 'success');
      navigate(`/notes/${id}`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const busy = uploading || saving;

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', background: '#0F0E17', py: 5 }}>
        <Container maxWidth="md">
          <Skeleton variant="rectangular" height={60} sx={{ borderRadius: 2, mb: 3, background: 'rgba(255,255,255,0.05)' }} />
          <Skeleton variant="rectangular" height={480} sx={{ borderRadius: 3, background: 'rgba(255,255,255,0.04)' }} />
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', background: '#0F0E17', py: 5 }}>
      <Container maxWidth="md">
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
          sx={{ color: 'text.secondary', mb: 3, '&:hover': { color: 'primary.main' } }}
        >
          Back
        </Button>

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
            Edit Note
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Update the details of your note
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
            id="edit-title"
            label="Note Title"
            value={form.title}
            onChange={handleChange('title')}
            error={!!errors.title}
            helperText={errors.title || `${form.title.length}/100 characters`}
            fullWidth
            required
            inputProps={{ maxLength: 100 }}
            sx={{ mb: 3 }}
          />

          {/* Category + Tags */}
          <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
            <FormControl sx={{ minWidth: 180 }} required>
              <InputLabel id="edit-category-label">Category</InputLabel>
              <Select
                labelId="edit-category-label"
                id="edit-category"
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
                Tags
              </Typography>
              <TagInput
                tags={form.tags}
                onChange={(tags) => setForm((p) => ({ ...p, tags }))}
              />
            </Box>
          </Box>

          {/* Content */}
          <TextField
            id="edit-content"
            label="Note Content"
            value={form.content}
            onChange={handleChange('content')}
            error={!!errors.content}
            helperText={errors.content}
            fullWidth
            required
            multiline
            minRows={8}
            maxRows={20}
            sx={{ mb: 3 }}
          />

          <Divider sx={{ mb: 3, borderColor: 'rgba(108,99,255,0.1)' }} />

          {/* Attachment section */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5, color: 'text.secondary', fontWeight: 600 }}>
              Attachment
            </Typography>

            {/* Current attachment */}
            {origNote?.attachmentUrl && !file && (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  p: 2,
                  mb: 2,
                  background: 'rgba(67,203,255,0.07)',
                  border: '1px solid rgba(67,203,255,0.2)',
                  borderRadius: 2,
                }}
              >
                <AttachFileIcon sx={{ color: 'info.main' }} />
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                    Current attachment
                  </Typography>
                  <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>
                    {origNote.attachmentUrl.split('/').pop()}
                  </Typography>
                </Box>
              </Box>
            )}

            {/* New file upload zone */}
            {!file ? (
              <Box
                onClick={() => fileRef.current?.click()}
                sx={{
                  border: '2px dashed rgba(108,99,255,0.3)',
                  borderRadius: 2,
                  p: 3,
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.22s ease',
                  '&:hover': { borderColor: 'rgba(108,99,255,0.6)', background: 'rgba(108,99,255,0.05)' },
                }}
              >
                <CloudUploadIcon sx={{ fontSize: 36, color: 'primary.main', opacity: 0.6, mb: 0.5 }} />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {origNote?.attachmentUrl ? 'Click to replace attachment' : 'Click to upload attachment'}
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
                    {(file.size / 1024).toFixed(1)} KB
                  </Typography>
                </Box>
                <Tooltip title="Remove new file">
                  <IconButton size="small" onClick={removeFile}>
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
              {saving ? 'Updating…' : uploading ? 'Uploading…' : 'Update Note'}
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
