import React, { useState, useEffect, useRef } from "react";
import { 
  FileSpreadsheet, 
  Upload, 
  TrendingUp, 
  AlertTriangle, 
  Users, 
  BookOpen, 
  Sliders, 
  FileText, 
  Download, 
  Terminal, 
  Copy, 
  Check, 
  FileCode, 
  FolderOpen, 
  RefreshCw, 
  HelpCircle,
  Award,
  ChevronDown,
  ChevronUp,
  Sparkles
} from "lucide-react";
import { Student, CohortMetrics, AtRiskStudent, ProjectFile } from "./types";
import { 
  parseCSV, 
  processRawData, 
  calculateCohortMetrics, 
  SAMPLE_CSV_CONTENT 
} from "./utils";

export default function App() {
  // Core Data State
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<CohortMetrics | null>(null);
  const [riskThreshold, setRiskThreshold] = useState<number>(50);
  const [sortColumn, setSortColumn] = useState<string>("Name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // AI Summary State
  const [aiSummary, setAiSummary] = useState<string>("");
  const [isGeneratingSummary, setIsGeneratingSummary] = useState<boolean>(false);
  const [isAiFallback, setIsAiFallback] = useState<boolean>(false);

  // File drag & drop reference
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load Initial Demo Data
  useEffect(() => {
    loadDataset(SAMPLE_CSV_CONTENT);
  }, []);

  // Recalculate metrics whenever student list or threshold changes
  useEffect(() => {
    if (students.length > 0 && subjects.length > 0) {
      const calculated = calculateCohortMetrics(students, subjects, riskThreshold);
      setMetrics(calculated);
    }
  }, [students, subjects, riskThreshold]);

  // Helper to parse and load CSV dataset
  const loadDataset = (csvText: string) => {
    try {
      const { students: rawStudents, headers } = parseCSV(csvText);
      const { students: processed, subjects: subs } = processRawData(rawStudents, headers);
      setStudents(processed);
      setSubjects(subs);
      setAiSummary(""); // Reset AI summary for new dataset
    } catch (err: any) {
      alert("Error parsing CSV spreadsheet: " + err.message);
    }
  };

  // Trigger file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        loadDataset(text);
      };
      reader.readAsText(file);
    }
  };

  // Drag & Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        loadDataset(text);
      };
      reader.readAsText(file);
    }
  };

  // Trigger sorting
  const handleSort = (column: string) => {
    const isAsc = sortColumn === column && sortDirection === "asc";
    setSortDirection(isAsc ? "desc" : "asc");
    setSortColumn(column);
  };

  // Apply Sorting and Filtering to complete list
  const getFilteredAndSortedStudents = () => {
    let result = [...students];

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(s => s.Name.toLowerCase().includes(q));
    }

    // Sort column logic
    result.sort((a, b) => {
      let valA = a[sortColumn];
      let valB = b[sortColumn];

      if (typeof valA === "number" && typeof valB === "number") {
        return sortDirection === "asc" ? valA - valB : valB - valA;
      }
      return sortDirection === "asc"
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });

    return result;
  };

  // Trigger AI Summary Generation from Server Proxy
  const generateAiSummaryReport = async () => {
    if (!metrics) return;
    setIsGeneratingSummary(true);
    try {
      const response = await fetch("/api/generate-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          totalStudents: metrics.total_students,
          classAverage: metrics.class_average,
          strongestSubject: metrics.performance_insights.strongest,
          strongestAvg: metrics.performance_insights.strongest_avg,
          weakestSubject: metrics.performance_insights.weakest,
          weakestAvg: metrics.performance_insights.weakest_avg,
          atRiskCount: metrics.at_risk_students.length,
          subjectAverages: metrics.subject_averages
        })
      });

      if (response.ok) {
        const data = await response.json();
        setAiSummary(data.text);
        setIsAiFallback(data.isFallback);
      } else {
        throw new Error("Failed server response");
      }
    } catch (err: any) {
      console.error(err);
      // Fail gracefully with a nice alert
      alert("Could not connect to AI summarizer endpoint. Running local statistical summary.");
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Dynamic visual render helpers
  const filteredStudents = getFilteredAndSortedStudents();

  // Color mappings for grades
  const getGradeStyle = (grade: string) => {
    switch (grade) {
      case "A": return "bg-emerald-950/40 text-emerald-400 border-emerald-900/30";
      case "B": return "bg-blue-950/40 text-blue-400 border-blue-900/30";
      case "C": return "bg-sky-950/40 text-sky-400 border-[#3b82f6]/20";
      case "D": return "bg-yellow-950/40 text-yellow-400 border-yellow-900/30";
      case "E": return "bg-amber-950/40 text-amber-400 border-amber-900/30";
      default: return "bg-rose-950/40 text-rose-400 border-rose-900/30";
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e5e5e5] flex flex-col antialiased">
      {/* Top Banner Navigation */}
      <header className="bg-[#121212] border-b border-[#262626] sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-[#3b82f6] rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md shadow-blue-500/10">
                SD
              </div>
              <div>
                <span className="text-lg font-bold text-[#e5e5e5] tracking-tight block leading-tight">Student Dashboard</span>
                <span className="text-xs text-[#737373] font-semibold tracking-wider uppercase block">Cohort Performance Analytics</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow py-8 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Project Intro Header (Landing Section) */}
        <div className="bg-gradient-to-r from-[#121212] via-[#171717] to-[#121212] border border-[#262626] rounded-3xl p-8 text-[#e5e5e5] mb-8 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#3b82f6]/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 max-w-3xl">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#3b82f6]/10 text-[#3b82f6] border border-[#3b82f6]/20 mb-4">
              ✨ Interactive Dashboard Sandbox
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-2 text-white">
              Student Performance Dashboard
            </h1>
            <p className="text-[#737373] text-sm sm:text-base leading-relaxed">
              An interactive workspace designed to inspect, filter, and summarize student cohorts with ease. Drag and drop any classroom spreadsheet to analyze scores, identify academic support risks, and generate AI insights in real-time.
            </p>
          </div>
        </div>

        <div className="space-y-8 animate-fade-in">
            
            {/* Uploader section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Drag and Drop Box */}
              <div className="lg:col-span-2">
                <div 
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`bg-[#121212] rounded-3xl p-8 border-2 border-dashed text-center flex flex-col items-center justify-center h-full min-h-[220px] transition-all cursor-pointer group hover:border-[#3b82f6] hover:shadow-md ${
                    isDragging ? "border-[#3b82f6] bg-[#3b82f6]/10" : "border-[#262626]"
                  }`}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileSelect} 
                    className="hidden" 
                    accept=".csv" 
                  />
                  
                  <div className="w-12 h-12 bg-[#3b82f6]/10 text-[#3b82f6] rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-sm">
                    <Upload className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-white mb-1">
                    Upload Cohort Spreadsheet
                  </h3>
                  <p className="text-xs text-[#737373] max-w-sm mb-4 leading-relaxed">
                    Drag and drop your classroom CSV file here, or click to browse. The system automatically detects student name headers and grades.
                  </p>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] text-[#737373] font-mono bg-[#171717] px-2 py-0.5 rounded border border-[#262626]">
                      Accepts: .CSV
                    </span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        loadDataset(SAMPLE_CSV_CONTENT);
                      }}
                      className="text-xs text-[#3b82f6] font-semibold hover:text-[#2563eb] bg-[#3b82f6]/10 px-2.5 py-1 rounded-md border border-[#3b82f6]/20"
                    >
                      Reload Demo CSV Data
                    </button>
                  </div>
                </div>
              </div>

              {/* Slider Settings & insights */}
              <div className="bg-[#121212] rounded-3xl p-6 border border-[#262626] flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <Sliders className="w-4 h-4 text-[#737373]" />
                    <h3 className="text-sm font-bold text-white">Analysis Controls</h3>
                  </div>
                  <p className="text-xs text-[#737373] mb-6">
                    Configure the threshold marks below to flag students requiring pedagogical support.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-[#a3a3a3] mb-2">
                        <span>Support Risk Threshold</span>
                        <span className="text-[#3b82f6] font-bold font-mono">{riskThreshold}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="35" 
                        max="80" 
                        value={riskThreshold}
                        onChange={(e) => setRiskThreshold(Number(e.target.value))}
                        className="w-full accent-[#3b82f6] h-1.5 bg-[#262626] rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#262626]">
                  <span className="text-xs font-semibold text-[#525252] uppercase tracking-widest block mb-2">Intervention Threshold Guide:</span>
                  <p className="text-[11px] text-[#737373] leading-normal">
                    Standard educational metrics assign grade letters <strong className="text-[#e5e5e5]">F</strong> beneath <strong className="text-[#e5e5e5]">50%</strong>. Setting the slider above 60% identifies "vulnerable borderline" students before grade failures occur.
                  </p>
                </div>
              </div>

            </div>

            {/* KPI Metrics Cards */}
            {metrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                
                {/* Total Students */}
                <div className="bg-[#121212] rounded-2xl border border-[#262626] p-6 flex items-center space-x-4 shadow-sm">
                  <div className="w-12 h-12 rounded-xl bg-[#3b82f6]/10 text-[#3b82f6] flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs text-[#737373] block">Class Student Count</span>
                    <span className="text-2xl font-extrabold text-white leading-tight">
                      {metrics.total_students}
                    </span>
                  </div>
                </div>

                {/* Class Average */}
                <div className="bg-[#121212] rounded-2xl border border-[#262626] p-6 flex items-center space-x-4 shadow-sm">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs text-[#737373] block">Class Average</span>
                    <span className="text-2xl font-extrabold text-white leading-tight">
                      {metrics.class_average}%
                    </span>
                  </div>
                </div>

                {/* Strongest Subject */}
                <div className="bg-[#121212] rounded-2xl border border-[#262626] p-6 flex items-center space-x-4 shadow-sm">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs text-[#737373] block">Strongest Subject</span>
                    <span className="text-base font-bold text-white truncate block leading-tight">
                      {metrics.performance_insights.strongest}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-semibold uppercase">
                      {metrics.performance_insights.strongest_avg}% Avg
                    </span>
                  </div>
                </div>

                {/* Students at Risk */}
                <div className="bg-[#121212] rounded-2xl border border-[#262626] p-6 flex items-center space-x-4 shadow-sm">
                  <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs text-[#737373] block">At-Risk Students</span>
                    <span className="text-2xl font-extrabold text-white leading-tight">
                      {metrics.at_risk_students.length}
                    </span>
                  </div>
                </div>

              </div>
            )}

            {/* Visual Charts section */}
            {metrics && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Custom SVG Subject Comparison Chart */}
                <div className="bg-[#121212] rounded-3xl border border-[#262626] p-6 shadow-sm">
                  <div className="mb-4">
                    <h3 className="text-base font-bold text-white">Subject-wise Average Comparison</h3>
                    <p className="text-xs text-[#737373]">Classroom average scores represented as percentage bars.</p>
                  </div>
                  
                  <div className="space-y-4 pt-2">
                    {Object.entries(metrics.subject_averages).map(([sub, avg]) => (
                      <div key={sub}>
                        <div className="flex justify-between text-xs font-semibold text-[#a3a3a3] mb-1">
                          <span>{sub}</span>
                          <span>{avg}%</span>
                        </div>
                        <div className="w-full bg-[#262626] rounded-full h-3.5 overflow-hidden flex">
                          <div 
                            style={{ width: `${avg as number}%` }}
                            className={`h-full rounded-full transition-all duration-500 ${
                              (avg as number) >= 75 ? "bg-emerald-500" : (avg as number) >= 60 ? "bg-[#3b82f6]" : "bg-amber-500"
                            }`}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Grade Distribution Bar Chart */}
                <div className="bg-[#121212] rounded-3xl border border-[#262626] p-6 shadow-sm">
                  <div className="mb-4">
                    <h3 className="text-base font-bold text-white">Grade Distribution Summary</h3>
                    <p className="text-xs text-[#737373]">Student frequencies categorized by standard grading letters.</p>
                  </div>

                  <div className="flex items-end justify-between h-48 px-2 pt-4 border-b border-[#262626]">
                    {["A", "B", "C", "D", "E", "F"].map(grade => {
                      const count = metrics.grade_distribution[grade] || 0;
                      // Calculate percentage relative to maximum count in cohort
                      const maxCount = Math.max(...(Object.values(metrics.grade_distribution) as number[]), 1);
                      const heightPercent = (count / maxCount) * 100;
                      
                      return (
                        <div key={grade} className="flex flex-col items-center w-12 group">
                          {/* Label tooltips */}
                          <span className="text-[10px] font-bold text-[#737373] mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {count} st.
                          </span>
                          {/* Bar */}
                          <div 
                            style={{ height: `${Math.max(heightPercent, 5)}%` }}
                            className={`w-full rounded-t-lg transition-all duration-500 cursor-pointer hover:opacity-80 ${
                              grade === 'A' ? 'bg-emerald-500' :
                              grade === 'B' ? 'bg-[#3b82f6]' :
                              grade === 'C' ? 'bg-[#3b82f6]/60' :
                              grade === 'D' ? 'bg-yellow-500/70' :
                              grade === 'E' ? 'bg-orange-500/70' : 'bg-rose-500'
                            }`}
                          ></div>
                          <span className="text-xs font-bold text-[#e5e5e5] mt-2">{grade}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[10px] text-[#525252] mt-2 px-1">
                    <span>Outstanding (A/B)</span>
                    <span>Sufficient (C/D)</span>
                    <span>Requires Help (E/F)</span>
                  </div>
                </div>

              </div>
            )}

            {/* AI Summary Report Section */}
            {metrics && (
              <div className="bg-[#121212] rounded-3xl border border-[#262626] p-6 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-[#3b82f6]/5 rounded-full blur-2xl -mr-16 -mt-16 pointer-events-none"></div>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-[#262626] pb-4 mb-4">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center space-x-2">
                      <Sparkles className="w-5 h-5 text-[#3b82f6]" />
                      <span>Executive AI Classroom Summary Report</span>
                    </h3>
                    <p className="text-xs text-[#737373]">
                      Generate an educational pedagogical report highlighting weak spots, strengths, and targeted support interventions.
                    </p>
                  </div>
                  <button
                    onClick={generateAiSummaryReport}
                    disabled={isGeneratingSummary}
                    className="mt-3 md:mt-0 inline-flex items-center space-x-2 bg-[#3b82f6] hover:bg-[#2563eb] text-white font-medium text-xs px-4 py-2.5 rounded-xl cursor-pointer shadow-sm hover:shadow transition-all disabled:opacity-50"
                  >
                    {isGeneratingSummary ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Analyzing Cohort...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>{aiSummary ? "Regenerate Report" : "Generate AI Report"}</span>
                      </>
                    )}
                  </button>
                </div>

                {aiSummary ? (
                  <div className="bg-[#0a0a0a] rounded-2xl p-6 border border-[#262626] text-[#e5e5e5] text-sm leading-relaxed max-h-[350px] overflow-y-auto font-sans scrollbar-thin">
                    {isAiFallback && (
                      <div className="mb-4 p-2.5 bg-[#3b82f6]/10 border border-[#3b82f6]/20 rounded-lg text-xs text-[#3b82f6]">
                        <strong>💡 Local Statistical Engine:</strong> Showing structural rule-based report. (Configure process.env.GEMINI_API_KEY in Secrets to activate direct generative feedback).
                      </div>
                    )}
                    <div className="prose prose-sm prose-invert max-w-none whitespace-pre-wrap text-[#e5e5e5]">
                      {aiSummary}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 bg-[#0a0a0a] rounded-2xl border border-dashed border-[#262626]">
                    <p className="text-xs text-[#737373] mb-2">
                      No report generated yet. Click the button above to execute statistical AI summarizing.
                    </p>
                    <span className="text-[10px] text-[#525252]">
                      Uses server-side Gemini 3.5 Flash model
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Support Risk Intervention panel */}
            {metrics && (
              <div className="bg-[#121212] rounded-3xl border border-[#262626] p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#262626] pb-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <span className="w-3 h-3 bg-rose-500 rounded-full animate-pulse"></span>
                    <h3 className="text-base font-bold text-white">
                      Flagged Intervention Triage (Scores Below {riskThreshold}%)
                    </h3>
                  </div>
                  <span className="bg-rose-950/40 border border-rose-900/30 text-rose-400 text-xs font-bold px-2.5 py-1 rounded-full">
                    {metrics.at_risk_students.length} flagged
                  </span>
                </div>

                {metrics.at_risk_students.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {metrics.at_risk_students.map(atRisk => (
                      <div 
                        key={atRisk.name}
                        className="bg-[#0a0a0a] border border-[#262626] rounded-2xl p-4 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-bold text-white text-sm truncate">{atRisk.name}</span>
                            <span className="font-mono text-xs font-bold bg-rose-950/40 text-rose-400 border border-rose-900/30 px-1.5 py-0.5 rounded">
                              {atRisk.average}%
                            </span>
                          </div>
                          <p className="text-xs text-[#737373] mb-3 leading-relaxed">
                            Requires support due to overall GPA dropping below the configured {riskThreshold}% threshold. Currently holding letter grade <strong className="text-[#e5e5e5]">{atRisk.grade}</strong>.
                          </p>
                        </div>
                        <div className="pt-3 border-t border-[#262626] flex justify-between items-center text-[10px]">
                          <span className="text-[#525252] font-semibold uppercase">Triage Plan:</span>
                          <span className="text-[#3b82f6] font-bold bg-[#3b82f6]/10 px-2 py-0.5 rounded">
                            Weekly Tutoring
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-emerald-950/20 border border-dashed border-emerald-900/30 rounded-2xl">
                    <span className="text-sm font-bold text-emerald-400 block mb-1">🎉 Complete Mastery!</span>
                    <p className="text-xs text-emerald-500/70">
                      All students are successfully performing above the {riskThreshold}% risk threshold.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Complete Spreadsheet Database */}
            <div className="bg-[#121212] rounded-3xl border border-[#262626] shadow-sm overflow-hidden">
              <div className="p-6 border-b border-[#262626] sm:flex sm:items-center sm:justify-between bg-[#171717]">
                <div>
                  <h3 className="text-base font-bold text-white">Academic Marks Spreadsheet</h3>
                  <p className="text-xs text-[#737373]">
                    Sort by any subject or average header to analyze classroom rankings.
                  </p>
                </div>
                
                {/* Search query box */}
                <div className="mt-3 sm:mt-0">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter students by name..."
                    className="w-full sm:w-64 border border-[#262626] bg-[#0a0a0a] text-white rounded-xl px-4 py-2 text-xs focus:ring-1 focus:ring-[#3b82f6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#262626]">
                  <thead>
                    <tr className="bg-[#171717]">
                      <th 
                        onClick={() => handleSort("Name")}
                        className="px-6 py-4 text-left text-xs font-bold text-[#737373] uppercase tracking-wider cursor-pointer select-none hover:bg-[#262626] transition-colors"
                      >
                        <div className="flex items-center space-x-1">
                          <span>Student Name</span>
                          {sortColumn === "Name" && (
                            sortDirection === "asc" ? <ChevronUp className="w-3.5 h-3.5 text-[#3b82f6]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#3b82f6]" />
                          )}
                        </div>
                      </th>
                      {subjects.map(sub => (
                        <th 
                          key={sub}
                          onClick={() => handleSort(sub)}
                          className="px-6 py-4 text-left text-xs font-bold text-[#737373] uppercase tracking-wider cursor-pointer select-none hover:bg-[#262626] transition-colors"
                        >
                          <div className="flex items-center space-x-1">
                            <span>{sub}</span>
                            {sortColumn === sub && (
                              sortDirection === "asc" ? <ChevronUp className="w-3.5 h-3.5 text-[#3b82f6]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#3b82f6]" />
                            )}
                          </div>
                        </th>
                      ))}
                      <th 
                        onClick={() => handleSort("Average")}
                        className="px-6 py-4 text-left text-xs font-bold text-[#737373] uppercase tracking-wider cursor-pointer select-none hover:bg-[#262626] transition-colors"
                      >
                        <div className="flex items-center space-x-1">
                          <span>Cohort Average</span>
                          {sortColumn === "Average" && (
                            sortDirection === "asc" ? <ChevronUp className="w-3.5 h-3.5 text-[#3b82f6]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#3b82f6]" />
                          )}
                        </div>
                      </th>
                      <th 
                        onClick={() => handleSort("Grade")}
                        className="px-6 py-4 text-left text-xs font-bold text-[#737373] uppercase tracking-wider cursor-pointer select-none hover:bg-[#262626] transition-colors"
                      >
                        <div className="flex items-center space-x-1">
                          <span>Letter Grade</span>
                          {sortColumn === "Grade" && (
                            sortDirection === "asc" ? <ChevronUp className="w-3.5 h-3.5 text-[#3b82f6]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#3b82f6]" />
                          )}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262626] text-sm text-[#e5e5e5]">
                    {filteredStudents.length > 0 ? (
                      filteredStudents.map((student) => (
                        <tr key={student.Name} className="hover:bg-[#171717] transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap font-semibold text-white">
                            {student.Name}
                          </td>
                          {subjects.map(sub => (
                            <td key={sub} className="px-6 py-4 whitespace-nowrap text-[#a3a3a3]">
                              {student[sub] ?? 0}
                            </td>
                          ))}
                          <td className="px-6 py-4 whitespace-nowrap font-bold text-white">
                            {student.Average}%
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${getGradeStyle(student.Grade)}`}>
                              {student.Grade}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={subjects.length + 3} className="px-6 py-12 text-center text-[#737373]">
                          No student matching "{searchQuery}" was found in the parsed database.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

      </main>

      {/* Footer copyright */}
      <footer className="bg-[#121212] border-t border-[#262626] py-6 mt-12 text-[#737373]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-[#525252]">
          <p className="mb-2">&copy; 2026 Student Performance Dashboard Project. Built with React + Express + Gemini AI.</p>
          <p>Design curated with Space Grotesk displays & JetBrains Mono configurations.</p>
        </div>
      </footer>
    </div>
  );
}
