import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { askDocumentQuestion } from '../services/chatService';
import { fetchDocuments } from '../services/documentService';
import type { DocumentItem } from '../types/document';

interface ChatMessage {
  id: string;
  question: string;
  answer: string;
  documentName: string;
}

export function ChatPage() {
  const { token, logout } = useAuth();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    if (!token) return;
    setIsLoadingDocs(true);
    setError(null);
    try {
      const list = await fetchDocuments(token);
      setDocuments(list);
      if (list.length > 0 && !selectedDocId) {
        setSelectedDocId(list[0]._id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents.');
    } finally {
      setIsLoadingDocs(false);
    }
  }, [token, selectedDocId]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token || isAsking) return;

    setError(null);

    if (!selectedDocId) {
      setError('Please select a document first.');
      return;
    }

    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      setError('Please enter a question.');
      return;
    }

    const docName =
      documents.find((d) => d._id === selectedDocId)?.originalName || 'Selected Document';

    setIsAsking(true);
    try {
      const result = await askDocumentQuestion(token, selectedDocId, trimmedQuestion);
      setMessages((prev) => [
        ...prev,
        {
          id: result.conversationId,
          question: trimmedQuestion,
          answer: result.answer,
          documentName: docName,
        },
      ]);
      setQuestion('');
    } catch (err) {
      const apiErr = err as Error & { status?: number };
      if (apiErr.status === 401) {
        logout();
        return;
      }
      setError(apiErr.message || 'Failed to get an answer.');
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">AI Chat</h1>
        <p className="mt-1 text-sm text-slate-600">
          Select a document and ask questions answered strictly from its content.
        </p>
      </div>

      {/* Document Selector */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-sm">
        <label htmlFor="chat-doc-select" className="block text-sm font-medium text-slate-700">
          Select Document
        </label>
        {isLoadingDocs ? (
          <p className="mt-2 text-sm text-slate-500">Loading your documents...</p>
        ) : documents.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            No documents available. Upload a document in the Documents tab first.
          </p>
        ) : (
          <select
            id="chat-doc-select"
            value={selectedDocId}
            onChange={(e) => setSelectedDocId(e.target.value)}
            disabled={isAsking}
            className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          >
            {documents.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.originalName} ({doc.fileType.toUpperCase()})
              </option>
            ))}
          </select>
        )}
      </section>

      {/* Chat Messages */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-sm flex-1 flex flex-col overflow-hidden">
        <div className="p-4 sm:p-6 space-y-4 flex-1 overflow-y-auto max-h-[28rem]">
          {messages.length === 0 && !isAsking ? (
            <p className="text-sm text-slate-500 text-center py-8">
              Ask a question below to start chatting with your document.
            </p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="space-y-3">
                <div className="flex justify-end">
                  <div className="max-w-xl rounded-xl bg-indigo-600 text-white px-4 py-3 text-sm shadow-sm">
                    <p className="text-[11px] text-indigo-200 mb-1">{msg.documentName}</p>
                    <p className="whitespace-pre-wrap">{msg.question}</p>
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-2xl rounded-xl bg-slate-100 text-slate-800 px-4 py-3 text-sm border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500 mb-1">AI Assistant</p>
                    <p className="whitespace-pre-wrap">{msg.answer}</p>
                  </div>
                </div>
              </div>
            ))
          )}

          {isAsking && (
            <div className="flex justify-start">
              <div className="rounded-xl bg-slate-100 text-slate-600 px-4 py-3 text-sm border border-slate-200 animate-pulse">
                Generating answer...
              </div>
            </div>
          )}
        </div>

        {/* Error Banner */}
        {error && (
          <div className="px-4 sm:px-6 pb-2">
            <div
              role="alert"
              className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          </div>
        )}

        {/* Question Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:px-6 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={isAsking || documents.length === 0}
            placeholder="Ask a question about the selected document..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600 disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={isAsking || documents.length === 0 || !selectedDocId}
            className="shrink-0 px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {isAsking ? 'Asking...' : 'Ask'}
          </button>
        </form>
      </section>
    </div>
  );
}
