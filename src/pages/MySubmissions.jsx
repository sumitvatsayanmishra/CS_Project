import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useOutletContext } from "react-router-dom";
import { FileText } from "lucide-react";
import moment from "moment";

export default function MySubmissions() {
  const { user } = useOutletContext();
  const [submissions, setSubmissions] = useState([]);
  const [assignments, setAssignments] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.Submission.filter({ created_by_id: user?.id }, "-created_date", 100),
      base44.entities.Assignment.list("-created_date", 100),
    ]).then(([subs, assgns]) => {
      const map = {};
      assgns.forEach(a => { map[a.id] = a; });
      setAssignments(map);
      setSubmissions(subs);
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

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">My Submissions</h1>
        <p className="text-slate-500 mt-1">Track all your submitted assignments and grades</p>
      </div>

      {submissions.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-100">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">You haven't submitted anything yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map(s => {
            const assgn = assignments[s.assignment_id];
            return (
              <div key={s.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{assgn?.title || "Assignment"}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{assgn?.subject} · Submitted {moment(s.created_date).format("MMM D, YYYY h:mm A")}</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    s.status === "graded" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                  }`}>{s.status === "graded" ? "Graded" : "Pending"}</span>
                </div>
                <p className="text-sm text-slate-600 line-clamp-2 mb-3">{s.answer_text}</p>
                {s.status === "graded" && (
                  <div className="flex items-center gap-4 pt-3 border-t border-slate-50">
                    <span className="text-lg font-bold text-indigo-600">{s.marks_obtained}/{assgn?.total_marks || "?"}</span>
                    {s.feedback && <p className="text-sm text-slate-500 flex-1">{s.feedback}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}