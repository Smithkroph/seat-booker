const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// In-Memory Databases
let users = [];          // { name, email, password, role: 'hacker'|'organizer'|'judge' }
let events = [           // Multi-organization events
    { id: 1, title: 'Global AI & Web3 Hackathon 2026', org: 'TechCorp Global', date: '2026-10-15' },
    { id: 2, title: 'Cloud & DevOps Sprint', org: 'DevOps Community', date: '2026-11-02' }
];
let tracks = [           // Tracks mapped to events
    { id: 1, eventId: 1, name: 'Generative AI Track', capacity: 5, registeredCount: 0 },
    { id: 2, eventId: 1, name: 'Smart Contracts & Web3', capacity: 5, registeredCount: 0 },
    { id: 3, eventId: 2, name: 'Serverless Masterclass', capacity: 4, registeredCount: 0 }
];
let registrations = [];  // { email, trackId, eventId }
let teamPosts = [];      // { id, eventId, author, roleNeeded, contact, description }
let submissions = [];    // { id, eventId, teamName, githubUrl, demoUrl, techStack, submittedBy }
let scores = [];         // { submissionId, judgeEmail, innovation, execution, total }

// --- AUTHENTICATION ---
app.post('/api/signup', (req, res) => {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
        return res.status(400).json({ success: false, message: 'All fields are required!' });
    }
    if (users.find(u => u.email === email)) {
        return res.status(400).json({ success: false, message: 'Email already registered!' });
    }
    users.push({ name, email, password, role });
    res.json({ success: true, message: 'Account created successfully! Please log in.' });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) {
        return res.status(400).json({ success: false, message: 'Invalid credentials!' });
    }
    res.json({ success: true, user: { name: user.name, email: user.email, role: user.role } });
});

// --- EVENTS & TRACKS ---
app.get('/api/events', (req, res) => {
    res.json(events);
});

app.post('/api/events', (req, res) => {
    const { title, org, date } = req.body;
    const newEvent = { id: events.length + 1, title, org, date };
    events.push(newEvent);
    res.json({ success: true, event: newEvent });
});

app.get('/api/events/:eventId/tracks', (req, res) => {
    const eventTracks = tracks.filter(t => t.eventId === parseInt(req.params.eventId));
    res.json(eventTracks);
});

app.post('/api/tracks', (req, res) => {
    const { eventId, name, capacity } = req.body;
    const newTrack = { id: tracks.length + 1, eventId: parseInt(eventId), name, capacity: parseInt(capacity), registeredCount: 0 };
    tracks.push(newTrack);
    res.json({ success: true, track: newTrack });
});

// --- REGISTRATIONS / SEAT BOOKING ---
app.post('/api/register-track', (req, res) => {
    const { email, trackId, eventId } = req.body;
    const track = tracks.find(t => t.id === parseInt(trackId));

    if (!track) return res.status(404).json({ success: false, message: 'Track not found!' });
    if (track.registeredCount >= track.capacity) return res.status(400).json({ success: false, message: 'Track is fully booked!' });
    
    if (registrations.find(r => r.email === email && r.trackId === parseInt(trackId))) {
        return res.status(400).json({ success: false, message: 'Already registered for this track!' });
    }

    registrations.push({ email, trackId: track.id, eventId: parseInt(eventId), trackName: track.name });
    track.registeredCount += 1;
    res.json({ success: true, message: `Successfully registered for ${track.name}!` });
});

app.get('/api/my-bookings/:email', (req, res) => {
    res.json(registrations.filter(r => r.email === req.params.email));
});

// --- TEAM MATCHMAKING ---
app.get('/api/teams/:eventId', (req, res) => {
    res.json(teamPosts.filter(p => p.eventId === parseInt(req.params.eventId)));
});

app.post('/api/teams', (req, res) => {
    const { eventId, author, roleNeeded, contact, description } = req.body;
    const post = { id: teamPosts.length + 1, eventId: parseInt(eventId), author, roleNeeded, contact, description };
    teamPosts.push(post);
    res.json({ success: true, post });
});

// --- SUBMISSIONS ---
app.post('/api/submit', (req, res) => {
    const { eventId, teamName, githubUrl, demoUrl, techStack, submittedBy } = req.body;
    const sub = { id: submissions.length + 1, eventId: parseInt(eventId), teamName, githubUrl, demoUrl, techStack, submittedBy };
    submissions.push(sub);
    res.json({ success: true, message: 'Project submitted successfully!' });
});

app.get('/api/submissions/:eventId', (req, res) => {
    res.json(submissions.filter(s => s.eventId === parseInt(req.params.eventId)));
});

// --- JUDGING & LEADERBOARD ---
app.post('/api/judge/score', (req, res) => {
    const { submissionId, judgeEmail, innovation, execution } = req.body;
    const total = parseInt(innovation) + parseInt(execution);
    
    // Replace or add score
    scores = scores.filter(s => !(s.submissionId === parseInt(submissionId) && s.judgeEmail === judgeEmail));
    scores.push({ submissionId: parseInt(submissionId), judgeEmail, innovation: parseInt(innovation), execution: parseInt(execution), total });
    
    res.json({ success: true, message: 'Score saved!' });
});

app.get('/api/leaderboard/:eventId', (req, res) => {
    const eventSubs = submissions.filter(s => s.eventId === parseInt(req.params.eventId));
    const leaderboard = eventSubs.map(sub => {
        const subScores = scores.filter(sc => sc.submissionId === sub.id);
        const avgScore = subScores.length > 0 ? subScores.reduce((acc, curr) => acc + curr.total, 0) / subScores.length : 0;
        return { ...sub, avgScore, totalScores: subScores.length };
    }).sort((a, b) => b.avgScore - a.avgScore);

    res.json(leaderboard);
});

app.listen(PORT, () => {
    console.log(`Universal Hackathon Server running at http://localhost:${PORT}`);
});