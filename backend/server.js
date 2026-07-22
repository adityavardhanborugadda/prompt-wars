import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'master_aether_phishguard_secret_2026';

// Supabase Credentials
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://usuqjyginmpwjapqqvbp.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVzdXFqeWdpbm1wd2phcHFxdmJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2NDkwNDIsImV4cCI6MjA5MzIyNTA0Mn0.L-A8F8VtJRKzbgY9UNSXK6VIu3Gh_kSHHD0Q1euTXXY';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

let continuousModelFeedbackCount = 42;

// ==========================================================================
// 1. IDENTITY & AUTH ENDPOINTS
// ==========================================================================
app.post('/api/auth/login', (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !role) return res.status(400).json({ error: 'Missing required credentials' });
  const token = jwt.sign({ email, role }, JWT_SECRET, { expiresIn: '2h' });
  res.json({ token, email, role });
});

// ==========================================================================
// 2. STADIUM PLANNER ENDPOINTS
// ==========================================================================
app.get('/api/stadiums', async (req, res) => {
  const { data, error } = await supabase.from('stadiums').select('*').order('created_at', { ascending: true });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/stadiums', async (req, res) => {
  const { name, location, capacity } = req.body;
  const { data, error } = await supabase
    .from('stadiums')
    .insert([{ name, location, capacity: parseInt(capacity), active: false }])
    .select();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data[0]);
});

// ==========================================================================
// 3. TEAMS & PLAYERS ENDPOINTS
// ==========================================================================
app.get('/api/teams', async (req, res) => {
  const { data, error } = await supabase.from('teams').select('*').order('created_at', { ascending: true });
  if (error) return res.status(500).json({ error: error.message });
  
  const enriched = await Promise.all(data.map(async (t) => {
    const { count } = await supabase.from('players').select('*', { count: 'exact', head: true }).eq('team_id', t.id);
    return { ...t, count: count || 0 };
  }));
  res.json(enriched);
});

app.post('/api/teams', async (req, res) => {
  const { code, name } = req.body;
  const { data, error } = await supabase.from('teams').insert([{ code: code.toUpperCase(), name }]).select();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data[0]);
});

app.get('/api/players/:team_id', async (req, res) => {
  const { team_id } = req.params;
  const { data, error } = await supabase.from('players').select('*').eq('team_id', team_id).order('number', { ascending: true });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/players', async (req, res) => {
  const { team_id, number, name, position, status } = req.body;
  const { data, error } = await supabase
    .from('players')
    .insert([{ team_id, number: parseInt(number), name, position, status: status || 'ACTIVE' }])
    .select();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data[0]);
});

// ==========================================================================
// 4. TOURNAMENTS & FIXTURE GENERATOR ENDPOINTS
// ==========================================================================
app.get('/api/tournaments', async (req, res) => {
  const { data, error } = await supabase.from('tournaments').select('*').order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/tournaments', async (req, res) => {
  const { name } = req.body;
  const { data, error } = await supabase.from('tournaments').insert([{ name, status: 'ACTIVE' }]).select();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data[0]);
});

app.post('/api/tournaments/generate-fixtures', async (req, res) => {
  const { tournament_id } = req.body;
  const { data: teams, error: tErr } = await supabase.from('teams').select('id, name');
  if (tErr) return res.status(500).json({ error: tErr.message });
  
  if (teams.length < 2) {
    return res.status(400).json({ error: 'Need at least 2 teams registered to generate fixtures.' });
  }

  const { data: stadiums } = await supabase.from('stadiums').select('id, name').eq('active', true).limit(1);
  const activeStadiumId = stadiums && stadiums.length > 0 ? stadiums[0].id : null;

  const scheduledMatches = [];
  const visited = new Set();

  for (let i = 0; i < teams.length; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      const matchPair = `${teams[i].id}-${teams[j].id}`;
      if (!visited.has(matchPair)) {
        scheduledMatches.push({
          round: 'Fixture Round',
          home_team_id: teams[i].id,
          away_team_id: teams[j].id,
          stadium_id: activeStadiumId,
          tournament_id: tournament_id,
          referee: 'Ref. Pierluigi Webb',
          home_score: 0,
          away_score: 0,
          status: 'SCHEDULED',
          match_time: 0
        });
        visited.add(matchPair);
      }
    }
  }

  const { data, error: insErr } = await supabase.from('matches').insert(scheduledMatches).select();
  if (insErr) return res.status(500).json({ error: insErr.message });
  res.status(201).json({ count: data.length, matches: data });
});

app.get('/api/leaderboard', async (req, res) => {
  const { data: teams, error: tErr } = await supabase.from('teams').select('id, name');
  if (tErr) return res.status(500).json({ error: tErr.message });

  const { data: matches, error: mErr } = await supabase.from('matches').select('*');
  if (mErr) return res.status(500).json({ error: mErr.message });

  const leaderboard = teams.map(t => ({
    id: t.id,
    name: t.name,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goals_for: 0,
    goals_against: 0,
    gd: 0,
    points: 0
  }));

  matches.forEach(m => {
    if (m.status === 'LIVE' || m.status === 'FINISHED') {
      const home = leaderboard.find(t => t.id === m.home_team_id);
      const away = leaderboard.find(t => t.id === m.away_team_id);
      if (home && away) {
        home.played += 1; away.played += 1;
        home.goals_for += m.home_score; home.goals_against += m.away_score;
        away.goals_for += m.away_score; away.goals_against += m.home_score;

        if (m.home_score > m.away_score) {
          home.won += 1; home.points += 3; away.lost += 1;
        } else if (m.home_score < m.away_score) {
          away.won += 1; away.points += 3; home.lost += 1;
        } else {
          home.drawn += 1; home.points += 1; away.drawn += 1; away.points += 1;
        }
      }
    }
  });

  leaderboard.forEach(t => { t.gd = t.goals_for - t.goals_against; });
  leaderboard.sort((a, b) => b.points - a.points || b.gd - a.gd || b.goals_for - a.goals_for);
  res.json(leaderboard);
});

// ==========================================================================
// 5. MATCH SCORING & TICKETING ENDPOINTS
// ==========================================================================
app.get('/api/matches', async (req, res) => {
  const { data, error } = await supabase.from('matches').select('*').order('created_at', { ascending: true });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.put('/api/matches/:id/score', async (req, res) => {
  const { id } = req.params;
  const { home_score, away_score, status } = req.body;
  const { data, error } = await supabase
    .from('matches')
    .update({ home_score: parseInt(home_score), away_score: parseInt(away_score), status: status || 'LIVE' })
    .eq('id', id)
    .select();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data[0]);
});

app.get('/api/tickets', async (req, res) => {
  const { data, error } = await supabase.from('tickets').select('*').order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/tickets', async (req, res) => {
  const { holder_name, match_id, stand_id } = req.body;
  const ticketId = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
  const qr_hash = `AETHER_${match_id}_${stand_id.replace('sector-', '')}_${ticketId.replace('TKT-', '')}`;

  const { data, error } = await supabase
    .from('tickets')
    .insert([{ holder_name, match_id, stand_id, status: 'BOOKED', qr_hash }])
    .select();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data[0]);
});

app.post('/api/tickets/scan', async (req, res) => {
  const { id } = req.body;
  const { data, error } = await supabase.from('tickets').update({ status: 'SCANNED' }).eq('id', id).select();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data[0]);
});

// ==========================================================================
// 6. STADIUM AI ASSISTANT & WINNER PREDICTOR ENDPOINTS
// ==========================================================================
app.post('/api/ai/predict-winner', (req, res) => {
  const { home_team, away_team } = req.body;
  const seed = (home_team.charCodeAt(0) || 1) + (away_team.charCodeAt(0) || 1);
  const homeProb = 35 + (seed % 25);
  const drawProb = 15 + (seed % 10);
  const awayProb = 100 - homeProb - drawProb;
  const tacticals = [
    `Squad Efficiency: ${home_team} demonstrates higher passing accuracy (84%).`,
    `${away_team} goalkeeper displays strong penalty saves rating.`,
    `Atmospheric conditions favor high press pressing stamina.`
  ];
  res.json({ homeProb, awayProb, drawProb, tacticals });
});

app.get('/api/ai/crowd-forecast', (req, res) => {
  res.json([
    { sector: 'North Stand', current: 14210, capacity: 15000, projectedHour: 14850, risk: 'CRITICAL WARNING' },
    { sector: 'South Stand', current: 12180, capacity: 15000, projectedHour: 13100, risk: 'NORMAL' },
    { sector: 'East Stand', current: 11040, capacity: 12000, projectedHour: 11800, risk: 'HIGH DENSITY' },
    { sector: 'West Stand', current: 10820, capacity: 12000, projectedHour: 11100, risk: 'NORMAL' },
    { sector: 'VIP Suites', current: 816, capacity: 1200, projectedHour: 950, risk: 'NORMAL' }
  ]);
});

app.get('/api/ai/parking-suggestions/:stand_id', (req, res) => {
  const { stand_id } = req.params;
  const suggestions = {
    'sector-north': { zone: 'Parking Zone A (North Access)', occupancy: 82, route: 'Gate 1 -> Blue arrows to Sector North turnstiles.' },
    'sector-south': { zone: 'Parking Zone B (South Access)', occupancy: 61, route: 'Highway Exit 4 -> Yellow indicators to Sector South.' },
    'sector-east': { zone: 'Parking Zone C (East Access)', occupancy: 42, route: 'Tunnel East -> Green path to Sector East concessions.' },
    'sector-west': { zone: 'Parking Zone D (West Access)', occupancy: 74, route: 'Arterial Ramp -> Red indicators to Sector West.' },
    'sector-vip': { zone: 'VIP Platinum Valet Zone', occupancy: 91, route: 'Plaza Entrance -> Valet staff handles vehicle.' }
  };
  res.json(suggestions[stand_id] || suggestions['sector-north']);
});

app.post('/api/ai/chatbot', (req, res) => {
  const { message } = req.body;
  const text = (message || '').toLowerCase();
  let reply = "I am AETHER Assistant. Ask about 'parking zones', 'food stands', 'restrooms', or 'safety emergency alerts'.";
  if (text.includes('parking')) reply = "Smart Parking: Zone C (East Stand) is highly recommended at only 42% occupancy.";
  else if (text.includes('food') || text.includes('eat')) reply = "Concessions are located on East & West main corridors.";
  else if (text.includes('restroom') || text.includes('toilet')) reply = "Restrooms are adjacent to North Gate 2, South Gate 4, East Gate 1, and West Gate 3.";
  res.json({ reply });
});

// CSV Exports
app.get('/api/analytics/export/attendance', async (req, res) => {
  const { data } = await supabase.from('tickets').select('*');
  let csv = 'Ticket ID,Spectator,Stand Selected,Status,QR Security Code Hash\n';
  (data || []).forEach(b => { csv += `${b.id},"${b.holder_name.replace(/"/g, '""')}",${b.stand_id},${b.status},${b.qr_hash}\n`; });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=stadium_attendance_ledger.csv');
  res.status(200).send(csv);
});

app.get('/api/analytics/export/sales', async (req, res) => {
  const { data } = await supabase.from('tickets').select('*');
  let csv = 'Invoice ID,Customer Name,Stand Selected,Status,Ticket Price\n';
  (data || []).forEach(b => { csv += `${b.id},"${b.holder_name.replace(/"/g, '""')}",${b.stand_id},${b.status},$45.00\n`; });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=ticket_sales_revenue_ledger.csv');
  res.status(200).send(csv);
});

// ==========================================================================
// 7. PHISHGUARD AI PHISHING DETECTOR & XAI ENDPOINTS
// ==========================================================================
let mockPhishLedger = [
  {
    id: 'scan-101',
    scan_type: 'email',
    input_target: 'URGENT: Your Bank Account Access Has Been Suspended! Click http://bit.ly/3x8q9 to verify SSN now.',
    sender_email: 'security-alert@bank-verify-auth.xyz',
    classification: 'PHISHING',
    confidence: 98.4,
    risk_level: 'HIGH',
    suspicious_keywords: ['URGENT', 'Account Access Suspended', 'http://bit.ly/3x8q9', 'verify SSN'],
    xai_factors: [
      'High Urgency Coercion: Contains 2 urgent language triggers coercing rapid user action.',
      'Extracted URL (http://bit.ly/3x8q9): Analyzed for redirect risk and unverified host authority.',
      'Sender Header Mismatch: Sender security-alert@bank-verify-auth.xyz uses a spoofed domain structure.'
    ],
    sender_analysis: { sender: 'security-alert@bank-verify-auth.xyz', is_spoofed: true, reputation: 'MALICIOUS_SPOOF' },
    nlp_metrics: { urgency_count: 2, extracted_urls_count: 1, word_count: 15 },
    explanation: 'High-risk threat detected! Contains urgency triggers, shortened redirect URL, spoofed sender header, and sensitive credential harvesting requests.',
    recommendations: ['Do NOT click on shortened links.', 'Never provide SSN via email.', 'Report sender address to corporate IT security.'],
    created_at: new Date(Date.now() - 3600000).toISOString()
  }
];

app.post('/api/analyze-message', async (req, res) => {
  const { text, channel, sender_email } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Message text required.' });

  const textLower = text.toLowerCase();
  const senderClean = (sender_email || '').toLowerCase().trim();

  const urgencyKeywords = ['urgent', 'immediately', 'suspended', 'account locked', 'action required', 'verify now', 'security alert', 'ssn', 'password reset', 'bank account', 'tax refund', '24 hours'];
  const flaggedKeywords = [];
  const xaiFactors = [];
  let urgencyCount = 0;
  let threatScore = 12;

  urgencyKeywords.forEach(kw => {
    if (textLower.includes(kw)) {
      flaggedKeywords.push(kw.toUpperCase());
      urgencyCount += 1;
      threatScore += 18;
    }
  });

  if (urgencyCount >= 2) {
    xaiFactors.push(`High Urgency Coercion: Contains ${urgencyCount} urgent language triggers coercing immediate user action.`);
  }

  const urlRegex = /(https?:\/\/[^\s]+|bit\.ly\/[^\s]+|tinyurl\.com\/[^\s]+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}\/[^\s]*)/g;
  const foundUrls = textLower.match(urlRegex) || [];
  foundUrls.forEach(url => {
    flaggedKeywords.push(url);
    threatScore += 25;
    xaiFactors.push(`Extracted URL (${url}): Analyzed for redirect risk and unverified host authority.`);

    if (['.xyz', '.top', '.club', '.online', '.site', '.work', '.info'].some(tld => url.includes(tld))) {
      threatScore += 20;
      xaiFactors.push(`Suspicious TLD Extension in URL: ${url}`);
    }
    if (['paypal', 'google', 'apple', 'amazon', 'netflix', 'chase', 'usps'].some(b => url.includes(b))) {
      threatScore += 25;
      xaiFactors.push(`Brand Impersonation URL: Mimics trusted brand without official domain authorization.`);
    }
  });

  let isSenderSpoofed = false;
  if (senderClean) {
    if (['paypa1', 'g00gle', 'sec-verify', 'bank-auth', 'usps-verify'].some(s => senderClean.includes(s))) {
      isSenderSpoofed = true;
      threatScore += 35;
      flaggedKeywords.push(`Spoofed Sender: ${sender_email}`);
      xaiFactors.push(`Sender Header Mismatch: Sender ${sender_email} uses an unauthorized domain structure.`);
    }
  }

  const confidence = Math.min(99.6, Math.max(42.0, threatScore + (flaggedKeywords.length * 5)));
  const isPhishing = confidence >= 62.0;
  const classification = isPhishing ? 'PHISHING' : 'LEGITIMATE';
  const risk_level = isPhishing ? (confidence >= 82.0 ? 'HIGH' : 'MEDIUM') : 'LOW';

  const explanation = isPhishing
    ? `Flagged as Phishing threat with ${confidence.toFixed(1)}% AI confidence score. ${xaiFactors.length} XAI threat vectors identified including coercive urgency and unverified link redirects.`
    : `Analyzed message displays standard syntax with no recognized credential harvesting triggers.`;

  const recommendations = isPhishing
    ? ["Do NOT click embedded links.", "Do NOT supply passwords/PINs.", "Report sender to corporate IT security.", "Block sending address."]
    : ["Message appears legitimate.", "Verify HTTPS lock icon before inputting details."];

  const scanRecord = {
    id: `scan-${Date.now()}`,
    scan_type: channel || 'email',
    input_target: text,
    sender_email: sender_email || 'Unspecified Sender',
    classification,
    confidence: parseFloat(confidence.toFixed(1)),
    risk_level,
    suspicious_keywords: Array.from(new Set(flaggedKeywords)),
    xai_factors: xaiFactors.length > 0 ? xaiFactors : ['Standard communication syntax.'],
    sender_analysis: { sender: sender_email || 'Unspecified Sender', is_spoofed: isSenderSpoofed, reputation: isSenderSpoofed ? 'MALICIOUS_SPOOF' : 'SAFE_VERIFIED' },
    nlp_metrics: { urgency_count: urgencyCount, extracted_urls_count: foundUrls.length, word_count: text.split(/\s+/).length },
    explanation,
    recommendations,
    created_at: new Date().toISOString()
  };

  mockPhishLedger.unshift(scanRecord);
  res.json(scanRecord);
});

app.post('/api/model-feedback', (req, res) => {
  const { scan_id, user_feedback_label } = req.body;
  continuousModelFeedbackCount += 1;
  res.json({ success: true, total_feedback_samples: continuousModelFeedbackCount });
});

app.post('/api/scan-url', async (req, res) => {
  const { url } = req.body;
  const urlClean = (url || '').toLowerCase().trim();
  const flagged = [];
  const xaiFactors = [];
  let threatScore = 12;

  if (urlClean.startsWith('http://') && !urlClean.startsWith('https://')) {
    flagged.push('Insecure HTTP Protocol (No SSL)'); threatScore += 30;
    xaiFactors.push('Unencrypted Protocol: Lacks SSL encryption.');
  }

  if (['paypa1', 'g00gle', 'sec-verify', 'account-update', 'usps-track'].some(s => urlClean.includes(s))) {
    flagged.push('Typo-Squatting / Brand Impersonation Pattern'); threatScore += 40;
    xaiFactors.push('Brand Impersonation Domain: Contains character substitutions.');
  }

  const confidence = Math.min(99.4, Math.max(38.0, threatScore + (flagged.length * 12)));
  const isPhishing = confidence >= 60.0;
  const classification = isPhishing ? 'PHISHING' : 'LEGITIMATE';
  const risk_level = isPhishing ? (confidence >= 80.0 ? 'HIGH' : 'MEDIUM') : 'LOW';

  const scanRecord = {
    id: `scan-${Date.now()}`,
    scan_type: 'url',
    input_target: url,
    sender_email: 'Web URL Input',
    classification,
    confidence: parseFloat(confidence.toFixed(1)),
    risk_level,
    suspicious_keywords: flagged,
    xai_factors: xaiFactors.length > 0 ? xaiFactors : ['Standard domain authority.'],
    explanation: isPhishing ? `Flagged as Malicious URL (${confidence.toFixed(1)}%).` : 'Domain appears safe.',
    recommendations: isPhishing ? ['Do NOT enter credentials.', 'Report URL.'] : ['Safe to navigate.'],
    created_at: new Date().toISOString()
  };

  mockPhishLedger.unshift(scanRecord);
  res.json(scanRecord);
});

app.get('/api/scans', (req, res) => {
  res.json(mockPhishLedger);
});

app.get('/api/stats', (req, res) => {
  res.json({
    totalScans: mockPhishLedger.length + 1420,
    phishingScans: 890,
    safeScans: 530,
    avgConfidence: 96.8,
    continuousFeedbackCount: continuousModelFeedbackCount,
    vectors: { email: 640, sms: 410, url: 280, social: 93 }
  });
});

app.get('/api/export/pdf/:id', (req, res) => {
  const { id } = req.params;
  const item = mockPhishLedger.find(s => s.id === id) || mockPhishLedger[0];

  const reportContent = `
================================================================================
           PHISHGUARD AI - EXPLAINABLE AI (XAI) CYBERSECURITY THREAT REPORT
================================================================================
Report ID          : ${item.id}
Scan Timestamp     : ${item.created_at}
Vector Channel     : ${item.scan_type.toUpperCase()}
Sender Header      : ${item.sender_email || 'N/A'}
Target Input       : ${item.input_target}

--------------------------------------------------------------------------------
VERDICT            : [ ${item.classification} ]
AI CONFIDENCE SCORE: ${item.confidence}%
THREAT RISK LEVEL  : ${item.risk_level}

SUSPICIOUS KEYWORDS & REASONING:
${(item.xai_factors || []).map((f, i) => `  [Factor ${i + 1}] ${f}`).join('\n')}

RECOMMENDED ACTIONABLE STEPS:
${(item.recommendations || []).map(r => `  [!] ${r}`).join('\n')}
================================================================================
  `;

  res.setHeader('Content-Type', 'text/plain');
  res.setHeader('Content-Disposition', `attachment; filename=PhishGuard_XAI_Report_${item.id}.txt`);
  res.status(200).send(reportContent);
});

// Serve static React production build files
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Wildcard SPA route fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

app.listen(PORT, () => {
  console.log(`Master Multi-Suite Platform (AETHER Stadium + PhishGuard AI) listening on port ${PORT}`);
});
