import React, { useState, useEffect, useRef } from 'react';
import { useJobs } from './context/JobContext';
import { 
  Play, 
  Trash2, 
  Search, 
  Briefcase, 
  MapPin, 
  DollarSign, 
  Calendar, 
  Terminal, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  RefreshCw, 
  Sparkles, 
  Plus,
  X,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

function App() {
  const { jobs, loading, error, fetchJobs, triggerScrape, deleteJob } = useJobs();
  
  // Filter States
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [source, setSource] = useState('All');
  
  // Scraper running states
  const [runningType, setRunningType] = useState(null);
  const [log, setLog] = useState([
    `[${new Date().toLocaleTimeString()}] Jobsy Scraper Dashboard initialized.`,
    `[${new Date().toLocaleTimeString()}] System ready. Auto cron sync active (runs every 6 hours).`
  ]);
  const logTerminalRef = useRef(null);

  // Expanded job card IDs
  const [expandedJobId, setExpandedJobId] = useState(null);

  // Manual job form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newJob, setNewJob] = useState({
    title: '',
    company: '',
    location: '',
    salary: '',
    description: '',
    requirements: '',
    applyLink: '',
    source: 'Manual'
  });
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Initial fetch and fetch on filter change
  useEffect(() => {
    fetchJobs({ search, category, source });
  }, [category, source, fetchJobs]);

  // Handle Search submit / typing trigger
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchJobs({ search, category, source });
  };

  // Run scraper manually
  const handleRunScraper = async (type) => {
    setRunningType(type);
    const scraperName = 
      type === 'remotive' ? 'Remotive API' : 
      type === 'internshala' ? 'Internshala Scraper' : 
      type === 'arbeitnow' ? 'Arbeitnow API' : 
      type === 'weworkremotely' ? 'We Work Remotely RSS' : 
      'Mock Generator';
    setLog(prev => [`[${new Date().toLocaleTimeString()}] STDIN: Executing ${scraperName} aggregation engine...`, ...prev]);
    
    try {
      const data = await triggerScrape(type);
      setLog(prev => [
        `[${new Date().toLocaleTimeString()}] STDOUT: Success! Aggregated ${data.count || 0} new jobs. (Parsed ${data.totalParsed || 0} items)`,
        ...prev
      ]);
      fetchJobs({ search, category, source });
    } catch (err) {
      setLog(prev => [
        `[${new Date().toLocaleTimeString()}] STDERR: Scraper run failed. (${err.message})`,
        ...prev
      ]);
    } finally {
      setRunningType(null);
    }
  };

  // Handle Delete manually
  const handleDeleteJob = async (id, e) => {
    e.stopPropagation(); // Prevent card toggle
    if (window.confirm('Are you sure you want to delete this job listing?')) {
      try {
        await deleteJob(id);
        setLog(prev => [`[${new Date().toLocaleTimeString()}] STDOUT: Successfully deleted job ID ${id} from local database.`, ...prev]);
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Auto-scroll logs
  useEffect(() => {
    if (logTerminalRef.current) {
      logTerminalRef.current.scrollTop = 0; // Newest logs are prepended, keep top visible
    }
  }, [log]);

  // Create job manually
  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!newJob.title || !newJob.company || !newJob.applyLink) {
      alert('Please fill out Title, Company, and Apply Link.');
      return;
    }
    setFormSubmitting(true);
    try {
      await axios.post('/api/jobs', newJob);
      setLog(prev => [`[${new Date().toLocaleTimeString()}] STDOUT: Manually added new job posting: "${newJob.title}" at ${newJob.company}.`, ...prev]);
      setShowAddForm(false);
      setNewJob({
        title: '',
        company: '',
        location: '',
        salary: '',
        description: '',
        requirements: '',
        applyLink: '',
        source: 'Manual'
      });
      fetchJobs({ search, category, source });
    } catch (err) {
      alert('Failed to add job manually: ' + err.message);
    } finally {
      setFormSubmitting(false);
    }
  };

  const categories = ['All', 'Tech', 'Design', 'Internship', 'Remote'];
  const sources = ['All', 'Remotive', 'Internshala', 'Arbeitnow', 'We Work Remotely', 'Mock', 'Manual'];

  return (
    <div className="min-h-screen bg-[#303841] text-[#F5F5F5] font-sans antialiased pb-20 select-text">
      {/* Decorative Gradients */}
      <div className="absolute top-0 left-0 w-full h-[350px] bg-gradient-to-b from-[#76ABAE]/5 to-transparent pointer-events-none"></div>

      {/* Header & Cron Announcement */}
      <header className="border-b border-[#F5F5F5]/10 py-6 px-4 max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative z-10">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="text-[#FF5722]" size={28} />
            <h1 className="text-3xl font-extrabold tracking-tight text-white font-outfit">
              JOBSY <span className="text-[#76ABAE]">SCRAPER</span>
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">
            Personal Aggregator & Cron Sync Dashboard
          </p>
        </div>

        <div className="bg-[#76ABAE]/10 border border-[#76ABAE]/20 px-4 py-2.5 rounded-xl flex items-center gap-3">
          <div className="w-2.5 h-2.5 bg-[#FF5722] rounded-full animate-ping"></div>
          <div className="text-xs">
            <span className="font-bold text-[#F5F5F5] block">Cron Service Active</span>
            <span className="text-slate-400 text-[10px]">Syncs jobs every 1 hour & purges expired listings</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        {/* LEFT COLUMN: Controls & Terminal (40%) */}
        <section className="lg:col-span-5 space-y-6">
          {/* Action triggers */}
          <div className="bg-[#303841] border border-[#F5F5F5]/10 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#F5F5F5]/5 pb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F5] flex items-center gap-2">
                <Briefcase size={16} className="text-[#76ABAE]" />
                Scraper Engines
              </h2>
              <button 
                onClick={() => setShowAddForm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FF5722] text-white font-bold text-xs rounded-xl hover:bg-[#ff6e42] transition-colors cursor-pointer"
              >
                <Plus size={14} /> Add Job
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {/* Remotive */}
              <div className="bg-slate-800/40 border border-[#F5F5F5]/5 p-4 rounded-2xl flex justify-between items-center hover:border-[#76ABAE]/30 transition-all">
                <div>
                  <h3 className="font-bold text-sm text-[#F5F5F5]">Remotive API</h3>
                  <p className="text-[11px] text-slate-400">Pulls public global remote listings</p>
                </div>
                <button
                  disabled={runningType !== null}
                  onClick={() => handleRunScraper('remotive')}
                  className="p-3 bg-[#76ABAE] text-black font-bold rounded-xl hover:bg-[#8ec3c6] disabled:opacity-50 transition-all cursor-pointer shadow-md"
                >
                  {runningType === 'remotive' ? <RefreshCw className="animate-spin text-black" size={16} /> : <Play size={16} />}
                </button>
              </div>

              {/* Internshala */}
              <div className="bg-slate-800/40 border border-[#F5F5F5]/5 p-4 rounded-2xl flex justify-between items-center hover:border-[#76ABAE]/30 transition-all">
                <div>
                  <h3 className="font-bold text-sm text-[#F5F5F5]">Internshala Scraper</h3>
                  <p className="text-[11px] text-slate-400">Scrapes portal using Axios & Cheerio</p>
                </div>
                <button
                  disabled={runningType !== null}
                  onClick={() => handleRunScraper('internshala')}
                  className="p-3 bg-[#76ABAE] text-black font-bold rounded-xl hover:bg-[#8ec3c6] disabled:opacity-50 transition-all cursor-pointer shadow-md"
                >
                  {runningType === 'internshala' ? <RefreshCw className="animate-spin text-black" size={16} /> : <Play size={16} />}
                </button>
              </div>

              {/* Arbeitnow */}
              <div className="bg-slate-800/40 border border-[#F5F5F5]/5 p-4 rounded-2xl flex justify-between items-center hover:border-[#76ABAE]/30 transition-all">
                <div>
                  <h3 className="font-bold text-sm text-[#F5F5F5]">Arbeitnow API</h3>
                  <p className="text-[11px] text-slate-400">Pulls European & remote listings</p>
                </div>
                <button
                  disabled={runningType !== null}
                  onClick={() => handleRunScraper('arbeitnow')}
                  className="p-3 bg-[#76ABAE] text-black font-bold rounded-xl hover:bg-[#8ec3c6] disabled:opacity-50 transition-all cursor-pointer shadow-md"
                >
                  {runningType === 'arbeitnow' ? <RefreshCw className="animate-spin text-black" size={16} /> : <Play size={16} />}
                </button>
              </div>

              {/* We Work Remotely */}
              <div className="bg-slate-800/40 border border-[#F5F5F5]/5 p-4 rounded-2xl flex justify-between items-center hover:border-[#76ABAE]/30 transition-all">
                <div>
                  <h3 className="font-bold text-sm text-[#F5F5F5]">We Work Remotely</h3>
                  <p className="text-[11px] text-slate-400">Pulls listings from WWR RSS feed</p>
                </div>
                <button
                  disabled={runningType !== null}
                  onClick={() => handleRunScraper('weworkremotely')}
                  className="p-3 bg-[#76ABAE] text-black font-bold rounded-xl hover:bg-[#8ec3c6] disabled:opacity-50 transition-all cursor-pointer shadow-md"
                >
                  {runningType === 'weworkremotely' ? <RefreshCw className="animate-spin text-black" size={16} /> : <Play size={16} />}
                </button>
              </div>

              {/* Mock Generator */}
              <div className="bg-slate-800/40 border border-[#F5F5F5]/5 p-4 rounded-2xl flex justify-between items-center hover:border-[#76ABAE]/30 transition-all">
                <div>
                  <h3 className="font-bold text-sm text-[#F5F5F5]">Mock Data Generator</h3>
                  <p className="text-[11px] text-slate-400">Loads local fallback mock jobs</p>
                </div>
                <button
                  disabled={runningType !== null}
                  onClick={() => handleRunScraper('mock')}
                  className="p-3 bg-[#76ABAE] text-black font-bold rounded-xl hover:bg-[#8ec3c6] disabled:opacity-50 transition-all cursor-pointer shadow-md"
                >
                  {runningType === 'mock' ? <RefreshCw className="animate-spin text-black" size={16} /> : <Play size={16} />}
                </button>
              </div>
            </div>
          </div>

          {/* Terminal Console */}
          <div className="bg-[#303841] border border-[#F5F5F5]/10 rounded-3xl p-6 shadow-xl space-y-3">
            <div className="flex justify-between items-center border-b border-[#F5F5F5]/5 pb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F5] flex items-center gap-2">
                <Terminal size={16} className="text-[#FF5722]" />
                Live Console Output
              </h2>
              <button 
                onClick={() => setLog([])} 
                className="text-[10px] text-slate-400 hover:text-white uppercase font-bold tracking-wider hover:underline"
              >
                Clear Logs
              </button>
            </div>

            <div 
              ref={logTerminalRef}
              className="w-full h-52 bg-black/75 rounded-2xl p-4 font-mono text-[11px] text-emerald-400 overflow-y-auto space-y-2 border border-black scrollbar-thin select-text"
            >
              {log.length > 0 ? (
                log.map((line, idx) => (
                  <div key={idx} className="leading-relaxed border-l-2 border-emerald-500/20 pl-2">
                    {line}
                  </div>
                ))
              ) : (
                <div className="text-slate-600 italic">No output logged. Run an aggregator engine to stream details.</div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Search Filters & Listings (70%) */}
        <section className="lg:col-span-7 space-y-6">
          {/* Filters Bar */}
          <div className="bg-[#303841] border border-[#F5F5F5]/10 rounded-3xl p-5 shadow-xl space-y-4">
            {/* Search Input and Source Selector */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Search size={16} className="text-slate-400" />
                </span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, company, or description..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-800/60 border border-[#F5F5F5]/10 rounded-2xl text-xs text-[#F5F5F5] placeholder-slate-400 focus:outline-none focus:border-[#76ABAE] transition-all"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="px-4 py-2.5 bg-slate-800/60 border border-[#F5F5F5]/10 rounded-2xl text-xs text-[#F5F5F5] focus:outline-none focus:border-[#76ABAE] transition-all"
                >
                  {sources.map(src => (
                    <option key={src} value={src}>{src === 'All' ? 'All Sources' : src}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#FF5722] text-white font-bold text-xs rounded-2xl hover:bg-[#ff6e42] transition-colors cursor-pointer"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Category Tabs */}
            <div className="flex flex-wrap gap-1.5 border-t border-[#F5F5F5]/5 pt-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    category === cat 
                      ? 'bg-[#76ABAE] text-black shadow-md' 
                      : 'bg-slate-800/30 text-slate-400 hover:bg-slate-800/60 hover:text-[#F5F5F5]'
                  }`}
                >
                  {cat === 'All' ? 'All Categories' : cat === 'Tech' ? 'Tech Jobs' : cat === 'Internship' ? 'Internships' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Job listings */}
          <div className="space-y-4">
            <div className="flex justify-between items-center px-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                Scraped Postings ({jobs.length})
              </span>
              <button 
                onClick={() => fetchJobs({ search, category, source })}
                className="text-xs text-[#76ABAE] hover:text-[#8ec3c6] flex items-center gap-1 hover:underline cursor-pointer"
              >
                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Reload Board
              </button>
            </div>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center bg-slate-800/10 border border-[#F5F5F5]/5 rounded-3xl">
                <RefreshCw className="animate-spin text-[#76ABAE] mb-3" size={32} />
                <p className="text-xs text-slate-400 font-medium">Querying local database index...</p>
              </div>
            ) : error ? (
              <div className="py-12 px-4 text-center bg-rose-500/5 border border-rose-500/20 rounded-3xl text-rose-400 text-xs">
                {error}
              </div>
            ) : jobs.length > 0 ? (
              <div className="space-y-3.5">
                {jobs.map((job) => {
                  const isExpanded = expandedJobId === job._id;
                  
                  return (
                    <motion.div
                      layout
                      key={job._id}
                      onClick={() => setExpandedJobId(isExpanded ? null : job._id)}
                      className="bg-[#76ABAE] border-2 border-black rounded-3xl p-5 shadow-[4px_4px_0px_0px_#000] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_0px_#000] transition-all cursor-pointer relative overflow-hidden"
                    >
                      {/* Job header on card */}
                      <div className="flex justify-between items-start gap-4 text-black">
                        <div className="space-y-1.5 flex-1">
                          <h3 className="text-base font-extrabold leading-snug line-clamp-1">{job.title}</h3>
                          <p className="text-xs font-bold flex items-center gap-1.5 opacity-90">
                            {job.company}
                          </p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            <span className="inline-flex items-center gap-1 bg-black/10 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase">
                              <MapPin size={10} /> {job.location || 'Remote'}
                            </span>
                            {job.salary && (
                              <span className="inline-flex items-center gap-1 bg-black/10 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase">
                                <DollarSign size={10} /> {job.salary}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 bg-black/20 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border border-black/10">
                              {job.source}
                            </span>
                            {job.category && (
                              <span className="inline-flex items-center gap-1 bg-black text-[#76ABAE] px-2 py-0.5 rounded-lg text-[10px] font-black uppercase">
                                {job.category}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Top right actions (Delete & Toggle) */}
                        <div className="flex items-center gap-2 self-start shrink-0">
                          <button
                            onClick={(e) => handleDeleteJob(job._id, e)}
                            className="p-1.5 bg-black/10 hover:bg-[#FF5722] hover:text-white rounded-xl text-black transition-all border border-black/10"
                            title="Delete this listing"
                          >
                            <Trash2 size={13} />
                          </button>
                          <div className="p-1 text-black opacity-80">
                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </div>
                        </div>
                      </div>

                      {/* Expandable description panel using Framer Motion */}
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0, marginTop: 0 }}
                            animate={{ height: 'auto', opacity: 1, marginTop: 16 }}
                            exit={{ height: 0, opacity: 0, marginTop: 0 }}
                            transition={{ duration: 0.25, ease: 'easeInOut' }}
                            className="overflow-hidden border-t border-black/20 pt-4 text-black select-text"
                            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking description
                          >
                            {/* Description text */}
                            <div className="space-y-4">
                              <div>
                                <h4 className="text-xs font-black uppercase tracking-wider text-black opacity-70 mb-1 flex items-center gap-1">
                                  <FileText size={12} /> Job Description
                                </h4>
                                <div className="text-xs font-semibold leading-relaxed whitespace-pre-wrap bg-white/40 p-4 rounded-2xl border border-black/10 text-black max-h-60 overflow-y-auto">
                                  {job.description || 'No job description provided.'}
                                </div>
                              </div>

                              {job.requirements && (
                                <div>
                                  <h4 className="text-xs font-black uppercase tracking-wider text-black opacity-70 mb-1">
                                    Requirements / Skills
                                  </h4>
                                  <div className="text-xs font-semibold leading-relaxed whitespace-pre-wrap bg-white/40 p-4 rounded-2xl border border-black/10 text-black max-h-40 overflow-y-auto">
                                    {job.requirements}
                                  </div>
                                </div>
                              )}

                              {/* Dates & Actions */}
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-2 border-t border-black/10">
                                <span className="text-[10px] font-bold text-black/75 flex items-center gap-1">
                                  <Calendar size={12} /> Expired / Deleted automatically on:{' '}
                                  {job.expiresAt ? new Date(job.expiresAt).toLocaleDateString(undefined, {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric'
                                  }) : 'Unknown'}
                                </span>
                                
                                <a
                                  href={job.applyLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="w-full sm:w-auto inline-flex justify-center items-center gap-1.5 px-5 py-2.5 bg-[#FF5722] text-white hover:bg-black hover:text-[#76ABAE] text-xs font-black uppercase tracking-wider rounded-2xl border border-black shadow-[2px_2px_0px_0px_#000] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
                                >
                                  Apply Instantly <ExternalLink size={12} />
                                </a>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="py-20 text-center bg-slate-800/10 border border-[#F5F5F5]/5 rounded-3xl text-slate-500 text-xs">
                No active listings match your current filters. Trigger a scraper or refine search criteria.
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Manual Add Job Modal */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#303841] border border-[#F5F5F5]/10 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex justify-between items-center px-6 py-4 border-b border-[#F5F5F5]/5 bg-slate-800/20">
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#F5F5F5]">Add Job Manually</h3>
                <button 
                  onClick={() => setShowAddForm(false)} 
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleCreateJob} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Job Title *</label>
                    <input
                      type="text"
                      required
                      value={newJob.title}
                      onChange={(e) => setNewJob({...newJob, title: e.target.value})}
                      placeholder="e.g. Frontend Intern"
                      className="w-full p-2.5 bg-slate-800/60 border border-[#F5F5F5]/10 rounded-xl text-[#F5F5F5] placeholder-slate-500 focus:outline-none focus:border-[#76ABAE]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Company *</label>
                    <input
                      type="text"
                      required
                      value={newJob.company}
                      onChange={(e) => setNewJob({...newJob, company: e.target.value})}
                      placeholder="e.g. Google India"
                      className="w-full p-2.5 bg-slate-800/60 border border-[#F5F5F5]/10 rounded-xl text-[#F5F5F5] placeholder-slate-500 focus:outline-none focus:border-[#76ABAE]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Location</label>
                    <input
                      type="text"
                      value={newJob.location}
                      onChange={(e) => setNewJob({...newJob, location: e.target.value})}
                      placeholder="e.g. Remote / New Delhi"
                      className="w-full p-2.5 bg-slate-800/60 border border-[#F5F5F5]/10 rounded-xl text-[#F5F5F5] placeholder-slate-500 focus:outline-none focus:border-[#76ABAE]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Salary Range</label>
                    <input
                      type="text"
                      value={newJob.salary}
                      onChange={(e) => setNewJob({...newJob, salary: e.target.value})}
                      placeholder="e.g. ₹15,000 / month"
                      className="w-full p-2.5 bg-slate-800/60 border border-[#F5F5F5]/10 rounded-xl text-[#F5F5F5] placeholder-slate-500 focus:outline-none focus:border-[#76ABAE]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Apply URL *</label>
                  <input
                    type="url"
                    required
                    value={newJob.applyLink}
                    onChange={(e) => setNewJob({...newJob, applyLink: e.target.value})}
                    placeholder="https://example.com/apply"
                    className="w-full p-2.5 bg-slate-800/60 border border-[#F5F5F5]/10 rounded-xl text-[#F5F5F5] placeholder-slate-500 focus:outline-none focus:border-[#76ABAE]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Job Description</label>
                  <textarea
                    rows={3}
                    value={newJob.description}
                    onChange={(e) => setNewJob({...newJob, description: e.target.value})}
                    placeholder="Provide full description..."
                    className="w-full p-2.5 bg-slate-800/60 border border-[#F5F5F5]/10 rounded-xl text-[#F5F5F5] placeholder-slate-500 focus:outline-none focus:border-[#76ABAE] font-sans"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Requirements / Tech Stack</label>
                  <textarea
                    rows={2}
                    value={newJob.requirements}
                    onChange={(e) => setNewJob({...newJob, requirements: e.target.value})}
                    placeholder="React, Tailwind, Node.js, Python..."
                    className="w-full p-2.5 bg-slate-800/60 border border-[#F5F5F5]/10 rounded-xl text-[#F5F5F5] placeholder-slate-500 focus:outline-none focus:border-[#76ABAE] font-sans"
                  />
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-[#F5F5F5]/5">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-5 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl hover:bg-slate-700 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formSubmitting}
                    className="px-5 py-2 bg-[#76ABAE] text-black font-bold rounded-xl hover:bg-[#8ec3c6] disabled:opacity-50 transition-all cursor-pointer"
                  >
                    {formSubmitting ? 'Adding...' : 'Post Job'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
