import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box, Container, Typography, Grid, Button, Select, MenuItem,
  FormControl, InputLabel, Pagination, Paper, Chip, Divider, Tooltip,
} from '@mui/material';
import {
  NoteAdd as NoteAddIcon,
  Notes as NotesIcon,
  Category as CategoryIcon,
  TrendingUp as TrendingUpIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import NoteCard from '../../components/NoteCard';
import SearchBar from '../../components/SearchBar';
import ConfirmDialog from '../../components/ConfirmDialog';
import { SkeletonGrid } from '../../components/Loader';
import { getAllNotes, deleteNote as deleteNoteApi, searchNotes } from '../../services/api';
import { useNotification } from '../../App';
import {
  CATEGORIES, SORT_OPTIONS, sortNotes, filterNotes, paginate, totalPages, debounce,
} from '../../utils/helpers';

const NOTES_PER_PAGE = Number(process.env.REACT_APP_NOTES_PER_PAGE) || 12;

/* ─── Stat card ─────────────────────────────────────────────── */
function StatCard({ icon, label, value, color = '#6C63FF', delay = 0 }) {
  return (
    <Paper
      className="fade-in-up"
      sx={{
        p: 2.5,
        background: '#1A1929',
        border: '1px solid rgba(108,99,255,0.18)',
        borderRadius: 3,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        animationDelay: `${delay}ms`,
      }}
    >
      <Box
        sx={{
          width: 52,
          height: 52,
          borderRadius: 2,
          background: `${color}22`,
          border: `1px solid ${color}44`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {React.cloneElement(icon, { sx: { color, fontSize: 26 } })}
      </Box>
      <Box>
        <Typography variant="h4" sx={{ fontFamily: "'Outfit', sans-serif", fontWeight: 800, color }}>
          {value}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.2 }}>
          {label}
        </Typography>
      </Box>
    </Paper>
  );
}

/* ─── Empty state ───────────────────────────────────────────── */
function EmptyState({ hasFilters, onClear, onCreate }) {
  return (
    <Box
      sx={{
        textAlign: 'center',
        py: 10,
        px: 3,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Box
        sx={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          background: 'rgba(108,99,255,0.1)',
          border: '2px dashed rgba(108,99,255,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mb: 1,
        }}
      >
        <NotesIcon sx={{ fontSize: 36, color: 'primary.main', opacity: 0.6 }} />
      </Box>
      <Typography variant="h5" sx={{ fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}>
        {hasFilters ? 'No matching notes' : 'No notes yet'}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', maxWidth: 360 }}>
        {hasFilters
          ? "Try adjusting your search or filters to find what you're looking for."
          : "Start capturing your ideas, thoughts, and tasks by creating your first note."}
      </Typography>
      {hasFilters ? (
        <Button variant="outlined" onClick={onClear} sx={{ mt: 1 }}>
          Clear Filters
        </Button>
      ) : (
        <Button variant="contained" startIcon={<NoteAddIcon />} onClick={onCreate} sx={{ mt: 1 }}>
          Create Your First Note
        </Button>
      )}
    </Box>
  );
}

/* ─── Dashboard ─────────────────────────────────────────────── */
export default function Dashboard() {
  const navigate  = useNavigate();
  const notify    = useNotification();

  const [notes,    setNotes]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [category, setCategory] = useState('');
  const [sort,     setSort]     = useState('newest');
  const [page,     setPage]     = useState(1);
  const [delTarget, setDelTarget] = useState(null);
  const [deleting,  setDeleting]  = useState(false);

  /* ─── Fetch notes ─────────────────────────────────────────── */
  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllNotes();
      setNotes(Array.isArray(data) ? data : data.notes || []);
    } catch (err) {
      notify(err.message || 'Failed to load notes', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { fetchNotes(); }, [fetchNotes]);

  /* ─── Debounced API search ────────────────────────────────── */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSearch = useCallback(
    debounce(async (kw) => {
      if (!kw.trim()) { fetchNotes(); return; }
      setLoading(true);
      try {
        const data = await searchNotes(kw);
        setNotes(Array.isArray(data) ? data : data.notes || []);
        setPage(1);
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    }, 400),
    [fetchNotes, notify]
  );

  const handleSearchChange = (val) => {
    setSearch(val);
    setPage(1);
    debouncedSearch(val);
  };

  /* ─── Derived data ────────────────────────────────────────── */
  const filtered = useMemo(
    () => filterNotes(notes, { search: '', category }), // text search happens via API
    [notes, category]
  );
  const sorted  = useMemo(() => sortNotes(filtered, sort), [filtered, sort]);
  const paged   = useMemo(() => paginate(sorted, page, NOTES_PER_PAGE), [sorted, page]);
  const pages   = useMemo(() => totalPages(sorted, NOTES_PER_PAGE), [sorted]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    notes.forEach((n) => { counts[n.category] = (counts[n.category] || 0) + 1; });
    return counts;
  }, [notes]);

  /* ─── Delete ──────────────────────────────────────────────── */
  const handleDeleteConfirm = async () => {
    if (!delTarget) return;
    setDeleting(true);
    try {
      await deleteNoteApi(delTarget.noteId);
      setNotes((prev) => prev.filter((n) => n.noteId !== delTarget.noteId));
      notify(`"${delTarget.title}" deleted successfully`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
      setDelTarget(null);
    }
  };

  /* ─── Render ──────────────────────────────────────────────── */
  const hasFilters = !!(search || category);

  return (
    <Box sx={{ minHeight: '100vh', background: '#0F0E17' }}>
      {/* Hero header */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, rgba(108,99,255,0.12) 0%, rgba(67,203,255,0.06) 100%)',
          borderBottom: '1px solid rgba(108,99,255,0.12)',
          py: { xs: 4, md: 6 },
          px: { xs: 2, md: 4 },
        }}
      >
        <Container maxWidth="xl">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography
                variant="h3"
                sx={{
                  fontFamily: "'Outfit', sans-serif",
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #FFFFFE 30%, #A7A9BE)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  mb: 0.5,
                }}
              >
                My Notes
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                {notes.length} note{notes.length !== 1 ? 's' : ''} — stay organised, stay productive
              </Typography>
            </Box>
            <Button
              variant="contained"
              size="large"
              startIcon={<NoteAddIcon />}
              onClick={() => navigate('/create')}
              sx={{ alignSelf: 'center' }}
            >
              New Note
            </Button>
          </Box>

          {/* Stats row */}
          <Grid container spacing={2} sx={{ mt: 2 }}>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard icon={<NotesIcon />}      label="Total Notes"      value={notes.length}                    color="#6C63FF" delay={0}   />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard icon={<CategoryIcon />}   label="Categories Used"  value={Object.keys(categoryCounts).length} color="#43CBFF" delay={80}  />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard icon={<TrendingUpIcon />} label="Notes This Week"  value={notes.filter(n => {
                const d = new Date(n.createdAt);
                const now = new Date();
                return (now - d) < 7 * 24 * 60 * 60 * 1000;
              }).length} color="#FF6584" delay={160} />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard icon={<NotesIcon />}      label="With Attachments" value={notes.filter(n => n.attachmentUrl).length} color="#FFC107" delay={240} />
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Main content */}
      <Container maxWidth="xl" sx={{ py: 4, px: { xs: 2, md: 4 } }}>
        {/* Toolbar */}
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            mb: 3,
            alignItems: 'center',
          }}
        >
          {/* Search */}
          <Box sx={{ flex: '1 1 280px', minWidth: 220 }}>
            <SearchBar value={search} onChange={handleSearchChange} />
          </Box>

          {/* Category filter */}
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Category</InputLabel>
            <Select
              value={category}
              label="Category"
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            >
              <MenuItem value="">All Categories</MenuItem>
              {CATEGORIES.map((c) => (
                <MenuItem key={c} value={c}>
                  {c} {categoryCounts[c] ? `(${categoryCounts[c]})` : ''}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Sort */}
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Sort By</InputLabel>
            <Select value={sort} label="Sort By" onChange={(e) => { setSort(e.target.value); setPage(1); }}>
              {SORT_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Refresh */}
          <Tooltip title="Refresh notes">
            <span>
              <Button
                variant="outlined"
                size="small"
                onClick={fetchNotes}
                disabled={loading}
                startIcon={<RefreshIcon />}
                sx={{ borderColor: 'rgba(255,255,255,0.12)', color: 'text.secondary' }}
              >
                Refresh
              </Button>
            </span>
          </Tooltip>
        </Box>

        {/* Category chips */}
        {!search && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
            <Chip
              label="All"
              onClick={() => { setCategory(''); setPage(1); }}
              variant={!category ? 'filled' : 'outlined'}
              sx={{ borderColor: 'rgba(108,99,255,0.4)' }}
              color={!category ? 'primary' : 'default'}
            />
            {CATEGORIES.map((c) => (
              <Chip
                key={c}
                label={`${c} ${categoryCounts[c] ? `· ${categoryCounts[c]}` : ''}`}
                onClick={() => { setCategory(category === c ? '' : c); setPage(1); }}
                variant={category === c ? 'filled' : 'outlined'}
                color={category === c ? 'primary' : 'default'}
                sx={{ borderColor: 'rgba(108,99,255,0.25)' }}
              />
            ))}
          </Box>
        )}

        <Divider sx={{ mb: 3, borderColor: 'rgba(108,99,255,0.1)' }} />

        {/* Results count */}
        {!loading && (
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            {sorted.length === 0
              ? 'No results'
              : `Showing ${((page - 1) * NOTES_PER_PAGE) + 1}–${Math.min(page * NOTES_PER_PAGE, sorted.length)} of ${sorted.length} notes`}
          </Typography>
        )}

        {/* Cards grid */}
        {loading ? (
          <SkeletonGrid count={6} />
        ) : sorted.length === 0 ? (
          <EmptyState
            hasFilters={hasFilters}
            onClear={() => { setSearch(''); setCategory(''); fetchNotes(); }}
            onCreate={() => navigate('/create')}
          />
        ) : (
          <Grid container spacing={3}>
            {paged.map((note, i) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={note.noteId} sx={{ animationDelay: `${i * 40}ms` }}>
                <NoteCard note={note} onDelete={setDelTarget} />
              </Grid>
            ))}
          </Grid>
        )}

        {/* Pagination */}
        {pages > 1 && !loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
            <Pagination
              count={pages}
              page={page}
              onChange={(_, p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              color="primary"
              size="large"
              showFirstButton
              showLastButton
            />
          </Box>
        )}
      </Container>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!delTarget}
        title="Delete Note"
        message={`Are you sure you want to delete "${delTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDelTarget(null)}
        loading={deleting}
      />
    </Box>
  );
}
