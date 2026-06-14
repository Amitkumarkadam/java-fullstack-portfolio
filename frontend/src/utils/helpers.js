import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

/* ─── Categories ──────────────────────────────────────────── */
export const CATEGORIES = ['Personal', 'Work', 'Study', 'Ideas', 'Other'];

export const CATEGORY_COLORS = {
  Personal: { bg: 'rgba(255, 101, 132, 0.15)', color: '#FF6584', border: 'rgba(255,101,132,0.4)' },
  Work:     { bg: 'rgba(67, 203, 255, 0.15)',  color: '#43CBFF', border: 'rgba(67,203,255,0.4)' },
  Study:    { bg: 'rgba(108, 99, 255, 0.15)',  color: '#6C63FF', border: 'rgba(108,99,255,0.4)' },
  Ideas:    { bg: 'rgba(255, 193, 7, 0.15)',   color: '#FFC107', border: 'rgba(255,193,7,0.4)'  },
  Other:    { bg: 'rgba(76, 175, 80, 0.15)',   color: '#4CAF50', border: 'rgba(76,175,80,0.4)'  },
};

/* ─── Date helpers ────────────────────────────────────────── */
export const formatDate = (timestamp) =>
  timestamp ? dayjs(timestamp).format('MMM D, YYYY') : '—';

export const formatRelative = (timestamp) =>
  timestamp ? dayjs(timestamp).fromNow() : '—';

export const formatDateTime = (timestamp) =>
  timestamp ? dayjs(timestamp).format('MMM D, YYYY [at] h:mm A') : '—';

/* ─── Text helpers ────────────────────────────────────────── */
export const truncate = (str, max = 150) =>
  !str ? '' : str.length <= max ? str : str.slice(0, max).trim() + '…';

export const slugify = (str) =>
  str?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || '';

/* ─── Sort helpers ────────────────────────────────────────── */
export const SORT_OPTIONS = [
  { value: 'newest', label: 'Latest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'title_asc', label: 'Title A → Z' },
  { value: 'title_desc', label: 'Title Z → A' },
];

export const sortNotes = (notes, sortBy) => {
  const arr = [...notes];
  switch (sortBy) {
    case 'oldest':
      return arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    case 'title_asc':
      return arr.sort((a, b) => a.title.localeCompare(b.title));
    case 'title_desc':
      return arr.sort((a, b) => b.title.localeCompare(a.title));
    case 'newest':
    default:
      return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
};

/* ─── Filter helpers ──────────────────────────────────────── */
export const filterNotes = (notes, { search = '', category = '' }) => {
  let result = notes;
  if (category) {
    result = result.filter((n) => n.category === category);
  }
  if (search.trim()) {
    const q = search.toLowerCase();
    result = result.filter(
      (n) =>
        n.title?.toLowerCase().includes(q) ||
        n.content?.toLowerCase().includes(q) ||
        n.category?.toLowerCase().includes(q) ||
        (Array.isArray(n.tags) && n.tags.some((t) => t.toLowerCase().includes(q)))
    );
  }
  return result;
};

/* ─── File helpers ────────────────────────────────────────── */
export const ACCEPTED_FILE_TYPES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];

export const MAX_FILE_SIZE_MB = 10;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const validateFile = (file) => {
  if (!file) return null;
  if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
    return `Unsupported file type. Allowed: images, PDF, DOCX, TXT`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File size must be under ${MAX_FILE_SIZE_MB} MB`;
  }
  return null;
};

export const getFileIcon = (url = '') => {
  const lower = url.toLowerCase();
  if (/\.(jpg|jpeg|png|gif|webp|svg)/.test(lower)) return 'image';
  if (/\.pdf/.test(lower)) return 'pdf';
  if (/\.(doc|docx)/.test(lower)) return 'word';
  return 'file';
};

export const isImageUrl = (url = '') =>
  /\.(jpg|jpeg|png|gif|webp|svg)(\?|$)/i.test(url);

/* ─── Debounce ────────────────────────────────────────────── */
export const debounce = (fn, delay = 300) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};

/* ─── Pagination ──────────────────────────────────────────── */
export const paginate = (items, page, perPage) => {
  const start = (page - 1) * perPage;
  return items.slice(start, start + perPage);
};

export const totalPages = (items, perPage) =>
  Math.max(1, Math.ceil(items.length / perPage));
