import React, { useState } from 'react';
import { Box, Chip, TextField } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';

export default function TagInput({ tags = [], onChange, maxTags = 10 }) {
  const [inputVal, setInputVal] = useState('');

  const addTag = (raw) => {
    const tag = raw.trim().replace(/^#/, '');
    if (!tag) return;
    if (tags.includes(tag)) { setInputVal(''); return; }
    if (tags.length >= maxTags) return;
    onChange([...tags, tag]);
    setInputVal('');
  };

  const removeTag = (tag) => onChange(tags.filter((t) => t !== tag));

  const handleKeyDown = (e) => {
    if (['Enter', ',', ' '].includes(e.key)) {
      e.preventDefault();
      addTag(inputVal);
    }
    if (e.key === 'Backspace' && !inputVal && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  };

  return (
    <Box>
      {/* Chip display */}
      {tags.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8, mb: 1.2 }}>
          {tags.map((tag) => (
            <Chip
              key={tag}
              label={`#${tag}`}
              onDelete={() => removeTag(tag)}
              size="small"
              sx={{
                background: 'rgba(108,99,255,0.15)',
                color: 'primary.light',
                border: '1px solid rgba(108,99,255,0.35)',
                fontWeight: 500,
              }}
            />
          ))}
        </Box>
      )}

      {/* Input */}
      <TextField
        value={inputVal}
        onChange={(e) => setInputVal(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => addTag(inputVal)}
        placeholder={tags.length < maxTags ? 'Type a tag and press Enter or comma…' : `Max ${maxTags} tags`}
        disabled={tags.length >= maxTags}
        fullWidth
        size="small"
        InputProps={{
          startAdornment: <AddIcon sx={{ fontSize: 18, color: 'text.secondary', mr: 0.5 }} />,
        }}
        helperText={`${tags.length}/${maxTags} tags`}
        FormHelperTextProps={{ sx: { color: 'text.secondary', fontSize: '0.72rem' } }}
      />
    </Box>
  );
}
