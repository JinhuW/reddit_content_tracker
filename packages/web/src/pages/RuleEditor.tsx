import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, X, Plus, Trash2 } from 'lucide-react';
import Header from '../components/layout/Header';
import { rulesApi, testApi } from '../api/client';
import type { CreateRuleRequest, AIModel } from '../types';

const TRACKING_PERIODS = [
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 60, label: '1 hour' },
  { value: 360, label: '6 hours' },
  { value: 1440, label: '24 hours' },
  { value: 10080, label: '7 days' },
];

export default function RuleEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditing = Boolean(id);

  const { data: existingRule } = useQuery({
    queryKey: ['rules', id],
    queryFn: () => rulesApi.get(id!),
    enabled: isEditing,
  });

  const { data: aiConfig } = useQuery({
    queryKey: ['ai-config'],
    queryFn: testApi.getAIModels,
  });

  const [form, setForm] = useState<CreateRuleRequest>({
    name: '',
    subreddits: [],
    trackingPeriodMinutes: 60,
    keywordsInclude: [],
    keywordsExclude: [],
    aiEnabled: false,
    aiModel: '',
    aiPrompt: '',
    notifications: { email: { to: [] } },
    autoReplyEnabled: false,
    autoReplyPrompt: '',
  });

  const [newSubreddit, setNewSubreddit] = useState('');
  const [newKeywordInclude, setNewKeywordInclude] = useState('');
  const [newKeywordExclude, setNewKeywordExclude] = useState('');
  const [newEmail, setNewEmail] = useState('');

  useEffect(() => {
    if (existingRule) {
      setForm({
        name: existingRule.name,
        subreddits: existingRule.subreddits,
        trackingPeriodMinutes: existingRule.trackingPeriodMinutes,
        keywordsInclude: existingRule.keywordsInclude,
        keywordsExclude: existingRule.keywordsExclude,
        aiEnabled: existingRule.aiEnabled,
        aiModel: existingRule.aiModel,
        aiPrompt: existingRule.aiPrompt,
        notifications: existingRule.notifications,
        autoReplyEnabled: existingRule.autoReplyEnabled,
        autoReplyPrompt: existingRule.autoReplyPrompt,
      });
    }
  }, [existingRule]);

  const createMutation = useMutation({
    mutationFn: rulesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      navigate('/rules');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateRuleRequest }) =>
      rulesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      navigate('/rules');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing && id) {
      updateMutation.mutate({ id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const addItem = (
    field: 'subreddits' | 'keywordsInclude' | 'keywordsExclude',
    value: string,
    setValue: (v: string) => void
  ) => {
    if (value.trim()) {
      const cleanValue = field === 'subreddits' ? value.replace(/^r\//, '') : value;
      if (!form[field]?.includes(cleanValue)) {
        setForm({ ...form, [field]: [...(form[field] || []), cleanValue] });
      }
      setValue('');
    }
  };

  const removeItem = (
    field: 'subreddits' | 'keywordsInclude' | 'keywordsExclude',
    value: string
  ) => {
    setForm({ ...form, [field]: form[field]?.filter((v) => v !== value) });
  };

  return (
    <div>
      <Header
        title={isEditing ? 'Edit Rule' : 'Create Rule'}
        subtitle={isEditing ? `Editing: ${existingRule?.name}` : 'Set up a new alert rule'}
      />

      <form onSubmit={handleSubmit} className="p-6 max-w-4xl">
        <div className="space-y-6">
          {/* Basic Info */}
          <section className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Basic Information</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rule Name *
                </label>
                <input
                  type="text"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="e.g., Server Parts"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subreddits *
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    className="input flex-1"
                    value={newSubreddit}
                    onChange={(e) => setNewSubreddit(e.target.value)}
                    placeholder="e.g., hardwareswap"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addItem('subreddits', newSubreddit, setNewSubreddit);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => addItem('subreddits', newSubreddit, setNewSubreddit)}
                  >
                    <Plus size={20} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.subreddits?.map((sub) => (
                    <span
                      key={sub}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-orange-100 text-orange-800 rounded"
                    >
                      r/{sub}
                      <button
                        type="button"
                        onClick={() => removeItem('subreddits', sub)}
                        className="hover:text-orange-900"
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tracking Period
                </label>
                <select
                  className="input"
                  value={form.trackingPeriodMinutes}
                  onChange={(e) =>
                    setForm({ ...form, trackingPeriodMinutes: Number(e.target.value) })
                  }
                >
                  {TRACKING_PERIODS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Keywords */}
          <section className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Keyword Filtering</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Include Keywords (match any)
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    className="input flex-1"
                    value={newKeywordInclude}
                    onChange={(e) => setNewKeywordInclude(e.target.value)}
                    placeholder="e.g., SSD, RAM"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addItem('keywordsInclude', newKeywordInclude, setNewKeywordInclude);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      addItem('keywordsInclude', newKeywordInclude, setNewKeywordInclude)
                    }
                  >
                    <Plus size={20} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.keywordsInclude?.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded"
                    >
                      {kw}
                      <button
                        type="button"
                        onClick={() => removeItem('keywordsInclude', kw)}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Exclude Keywords
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    className="input flex-1"
                    value={newKeywordExclude}
                    onChange={(e) => setNewKeywordExclude(e.target.value)}
                    placeholder="e.g., [W], WTB"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addItem('keywordsExclude', newKeywordExclude, setNewKeywordExclude);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      addItem('keywordsExclude', newKeywordExclude, setNewKeywordExclude)
                    }
                  >
                    <Plus size={20} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.keywordsExclude?.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded"
                    >
                      {kw}
                      <button
                        type="button"
                        onClick={() => removeItem('keywordsExclude', kw)}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* AI Configuration */}
          <section className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">AI Analysis</h2>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.aiEnabled}
                  onChange={(e) => setForm({ ...form, aiEnabled: e.target.checked })}
                  className="w-4 h-4 text-orange-500"
                />
                <span className="text-sm">Enable AI</span>
              </label>
            </div>

            {form.aiEnabled && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    AI Model
                  </label>
                  <select
                    className="input"
                    value={form.aiModel || ''}
                    onChange={(e) => setForm({ ...form, aiModel: e.target.value })}
                  >
                    <option value="">Default ({aiConfig?.defaultModel})</option>
                    {aiConfig?.models.map((model: AIModel) => (
                      <option key={model.id} value={model.id}>
                        {model.name} ({model.provider})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    AI Prompt
                  </label>
                  <textarea
                    className="input min-h-[150px]"
                    value={form.aiPrompt || ''}
                    onChange={(e) => setForm({ ...form, aiPrompt: e.target.value })}
                    placeholder="Describe what the AI should look for in posts..."
                  />
                </div>
              </div>
            )}
          </section>

          {/* Notifications */}
          <section className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Notifications</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Recipients
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="email"
                  className="input flex-1"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="email@example.com"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (newEmail.trim()) {
                        const emails = form.notifications?.email?.to || [];
                        if (!emails.includes(newEmail)) {
                          setForm({
                            ...form,
                            notifications: {
                              ...form.notifications,
                              email: { to: [...emails, newEmail] },
                            },
                          });
                        }
                        setNewEmail('');
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    if (newEmail.trim()) {
                      const emails = form.notifications?.email?.to || [];
                      if (!emails.includes(newEmail)) {
                        setForm({
                          ...form,
                          notifications: {
                            ...form.notifications,
                            email: { to: [...emails, newEmail] },
                          },
                        });
                      }
                      setNewEmail('');
                    }
                  }}
                >
                  <Plus size={20} />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.notifications?.email?.to?.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded"
                  >
                    {email}
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          notifications: {
                            ...form.notifications,
                            email: {
                              to: form.notifications?.email?.to?.filter((e) => e !== email) || [],
                            },
                          },
                        })
                      }
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/rules')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex items-center gap-2"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              <Save size={20} />
              {isEditing ? 'Save Changes' : 'Create Rule'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
