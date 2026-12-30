import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  deleteDocumentById,
  fetchDocumentPreview,
  fetchDocuments,
  uploadDocumentFile,
} from '../services/documentService';
import type { DocumentDetail, DocumentItem } from '../types/document';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.txt', '.md'];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DocumentsPage() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = useState<DocumentDetail | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const list = await fetchDocuments(token);
      setDocuments(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents.');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSuccess(null);
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      setError('Unsupported file type. Please select a .pdf, .txt, or .md file.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('File size exceeds the 5 MB limit.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!token || !selectedFile) return;
    setIsUploading(true);
    setError(null);
    setSuccess(null);

    try {
      await uploadDocumentFile(token, selectedFile);
      setSuccess(`"${selectedFile.name}" uploaded successfully.`);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await loadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handlePreview = async (id: string) => {
    if (!token) return;
    setIsPreviewLoading(true);
    setError(null);
    try {
      const detail = await fetchDocumentPreview(token, id);
      setPreviewDoc(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load preview.');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleDelete = async (doc: DocumentItem) => {
    if (!token) return;
    if (!window.confirm(`Delete "${doc.originalName}"? This cannot be undone.`)) {
      return;
    }

    setDeletingId(doc._id);
    setError(null);
    setSuccess(null);
    try {
      await deleteDocumentById(token, doc._id);
      if (previewDoc?.id === doc._id) {
        setPreviewDoc(null);
      }
      setSuccess(`"${doc.originalName}" deleted.`);
      await loadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Documents</h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload PDF, TXT, or Markdown files (max 5 MB) to build your knowledge base.
        </p>
      </div>

      {/* Upload Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md"
            onChange={handleFileChange}
            className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
          />
          <button
            type="button"
            disabled={!selectedFile || isUploading}
            onClick={() => void handleUpload()}
            className="shrink-0 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {isUploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700"
          >
            {success}
          </div>
        )}
      </section>

      {/* Documents List */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Your Documents</h2>
          <span className="text-xs text-slate-500">{documents.length} total</span>
        </div>

        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No documents uploaded yet. Select a file above to get started.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {documents.map((doc) => (
              <li
                key={doc._id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{doc.originalName}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    <span className="uppercase font-medium">{doc.fileType}</span> &middot;{' '}
                    {formatFileSize(doc.fileSize)} &middot; {formatDate(doc.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isPreviewLoading}
                    onClick={() => void handlePreview(doc._id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === doc._id}
                    onClick={() => void handleDelete(doc)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {deletingId === doc._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Preview Panel */}
      {previewDoc && (
        <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900 truncate">
                Preview: {previewDoc.originalName}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPreviewDoc(null)}
              className="px-3 py-1 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="p-6">
            {previewDoc.previewText ? (
              <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans bg-slate-50 border border-slate-200 rounded-lg p-4 max-h-80 overflow-y-auto">
                {previewDoc.previewText}
              </pre>
            ) : (
              <p className="text-sm text-slate-500">
                No extractable text found in this document.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
