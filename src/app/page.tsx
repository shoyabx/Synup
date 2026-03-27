"use client";

import { useState, useEffect } from "react";

type Schedule = {
  id: string;
  url: string;
  emailSettings: 'random' | 'specific';
  email: string | null;
  time: string;
  adHoc?: boolean;
  status: 'pending' | 'completed' | 'failed';
  resultMessage?: string | null;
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
    const interval = setInterval(fetchSchedules, 3000);
    return () => clearInterval(interval);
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

  const handleScheduleSubmit = async (e: React.FormEvent, isAdHoc = false) => {
    e.preventDefault();
    if (url.trim().includes(' ')) {
      setStatusMsg({ type: "error", text: "URL cannot contain spaces." });
      return;
    }
    
    setIsLoading(true);
    setStatusMsg(null);

    try {
      // For ad-hoc, we set time to current ISO string
      const payloadTime = isAdHoc ? new Date().toISOString() : time;

      const payload = {
        url: url.trim(),
        time: payloadTime,
        emailSettings,
        email: emailSettings === 'specific' ? email : null,
      };

      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setStatusMsg({ type: "success", text: isAdHoc ? "Successfully started ad-hoc run!" : "Successfully scheduled automated sign-up!" });
        const newSchedule = await res.json();
        setSchedules(prev => [newSchedule.data, ...prev]);
        if (!isAdHoc) {
          setUrl("");
          setTime("");
        }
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

      <form onSubmit={(e) => handleScheduleSubmit(e, false)}>
        <div className="form-group">
          <label>Target URL</label>
          <input 
            type="text" 
            placeholder="example.com/signup" 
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
            type="datetime-local" 
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
          <button type="submit" className="btn-primary" disabled={isLoading || !time} style={{ flex: 1 }}>
            {isLoading ? 'Scheduling...' : 'Set Schedule'}
          </button>
          <button 
            type="button" 
            className="btn-primary" 
            style={{ flex: 1, backgroundColor: '#3b82f6', borderColor: '#2563eb' }} 
            onClick={(e) => handleScheduleSubmit(e as any, true)}
            disabled={isLoading}
          >
            Run Now
          </button>
        </div>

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
            {schedules.map((s) => {
              let displayUrl = s.url;
              try { displayUrl = new URL(s.url).hostname; } catch {}
              const isAdHoc = s.adHoc;
              const scheduledAt = isAdHoc
                ? 'Ad-hoc run'
                : new Date(s.time).toLocaleString();
              return (
                <div key={s.id} className="schedule-item">
                  <div className="schedule-info">
                    <span className="schedule-url">{displayUrl}</span>
                    <span className="schedule-time">{scheduledAt}</span>
                    {s.resultMessage && (
                      <span style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '2px' }}>
                        {s.resultMessage}
                      </span>
                    )}
                  </div>
                  <div className="schedule-status" style={{
                    color: s.status === 'completed' ? '#34d399' : s.status === 'failed' ? '#f87171' : '#c4b5fd'
                  }}>
                    {s.status.toUpperCase()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
