import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ExternalLink,
  Star,
  MessageSquare,
  Send,
  Trash2,
  Clock,
} from 'lucide-react';
import Header from '../components/layout/Header';
import { matchesApi, notesApi } from '../api/client';
import type { Status, PostNote } from '../types';

const STATUS_OPTIONS: { value: Status; label: string; color: string }[] = [
  { value: 'new', label: 'New', color: 'bg-green-500' },
  { value: 'viewed', label: 'Viewed', color: 'bg-blue-500' },
  { value: 'resolved', label: 'Resolved', color: 'bg-gray-500' },
];

export default function MatchDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [newNote, setNewNote] = useState('');

  const { data: match, isLoading } = useQuery({
    queryKey: ['matches', id],
    queryFn: () => matchesApi.get(id!),
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: (status: Status) => matchesApi.updateStatus(id!, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['matches', id] }),
  });

  const ratingMutation = useMutation({
    mutationFn: (rating: number) => matchesApi.updateRating(id!, rating),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['matches', id] }),
  });

  const addNoteMutation = useMutation({
    mutationFn: (content: string) => notesApi.create(id!, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches', id] });
      setNewNote('');
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: notesApi.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['matches', id] }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <p className="text-gray-500 mb-4">Match not found</p>
        <Link to="/matches" className="btn btn-primary">
          Back to Matches
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Header
        title={match.title}
        subtitle={`r/${match.subreddit} • u/${match.author}`}
        actions={
          <Link to="/matches" className="btn btn-secondary flex items-center gap-2">
            <ArrowLeft size={20} />
            Back
          </Link>
        }
      />

      <div className="p-6 max-w-4xl">
        {/* Quick Actions */}
        <div className="card p-4 mb-6">
          <div className="flex flex-wrap items-center gap-6">
            {/* Status */}
            <div>
              <span className="text-sm text-gray-500 mr-2">Status:</span>
              <div className="inline-flex rounded-lg overflow-hidden border border-gray-200">
                {STATUS_OPTIONS.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => statusMutation.mutate(s.value)}
                    disabled={statusMutation.isPending}
                    className={`px-3 py-1.5 text-sm ${
                      match.status === s.value
                        ? `${s.color} text-white`
                        : 'bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Rating:</span>
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => ratingMutation.mutate(star)}
                    disabled={ratingMutation.isPending}
                    className="p-1 hover:scale-110 transition-transform"
                  >
                    <Star
                      size={20}
                      className={
                        star <= (match.rating || 0)
                          ? 'text-yellow-400 fill-yellow-400'
                          : 'text-gray-300 hover:text-yellow-300'
                      }
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* View on Reddit */}
            <a
              href={match.postUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary flex items-center gap-2"
            >
              <ExternalLink size={18} />
              View on Reddit
            </a>
          </div>
        </div>

        {/* Post Content */}
        <div className="card p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Post Content</h2>

          <div className="prose max-w-none">
            <h3 className="text-xl font-medium text-gray-900">{match.title}</h3>
            {match.body ? (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg whitespace-pre-wrap">
                {match.body}
              </div>
            ) : (
              <p className="text-gray-500 italic mt-4">(No body text)</p>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <Clock size={14} />
                Posted: {new Date(match.redditCreatedAt).toLocaleString()}
              </span>
              <span>
                Matched: {new Date(match.matchedAt).toLocaleString()}
              </span>
            </div>

            {match.matchedKeywords.length > 0 && (
              <div className="mt-3">
                <span className="text-sm text-gray-500 mr-2">Matched Keywords:</span>
                {match.matchedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-block px-2 py-1 mr-2 bg-green-100 text-green-800 text-sm rounded"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AI Analysis */}
        {match.aiAnalysis && (
          <div className="card p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">AI Analysis</h2>

            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <span
                  className={`badge ${
                    match.aiAnalysis.match ? 'badge-new' : 'badge-resolved'
                  }`}
                >
                  {match.aiAnalysis.match ? 'Match' : 'No Match'}
                </span>
                <span className="text-sm text-gray-500">
                  Model: {match.aiAnalysis.model}
                </span>
              </div>

              <p className="text-gray-700">{match.aiAnalysis.reason}</p>

              {match.aiAnalysis.rawResponse && (
                <details className="mt-4">
                  <summary className="text-sm text-gray-500 cursor-pointer hover:text-gray-700">
                    View raw response
                  </summary>
                  <pre className="mt-2 p-3 bg-gray-50 rounded text-xs overflow-x-auto">
                    {match.aiAnalysis.rawResponse}
                  </pre>
                </details>
              )}
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <MessageSquare size={20} />
            Notes ({match.notes?.length || 0})
          </h2>

          {/* Add Note */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              className="input flex-1"
              placeholder="Add a note..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newNote.trim()) {
                  addNoteMutation.mutate(newNote);
                }
              }}
            />
            <button
              onClick={() => newNote.trim() && addNoteMutation.mutate(newNote)}
              disabled={addNoteMutation.isPending || !newNote.trim()}
              className="btn btn-primary"
            >
              <Send size={18} />
            </button>
          </div>

          {/* Notes List */}
          {match.notes && match.notes.length > 0 ? (
            <div className="space-y-3">
              {match.notes.map((note: PostNote) => (
                <div
                  key={note.id}
                  className="p-3 bg-gray-50 rounded-lg flex items-start justify-between gap-3"
                >
                  <div className="flex-1">
                    <p className="text-gray-700">{note.content}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(note.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm('Delete this note?')) {
                        deleteNoteMutation.mutate(note.id);
                      }
                    }}
                    className="text-gray-400 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No notes yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
