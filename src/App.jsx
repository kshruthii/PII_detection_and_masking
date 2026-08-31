import { useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Detection, { SAMPLE_TEXT } from './pages/Detection.jsx';
import Policies from './pages/Policies.jsx';
import Analytics from './pages/Analytics.jsx';
import { DEFAULT_USERS, userById } from './lib/policies.js';
import { detectPII } from './lib/api.js';
import { analyze, aboveThreshold } from './lib/analyzer.js';
import { anonymize } from './lib/anonymizer.js';
import { summarise } from './lib/stats.js';
import { load, save } from './lib/storage.js';

const PAGES = { dashboard: Dashboard, detection: Detection, policies: Policies, analytics: Analytics };

const previewOf = (text) => {
  const flat = text.replace(/\s*\n\s*/g, '  /  ').trim();
  return flat.length > 96 ? `${flat.slice(0, 96)}…` : flat;
};

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [theme, setTheme] = useState(() => load('theme', 'dark'));
  const [threshold, setThreshold] = useState(() => load('threshold', 0.8));
  const [text, setTextRaw] = useState(SAMPLE_TEXT);
  const [fileNote, setFileNote] = useState('');
  const [users, setUsers] = useState(() => {
    const stored = load('users', null);
    const valid = Array.isArray(stored)
      && stored.length === DEFAULT_USERS.length
      && stored.every((u) => u && u.id && Array.isArray(u.policy));
    if (!valid) return DEFAULT_USERS;
    // Keep presentation fields from source; only the policy is user-editable.
    return DEFAULT_USERS.map((base) => ({
      ...base,
      policy: stored.find((u) => u.id === base.id)?.policy ?? base.policy,
    }));
  });
  const [currentUserId, setUser] = useState('user-1');
  const [detection, setDetection] = useState(null);
  const [armed, setArmed] = useState(false);
  const [history, setHistory] = useState(() => load('history', []));

  useEffect(() => { save('theme', theme); }, [theme]);
  useEffect(() => { save('threshold', threshold); }, [threshold]);
  useEffect(() => { save('users', users); }, [users]);
  useEffect(() => { save('history', history); }, [history]);

  const user = userById(users, currentUserId);
  const policy = user.policy;

  const setText = (next) => {
    setTextRaw(next);
    setArmed(false);
  };

  // Live pass used by the dashboard preview; independent of the Detect button.
  const live = useMemo(() => analyze(text), [text]);
  const liveKept = useMemo(() => aboveThreshold(live, threshold), [live, threshold]);

  const stale = Boolean(detection) && detection.text !== text;
  const kept = useMemo(
    () => (detection ? aboveThreshold(detection.entities, threshold) : []),
    [detection, threshold],
  );

  // Protected output recomputes whenever the identity, policy or threshold changes, so
  // switching identity updates both panes without re-running detection.
  const protection = useMemo(
    () => (armed && detection ? anonymize(detection.text, kept, policy) : null),
    [armed, detection, kept, policy],
  );

  const detect = async () => {
    const entities = await detectPII(text);
    setDetection({ text, entities });
    setArmed(false);
    setPage('detection');
  };

  const protect = async () => {
    let current = detection;
    if (!current || current.text !== text) {
      current = { text, entities: await detectPII(text) };
      setDetection(current);
    }
    setArmed(true);

    const qualifying = aboveThreshold(current.entities, threshold);
    const result = anonymize(current.text, qualifying, policy);
    const stats = summarise({ entities: current.entities, threshold, spans: result.spans });
    setHistory((prev) => [
      {
        id: `${Date.now()}`,
        at: new Date().toISOString(),
        userId: user.id,
        userName: user.name,
        threshold,
        total: stats.total,
        aboveThreshold: stats.aboveThreshold,
        byType: stats.byType,
        byOperator: stats.byOperator,
        preview: previewOf(result.text),
      },
      ...prev,
    ].slice(0, 50));
  };

  const updatePolicy = (id, next) =>
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, policy: next } : u)));

  const resetPolicy = (id) => {
    const original = DEFAULT_USERS.find((u) => u.id === id);
    if (original) updatePolicy(id, original.policy);
  };

  const app = {
    page, setPage, theme, threshold, text, setText, fileNote, setFileNote,
    users, currentUserId, setUser, user, policy, updatePolicy, resetPolicy,
    detection, protection, stale, kept, live, liveKept,
    detect, protect, history, clearHistory: () => setHistory([]),
  };

  const Page = PAGES[page];

  return (
    <div className={`pii-app ${theme}`}>
      <div className="shell">
        <Sidebar
          page={page}
          onPage={setPage}
          users={users}
          currentUserId={currentUserId}
          onUser={setUser}
          aboveCount={kept.length}
        />
        <div className="main">
          <TopBar
            page={page}
            threshold={threshold}
            onThreshold={setThreshold}
            theme={theme}
            onTheme={setTheme}
          />
          <div className="content">
            <Page app={app} />
          </div>
        </div>
      </div>
    </div>
  );
}
