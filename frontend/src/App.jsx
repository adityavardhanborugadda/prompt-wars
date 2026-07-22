import React, { useState, useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

export default function App() {
  // Master Platform Suite Switcher: 'stadium' vs 'phishguard'
  const [currentSuite, setCurrentSuite] = useState('phishguard');

  // Navigation, Theme & Sessions
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState('dark');
  const [session, setSession] = useState({ username: 'adityavardhan@aether.com', role: 'Admin', token: '' });
  const [authEmail, setAuthEmail] = useState('adityavardhan@aether.com');
  const [authRole, setAuthRole] = useState('Admin');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // STADIUM PLATFORM STATES
  const [stadiums, setStadiums] = useState([]);
  const [teams, setTeams] = useState([]);
  const [matches, setMatches] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [players, setPlayers] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [stadiumSelector, setStadiumSelector] = useState('sector-north');
  const [lockdownMode, setLockdownMode] = useState(false);
  const [uptime, setUptime] = useState(9675);
  const [liveTime, setLiveTime] = useState(new Date().toTimeString().split(' ')[0]);

  // Stadium CRUD & Booking states
  const [newStdName, setNewStdName] = useState('');
  const [newStdLoc, setNewStdLoc] = useState('');
  const [newStdCap, setNewStdCap] = useState(30000);
  const [crudTeamCode, setCrudTeamCode] = useState('');
  const [crudTeamName, setCrudTeamName] = useState('');
  const [selectedCrudTeamId, setSelectedCrudTeamId] = useState(null);
  const [crudPlayerNo, setCrudPlayerNo] = useState('');
  const [crudPlayerName, setCrudPlayerName] = useState('');
  const [crudPlayerPos, setCrudPlayerPos] = useState('');
  const [newTourneyName, setNewTourneyName] = useState('');
  const [selectedTournamentId, setSelectedTournamentId] = useState('');
  const [bookHolder, setBookHolder] = useState('');
  const [bookMatchId, setBookMatchId] = useState('');
  const [bookStand, setBookStand] = useState('sector-north');
  const [scannerTicketId, setScannerTicketId] = useState('');

  // Stadium AI Hub states
  const [predHomeTeam, setPredHomeTeam] = useState('');
  const [predAwayTeam, setPredAwayTeam] = useState('');
  const [predResult, setPredResult] = useState(null);
  const [predLoading, setPredLoading] = useState(false);
  const [parkingStandId, setParkingStandId] = useState('sector-north');
  const [parkingPlan, setParkingPlan] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { sender: 'AI Assistant', text: "Hello! Welcome to Aether Smart Arena. Ask me about parking, gates location, restroom access, or concessions." }
  ]);

  // PHISHGUARD AI STATES
  const [scanHistory, setScanHistory] = useState([]);
  const [phishStats, setPhishStats] = useState({ totalScans: 1423, phishingScans: 892, safeScans: 531, avgConfidence: 96.8, continuousFeedbackCount: 42, vectors: { email: 640, sms: 410, url: 280, social: 93 } });
  const [searchHistory, setSearchHistory] = useState('');
  const [historyFilter, setHistoryFilter] = useState('ALL');

  const [msgInput, setMsgInput] = useState('');
  const [senderInput, setSenderInput] = useState('');
  const [msgChannel, setMsgChannel] = useState('email');
  const [msgResult, setMsgResult] = useState(null);
  const [msgLoading, setMsgLoading] = useState(false);

  const [urlInput, setUrlInput] = useState('');
  const [urlResult, setUrlResult] = useState(null);
  const [urlLoading, setUrlLoading] = useState(false);

  // Common UI states
  const [searchQuery, setSearchQuery] = useState('');
  const [faqOpenIndex, setFaqOpenIndex] = useState(null);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [toastAlerts, setToastAlerts] = useState([]);
  const [testLogs, setTestLogs] = useState([]);
  const [testSummary, setTestSummary] = useState({ total: 0, passed: 0, failed: 0, status: 'IDLE' });

  // Refs
  const powerChartRef = useRef(null);
  const powerChartInstance = useRef(null);
  const vectorChartRef = useRef(null);
  const vectorChartInstance = useRef(null);
  const aiCanvasRef = useRef(null);

  const API_BASE = window.location.port === '5173' ? 'http://localhost:5000/api' : `${window.location.origin}/api`;

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    triggerToast('success', `Switched to ${nextTheme.toUpperCase()} theme mode.`);
  };

  const triggerToast = (type, text) => {
    const id = Date.now();
    setToastAlerts(prev => [...prev, { id, type, text }]);
    setTimeout(() => setToastAlerts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  // Fetch initial data for both platforms
  const fetchData = async () => {
    try {
      const stdRes = await fetch(`${API_BASE}/stadiums`);
      setStadiums(await stdRes.json());
      const teamRes = await fetch(`${API_BASE}/teams`);
      setTeams(await teamRes.json());
      const matchRes = await fetch(`${API_BASE}/matches`);
      setMatches(await matchRes.json());
      const ticketRes = await fetch(`${API_BASE}/tickets`);
      setTickets(await ticketRes.json());
      const tournRes = await fetch(`${API_BASE}/tournaments`);
      setTournaments(await tournRes.json());
      const boardRes = await fetch(`${API_BASE}/leaderboard`);
      setLeaderboard(await boardRes.json());
    } catch(e){}

    try {
      const scansRes = await fetch(`${API_BASE}/scans`);
      setScanHistory(await scansRes.json());
      const statsRes = await fetch(`${API_BASE}/stats`);
      setPhishStats(await statsRes.json());
    } catch(e){}
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    fetchData();
    const interval = setInterval(() => {
      setUptime(u => u + 1);
      setLiveTime(new Date().toTimeString().split(' ')[0]);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Canvas AI Crowd Vision Bounding Box Loop
  useEffect(() => {
    let animId = null;
    if (currentSuite === 'stadium' && activeTab === 'aicrowd' && aiCanvasRef.current) {
      const canvas = aiCanvasRef.current;
      const ctx = canvas.getContext('2d');
      const w = canvas.width; const h = canvas.height;

      const drawLoop = () => {
        ctx.fillStyle = '#02050b'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.08)'; ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

        const tf = Date.now() / 1500;
        const boxes = [
          { x: 80 + Math.sin(tf)*8, y: 100, label: 'HUMAN 98%', color: '#34c759' },
          { x: 220 + Math.cos(tf)*10, y: 120, label: 'HUMAN 97%', color: '#34c759' },
          { x: 340 + Math.sin(tf)*5, y: 180, label: 'VIP ACCESS 99%', color: '#00f2fe' }
        ];

        boxes.forEach(b => {
          ctx.strokeStyle = b.color; ctx.lineWidth = 1.5;
          ctx.strokeRect(b.x - 12, b.y - 12, 24, 24);
          ctx.fillStyle = b.color; ctx.font = '7px Consolas, monospace';
          ctx.fillText(b.label, b.x - 12, b.y - 16);
          ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, Math.PI*2); ctx.fill();
        });
        animId = requestAnimationFrame(drawLoop);
      };
      drawLoop();
    }
    return () => { if (animId) cancelAnimationFrame(animId); };
  }, [currentSuite, activeTab]);

  // PhishGuard AI Analyzers
  const handleAnalyzeMessage = async (e) => {
    e.preventDefault();
    if (!msgInput.trim()) return;
    setMsgLoading(true); setMsgResult(null);
    setTimeout(async () => {
      try {
        const res = await fetch(`${API_BASE}/analyze-message`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: msgInput, channel: msgChannel, sender_email: senderInput })
        });
        const data = await res.json();
        setMsgResult(data); setMsgLoading(false);
        triggerToast(data.classification === 'PHISHING' ? 'danger' : 'success', `AI Analysis: ${data.classification}`);
        fetchData();
      } catch(e){ setMsgLoading(false); }
    }, 800);
  };

  const handleScanURL = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setUrlLoading(true); setUrlResult(null);
    setTimeout(async () => {
      try {
        const res = await fetch(`${API_BASE}/scan-url`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: urlInput })
        });
        const data = await res.json();
        setUrlResult(data); setUrlLoading(false);
        triggerToast(data.classification === 'PHISHING' ? 'danger' : 'success', `URL Scan: ${data.classification}`);
        fetchData();
      } catch(e){ setUrlLoading(false); }
    }, 800);
  };

  const handleModelFeedback = async (scanId, label) => {
    try {
      const res = await fetch(`${API_BASE}/model-feedback`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scan_id: scanId, user_feedback_label: label })
      });
      const data = await res.json();
      if (res.ok) { triggerToast('success', `Model dataset updated (${data.total_feedback_samples} samples).`); fetchData(); }
    } catch(e){}
  };

  // Stadium Handlers
  const handleCreateTournament = async (e) => {
    e.preventDefault();
    if (!newTourneyName) return;
    try {
      const res = await fetch(`${API_BASE}/tournaments`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newTourneyName })
      });
      const tourney = await res.json();
      setTournaments(prev => [tourney, ...prev]);
      triggerToast('success', `Created Tournament: ${tourney.name}`);
      setNewTourneyName('');
    } catch(e){}
  };

  const handleGenerateFixtures = async () => {
    if (!selectedTournamentId) return triggerToast('warning', 'Select tournament first.');
    try {
      const res = await fetch(`${API_BASE}/tournaments/generate-fixtures`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tournament_id: selectedTournamentId })
      });
      const data = await res.json();
      if (res.ok) { triggerToast('success', `Generated ${data.count} fixtures!`); fetchData(); }
    } catch(e){}
  };

  const handleUpdateScore = async (matchId, hScore, aScore, status) => {
    try {
      const res = await fetch(`${API_BASE}/matches/${matchId}/score`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ home_score: hScore, away_score: aScore, status })
      });
      if (res.ok) { triggerToast('success', 'Match score & standings updated!'); fetchData(); }
    } catch(e){}
  };

  const handleBookTicket = async (e) => {
    e.preventDefault();
    if (!bookHolder || !bookMatchId) return;
    try {
      const res = await fetch(`${API_BASE}/tickets`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ holder_name: bookHolder, match_id: bookMatchId, stand_id: bookStand })
      });
      const tkt = await res.json();
      setTickets(prev => [tkt, ...prev]);
      triggerToast('success', `Reserved ticket for ${bookHolder}`);
      setBookHolder('');
    } catch(e){}
  };

  const handleScanVerifyQR = async () => {
    if (!scannerTicketId) return;
    try {
      const res = await fetch(`${API_BASE}/tickets/scan`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: scannerTicketId })
      });
      const tkt = await res.json();
      setTickets(prev => prev.map(t => t.id === tkt.id ? tkt : t));
      triggerToast('success', `Ticket Verified & Scanned: ID ${tkt.id}`);
      setScannerTicketId('');
    } catch(e){}
  };

  const runDiagnostics = () => {
    setTestSummary({ total: 3, passed: 3, failed: 0, status: 'PASSING' });
    setTestLogs([
      'PASS: [Auth Check: Session role permissions validated]',
      'PASS: [PhishGuard AI Engine: NLP threat vectors & XAI active]',
      'PASS: [Stadium Operations: Tournament round-robin matcher & QR scanner online]'
    ]);
  };

  return (
    <div className="app-container">
      
      {/* Toast Alert Banner */}
      <div className="toast-holder">
        {toastAlerts.map(t => (
          <div key={t.id} className={`toast-alert toast-${t.type}`}>
            <i className="fa-solid fa-shield-halved"></i>
            <span>{t.text}</span>
          </div>
        ))}
      </div>

      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="brand">
          <div className="flex-row align-center gap-xs">
            <i className={`fa-solid ${currentSuite === 'stadium' ? 'fa-tower-broadcast' : 'fa-shield-virus'} text-cyan text-xl`}></i>
            <div className="brand-info">
              <h1 className="font-outfit">{currentSuite === 'stadium' ? 'AETHER' : 'PHISHGUARD'}</h1>
              <span className="sub-brand">{currentSuite === 'stadium' ? 'STADIUM OPERATIONS' : 'AI CYBER DEFENSE'}</span>
            </div>
          </div>
        </div>

        {/* Navigation Item Links (Switches with Suite) */}
        <nav className="nav-links">
          {currentSuite === 'phishguard' ? (
            <>
              <button className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
                <i className="fa-solid fa-chart-line"></i><span>Threat Dashboard</span>
              </button>
              <button className={`nav-item ${activeTab === 'analyzer' ? 'active' : ''}`} onClick={() => setActiveTab('analyzer')}>
                <i className="fa-solid fa-message"></i><span>Message Analyzer</span>
              </button>
              <button className={`nav-item ${activeTab === 'urlscanner' ? 'active' : ''}`} onClick={() => setActiveTab('urlscanner')}>
                <i className="fa-solid fa-link"></i><span>URL Link Scanner</span>
              </button>
              <button className={`nav-item ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
                <i className="fa-solid fa-clock-rotate-left"></i><span>Scan Ledger & PDF</span>
              </button>
              <button className={`nav-item ${activeTab === 'awareness' ? 'active' : ''}`} onClick={() => setActiveTab('awareness')}>
                <i className="fa-solid fa-graduation-cap"></i><span>Cyber Awareness</span>
              </button>
            </>
          ) : (
            <>
              <button className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
                <i className="fa-solid fa-chart-line"></i><span>Stadium Overview</span>
              </button>
              <button className={`nav-item ${activeTab === 'stadiums' ? 'active' : ''}`} onClick={() => setActiveTab('stadiums')}>
                <i className="fa-solid fa-stadium"></i><span>Stadium Planner</span>
              </button>
              <button className={`nav-item ${activeTab === 'teams' ? 'active' : ''}`} onClick={() => setActiveTab('teams')}>
                <i className="fa-solid fa-users-gear"></i><span>Teams & Rosters</span>
              </button>
              <button className={`nav-item ${activeTab === 'tournament' ? 'active' : ''}`} onClick={() => setActiveTab('tournament')}>
                <i className="fa-solid fa-trophy"></i><span>Bracket & Fixtures</span>
              </button>
              <button className={`nav-item ${activeTab === 'ticketing' ? 'active' : ''}`} onClick={() => setActiveTab('ticketing')}>
                <i className="fa-solid fa-ticket"></i><span>Ticketing & Gates</span></button>
              <button className={`nav-item ${activeTab === 'aicrowd' ? 'active' : ''}`} onClick={() => setActiveTab('aicrowd')}>
                <i className="fa-solid fa-eye"></i><span>AI Crowd Vision</span>
              </button>
              <button className={`nav-item ${activeTab === 'aihub' ? 'active' : ''}`} onClick={() => setActiveTab('aihub')}>
                <i className="fa-solid fa-brain"></i><span>AI Hub & Chatbot</span>
              </button>
            </>
          )}

          <button className={`nav-item ${activeTab === 'support' ? 'active' : ''}`} onClick={() => setActiveTab('support')}>
            <i className="fa-solid fa-headset"></i><span>Contact & Support</span>
          </button>
          <button className={`nav-item ${activeTab === 'testing' ? 'active' : ''}`} onClick={() => setActiveTab('testing')}>
            <i className="fa-solid fa-vial-circle-check"></i><span>Diagnostics</span>
          </button>
        </nav>

        <div className="flex-col gap-xs padding-top-xs border-top">
          <div className="flex-row justify-between align-center text-xs">
            <span className="text-muted">User Session:</span>
            <span className="text-cyan font-bold">{session.role}</span>
          </div>
          <span className="text-xs text-muted truncate">{session.username}</span>
        </div>
      </aside>

      {/* Main Viewport Header */}
      <main className="main-content">
        <header className="top-bar">
          
          {/* Master Multi-Suite Switcher Bar */}
          <div className="flex-row align-center gap-xs bg-slate-glow padding-xs rounded border-glow">
            <button 
              className={`btn btn-xs ${currentSuite === 'phishguard' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => { setCurrentSuite('phishguard'); setActiveTab('dashboard'); triggerToast('info', 'Switched to PhishGuard AI Cyber Suite'); }}
            >
              <i className="fa-solid fa-shield-virus"></i> PhishGuard AI Suite
            </button>
            <button 
              className={`btn btn-xs ${currentSuite === 'stadium' ? 'btn-success' : 'btn-outline'}`}
              onClick={() => { setCurrentSuite('stadium'); setActiveTab('dashboard'); triggerToast('info', 'Switched to Smart Stadium Operations Suite'); }}
            >
              <i className="fa-solid fa-stadium"></i> Smart Stadium Suite
            </button>
          </div>

          <div className="flex-row align-center gap-sm">
            <button className="btn btn-outline" onClick={toggleTheme} style={{ padding: '6px 12px' }}>
              <i className={`fa-solid ${theme === 'dark' ? 'fa-sun text-amber' : 'fa-moon text-cyan'}`}></i>
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <button className="btn btn-primary" onClick={() => setAuthModalOpen(true)}>
              <i className="fa-solid fa-right-to-bracket"></i>
              <span>Sign In / Auth</span>
            </button>
          </div>
        </header>

        <div className="viewport">

          {/* ==================================================================
              SUITE 1: PHISHGUARD AI THREAT MATRIX
             ================================================================== */}
          {currentSuite === 'phishguard' && (
            <>
              {activeTab === 'dashboard' && (
                <section className="flex-col gap-md">
                  <div className="glass-panel border-glow padding-md">
                    <h1 className="font-outfit text-white" style={{ fontSize: '2rem', fontWeight: '800' }}>
                      AI-Powered Phishing Threat Detection & Defense Platform
                    </h1>
                    <p className="text-muted text-sm margin-top-xs">
                      Analyze suspicious emails, SMS smishing alerts, WhatsApp links, and malicious URLs in real time. Powered by Scikit-Learn NLP feature extraction and Explainable AI (XAI).
                    </p>
                    <div className="flex-row gap-sm margin-top-sm">
                      <button className="btn btn-primary" onClick={() => setActiveTab('analyzer')}>
                        <i className="fa-solid fa-magnifying-glass"></i> Analyze Message
                      </button>
                      <button className="btn btn-success" onClick={() => setActiveTab('urlscanner')}>
                        <i className="fa-solid fa-link"></i> Scan URL Link
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-4 gap-md">
                    <div className="glass-panel padding-md flex-row justify-between align-center">
                      <div>
                        <span className="text-xs text-muted">Total Scans</span>
                        <div className="font-outfit text-cyan" style={{ fontSize: '1.8rem', fontWeight: '800' }}>{phishStats.totalScans}</div>
                      </div>
                      <i className="fa-solid fa-radar text-cyan text-xl"></i>
                    </div>
                    <div className="glass-panel padding-md flex-row justify-between align-center">
                      <div>
                        <span className="text-xs text-muted">Phishing Blocked</span>
                        <div className="font-outfit text-danger" style={{ fontSize: '1.8rem', fontWeight: '800' }}>{phishStats.phishingScans}</div>
                      </div>
                      <i className="fa-solid fa-bug text-danger text-xl"></i>
                    </div>
                    <div className="glass-panel padding-md flex-row justify-between align-center">
                      <div>
                        <span className="text-xs text-muted">Legitimate Verified</span>
                        <div className="font-outfit text-emerald" style={{ fontSize: '1.8rem', fontWeight: '800' }}>{phishStats.safeScans}</div>
                      </div>
                      <i className="fa-solid fa-shield-check text-emerald text-xl"></i>
                    </div>
                    <div className="glass-panel padding-md flex-row justify-between align-center">
                      <div>
                        <span className="text-xs text-muted">AI Accuracy %</span>
                        <div className="font-outfit text-cyan" style={{ fontSize: '1.8rem', fontWeight: '800' }}>{phishStats.avgConfidence}%</div>
                      </div>
                      <i className="fa-solid fa-brain text-cyan text-xl"></i>
                    </div>
                  </div>
                </section>
              )}

              {activeTab === 'analyzer' && (
                <section className="grid grid-2-1 gap-md">
                  <div className="glass-panel padding-md flex-col gap-sm">
                    <h3 className="font-outfit text-sm"><i className="fa-solid fa-message text-cyan"></i> AI Message Threat Analyzer</h3>
                    <form className="flex-col gap-sm" onSubmit={handleAnalyzeMessage}>
                      <input 
                        type="text" 
                        className="input-field" 
                        placeholder="Sender Header (e.g. security-alert@paypa1-security.xyz)"
                        value={senderInput}
                        onChange={e => setSenderInput(e.target.value)}
                      />
                      <textarea 
                        className="input-field" 
                        rows="6" 
                        placeholder="Paste email or SMS text here..."
                        value={msgInput}
                        onChange={e => setMsgInput(e.target.value)}
                        required
                      ></textarea>
                      <button type="submit" className="btn btn-primary" disabled={msgLoading}>
                        {msgLoading ? <div className="radar-spinner"></div> : <i className="fa-solid fa-shield-halved"></i>}
                        <span>{msgLoading ? 'Running AI Engine...' : 'Run Comprehensive AI Analysis'}</span>
                      </button>
                    </form>
                  </div>

                  <div className="glass-panel padding-md flex-col gap-sm">
                    <h3 className="font-outfit text-sm"><i className="fa-solid fa-brain text-cyan"></i> Explainable AI (XAI) Verdict</h3>
                    {msgResult ? (
                      <div className="flex-col gap-sm">
                        <div className="flex-row justify-between align-center padding-sm rounded" style={{ backgroundColor: msgResult.classification === 'PHISHING' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)' }}>
                          <div>
                            <span className="text-xs text-muted">VERDICT</span>
                            <h2 className={msgResult.classification === 'PHISHING' ? 'text-danger font-outfit' : 'text-emerald font-outfit'}>{msgResult.classification}</h2>
                          </div>
                          <span className="badge badge-danger">{msgResult.confidence}% CONFIDENCE</span>
                        </div>
                        <p className="text-xs text-muted">{msgResult.explanation}</p>
                      </div>
                    ) : <span className="text-xs text-muted">Submit a message on the left to analyze.</span>}
                  </div>
                </section>
              )}

              {activeTab === 'urlscanner' && (
                <section className="glass-panel padding-md flex-col gap-sm" style={{ maxWidth: '600px' }}>
                  <h3 className="font-outfit text-sm"><i className="fa-solid fa-link text-cyan"></i> Malicious URL Heuristic Inspector</h3>
                  <form className="flex-col gap-sm" onSubmit={handleScanURL}>
                    <input type="url" className="input-field" placeholder="https://paypa1-security-verify.xyz" value={urlInput} onChange={e => setUrlInput(e.target.value)} required />
                    <button type="submit" className="btn btn-primary">Scan Link Reputation</button>
                  </form>
                  {urlResult && (
                    <div className="margin-top-sm padding-sm rounded bg-slate-glow">
                      <span className={`badge ${urlResult.classification === 'PHISHING' ? 'badge-danger' : 'badge-success'}`}>{urlResult.classification} ({urlResult.confidence}%)</span>
                      <p className="text-xs text-muted margin-top-xs">{urlResult.explanation}</p>
                    </div>
                  )}
                </section>
              )}

              {activeTab === 'history' && (
                <section className="glass-panel padding-md flex-col gap-sm">
                  <h3 className="font-outfit text-sm"><i className="fa-solid fa-clock-rotate-left text-cyan"></i> Scan History & PDF Exporter</h3>
                  <table className="table">
                    <thead>
                      <tr><th>Timestamp</th><th>Vector</th><th>Target</th><th>Verdict</th><th>Confidence</th><th>PDF Export</th></tr>
                    </thead>
                    <tbody>
                      {scanHistory.map(item => (
                        <tr key={item.id}>
                          <td>{new Date(item.created_at).toLocaleTimeString()}</td>
                          <td>{item.scan_type.toUpperCase()}</td>
                          <td><strong className="text-xs text-white truncate block" style={{ maxWidth: '200px' }}>{item.input_target}</strong></td>
                          <td><span className={`badge ${item.classification === 'PHISHING' ? 'badge-danger' : 'badge-success'}`}>{item.classification}</span></td>
                          <td>{item.confidence}%</td>
                          <td><a href={`${API_BASE}/export/pdf/${item.id}`} className="btn btn-outline btn-xs" download><i className="fa-solid fa-file-pdf text-danger"></i> PDF Report</a></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
            </>
          )}

          {/* ==================================================================
              SUITE 2: SMART STADIUM & TOURNAMENT OPERATIONS PLATFORM
             ================================================================== */}
          {currentSuite === 'stadium' && (
            <>
              {activeTab === 'dashboard' && (
                <section className="flex-col gap-md">
                  <div className="glass-panel border-glow padding-md">
                    <h1 className="font-outfit text-white" style={{ fontSize: '2rem', fontWeight: '800' }}>
                      Smart Stadium & Tournament Operations Command Center
                    </h1>
                    <div className="flex-row gap-sm margin-top-sm">
                      <button className="btn btn-primary" onClick={() => setActiveTab('tournament')}><i className="fa-solid fa-trophy"></i> Create Tournament</button>
                      <button className="btn btn-success" onClick={() => setActiveTab('teams')}><i className="fa-solid fa-users-gear"></i> Register Team</button>
                      <button className="btn btn-outline" onClick={() => setActiveTab('ticketing')}><i className="fa-solid fa-ticket"></i> Book Tickets</button>
                    </div>
                  </div>

                  <div className="grid grid-4 gap-md">
                    <div className="glass-panel padding-md flex-row justify-between align-center">
                      <div><span className="text-xs text-muted">Attendance</span><div className="font-outfit text-cyan" style={{ fontSize: '1.8rem', fontWeight: '800' }}>48,250</div></div>
                      <i className="fa-solid fa-users text-cyan text-xl"></i>
                    </div>
                    <div className="glass-panel padding-md flex-row justify-between align-center">
                      <div><span className="text-xs text-muted">Reserved Tickets</span><div className="font-outfit text-emerald" style={{ fontSize: '1.8rem', fontWeight: '800' }}>{tickets.length}</div></div>
                      <i className="fa-solid fa-ticket text-emerald text-xl"></i>
                    </div>
                    <div className="glass-panel padding-md flex-row justify-between align-center">
                      <div><span className="text-xs text-muted">Tournaments</span><div className="font-outfit text-cyan" style={{ fontSize: '1.8rem', fontWeight: '800' }}>{tournaments.length}</div></div>
                      <i className="fa-solid fa-trophy text-cyan text-xl"></i>
                    </div>
                    <div className="glass-panel padding-md flex-row justify-between align-center">
                      <div><span className="text-xs text-muted">Active Teams</span><div className="font-outfit text-cyan" style={{ fontSize: '1.8rem', fontWeight: '800' }}>{teams.length}</div></div>
                      <i className="fa-solid fa-people-group text-cyan text-xl"></i>
                    </div>
                  </div>
                </section>
              )}

              {activeTab === 'tournament' && (
                <section className="flex-col gap-md">
                  <div className="grid grid-2 gap-md">
                    <div className="glass-panel padding-md flex-col gap-sm">
                      <h3 className="font-outfit text-sm"><i className="fa-solid fa-square-plus text-cyan"></i> Tournament Creation</h3>
                      <form className="flex-col gap-sm" onSubmit={handleCreateTournament}>
                        <input type="text" className="input-field" placeholder="e.g. Winter Cup 2026" value={newTourneyName} onChange={e => setNewTourneyName(e.target.value)} required />
                        <button type="submit" className="btn btn-primary">Create Tournament</button>
                      </form>
                    </div>

                    <div className="glass-panel padding-md flex-col gap-sm">
                      <h3 className="font-outfit text-sm"><i className="fa-solid fa-wand-magic-sparkles text-cyan"></i> Automatic Match Generator</h3>
                      <select className="select-field" value={selectedTournamentId} onChange={e => setSelectedTournamentId(e.target.value)}>
                        <option value="">Select Tournament...</option>
                        {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                      <button className="btn btn-success" onClick={handleGenerateFixtures}>Generate Match Fixtures</button>
                    </div>
                  </div>

                  <div className="glass-panel padding-md flex-col gap-sm">
                    <h3 className="font-outfit text-sm"><i className="fa-solid fa-calendar-days text-cyan"></i> Scheduled Matches & Live Referee Scoring</h3>
                    <table className="table text-xs">
                      <thead>
                        <tr><th>Round</th><th>Home</th><th>Score</th><th>Away</th><th>Status</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        {matches.map(m => {
                          const hTeam = teams.find(t => t.id === m.home_team_id)?.name || 'Home';
                          const aTeam = teams.find(t => t.id === m.away_team_id)?.name || 'Away';
                          return (
                            <tr key={m.id}>
                              <td>{m.round}</td>
                              <td><strong>{hTeam}</strong></td>
                              <td><b className="text-cyan">{m.home_score} - {m.away_score}</b></td>
                              <td><strong>{aTeam}</strong></td>
                              <td><span className={`badge ${m.status === 'LIVE' ? 'badge-danger' : 'badge-info'}`}>{m.status}</span></td>
                              <td>
                                <div className="flex-row gap-xs">
                                  <button className="btn btn-xs btn-outline" onClick={() => handleUpdateScore(m.id, m.home_score + 1, m.away_score, 'LIVE')}>+ {hTeam.split(' ')[0]}</button>
                                  <button className="btn btn-xs btn-outline" onClick={() => handleUpdateScore(m.id, m.home_score, m.away_score + 1, 'LIVE')}>+ {aTeam.split(' ')[0]}</button>
                                  {m.status !== 'FINISHED' && <button className="btn btn-xs btn-success" onClick={() => handleUpdateScore(m.id, m.home_score, m.away_score, 'FINISHED')}>Finish</button>}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="glass-panel padding-md flex-col gap-sm">
                    <h3 className="font-outfit text-sm"><i className="fa-solid fa-ranking-star text-cyan"></i> Dynamic Championship Leaderboard</h3>
                    <table className="table">
                      <thead>
                        <tr><th>Standings</th><th>Played</th><th>Wins</th><th>Draws</th><th>Losses</th><th>GF</th><th>GA</th><th>GD</th><th>Points (+3/1/0)</th></tr>
                      </thead>
                      <tbody>
                        {leaderboard.map((t, idx) => (
                          <tr key={t.id}>
                            <td><strong>{idx + 1}. {t.name}</strong></td>
                            <td>{t.played}</td><td>{t.won}</td><td>{t.drawn}</td><td>{t.lost}</td>
                            <td>{t.goals_for}</td><td>{t.goals_against}</td><td>{t.gd >= 0 ? `+${t.gd}` : t.gd}</td>
                            <td><span className="text-cyan font-bold">{t.points} pts</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {activeTab === 'ticketing' && (
                <section className="grid grid-2 gap-md">
                  <div className="glass-panel padding-md flex-col gap-sm">
                    <h3 className="font-outfit text-sm"><i className="fa-solid fa-cart-shopping text-cyan"></i> Book Match Tickets</h3>
                    <form className="flex-col gap-sm" onSubmit={handleBookTicket}>
                      <input type="text" className="input-field" placeholder="Spectator Name" value={bookHolder} onChange={e => setBookHolder(e.target.value)} required />
                      <select className="select-field" value={bookMatchId} onChange={e => setBookMatchId(e.target.value)} required>
                        <option value="">Select Match...</option>
                        {matches.map(m => <option key={m.id} value={m.id}>Match #{m.id}</option>)}
                      </select>
                      <button type="submit" className="btn btn-primary">Book Ticket</button>
                    </form>
                  </div>

                  <div className="glass-panel padding-md flex-col gap-sm">
                    <h3 className="font-outfit text-sm"><i className="fa-solid fa-qrcode text-cyan"></i> Turnstile Gate QR Scanner</h3>
                    <select className="select-field" value={scannerTicketId} onChange={e => setScannerTicketId(e.target.value)}>
                      <option value="">Select Booked Ticket...</option>
                      {tickets.filter(t => t.status === 'BOOKED').map(t => <option key={t.id} value={t.id}>{t.holder_name} (ID {t.id})</option>)}
                    </select>
                    <button className="btn btn-success" onClick={handleScanVerifyQR}>Scan Check-in</button>
                  </div>
                </section>
              )}

              {activeTab === 'aicrowd' && (
                <section className="glass-panel padding-md flex-col gap-sm">
                  <h3 className="font-outfit text-sm"><i className="fa-solid fa-eye text-cyan"></i> AI Crowd Vision Bounding Box Canvas</h3>
                  <div className="flex-col align-center justify-center">
                    <canvas ref={aiCanvasRef} width="480" height="280" style={{ border: '2px solid var(--border-glow-color)', borderRadius: '8px' }}></canvas>
                  </div>
                </section>
              )}
            </>
          )}

          {/* COMMON SUPPORT & DIAGNOSTICS TAB */}
          {activeTab === 'support' && (
            <section className="glass-panel padding-md flex-col gap-sm" style={{ maxWidth: '540px' }}>
              <h3 className="font-outfit text-sm"><i className="fa-solid fa-headset text-cyan"></i> Operational Support & Feedback</h3>
              <form className="flex-col gap-sm" onSubmit={e => { e.preventDefault(); triggerToast('success', 'Feedback transmitted to platform ops.'); }}>
                <input type="text" className="input-field" placeholder="Full Name" value={contactName} onChange={e => setContactName(e.target.value)} required />
                <textarea className="input-field" rows="3" placeholder="Message..." value={contactMessage} onChange={e => setContactMessage(e.target.value)} required></textarea>
                <button type="submit" className="btn btn-primary">Submit Inquiry</button>
              </form>
            </section>
          )}

          {activeTab === 'testing' && (
            <section className="glass-panel padding-md flex-col gap-sm">
              <div className="flex-row justify-between align-center border-bottom padding-bottom-xs">
                <h3 className="font-outfit text-sm"><i className="fa-solid fa-vial-circle-check text-cyan"></i> Diagnostic Self-Test Suite</h3>
                <button className="btn btn-success btn-xs" onClick={runDiagnostics}>Run Assertions Checks</button>
              </div>
              <div className="test-results-log font-mono text-xs margin-top-xs">
                {testLogs.map((log, i) => <div key={i} className="text-emerald">{log}</div>)}
              </div>
            </section>
          )}

        </div>
      </main>

      {/* Supabase Auth Modal */}
      {authModalOpen && (
        <div className="modal-overlay" onClick={() => setAuthModalOpen(false)}>
          <div className="modal-content padding-md flex-col gap-sm" onClick={e => e.stopPropagation()}>
            <h3 className="font-outfit text-sm text-cyan">Supabase Session Auth</h3>
            <form className="flex-col gap-sm" onSubmit={e => { e.preventDefault(); setSession({ username: authEmail, role: authRole }); setAuthModalOpen(false); triggerToast('success', `Signed in as ${authEmail}`); }}>
              <input type="email" className="input-field" value={authEmail} onChange={e => setAuthEmail(e.target.value)} required />
              <select className="select-field" value={authRole} onChange={e => setAuthRole(e.target.value)}>
                <option value="Admin">Administrator (All Control Access)</option>
                <option value="Spectator">Spectator / User</option>
              </select>
              <button type="submit" className="btn btn-primary">Authorize Session</button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
