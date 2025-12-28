import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import Dashboard from './pages/Dashboard';
import RulesPage from './pages/RulesPage';
import RuleEditor from './pages/RuleEditor';
import MatchesPage from './pages/MatchesPage';
import MatchDetail from './pages/MatchDetail';
import PromptTester from './pages/PromptTester';

function App() {
  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/rules" element={<RulesPage />} />
          <Route path="/rules/new" element={<RuleEditor />} />
          <Route path="/rules/:id/edit" element={<RuleEditor />} />
          <Route path="/matches" element={<MatchesPage />} />
          <Route path="/matches/:id" element={<MatchDetail />} />
          <Route path="/test" element={<PromptTester />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
