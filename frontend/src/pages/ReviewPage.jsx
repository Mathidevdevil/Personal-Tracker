import { useCallback, useEffect, useState } from 'react';
import { Calendar, MoonStar, Save } from 'lucide-react';
import { apiRequest } from '../api/client';
import { GlassCard } from '../components/ui/GlassCard';

function getTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function formatReadable(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ReviewPage() {
  const [date, setDate] = useState(getTodayIso());
  const [wentWell, setWentWell] = useState('');
  const [didntGoWell, setDidntGoWell] = useState('');
  const [tomorrowFirstTask, setTomorrowFirstTask] = useState('');
  const [recent, setRecent] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const loadReview = useCallback(async (targetDate) => {
    setLoading(true);
    try {
      setError('');
      const [current, recentList] = await Promise.all([
        apiRequest(`/reviews?date=${targetDate}`),
        apiRequest('/reviews/recent?limit=7'),
      ]);
      setWentWell(current?.wentWell || '');
      setDidntGoWell(current?.didntGoWell || '');
      setTomorrowFirstTask(current?.tomorrowFirstTask || '');
      setRecent(Array.isArray(recentList) ? recentList : []);
    } catch (err) {
      setError(err.message || 'Could not load night review.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReview(date);
  }, [date, loadReview]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      await apiRequest(`/reviews/${date}`, {
        method: 'PUT',
        body: JSON.stringify({
          wentWell: wentWell.trim(),
          didntGoWell: didntGoWell.trim(),
          tomorrowFirstTask: tomorrowFirstTask.trim(),
        }),
      });
      setSavedMsg('Night review saved.');
      window.setTimeout(() => setSavedMsg(''), 3000);
      const recentList = await apiRequest('/reviews/recent?limit=7');
      setRecent(Array.isArray(recentList) ? recentList : []);
    } catch (err) {
      setError(err.message || 'Could not save night review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="today-stack">
      <GlassCard as="header" className="planner-header-card">
        <div className="planner-header-top">
          <div>
            <h1 className="today-heading">Night Review</h1>
            <p className="today-date">Reflect briefly and set tomorrow&apos;s first win</p>
          </div>
          <div className="field" style={{ minWidth: 165 }}>
            <input
              type="date"
              className="input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Review date"
            />
          </div>
        </div>
      </GlassCard>

      {error && <div className="alert-error">{error}</div>}
      {savedMsg && <div className="planner-notice">{savedMsg}</div>}

      <GlassCard as="section" className="section-card" delay={0.05}>
        <div className="section-header">
          <h2 className="section-heading">
            <MoonStar size={15} color="var(--accent)" />
            <span>{formatReadable(date)}</span>
          </h2>
        </div>

        {loading ? (
          <div className="state-card">
            <div className="spinner" />
            <p style={{ margin: 0 }}>Loading reflection...</p>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSave}>
            <div className="field">
              <label htmlFor="went-well">What went well today?</label>
              <textarea
                id="went-well"
                className="textarea"
                placeholder="Wins, progress, moments you are proud of..."
                value={wentWell}
                onChange={(e) => setWentWell(e.target.value)}
                maxLength={2000}
              />
            </div>

            <div className="field">
              <label htmlFor="didnt-go-well">What didn&apos;t go well?</label>
              <textarea
                id="didnt-go-well"
                className="textarea"
                placeholder="Distractions, blockers, or what you'd do differently..."
                value={didntGoWell}
                onChange={(e) => setDidntGoWell(e.target.value)}
                maxLength={2000}
              />
            </div>

            <div className="field">
              <label htmlFor="tomorrow-first">Tomorrow&apos;s first task</label>
              <input
                id="tomorrow-first"
                className="input"
                placeholder="The very first thing you'll start tomorrow"
                value={tomorrowFirstTask}
                onChange={(e) => setTomorrowFirstTask(e.target.value)}
                maxLength={255}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} />
                <span>{saving ? 'Saving...' : 'Save review'}</span>
              </button>
            </div>
          </form>
        )}
      </GlassCard>

      <GlassCard as="section" className="section-card" delay={0.1}>
        <div className="section-header">
          <h2 className="section-heading">
            <Calendar size={15} color="var(--accent)" />
            <span>Recent reflections</span>
          </h2>
          <span className="section-count">{recent.length}</span>
        </div>

        {recent.length === 0 ? (
          <p className="empty-inline">Your saved night reviews will appear here.</p>
        ) : (
          <div className="checklist">
            {recent.map((item) => (
              <button
                key={item.id}
                type="button"
                className="review-history-row"
                onClick={() => setDate(item.reviewDate)}
              >
                <div className="review-history-date">{formatReadable(item.reviewDate)}</div>
                <div className="review-history-text">
                  {item.tomorrowFirstTask
                    ? `First task: ${item.tomorrowFirstTask}`
                    : item.wentWell || item.didntGoWell || 'Saved reflection'}
                </div>
              </button>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
