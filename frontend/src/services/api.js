import axios from 'axios';

/* ─── Axios instance ──────────────────────────────────────── */
const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || 'https://your-api-id.execute-api.us-east-1.amazonaws.com/prod',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/* ─── Request interceptor (attach auth token if needed) ──── */
api.interceptors.request.use(
  (config) => {
    // If you integrate Cognito, attach Bearer token here:
    // const token = localStorage.getItem('id_token');
    // if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

/* ─── Response interceptor (normalise errors) ────────────── */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

/* ================================================================
   NOTE ENDPOINTS
   ================================================================ */

/**
 * Create a new note
 * @param {Object} noteData - { title, content, category, tags, attachmentUrl }
 */
export const createNote = (noteData) =>
  api.post('/notes', noteData).then((r) => r.data);

/**
 * Get all notes (optionally filtered by category)
 * @param {string} [category] - optional category filter
 */
export const getAllNotes = (category = '') => {
  const params = category ? { category } : {};
  return api.get('/notes', { params }).then((r) => r.data);
};

/**
 * Get a single note by ID
 * @param {string} id - noteId
 */
export const getNoteById = (id) =>
  api.get(`/notes/${id}`).then((r) => r.data);

/**
 * Update an existing note
 * @param {string} id - noteId
 * @param {Object} updates - fields to update
 */
export const updateNote = (id, updates) =>
  api.put(`/notes/${id}`, updates).then((r) => r.data);

/**
 * Delete a note
 * @param {string} id - noteId
 */
export const deleteNote = (id) =>
  api.delete(`/notes/${id}`).then((r) => r.data);

/**
 * Search notes by keyword (searches title, content, category, tags)
 * @param {string} keyword
 */
export const searchNotes = (keyword) =>
  api.get('/notes/search', { params: { keyword } }).then((r) => r.data);

/* ================================================================
   FILE UPLOAD ENDPOINT
   ================================================================ */

/**
 * Step 1 – Request a pre-signed S3 upload URL from Lambda
 * @param {string} fileName - original file name
 * @param {string} contentType - MIME type e.g. 'image/png'
 * @returns {{ uploadUrl: string, fileUrl: string }}
 */
export const getUploadUrl = (fileName, contentType) =>
  api.post('/upload', { fileName, contentType }).then((r) => r.data);

/**
 * Step 2 – Upload the file directly to S3 using the pre-signed URL
 * @param {string} presignedUrl - URL from getUploadUrl
 * @param {File} file - browser File object
 * @param {Function} [onProgress] - optional progress callback (0-100)
 */
export const uploadFileToS3 = (presignedUrl, file, onProgress) =>
  axios.put(presignedUrl, file, {
    headers: { 'Content-Type': file.type },
    onUploadProgress: onProgress
      ? (e) => onProgress(Math.round((e.loaded * 100) / e.total))
      : undefined,
  });

export default api;
