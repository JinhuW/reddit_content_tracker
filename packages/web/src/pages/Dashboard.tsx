import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bell, ListChecks, TrendingUp, CheckCircle } from 'lucide-react';
import Header from '../components/layout/Header';
import { statsApi, rulesApi } from '../api/client';

export default function Dashboard() {
  const { data: stats } = useQuery({
    queryKey: ['stats', '24h'],
    queryFn: () => statsApi.get('24h'),
  });

  const { data: rules } = useQuery({
    queryKey: ['rules'],
    queryFn: rulesApi.list,
  });

  const { data: statsByRule } = useQuery({
    queryKey: ['stats', 'by-rule', '24h'],
    queryFn: () => statsApi.byRule('24h'),
  });

  const enabledRules = rules?.filter((r) => r.enabled).length ?? 0;

  return (
    <div>
      <Header title="Dashboard" subtitle="Overview of your Reddit alerts" />

      <div className="p-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={Bell}
            label="New Matches (24h)"
            value={stats?.newMatches ?? 0}
            color="orange"
          />
          <StatCard
            icon={TrendingUp}
            label="Total Matches (24h)"
            value={stats?.totalMatches ?? 0}
            color="blue"
          />
          <StatCard
            icon={CheckCircle}
            label="Resolved (24h)"
            value={stats?.resolvedMatches ?? 0}
            color="green"
          />
          <StatCard
            icon={ListChecks}
            label="Active Rules"
            value={enabledRules}
            color="purple"
          />
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Rules by Matches */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Top Rules (24h)</h2>
            {statsByRule?.length ? (
              <div className="space-y-3">
                {statsByRule.slice(0, 5).map((item) => (
                  <div
                    key={item.ruleId}
                    className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                  >
                    <span className="text-gray-700">{item.ruleName}</span>
                    <span className="badge bg-orange-100 text-orange-800">
                      {item.count} matches
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No matches yet</p>
            )}
          </div>

          {/* Quick Actions */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link
                to="/rules/new"
                className="block p-4 border border-gray-200 rounded-lg hover:border-orange-300 hover:bg-orange-50 transition-colors"
              >
                <span className="font-medium text-gray-900">Create New Rule</span>
                <p className="text-sm text-gray-500 mt-1">
                  Set up a new alert rule for monitoring Reddit
                </p>
              </Link>
              <Link
                to="/matches"
                className="block p-4 border border-gray-200 rounded-lg hover:border-orange-300 hover:bg-orange-50 transition-colors"
              >
                <span className="font-medium text-gray-900">View All Matches</span>
                <p className="text-sm text-gray-500 mt-1">
                  See all posts that matched your rules
                </p>
              </Link>
              <Link
                to="/test"
                className="block p-4 border border-gray-200 rounded-lg hover:border-orange-300 hover:bg-orange-50 transition-colors"
              >
                <span className="font-medium text-gray-900">Test Prompt</span>
                <p className="text-sm text-gray-500 mt-1">
                  Test your AI prompt with sample posts
                </p>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  color: 'orange' | 'blue' | 'green' | 'purple';
}) {
  const colors = {
    orange: 'bg-orange-100 text-orange-600',
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
  };

  return (
    <div className="card p-6">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colors[color]}`}>
          <Icon size={24} />
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-sm text-gray-500">{label}</p>
        </div>
      </div>
    </div>
  );
}
