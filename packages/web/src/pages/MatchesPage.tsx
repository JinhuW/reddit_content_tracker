import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  CheckCircle,
  MessageSquare,
  Star,
} from 'lucide-react';
import Header from '../components/layout/Header';
import { matchesApi } from '../api/client';
import type { TimeRange, Status, GroupedMatches, MatchedPost } from '../types';

const TIME_RANGES: { value: TimeRange; label: string }[] = [
  { value: '5m', label: '5m' },
  { value: '15m', label: '15m' },
  { value: '30m', label: '30m' },
  { value: '60m', label: '1h' },
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
  { value: 'all', label: 'All' },
];

const STATUSES: { value: Status | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'viewed', label: 'Viewed' },
  { value: 'resolved', label: 'Resolved' },
];

export default function MatchesPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>('24h');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [hideResolved, setHideResolved] = useState(false);
  const [expandedRules, setExpandedRules] = useState<Set<string>>(new Set());

  const queryClient = useQueryClient();

  const { data: groupedMatches, isLoading } = useQuery({
    queryKey: ['matches', 'grouped', timeRange, status, hideResolved],
    queryFn: () =>
      matchesApi.getGrouped({
        timeRange,
        status: status === 'all' ? undefined : status,
        hideResolved,
      }),
  });

  const toggleExpanded = (ruleId: string) => {
    const newExpanded = new Set(expandedRules);
    if (newExpanded.has(ruleId)) {
      newExpanded.delete(ruleId);
    } else {
      newExpanded.add(ruleId);
    }
    setExpandedRules(newExpanded);
  };

  return (
    <div>
      <Header
        title="Matched Posts"
        subtitle="Posts that matched your alert rules"
        actions={
          <Link to="/rules/new" className="btn btn-primary">
            + New Rule
          </Link>
        }
      />

      <div className="p-6">
        {/* Filters */}
        <div className="card p-4 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <span className="text-sm text-gray-500 mr-2">Time Range:</span>
              <div className="inline-flex rounded-lg overflow-hidden border border-gray-200">
                {TIME_RANGES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setTimeRange(t.value)}
                    className={`px-3 py-1.5 text-sm ${
                      timeRange === t.value
                        ? 'bg-orange-500 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-sm text-gray-500 mr-2">Status:</span>
              <div className="inline-flex rounded-lg overflow-hidden border border-gray-200">
                {STATUSES.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setStatus(s.value)}
                    className={`px-3 py-1.5 text-sm ${
                      status === s.value
                        ? 'bg-orange-500 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={hideResolved}
                onChange={(e) => setHideResolved(e.target.checked)}
                className="w-4 h-4 text-orange-500"
              />
              <span className="text-sm text-gray-700">Hide Resolved</span>
            </label>
          </div>
        </div>

        {/* Grouped Matches */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-500">Loading...</div>
        ) : groupedMatches?.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No matches found for the selected filters
          </div>
        ) : (
          <div className="space-y-4">
            {groupedMatches?.map((group) => (
              <RuleGroup
                key={group.ruleId}
                group={group}
                isExpanded={expandedRules.has(group.ruleId)}
                onToggle={() => toggleExpanded(group.ruleId)}
                timeRange={timeRange}
                status={status}
                hideResolved={hideResolved}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RuleGroup({
  group,
  isExpanded,
  onToggle,
  timeRange,
  status,
  hideResolved,
}: {
  group: GroupedMatches;
  isExpanded: boolean;
  onToggle: () => void;
  timeRange: TimeRange;
  status: Status | 'all';
  hideResolved: boolean;
}) {
  const { data: matches } = useQuery({
    queryKey: ['matches', group.ruleId, timeRange, status, hideResolved],
    queryFn: () =>
      matchesApi.getByRule(group.ruleId, {
        timeRange,
        status: status === 'all' ? undefined : status,
        hideResolved,
      }),
    enabled: isExpanded,
  });

  return (
    <div className="card overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
          <div className="text-left">
            <h3 className="font-semibold text-gray-900">{group.ruleName}</h3>
            <p className="text-sm text-gray-500">
              {group.subreddits.map((s) => `r/${s}`).join(', ')}
              {group.lastMatchAt && (
                <span className="ml-2">
                  • Last: {formatRelativeTime(group.lastMatchAt)}
                </span>
              )}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-red-500 text-white text-sm font-bold">
          {group.matchCount}
        </span>
      </button>

      {isExpanded && matches && (
        <div className="border-t border-gray-200 divide-y divide-gray-100">
          {matches.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}

function MatchCard({ match }: { match: MatchedPost }) {
  const queryClient = useQueryClient();

  const statusMutation = useMutation({
    mutationFn: (status: Status) => matchesApi.updateStatus(match.id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
    },
  });

  return (
    <div className="p-4 hover:bg-gray-50">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {match.rating && <RatingStars rating={match.rating} />}
            <Link
              to={`/matches/${match.id}`}
              className="font-medium text-gray-900 hover:text-orange-600 truncate"
            >
              {match.title}
            </Link>
          </div>

          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span>r/{match.subreddit}</span>
            <span>u/{match.author}</span>
            <span>{formatRelativeTime(match.matchedAt)}</span>
            <StatusBadge status={match.status} />
            {match.notes && match.notes.length > 0 && (
              <span className="flex items-center gap-1">
                <MessageSquare size={14} />
                {match.notes.length}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={match.postUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary text-sm py-1.5"
          >
            <ExternalLink size={16} className="mr-1" />
            Reddit
          </a>

          {match.status !== 'resolved' && (
            <button
              onClick={() => statusMutation.mutate('resolved')}
              className="btn btn-secondary text-sm py-1.5"
              disabled={statusMutation.isPending}
            >
              <CheckCircle size={16} className="mr-1" />
              Resolve
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const styles = {
    new: 'badge-new',
    viewed: 'badge-viewed',
    resolved: 'badge-resolved',
  };

  return <span className={`badge ${styles[status]}`}>{status}</span>;
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={14}
          className={star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
        />
      ))}
    </div>
  );
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
