import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { FlaskConical, Check, X, Loader2 } from 'lucide-react';
import Header from '../components/layout/Header';
import { testApi } from '../api/client';
import type { AIModel } from '../types';

export default function PromptTester() {
  const [prompt, setPrompt] = useState(
    `Analyze if this Reddit post is selling server parts (SSD, RAM, server equipment) that could be recycled.
Consider:
- Is this a selling post (not buying/wanting)?
- Does it mention server-related hardware?
- Is it from a legitimate seller?

Return JSON: {"match": true/false, "reason": "explanation"}`
  );
  const [title, setTitle] = useState('[FS] 10x Samsung 870 EVO 1TB SSDs - $50 each');
  const [body, setBody] = useState(
    'Cleaning out my homelab. These were pulled from working servers. CDI available upon request. Shipping included in CONUS.'
  );
  const [selectedModel, setSelectedModel] = useState('');

  const { data: aiConfig } = useQuery({
    queryKey: ['ai-config'],
    queryFn: testApi.getAIModels,
  });

  const testMutation = useMutation({
    mutationFn: () =>
      testApi.testPrompt({
        prompt,
        model: selectedModel || aiConfig?.defaultModel || '',
        title,
        body,
      }),
  });

  const keywordMutation = useMutation({
    mutationFn: () =>
      testApi.testKeywords({
        title,
        body,
        includeKeywords: ['SSD', 'RAM', 'server', 'DDR4', 'NVMe', '[FS]', '[S]'],
        excludeKeywords: ['[W]', 'WTB', 'buying'],
      }),
  });

  return (
    <div>
      <Header
        title="Prompt Tester"
        subtitle="Test your AI prompts with sample posts"
      />

      <div className="p-6 max-w-4xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="space-y-6">
            {/* Model Selection */}
            <div className="card p-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                AI Model
              </label>
              <select
                className="input"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
              >
                <option value="">Default ({aiConfig?.defaultModel})</option>
                {aiConfig?.models.map((model: AIModel) => (
                  <option key={model.id} value={model.id}>
                    {model.name} ({model.provider})
                  </option>
                ))}
              </select>
            </div>

            {/* Prompt */}
            <div className="card p-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Prompt
              </label>
              <textarea
                className="input min-h-[200px] font-mono text-sm"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Enter your AI prompt..."
              />
            </div>

            {/* Sample Post */}
            <div className="card p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                Sample Post
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Post title..."
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Body
                  </label>
                  <textarea
                    className="input min-h-[120px]"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Post body..."
                  />
                </div>
              </div>
            </div>

            {/* Test Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => testMutation.mutate()}
                disabled={testMutation.isPending || !prompt || !title}
                className="btn btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {testMutation.isPending ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <FlaskConical size={18} />
                )}
                Test AI Prompt
              </button>

              <button
                onClick={() => keywordMutation.mutate()}
                disabled={keywordMutation.isPending || !title}
                className="btn btn-secondary flex items-center justify-center gap-2"
              >
                {keywordMutation.isPending ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  'Test Keywords'
                )}
              </button>
            </div>
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {/* AI Result */}
            <div className="card p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                AI Analysis Result
              </h3>

              {testMutation.isPending ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={24} className="animate-spin text-orange-500" />
                </div>
              ) : testMutation.data ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    {testMutation.data.match ? (
                      <div className="flex items-center gap-2 text-green-600">
                        <Check size={24} />
                        <span className="text-lg font-semibold">Match</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-red-600">
                        <X size={24} />
                        <span className="text-lg font-semibold">No Match</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs text-gray-500 uppercase mb-1">
                      Reason
                    </h4>
                    <p className="text-gray-700">{testMutation.data.reason}</p>
                  </div>

                  <details className="mt-4">
                    <summary className="text-sm text-gray-500 cursor-pointer hover:text-gray-700">
                      View raw response
                    </summary>
                    <pre className="mt-2 p-3 bg-gray-50 rounded text-xs overflow-x-auto">
                      {testMutation.data.rawResponse}
                    </pre>
                  </details>
                </div>
              ) : testMutation.error ? (
                <div className="p-4 bg-red-50 text-red-700 rounded-lg">
                  <p className="font-medium">Error</p>
                  <p className="text-sm mt-1">
                    {testMutation.error instanceof Error
                      ? testMutation.error.message
                      : 'An error occurred'}
                  </p>
                </div>
              ) : (
                <p className="text-gray-500 text-sm py-4 text-center">
                  Click "Test AI Prompt" to see results
                </p>
              )}
            </div>

            {/* Keyword Result */}
            <div className="card p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                Keyword Matching Result
              </h3>

              {keywordMutation.isPending ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={24} className="animate-spin text-orange-500" />
                </div>
              ) : keywordMutation.data ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    {keywordMutation.data.matched ? (
                      <div className="flex items-center gap-2 text-green-600">
                        <Check size={24} />
                        <span className="text-lg font-semibold">Match</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-red-600">
                        <X size={24} />
                        <span className="text-lg font-semibold">No Match</span>
                      </div>
                    )}
                  </div>

                  {keywordMutation.data.matchedKeywords.length > 0 && (
                    <div>
                      <h4 className="text-xs text-gray-500 uppercase mb-2">
                        Matched Keywords
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {keywordMutation.data.matchedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-1 bg-green-100 text-green-800 text-sm rounded"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-gray-500 text-sm py-4 text-center">
                  Click "Test Keywords" to see results
                </p>
              )}
            </div>

            {/* Sample Posts */}
            <div className="card p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                Sample Posts to Try
              </h3>

              <div className="space-y-2">
                <SamplePost
                  title="[FS] 10x Samsung 870 EVO 1TB SSDs - $50 each"
                  body="Cleaning out my homelab. These were pulled from working servers."
                  onClick={(t, b) => {
                    setTitle(t);
                    setBody(b);
                  }}
                />
                <SamplePost
                  title="[W] Looking for DDR4 ECC RAM"
                  body="Need 64GB or more for my server build. Preferably Samsung or Hynix."
                  onClick={(t, b) => {
                    setTitle(t);
                    setBody(b);
                  }}
                />
                <SamplePost
                  title="[S] Dell R730 Server - 2x E5-2680v4, 256GB RAM"
                  body="Decommissioned from datacenter. Includes rails and bezel. Local pickup only."
                  onClick={(t, b) => {
                    setTitle(t);
                    setBody(b);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SamplePost({
  title,
  body,
  onClick,
}: {
  title: string;
  body: string;
  onClick: (title: string, body: string) => void;
}) {
  return (
    <button
      onClick={() => onClick(title, body)}
      className="w-full p-3 text-left border border-gray-200 rounded-lg hover:border-orange-300 hover:bg-orange-50 transition-colors"
    >
      <p className="font-medium text-gray-900 text-sm truncate">{title}</p>
      <p className="text-xs text-gray-500 truncate mt-1">{body}</p>
    </button>
  );
}
