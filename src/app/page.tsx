"use client";

import { useState, useEffect } from "react";

type Schedule = {
  id: string;
  url: string;
  emailSettings: 'random' | 'specific';
  email: string | null;
  time: string;
  status: 'pending' | 'completed' | 'failed';
};

export default function Home() {
  const [url, setUrl] = useState("");
  const [time, setTime] = useState("");
  const [emailSettings, setEmailSettings] = useState<'random' | 'specific'>('random');
  const [email, setEmail] = useState("");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    try {
      const res = await fetch("/api/schedule");
      if (res.ok) {
        const data = await res.json();
        setSchedules(data.schedules || []);
      }
    } catch (e) {
      console.error("Failed to fetch schedules");
    }
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatusMsg(null);

    try {
      const payload = {
        url,
        time,
        emailSettings,
        email: emailSettings === 'specific' ? email : null,
      };

      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setStatusMsg({ type: "success", text: "Successfully scheduled automated sign-up!" });
        const newSchedule = await res.json();
        setSchedules([newSchedule.data, ...schedules]);
        setUrl("");
        setTime("");
      } else {
        const err = await res.json();
        setStatusMsg({ type: "error", text: err.error || "Failed to schedule." });
      }
    } catch (err) {
      setStatusMsg({ type: "error", text: "Network error occurred." });
    } finally {
      setIsLoading(false);
      setTimeout(() => setStatusMsg(null), 5000);
    }
  };

  return (
    <div className="glass-card">
      <h1>Synup Automator</h1>
      <p className="subtitle">Schedule automated website registrations powered by OpenClaw</p>

      <form onSubmit={handleScheduleSubmit}>
        <div className="form-group">
          <label>Target URL</label>
          <input 
            type="url" 
            placeholder="https://example.com/signup" 
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
        </div>

        <div className="form-group" style={{ flexDirection: 'row', gap: '1rem', marginTop: '1rem' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Email Option</label>
            <select 
              value={emailSettings} 
              onChange={(e) => setEmailSettings(e.target.value as 'random' | 'specific')}
              style={{ padding: '0.5rem', borderRadius: '4px', width: '100%', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              <option value="random">Generate Random Email</option>
              <option value="specific">Use Specific Email</option>
            </select>
          </div>
          {emailSettings === 'specific' && (
            <div style={{ flex: 2 }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>Email Address</label>
              <input 
                type="text" 
                placeholder="you@domain.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ padding: '0.5rem', marginTop: 0 }}
              />
            </div>
          )}
        </div>

        <div className="form-group">
          <label>Schedule Time (Local)</label>
          <input 
            type="time" 
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn-primary" disabled={isLoading}>
          {isLoading ? 'Scheduling...' : 'Set Schedule'}
        </button>

        {statusMsg && (
          <div className={`status ${statusMsg.type}`}>
            {statusMsg.text}
          </div>
        )}
      </form>

      {schedules.length > 0 && (
        <div className="schedules-section">
          <h2>Your Schedules</h2>
          <div className="schedule-list">
            {schedules.map((s) => (
              <div key={s.id} className="schedule-item">
                <div className="schedule-info">
                  <span className="schedule-url">{new URL(s.url).hostname}</span>
                  <span className="schedule-time">Scheduled for {s.time}</span>
                </div>
                <div className="schedule-status" style={{
                  color: s.status === 'completed' ? '#34d399' : s.status === 'failed' ? '#f87171' : '#c4b5fd'
                }}>
                  {s.status.toUpperCase()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
