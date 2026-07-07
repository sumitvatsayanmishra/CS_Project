import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useOutletContext } from "react-router-dom";
import { TrendingUp, Award, CheckCircle2, BarChart3, Download } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import moment from "moment";

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium">{label}</p>
          <p className="text-3xl font-bold mt-1 text-slate-900">{value}</p>
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function PerformanceAnalytics() {
  const { user } = useOutletContext();
  const [submissions, setSubmissions] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.Submission.filter({ created_by_id: user?.id }, "-created_date", 200),
      base44.entities.Assignment.filter({ status: "published" }, "-created_date", 200),
    ]).then(([subs, asgn]) => {
      setSubmissions(subs);
      setAssignments(asgn);
      setLoading(false);
    });
  }, [user]);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  const assignmentMap = {};
  assignments.forEach(a => { assignmentMap[a.id] = a; });

  const submitted = submissions.length;
  const graded = submissions.filter(s => s.status === "graded");
  const completionRate = assignments.length > 0 ? Math.round((submitted / assignments.length) * 100) : 0;
  const avgScore = graded.length > 0
    ? Math.round(graded.reduce((sum, s) => {
        const total = assignmentMap[s.assignment_id]?.total_marks || 1;
        return sum + ((s.marks_obtained || 0) / total) * 100;
      }, 0) / graded.length)
    : 0;

  // Grade trend over time
  const trendData = graded
    .map(s => ({
      date: moment(s.created_date).format("MMM D"),
      score: Math.round(((s.marks_obtained || 0) / (assignmentMap[s.assignment_id]?.total_marks || 1)) * 100),
    }))
    .reverse();

  // Performance by subject
  const subjectMap = {};
  graded.forEach(s => {
    const subj = assignmentMap[s.assignment_id]?.subject || "Other";
    const total = assignmentMap[s.assignment_id]?.total_marks || 1;
    if (!subjectMap[subj]) subjectMap[subj] = { sum: 0, count: 0 };
    subjectMap[subj].sum += ((s.marks_obtained || 0) / total) * 100;
    subjectMap[subj].count++;
  });
  const subjectData = Object.entries(subjectMap).map(([subject, v]) => ({
    subject: subject.length > 8 ? subject.slice(0, 7) + "…" : subject,
    score: Math.round(v.sum / v.count),
  }));

  const handleDownload = () => {
    const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["Assignment", "Subject", "Status", "Marks", "Total Marks", "Score %", "Submitted Date", "Feedback"];
    const rows = submissions.map(s => {
      const a = assignmentMap[s.assignment_id];
      const total = a?.total_marks || "";
      const pct = a?.total_marks ? Math.round(((s.marks_obtained || 0) / a.total_marks) * 100) : "";
      return [
        a?.title || "Unknown",
        a?.subject || "Other",
        s.status,
        s.marks_obtained ?? "",
        total,
        pct,
        moment(s.created_date).format("YYYY-MM-DD HH:mm"),
        s.feedback || "",
      ].map(escape).join(",");
    });
    const csv = [header.map(escape).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `my-grades-${moment().format("YYYY-MM-DD")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({ title: "Grades exported", description: "Your grade data has been downloaded as a CSV file." });
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Performance Analytics</h1>
          <p className="text-slate-500 mt-1">Track your grades, completion, and subject-wise performance</p>
        </div>
        <Button onClick={handleDownload} disabled={submissions.length === 0} className="bg-indigo-600 hover:bg-indigo-700">
          <Download className="w-4 h-4 mr-1.5" />Download Grades
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={CheckCircle2} label="Completion Rate" value={`${completionRate}%`} color="bg-emerald-50 text-emerald-600" />
        <StatCard icon={Award} label="Avg Score" value={`${avgScore}%`} color="bg-indigo-50 text-indigo-600" />
        <StatCard icon={TrendingUp} label="Submitted" value={submitted} color="bg-violet-50 text-violet-600" />
        <StatCard icon={BarChart3} label="Graded" value={graded.length} color="bg-amber-50 text-amber-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Grade Trend</h2>
          {trendData.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-16">No graded assignments yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#94a3b8" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#94a3b8" }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
                <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: "#6366f1", r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Performance by Subject</h2>
          {subjectData.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-16">No graded assignments yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={subjectData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="subject" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#94a3b8" }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }} />
                <Bar dataKey="score" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}