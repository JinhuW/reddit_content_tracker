import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import Header from '../components/layout/Header';
import { rulesApi } from '../api/client';
import type { AlertRule } from '../types';

export default function RulesPage() {
  const queryClient = useQueryClient();

  const { data: rules, isLoading } = useQuery({
    queryKey: ['rules'],
    queryFn: rulesApi.list,
  });

  const toggleMutation = useMutation({
    mutationFn: rulesApi.toggle,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rules'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: rulesApi.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rules'] }),
  });

  const handleDelete = (rule: AlertRule) => {
    if (confirm(`Delete rule "${rule.name}"? This cannot be undone.`)) {
      deleteMutation.mutate(rule.id);
    }
  };

  return (
    <div>
      <Header
        title="Alert Rules"
        subtitle="Manage your Reddit monitoring rules"
        actions={
          <Link to="/rules/new" className="btn btn-primary flex items-center gap-2">
            <Plus size={20} />
            New Rule
          </Link>
        }
      />

      <div className="p-6">
        {isLoading ? (
          <div className="text-center py-12 text-gray-500">Loading...</div>
        ) : rules?.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">No rules created yet</p>
            <Link to="/rules/new" className="btn btn-primary">
              Create Your First Rule
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {rules?.map((rule) => (
              <div key={rule.id} className="card p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {rule.name}
                      </h3>
                      <span
                        className={`badge ${
                          rule.enabled ? 'badge-new' : 'badge-resolved'
                        }`}
                      >
                        {rule.enabled ? 'Active' : 'Disabled'}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-2">
                      {rule.subreddits.map((sub) => (
                        <span
                          key={sub}
                          className="px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded"
                        >
                          r/{sub}
                        </span>
                      ))}
                    </div>

                    <div className="mt-3 text-sm text-gray-500">
                      <span>
                        Tracking: {formatTrackingPeriod(rule.trackingPeriodMinutes)}
                      </span>
                      {rule.aiEnabled && (
                        <span className="ml-4">
                          AI: {rule.aiModel || 'Default'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleMutation.mutate(rule.id)}
                      className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
                      title={rule.enabled ? 'Disable' : 'Enable'}
                    >
                      {rule.enabled ? (
                        <ToggleRight size={24} className="text-green-500" />
                      ) : (
                        <ToggleLeft size={24} />
                      )}
                    </button>
                    <Link
                      to={`/rules/${rule.id}/edit`}
                      className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
                      title="Edit"
                    >
                      <Pencil size={20} />
                    </Link>
                    <button
                      onClick={() => handleDelete(rule)}
                      className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                      title="Delete"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function formatTrackingPeriod(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}
