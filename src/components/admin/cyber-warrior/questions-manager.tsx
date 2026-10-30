"use client";

import * as React from "react";
import {
  BookOpen,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Code,
  Check,
  ChevronDown,
  ChevronUp,
  Tag,
  ToggleLeft,
  ToggleRight,
  Eye,
} from "lucide-react";

interface QuestionItem {
  id: string;
  topic: string;
  subtopic: string;
  type: string;
  difficulty: string;
  content: string;
  codeSnippet: string | null;
  options: any;
  correctAnswer: any;
  marks: number;
  negativeMarks: string;
  explanation: string;
  evaluationRubric: string | null;
  isActive: boolean;
  isConceptual: boolean;
}

interface QuestionsManagerProps {
  initialQuestions: QuestionItem[];
}

export function QuestionsManager({ initialQuestions }: QuestionsManagerProps) {
  const [questions, setQuestions] = React.useState<QuestionItem[]>(initialQuestions);
  const [search, setSearch] = React.useState("");
  const [selectedTopic, setSelectedTopic] = React.useState("ALL");
  const [selectedType, setSelectedType] = React.useState("ALL");
  const [selectedDiff, setSelectedDiff] = React.useState("ALL");
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  const topics = [
    "ALL",
    "Cybersecurity Fundamentals",
    "Linux Fundamentals",
    "Networking Fundamentals",
    "Network Packets and Protocols",
    "Nmap Scanning",
    "Wireshark Packet Analysis",
    "Kali Linux Tools",
    "Virtual Machines & Lab Isolation",
  ];

  const types = [
    "ALL",
    "SINGLE_CHOICE",
    "MULTIPLE_CHOICE",
    "TRUE_FALSE",
    "FILL_BLANK",
    "MATCH_FOLLOWING",
    "COMMAND_INTERPRETATION",
    "SCENARIO_REASONING",
    "SHORT_SUBJECTIVE",
    "LONG_SUBJECTIVE",
  ];

  const filtered = questions.filter((q) => {
    const matchesSearch =
      q.content.toLowerCase().includes(search.toLowerCase()) ||
      q.topic.toLowerCase().includes(search.toLowerCase()) ||
      q.subtopic.toLowerCase().includes(search.toLowerCase()) ||
      q.id.toLowerCase().includes(search.toLowerCase());
    const matchesTopic = selectedTopic === "ALL" || q.topic === selectedTopic;
    const matchesType = selectedType === "ALL" || q.type === selectedType;
    const matchesDiff = selectedDiff === "ALL" || q.difficulty === selectedDiff;
    return matchesSearch && matchesTopic && matchesType && matchesDiff;
  });

  const handleToggleActive = async (q: QuestionItem) => {
    setUpdatingId(q.id);
    const nextState = !q.isActive;
    try {
      const res = await fetch("/api/admin/cyber-warrior/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: q.id,
          isActive: nextState,
        }),
      });

      if (res.ok) {
        setQuestions((prev) =>
          prev.map((item) => (item.id === q.id ? { ...item, isActive: nextState } : item))
        );
      }
    } catch (e) {
      console.error("Toggle error:", e);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters Bar */}
      <div className="space-y-3 bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search questions by concept, command, topic, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Topic Select */}
          <select
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 focus:outline-none focus:border-red-500"
          >
            {topics.map((t) => (
              <option key={t} value={t}>
                {t === "ALL" ? "All Workshop Topics" : t}
              </option>
            ))}
          </select>

          {/* Type Select */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 focus:outline-none focus:border-red-500"
          >
            {types.map((ty) => (
              <option key={ty} value={ty}>
                {ty === "ALL" ? "All Question Types" : ty}
              </option>
            ))}
          </select>

          {/* Difficulty Select */}
          <select
            value={selectedDiff}
            onChange={(e) => setSelectedDiff(e.target.value)}
            className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="ALL">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>

          <div className="ml-auto text-xs font-mono text-zinc-500">
            Showing <span className="text-white font-bold">{filtered.length}</span> of {questions.length} questions
          </div>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-3 font-mono">
        {filtered.length === 0 ? (
          <div className="p-12 text-center border border-zinc-800 rounded-xl bg-zinc-950/40 text-zinc-500 text-xs">
            No questions found matching your filter criteria.
          </div>
        ) : (
          filtered.map((q, idx) => {
            const isExpanded = expandedId === q.id;
            const isUpdating = updatingId === q.id;

            return (
              <div
                key={q.id}
                className={`border rounded-xl transition-all ${
                  q.isActive
                    ? "border-zinc-800/80 bg-zinc-950/60"
                    : "border-zinc-800/40 bg-zinc-950/20 opacity-60"
                }`}
              >
                {/* Header row */}
                <div className="p-4 flex items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-red-500 font-mono">
                        #{q.id}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-zinc-900 border border-zinc-800 text-zinc-300">
                        {q.topic}
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        &bull; {q.subtopic}
                      </span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-red-950/40 text-red-400 border border-red-900/40">
                        {q.type}
                      </span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-zinc-800 text-zinc-400">
                        {q.difficulty}
                      </span>
                      {q.isConceptual && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-blue-950/40 text-blue-400 border border-blue-900/40">
                          CONCEPTUAL
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-sans font-medium text-white">
                      {q.content}
                    </p>

                    {q.codeSnippet && (
                      <pre className="text-xs bg-zinc-900/80 p-2.5 rounded border border-zinc-800/80 text-zinc-300 overflow-x-auto">
                        {q.codeSnippet}
                      </pre>
                    )}
                  </div>

                  {/* Actions right */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs font-bold text-white">
                      {q.marks} pts
                    </span>

                    <button
                      onClick={() => handleToggleActive(q)}
                      disabled={isUpdating}
                      title={q.isActive ? "Deactivate Question" : "Activate Question"}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        q.isActive
                          ? "bg-emerald-950/40 text-emerald-400 border-emerald-800/60 hover:bg-emerald-900/60"
                          : "bg-zinc-900 text-zinc-500 border-zinc-800 hover:text-zinc-300"
                      }`}
                    >
                      {q.isActive ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                    </button>

                    <button
                      onClick={() => setExpandedId(isExpanded ? null : q.id)}
                      className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition-colors"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Details: Options, Rubric, Explanation */}
                {isExpanded && (
                  <div className="p-4 border-t border-zinc-800/60 bg-zinc-900/20 space-y-4 text-xs font-mono">
                    {/* Options if present */}
                    {Array.isArray(q.options) && q.options.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-zinc-400 uppercase">
                          Options:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt: any) => {
                            const isMatch = "left" in opt;
                            return (
                              <div
                                key={opt.id}
                                className="p-2 rounded bg-zinc-950 border border-zinc-800 text-zinc-300"
                              >
                                {isMatch ? (
                                  <div className="flex items-center justify-between">
                                    <span className="font-semibold text-white">{opt.left}</span>
                                    <span className="text-zinc-500">&rarr;</span>
                                    <span className="text-red-400">{opt.right}</span>
                                  </div>
                                ) : (
                                  <div>
                                    <span className="font-bold text-[#E31B23] mr-2">[{opt.id}]</span>
                                    <span>{opt.text}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Explanation */}
                    <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg space-y-1">
                      <div className="text-[11px] font-bold text-emerald-400 uppercase">
                        Master Explanation & Reasoning:
                      </div>
                      <p className="text-zinc-300 whitespace-pre-wrap">{q.explanation}</p>
                    </div>

                    {/* Rubric for subjective */}
                    {q.evaluationRubric && (
                      <div className="p-3 bg-red-950/20 border border-red-900/40 rounded-lg space-y-1">
                        <div className="text-[11px] font-bold text-red-400 uppercase">
                          Grading Rubric:
                        </div>
                        <p className="text-zinc-300 whitespace-pre-wrap">{q.evaluationRubric}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
