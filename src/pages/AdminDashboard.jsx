import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useOutletContext, Link } from "react-router-dom";
import { BookOpen, FileText, Users, Clock, TrendingUp, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium">{label}</p>
          <p className="text-3xl font-bold mt-1 text-slate-900">{value}</p>
          {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { user } = useOutletContext();
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.Assignment.list("-created_date", 50),
      base44.entities.Submission.list("-created_date", 50),
      base44.entities.User.filter({ role: "user" }),
    ]).then(([a, s, u]) => {
      setAssignments(a);
      setSubmissions(s);
      setStudents(u);
      setLoading(false);
    });
  }, []);

  const published = assignments.filter(a => a.status === "published").length;
  const pendingGrading = submissions.filter(s => s.status === "submitted").length;
  const recentSubmissions = submissions.slice(0, 5);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user?.full_name?.split(" ")[0]}</h1>
          <p className="text-slate-500 mt-1">Here's what's happening with your assignments</p>
        </div>
        <Link to="/assignments">
          <Button className="bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-600/25">
            <Plus className="w-4 h-4 mr-2" />
            New Assignment
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={BookOpen} label="Total Assignments" value={assignments.length} color="bg-indigo-50 text-indigo-600" />
        <StatCard icon={TrendingUp} label="Published" value={published} color="bg-emerald-50 text-emerald-600" />
        <StatCard icon={FileText} label="Pending Grading" value={pendingGrading} color="bg-amber-50 text-amber-600" />
        <StatCard icon={Users} label="Students" value={students.length} color="bg-violet-50 text-violet-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent Assignments</h2>
            <Link to="/assignments" className="text-sm text-indigo-600 hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-slate-50">
            {assignments.length === 0 ? (
              <p className="p-6 text-sm text-slate-400 text-center">No assignments yet</p>
            ) : assignments.slice(0, 5).map(a => (
              <div key={a.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                <div>
                  <p className="font-medium text-sm text-slate-900">{a.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{a.subject} · {a.total_marks} marks</p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  a.status === "published" ? "bg-emerald-50 text-emerald-700" :
                  a.status === "closed" ? "bg-slate-100 text-slate-500" :
                  "bg-amber-50 text-amber-700"
                }`}>{a.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent Submissions</h2>
            <Link to="/submissions" className="text-sm text-indigo-600 hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-slate-50">
            {recentSubmissions.length === 0 ? (
              <p className="p-6 text-sm text-slate-400 text-center">No submissions yet</p>
            ) : recentSubmissions.map(s => (
              <div key={s.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                <div>
                  <p className="font-medium text-sm text-slate-900">{s.student_name || "Student"}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{s.student_email}</p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  s.status === "graded" ? "bg-emerald-50 text-emerald-700" :
                  s.status === "returned" ? "bg-blue-50 text-blue-700" :
                  "bg-amber-50 text-amber-700"
                }`}>{s.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}