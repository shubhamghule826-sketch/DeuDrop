import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Flame,
  Inbox,
  Layers,
  Mail,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
  AlertCircle,
  Check,
  Search,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  Plus,
  Calendar,
  Bot,
  ChevronRight,
  ShieldCheck,
  Zap,
  LayoutDashboard,
  Home
} from 'lucide-react';

// Initial realistic student assignment data
const INITIAL_TASKS = [
  {
    id: 'task-1',
    title: 'Distributed Systems: Raft Consensus Implementation',
    course: 'CS-402 Distributed Systems',
    source: 'telegram',
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 18).toISOString(), // 18 hours from now
    priority: 'high',
    completed: false,
    rawSnippet: 'Fwd from Prof. Sharma: Guys, submit your Raft leader election Go code & report by tomorrow 11:59 PM. Refer to Lecture_08_Raft.pdf.',
    pdfAttachment: {
      name: 'Lecture_08_Raft_Specs.pdf',
      pages: 14,
      summary: 'Key Requirements: Implement RequestVote and AppendEntries RPCs. Ensure split-vote recovery within 300ms timeout. Submit a 2-page latency benchmark report.'
    }
  },
  {
    id: 'task-2',
    title: 'Database Management Lab 4: B+ Tree Indexing',
    course: 'CS-305 DBMS',
    source: 'whatsapp',
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 52).toISOString(), // ~2 days from now
    priority: 'medium',
    completed: false,
    rawSnippet: '[CR - Ananya]: Reminder! DBMS Lab 4 submission on Moodle closes Tuesday 5 PM. Attached Lab4_Manual.pdf for test cases.',
    pdfAttachment: {
      name: 'Lab4_BPlusTree_Manual.pdf',
      pages: 6,
      summary: 'Implement insertion and range-scan queries on a disk-backed B+ Tree of order m=4. Must pass all 12 hidden concurrency test cases.'
    }
  },
  {
    id: 'task-3',
    title: 'Machine Learning Literature Review & Proposal',
    course: 'AI-510 Deep Learning',
    source: 'email',
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 120).toISOString(), // 5 days from now
    priority: 'medium',
    completed: false,
    rawSnippet: 'Subject: [AI-510] Project Proposal Guidelines & Rubric. Please upload a 3-page IEEE format PDF detailing your dataset and baseline architecture.',
    pdfAttachment: {
      name: 'IEEE_Proposal_Rubric_2026.pdf',
      pages: 4,
      summary: 'Grading Breakdown: Problem Statement (20%), Related Work (30%), Proposed Methodology & Dataset Justification (40%), Formatting (10%).'
    }
  },
  {
    id: 'task-4',
    title: 'Linear Algebra Quiz 2 Practice Sheet',
    course: 'MA-201 Engineering Math',
    source: 'whatsapp',
    dueDate: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    priority: 'low',
    completed: true,
    rawSnippet: 'TA Rahul: Solve Eigenvalues_Practice.pdf before Friday tutorial session.',
    pdfAttachment: {
      name: 'Eigenvalues_Practice.pdf',
      pages: 3,
      summary: 'Covers Singular Value Decomposition (SVD), orthogonal diagonalization, and spectral theorem applications.'
    }
  }
];

// Preset raw messages for quick hackathon demo testing
const SAMPLE_RAW_MESSAGES = [
  {
    label: 'WhatsApp Forward (Urgent Lab)',
    source: 'whatsapp',
    text: 'Forwarded: Hey everyone! Prof Verma just said Operating Systems Assignment 3 (Deadlock Avoidance) is due tomorrow by 6 PM! Check OS_Assign3_BankersAlgo.pdf for input format.'
  },
  {
    label: 'Telegram Channel Notice',
    source: 'telegram',
    text: '📢 [EC-301 Digital Signal Processing] Mid-sem project simulation files due in 3 days. Upload MATLAB scripts + FFT_Filter_Design.pdf summary to portal.'
  },
  {
    label: 'Professor Email',
    source: 'email',
    text: 'Subject: [HUM-102 Ethics in AI] Essay Submission Reminder. Dear Students, your 1500-word essay on Algorithmic Bias is due next Monday. Reference CaseStudy_Guidelines.pdf.'
  }
];

export default function App() {
  // Navigation state ('landing' | 'dashboard')
  const [activeView, setActiveView] = useState('dashboard');

  // Core Tasks State
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [filterSource, setFilterSource] = useState('all'); // 'all' | 'telegram' | 'whatsapp' | 'email' | 'urgent'
  const [searchQuery, setSearchQuery] = useState('');

  // Connected Sources State
  const [sources, setSources] = useState({
    telegram: { connected: true, handle: '@cs_batch26_updates', lastSync: '2 mins ago' },
    whatsapp: { connected: true, handle: 'CS-A Official & 3 Groups', lastSync: 'Just now' },
    email: { connected: true, handle: 'student@university.edu', lastSync: '14 mins ago' }
  });

  // Smart Ingestion & Modals State
  const [rawInput, setRawInput] = useState('');
  const [selectedInputSource, setSelectedInputSource] = useState('whatsapp');
  const [simulatedPdfName, setSimulatedPdfName] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Modals
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappChatDump, setWhatsappChatDump] = useState('');
  const [previewPdfTask, setPreviewPdfTask] = useState(null);
  const [isSyncingEmail, setIsSyncingEmail] = useState(false);

  // Trigger temporary toast notification
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 3500);
  };

  // Intelligent Heuristic Parser for raw student messages
  const parseMessageToTask = (text, forcedSource = null, attachedPdf = '') => {
    const cleanText = text.trim();

    // Detect Source
    let detectedSource = forcedSource || selectedInputSource;
    const lower = cleanText.toLowerCase();
    if (!forcedSource) {
      if (lower.includes('subject:') || lower.includes('dear students') || lower.includes('@')) {
        detectedSource = 'email';
      } else if (lower.includes('telegram') || lower.includes('📢') || lower.includes('channel')) {
        detectedSource = 'telegram';
      } else if (lower.includes('forwarded') || lower.includes('whatsapp') || lower.includes('[cr')) {
        detectedSource = 'whatsapp';
      }
    }

    // Extract Course Code (e.g., CS-402, EC 301, AI-510)
    const courseMatch = cleanText.match(/\b([A-Z]{2,4}[-\s]?\d{3})\b/i);
    const course = courseMatch
      ? courseMatch[1].toUpperCase().replace(/\s+/, '-')
      : lower.includes('operating system')
      ? 'CS-304 Operating Systems'
      : lower.includes('ethics')
      ? 'HUM-102 Ethics in AI'
      : 'GEN-101 General Coursework';

    // Extract PDF filename if mentioned in text or attached
    const pdfMatch = cleanText.match(/([a-zA-Z0-9_-]+\.pdf)/i);
    const pdfName = attachedPdf || (pdfMatch ? pdfMatch[1] : null);

    // Extract Due Date offset
    let hoursOffset = 48; // default 2 days
    let priority = 'medium';
    if (lower.includes('tonight') || lower.includes('today') || lower.includes('11:59')) {
      hoursOffset = 9;
      priority = 'high';
    } else if (lower.includes('tomorrow')) {
      hoursOffset = 22;
      priority = 'high';
    } else if (lower.includes('3 days')) {
      hoursOffset = 72;
      priority = 'medium';
    } else if (lower.includes('next week') || lower.includes('monday')) {
      hoursOffset = 144;
      priority = 'low';
    }

    // Generate clean Title
    let title = cleanText
      .replace(/^(forwarded:|fwd:|subject:|📢)\s*/i, '')
      .replace(/\[.*?\]\s*/g, '')
      .split(/[.!\n]/)[0]
      .trim();

    if (title.length > 68) {
      title = title.substring(0, 65) + '...';
    }
    if (!title) {
      title = 'Extracted Academic Deliverable';
    }

    return {
      id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title,
      course,
      source: detectedSource,
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * hoursOffset).toISOString(),
      priority,
      completed: false,
      rawSnippet: cleanText,
      pdfAttachment: pdfName
        ? {
            name: pdfName,
            pages: Math.floor(Math.random() * 10) + 3,
            summary: `AI-Extracted Key Points from ${pdfName}: Follow submission formatting rules, verify edge-case inputs before deadline, and include team roll numbers on the cover page.`
          }
        : null
    };
  };

  // Handle Quick Add / Smart Ingestion submit
  const handleSmartIngest = (e) => {
    e.preventDefault();
    setErrorBanner('');

    if (!rawInput.trim() && !simulatedPdfName) {
      setErrorBanner('Please paste a forwarded message, notice, or attach a PDF before running AI extraction.');
      return;
    }

    setIsParsing(true);
    const inputToProcess =
      rawInput.trim() || `Uploaded study material ${simulatedPdfName} for upcoming review and submission.`;

    setTimeout(() => {
      const newTask = parseMessageToTask(inputToProcess, selectedInputSource, simulatedPdfName);
      setTasks((prev) => [newTask, ...prev]);
      setRawInput('');
      setSimulatedPdfName('');
      setIsParsing(false);
      showToast(`Extracted "${newTask.title}" into your dashboard!`);
    }, 850);
  };

  // Handle WhatsApp Batch Export Modal Parsing
  const handleWhatsAppBatchParse = () => {
    if (!whatsappChatDump.trim()) {
      setErrorBanner('Paste at least one WhatsApp message to parse.');
      return;
    }
    setErrorBanner('');
    setWhatsappModalOpen(false);
    setIsParsing(true);

    setTimeout(() => {
      // Split by newlines if multiple messages pasted
      const lines = whatsappChatDump
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 10);

      const newTasks = (lines.length > 0 ? lines.slice(0, 3) : [whatsappChatDump]).map((line) =>
        parseMessageToTask(line, 'whatsapp')
      );

      setTasks((prev) => [...newTasks, ...prev]);
      setWhatsappChatDump('');
      setIsParsing(false);
      showToast(`Parsed ${newTasks.length} assignment(s) from WhatsApp export!`);
    }, 950);
  };

  // Simulate Email Inbox Sync
  const handleEmailSync = () => {
    if (!sources.email.connected) {
      setSources((prev) => ({
        ...prev,
        email: { ...prev.email, connected: true, lastSync: 'Just now' }
      }));
      showToast('University Email connected & synced!');
      return;
    }

    setIsSyncingEmail(true);
    setTimeout(() => {
      setIsSyncingEmail(false);
      setSources((prev) => ({
        ...prev,
        email: { ...prev.email, lastSync: 'Just now' }
      }));
      showToast('Inbox checked — all academic emails are up to date.');
    }, 800);
  };

  // Toggle task completion
  const toggleComplete = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  // Cycle priority
  const cyclePriority = (id) => {
    const order = ['low', 'medium', 'high'];
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = order[(order.indexOf(t.priority) + 1) % order.length];
        return { ...t, priority: next };
      })
    );
  };

  // Delete task
  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast('Assignment removed.');
  };

  // Format countdown string
  const formatCountdown = (isoString, completed) => {
    if (completed) return 'Submitted';
    const diffMs = new Date(isoString).getTime() - Date.now();
    const diffHrs = Math.round(diffMs / (1000 * 60 * 60));

    if (diffHrs < 0) return 'Overdue';
    if (diffHrs < 24) return `Due in ${diffHrs}h`;
    const days = Math.floor(diffHrs / 24);
    const remHrs = diffHrs % 24;
    return `Due in ${days}d ${remHrs}h`;
  };

  // Check if due within 36 hours
  const isDueSoon = (task) => {
    if (task.completed) return false;
    const diffHrs = (new Date(task.dueDate).getTime() - Date.now()) / (1000 * 60 * 60);
    return diffHrs <= 36;
  };

  // Computed Stats
  const stats = useMemo(() => {
    const active = tasks.filter((t) => !t.completed).length;
    const urgent = tasks.filter((t) => isDueSoon(t)).length;
    const completed = tasks.filter((t) => t.completed).length;
    const connectedCount = Object.values(sources).filter((s) => s.connected).length;
    return { active, urgent, completed, connectedCount };
  }, [tasks, sources]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        if (filterSource === 'urgent') return isDueSoon(task);
        if (filterSource !== 'all') return task.source === filterSource;
        return true;
      })
      .filter((task) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          task.title.toLowerCase().includes(q) ||
          task.course.toLowerCase().includes(q) ||
          (task.pdfAttachment && task.pdfAttachment.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [tasks, filterSource, searchQuery]);

  // Helper for source badge styling
  const getSourceBadge = (source) => {
    switch (source) {
      case 'telegram':
        return {
          label: 'Telegram',
          bg: 'bg-sky-50 text-sky-700 border-sky-200',
          icon: <Send className="w-3.5 h-3.5 text-sky-600" />
        };
      case 'whatsapp':
        return {
          label: 'WhatsApp',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
        };
      case 'email':
      default:
        return {
          label: 'Email',
          bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          icon: <Mail className="w-3.5 h-3.5 text-indigo-600" />
        };
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Top Navbar with View Switcher */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <div
            onClick={() => setActiveView('landing')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm shadow-indigo-200 group-hover:scale-105 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-lg tracking-tight text-slate-900">DueDrop</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-100">
                  AI Beta
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block leading-none">
                Unified Academic Deadline & PDF Aggregator
              </p>
            </div>
          </div>

          {/* Clean View Switcher Pill */}
          <nav className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70">
            <button
              onClick={() => setActiveView('landing')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeView === 'landing'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Overview</span>
            </button>
            <button
              onClick={() => setActiveView('dashboard')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeView === 'dashboard'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
              {stats.active > 0 && (
                <span className="ml-1 px-1.5 py-0.2 text-xs rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                  {stats.active}
                </span>
              )}
            </button>
          </nav>

          {/* Right Quick Action */}
          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={() => {
                setActiveView('dashboard');
                setWhatsappModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
              <span>Live Parse Demo</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 text-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 1: LANDING PAGE                                                  */}
      {/* ===================================================================== */}
      {activeView === 'landing' && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
          {/* Hero Section */}
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Built for Students • Zero Missed Deadlines</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
              Stop hunting for assignments across{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 bg-clip-text text-transparent">
                scattered chats.
              </span>
            </h1>

            <p className="mt-6 text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              DueDrop automatically captures forwarded notices, deadlines, and syllabus PDFs from{' '}
              <strong className="font-semibold text-slate-800">WhatsApp</strong>,{' '}
              <strong className="font-semibold text-slate-800">Telegram</strong>, and{' '}
              <strong className="font-semibold text-slate-800">University Email</strong>—turning
              chaotic messages into a structured, prioritized workspace.
            </p>

            {/* Hero CTA Buttons */}
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                onClick={() => setActiveView('dashboard')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-200 transition-all"
              >
                <span>Open Student Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setActiveView('dashboard');
                  setWhatsappModalOpen(true);
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm border border-slate-200 shadow-sm transition-all"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>Test Live WhatsApp Parser</span>
              </button>
            </div>
          </div>

          {/* Architecture / Channel Flow Visual Cards */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-4">
                <MessageCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">WhatsApp Group Extraction</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Extracts CR announcements, lab manual PDFs, and last-minute deadline extensions buried
                inside 300+ unread class group texts.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 mb-4">
                <Send className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Telegram Channel Sync</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Monitors course broadcast channels via lightweight bot webhooks and auto-tags lecture
                slides with subject codes.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Instant PDF Rubric Summaries</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Automatically distills 15-page assignment PDFs into 3 bullet-point deliverables so
                you know what to build immediately.
              </p>
            </div>
          </div>

          {/* Mini Interactive Preview Banner */}
          <div className="mt-14 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-lg">
            <div className="space-y-2 text-center lg:text-left">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300">
                <Zap className="w-4 h-4" />
                <span>Hackathon Interactive Prototype</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold">
                Try pasting any messy professor or CR message right now
              </h2>
              <p className="text-sm text-slate-300 max-w-xl">
                Our parser identifies course codes, computes countdown timers, and attaches
                clickable PDF summaries in under a second.
              </p>
            </div>
            <button
              onClick={() => setActiveView('dashboard')}
              className="shrink-0 px-5 py-3 rounded-xl bg-white text-slate-900 font-semibold text-sm hover:bg-indigo-50 transition-colors flex items-center gap-2"
            >
              <span>Launch Workspace</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: MAIN STUDENT DASHBOARD                                        */}
      {/* ===================================================================== */}
      {activeView === 'dashboard' && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* 1. SUMMARY STAT CARDS */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Active Tasks
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{stats.active}</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Due Soon (&lt;36h)
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-amber-600 mt-1">{stats.urgent}</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Flame className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Completed
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-emerald-600 mt-1">
                  {stats.completed}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Connected Feeds
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                  {stats.connectedCount}/3
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
          </section>

          {/* 2. SOURCE CONNECTION PANEL */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Connected Academic Channels
              </h2>
              <span className="text-xs text-slate-400">Real-time webhook & parser status</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Telegram Card */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
                    <Send className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">Telegram Bot</h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Active
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {sources.telegram.handle} • Synced {sources.telegram.lastSync}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedInputSource('telegram');
                    setRawInput(SAMPLE_RAW_MESSAGES[1].text);
                  }}
                  className="shrink-0 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors"
                >
                  Simulate Ping
                </button>
              </div>

              {/* WhatsApp Card */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">WhatsApp Bridge</h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Ready
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {sources.whatsapp.handle}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setWhatsappModalOpen(true)}
                  className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-sm"
                >
                  Paste Chat
                </button>
              </div>

              {/* Email Card */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">University Mail</h3>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          sources.email.connected
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {sources.email.connected ? 'Connected' : 'Paused'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {sources.email.handle}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={handleEmailSync}
                    title="Sync Inbox Now"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncingEmail ? 'animate-spin text-indigo-600' : ''}`} />
                  </button>
                  <button
                    onClick={() =>
                      setSources((prev) => ({
                        ...prev,
                        email: { ...prev.email, connected: !prev.email.connected }
                      }))
                    }
                    className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                  >
                    {sources.email.connected ? 'Pause' : 'Connect'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 3. SMART INGESTION / QUICK ADD BAR */}
          <section className="bg-white rounded-2xl border border-indigo-100 shadow-sm p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Smart AI Ingestion & PDF Drop
                  </h2>
                  <p className="text-xs text-slate-500">
                    Paste any raw forwarded message or drop a syllabus PDF to extract structured
                    deadlines automatically.
                  </p>
                </div>
              </div>

              {/* Sample Preset Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-400 mr-1">Try sample:</span>
                {SAMPLE_RAW_MESSAGES.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRawInput(sample.text);
                      setSelectedInputSource(sample.source);
                      setErrorBanner('');
                    }}
                    className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200/70 transition-colors"
                  >
                    + {sample.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Subtle Error Banner if empty submit */}
            {errorBanner && (
              <div className="mb-4 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorBanner}</span>
                </div>
                <button onClick={() => setErrorBanner('')} className="hover:text-rose-900">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <form onSubmit={handleSmartIngest} className="space-y-3">
              <div className="relative">
                <textarea
                  rows={2}
                  value={rawInput}
                  onChange={(e) => {
                    setRawInput(e.target.value);
                    if (errorBanner) setErrorBanner('');
                  }}
                  placeholder="Paste messy WhatsApp forward, Telegram notice, or email body here (e.g., 'CS-304 Lab 3 due tomorrow 5 PM, refer to Deadlock_Guide.pdf')..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Source Selector */}
                  <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200/70">
                    {['whatsapp', 'telegram', 'email'].map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setSelectedInputSource(src)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-all ${
                          selectedInputSource === src
                            ? 'bg-white text-indigo-600 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {src}
                      </button>
                    ))}
                  </div>

                  {/* Simulated PDF Drop Button */}
                  {simulatedPdfName ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-medium">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{simulatedPdfName}</span>
                      <button
                        type="button"
                        onClick={() => setSimulatedPdfName('')}
                        className="hover:text-indigo-950 ml-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const mockFiles = [
                          'Algorithm_Analysis_HW4.pdf',
                          'Network_Security_Lab2.pdf',
                          'Cloud_Computing_CaseStudy.pdf'
                        ];
                        const pick = mockFiles[Math.floor(Math.random() * mockFiles.length)];
                        setSimulatedPdfName(pick);
                        setErrorBanner('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/40 text-xs font-medium text-slate-600 hover:text-indigo-700 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Simulate PDF Drop</span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isParsing}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isParsing ? 'Extracting with AI...' : 'Extract & Add Task'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* 4. FILTER TABS, SEARCH & TASK CARDS FEED */}
          <section className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: 'all', label: 'All Tasks', count: tasks.length },
                  { id: 'urgent', label: 'Urgent / Due Soon', count: stats.urgent },
                  {
                    id: 'whatsapp',
                    label: 'WhatsApp',
                    count: tasks.filter((t) => t.source === 'whatsapp').length
                  },
                  {
                    id: 'telegram',
                    label: 'Telegram',
                    count: tasks.filter((t) => t.source === 'telegram').length
                  },
                  {
                    id: 'email',
                    label: 'Email',
                    count: tasks.filter((t) => t.source === 'email').length
                  }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setFilterSource(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      filterSource === tab.id
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[11px] ${
                        filterSource === tab.id
                          ? 'bg-slate-700 text-slate-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search Input */}
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search course, task, or PDF..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Loading Skeleton during AI Parsing */}
            {isParsing && (
              <div className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-sm animate-pulse space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600">
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>DueDrop AI is extracting deadline, subject tag, and PDF summary...</span>
                </div>
                <div className="h-4 bg-slate-200 rounded w-2/3"></div>
                <div className="flex gap-2">
                  <div className="h-6 bg-slate-100 rounded-lg w-24"></div>
                  <div className="h-6 bg-slate-100 rounded-lg w-32"></div>
                </div>
              </div>
            )}

            {/* Empty State when filter returns 0 items */}
            {!isParsing && filteredTasks.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <Inbox className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">No matching assignments</h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-1">
                  Try switching your filter tab or paste a new message in the Smart Ingestion bar
                  above.
                </p>
                <button
                  onClick={() => {
                    setFilterSource('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              /* Task Cards List */
              <div className="grid grid-cols-1 gap-3.5">
                {filteredTasks.map((task) => {
                  const sourceMeta = getSourceBadge(task.source);
                  const urgent = isDueSoon(task);
                  const countdown = formatCountdown(task.dueDate, task.completed);

                  return (
                    <div
                      key={task.id}
                      className={`group bg-white rounded-2xl border p-4 sm:p-5 transition-all ${
                        task.completed
                          ? 'border-slate-200/70 opacity-70 bg-slate-50/50'
                          : urgent
                          ? 'border-amber-200/90 shadow-sm hover:shadow-md'
                          : 'border-slate-200/80 shadow-sm hover:shadow-md'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        {/* Left Check + Content */}
                        <div className="flex items-start gap-3.5 min-w-0">
                          <button
                            onClick={() => toggleComplete(task.id)}
                            aria-label="Mark Complete"
                            className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                              task.completed
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-slate-300 hover:border-indigo-500 text-transparent hover:text-indigo-400'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </button>

                          <div className="min-w-0 space-y-2">
                            {/* Badges Row */}
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                                {task.course}
                              </span>

                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-xs font-medium ${sourceMeta.bg}`}
                              >
                                {sourceMeta.icon}
                                <span>{sourceMeta.label}</span>
                              </span>

                              {/* Due Date Countdown Badge */}
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                  task.completed
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : urgent
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-slate-50 text-slate-600 border border-slate-200/80'
                                }`}
                              >
                                <Clock className="w-3 h-3" />
                                <span>{countdown}</span>
                              </span>

                              {/* Priority Pill */}
                              <button
                                onClick={() => cyclePriority(task.id)}
                                title="Click to cycle priority"
                                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide border transition-colors ${
                                  task.priority === 'high'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : task.priority === 'medium'
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                    : 'bg-slate-50 text-slate-500 border-slate-200'
                                }`}
                              >
                                {task.priority} priority
                              </button>
                            </div>

                            {/* Task Title */}
                            <h3
                              className={`text-base sm:text-lg font-bold leading-snug ${
                                task.completed ? 'line-through text-slate-500' : 'text-slate-900'
                              }`}
                            >
                              {task.title}
                            </h3>

                            {/* Raw Source Snippet */}
                            <p className="text-xs text-slate-500 line-clamp-1 italic">
                              “{task.rawSnippet}”
                            </p>

                            {/* Attached PDF Preview Trigger */}
                            {task.pdfAttachment && (
                              <div className="pt-1">
                                <button
                                  onClick={() => setPreviewPdfTask(task)}
                                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50/80 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-xs font-semibold transition-colors"
                                >
                                  <FileText className="w-3.5 h-3.5 text-indigo-600" />
                                  <span>{task.pdfAttachment.name}</span>
                                  <span className="text-indigo-400">•</span>
                                  <span className="underline decoration-indigo-300">
                                    View AI Summary
                                  </span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right Action Buttons */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-end gap-2 shrink-0">
                          <button
                            onClick={() => toggleComplete(task.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                              task.completed
                                ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                            }`}
                          >
                            {task.completed ? 'Undo' : 'Mark Done'}
                          </button>

                          <button
                            onClick={() => deleteTask(task.id)}
                            aria-label="Delete task"
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: WHATSAPP CHAT EXPORT / LIVE PARSER                           */}
      {/* ===================================================================== */}
      {whatsappModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 bg-emerald-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5" />
                <h3 className="font-bold text-base">WhatsApp Group Chat Exporter</h3>
              </div>
              <button
                onClick={() => setWhatsappModalOpen(false)}
                className="p-1 rounded-lg hover:bg-emerald-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Paste exported WhatsApp group chat lines below. DueDrop will filter out casual
                chatter and extract every deadline and attached PDF automatically.
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setWhatsappChatDump(
                      `[10:14 AM] CR Rohan: Guys CS-304 Operating Systems Assignment 3 is due tomorrow by 6 PM! Refer OS_Assign3.pdf\n[10:18 AM] Prof. Kulkarni: Reminder for EC-301 DSP Lab Viva and FFT_Report.pdf submission in 3 days.`
                    )
                  }
                  className="text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                >
                  Fill Multi-Message Demo Export
                </button>
              </div>

              <textarea
                rows={5}
                value={whatsappChatDump}
                onChange={(e) => setWhatsappChatDump(e.target.value)}
                placeholder="Paste exported WhatsApp messages here (one per line for batch extraction)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setWhatsappModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleWhatsAppBatchParse}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Parse & Import Assignments</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: PDF AI SUMMARY PREVIEW                                       */}
      {/* ===================================================================== */}
      {previewPdfTask && previewPdfTask.pdfAttachment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-5 h-5 text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-bold text-sm truncate">
                    {previewPdfTask.pdfAttachment.name}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {previewPdfTask.pdfAttachment.pages} pages • Extracted by DueDrop AI
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewPdfTask(null)}
                className="p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Deliverable Breakdown</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {previewPdfTask.pdfAttachment.summary}
                </p>
              </div>

              <div className="text-xs text-slate-500 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                <span className="font-semibold text-slate-700">Original Source Context: </span>
                “{previewPdfTask.rawSnippet}”
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  onClick={() => setPreviewPdfTask(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
