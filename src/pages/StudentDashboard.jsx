import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useOutletContext, Link } from "react-router-dom";
import { BookOpen, FileText, Award, Clock } from "lucide-react";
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

export default function StudentDashboard() {
  const { user } = useOutletContext();
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.Assignment.filter({ status: "published" }, "-created_date", 50),
      base44.entities.Submission.filter({ created_by_id: user?.id }, "-created_date", 50),
    ]).then(([a, s]) => {
      setAssignments(a);
      setSubmissions(s);
      setLoading(false);
    });
  }, [user]);

  const submittedIds = new Set(submissions.map(s => s.assignment_id));
  const pending = assignments.filter(a => !submittedIds.has(a.id));
  const graded = submissions.filter(s => s.status === "graded");
  const avgScore = graded.length > 0
    ? Math.round(graded.reduce((sum, s) => sum + (s.marks_obtained || 0), 0) / graded.length)
    : 0;

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.full_name?.split(" ")[0]} 👋</h1>
        <p className="text-slate-500 mt-1">Track your assignments and progress</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={BookOpen} label="Active Assignments" value={assignments.length} color="bg-indigo-50 text-indigo-600" />
        <StatCard icon={Clock} label="Pending" value={pending.length} color="bg-amber-50 text-amber-600" />
        <StatCard icon={FileText} label="Submitted" value={submissions.length} color="bg-emerald-50 text-emerald-600" />
        <StatCard icon={Award} label="Avg Score" value={avgScore} color="bg-violet-50 text-violet-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Pending Assignments</h2>
            <Link to="/assignments" className="text-sm text-indigo-600 hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-slate-50">
            {pending.length === 0 ? (
              <p className="p-6 text-sm text-slate-400 text-center">All caught up! 🎉</p>
            ) : pending.slice(0, 5).map(a => (
              <Link key={a.id} to={`/assignment/${a.id}`} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                <div>
                  <p className="font-medium text-sm text-slate-900">{a.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{a.subject} · {a.total_marks} marks</p>
                </div>
                <span className="text-xs text-slate-400">{moment(a.due_date).fromNow()}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent Grades</h2>
            <Link to="/my-submissions" className="text-sm text-indigo-600 hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-slate-50">
            {graded.length === 0 ? (
              <p className="p-6 text-sm text-slate-400 text-center">No grades yet</p>
            ) : graded.slice(0, 5).map(s => (
              <div key={s.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                <div>
                  <p className="font-medium text-sm text-slate-900">Assignment</p>
                  <p className="text-xs text-slate-400 mt-0.5">{s.feedback ? s.feedback.slice(0, 40) + "..." : "No feedback"}</p>
                </div>
                <span className="text-sm font-bold text-indigo-600">{s.marks_obtained}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}