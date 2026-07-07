import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useOutletContext } from "react-router-dom";
import { FileText, Search, Check, MessageSquare, ListChecks, X, ArrowUpDown } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import moment from "moment";

export default function Submissions() {
  const { user } = useOutletContext();
  const [submissions, setSubmissions] = useState([]);
  const [assignments, setAssignments] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [grading, setGrading] = useState(null);
  const [marks, setMarks] = useState("");
  const [feedback, setFeedback] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkMarks, setBulkMarks] = useState("");
  const [bulkFeedback, setBulkFeedback] = useState("");

  const load = async () => {
    const [subs, assgns] = await Promise.all([
      base44.entities.Submission.list("-created_date", 100),
      base44.entities.Assignment.list("-created_date", 100),
    ]);
    const map = {};
    assgns.forEach(a => { map[a.id] = a; });
    setAssignments(map);
    setSubmissions(subs);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleGrade = async () => {
    await base44.entities.Submission.update(grading.id, {
      marks_obtained: Number(marks),
      feedback,
      status: "graded",
    });
    toast({ title: "Submission graded" });
    setGrading(null);
    load();
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : filtered.map(s => s.id));
  };

  const handleBulkGrade = async () => {
    const updates = selectedIds.map(id => ({
      id,
      marks_obtained: Number(bulkMarks),
      feedback: bulkFeedback,
      status: "graded",
    }));
    await base44.entities.Submission.bulkUpdate(updates);
    toast({ title: `${selectedIds.length} submissions graded` });
    setSelectedIds([]);
    setBulkOpen(false);
    setBulkMarks("");
    setBulkFeedback("");
    load();
  };

  const filtered = submissions
    .filter(s =>
      (statusFilter === "all" || s.status === statusFilter) &&
      ((s.student_name || "").toLowerCase().includes(search.toLowerCase()) ||
        (s.student_email || "").toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      if (sortBy === "status") return (a.status || "").localeCompare(b.status || "");
      return (a.student_name || "").localeCompare(b.student_name || "");
    });

  const allSelected = filtered.length > 0 && selectedIds.length === filtered.length;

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
        <h1 className="text-2xl font-bold text-slate-900">Submissions</h1>
        <p className="text-slate-500 mt-1">Review and grade student submissions</p>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search by student name or email..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10 bg-white border-slate-200 h-11" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-44 h-11 bg-white border-slate-200 text-slate-700">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="submitted">Submitted</SelectItem>
            <SelectItem value="graded">Graded</SelectItem>
            <SelectItem value="returned">Returned</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-full sm:w-44 h-11 bg-white border-slate-200 text-slate-700">
            <ArrowUpDown className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Sort: Student name</SelectItem>
            <SelectItem value="status">Sort: Status</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {selectedIds.length > 0 && (
        <div className="mb-4 flex items-center justify-between bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3">
          <div className="flex items-center gap-3">
            <ListChecks className="w-4 h-4 text-indigo-600" />
            <span className="text-sm font-medium text-indigo-900">{selectedIds.length} selected</span>
            <button onClick={() => setSelectedIds([])} className="text-xs text-indigo-500 hover:text-indigo-700 flex items-center gap-1"><X className="w-3 h-3" />Clear</button>
          </div>
          <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700" onClick={() => setBulkOpen(true)}>
            <Check className="w-3.5 h-3.5 mr-1" />Grade Selected
          </Button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-100">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No submissions yet</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left px-5 py-3 w-10">
                    <Checkbox checked={allSelected} onCheckedChange={toggleSelectAll} aria-label="Select all" />
                  </th>
                  <th className="text-left text-xs font-medium text-slate-500 px-5 py-3">Student</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-5 py-3">Assignment</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-5 py-3">Submitted</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-5 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-5 py-3">Marks</th>
                  <th className="text-right text-xs font-medium text-slate-500 px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(s => {
                  const assgn = assignments[s.assignment_id];
                  return (
                    <tr key={s.id} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(s.id) ? "bg-indigo-50/40" : ""}`}>
                      <td className="px-5 py-3.5">
                        <Checkbox checked={selectedIds.includes(s.id)} onCheckedChange={() => toggleSelect(s.id)} aria-label="Select row" />
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-medium text-slate-900">{s.student_name || "Unknown"}</p>
                        <p className="text-xs text-slate-400">{s.student_email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-700">{assgn?.title || "—"}</td>
                      <td className="px-5 py-3.5 text-sm text-slate-500">{moment(s.created_date).format("MMM D, h:mm A")}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          s.status === "graded" ? "bg-emerald-50 text-emerald-700" :
                          s.status === "returned" ? "bg-blue-50 text-blue-700" :
                          "bg-amber-50 text-amber-700"
                        }`}>{s.status}</span>
                      </td>
                      <td className="px-5 py-3.5 text-sm font-medium text-slate-900">
                        {s.marks_obtained != null ? `${s.marks_obtained}/${assgn?.total_marks || "?"}` : "—"}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button size="sm" variant="outline" className="h-8" onClick={() => { setGrading(s); setMarks(s.marks_obtained || ""); setFeedback(s.feedback || ""); }}>
                          {s.status === "graded" ? <><MessageSquare className="w-3.5 h-3.5 mr-1" />Edit</> : <><Check className="w-3.5 h-3.5 mr-1" />Grade</>}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={!!grading} onOpenChange={() => setGrading(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Grade Submission</DialogTitle>
          </DialogHeader>
          {grading && (
            <div className="space-y-4 mt-2">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-sm font-medium text-slate-700 mb-1">{grading.student_name}'s Answer:</p>
                <p className="text-sm text-slate-600 whitespace-pre-wrap max-h-40 overflow-y-auto">{grading.answer_text}</p>
              </div>
              <div>
                <Label>Marks (out of {assignments[grading.assignment_id]?.total_marks || "?"})</Label>
                <Input type="number" value={marks} onChange={e => setMarks(e.target.value)} className="mt-1" placeholder="Enter marks" />
              </div>
              <div>
                <Label>Feedback</Label>
                <Textarea value={feedback} onChange={e => setFeedback(e.target.value)} className="mt-1" rows={3} placeholder="Write feedback for the student..." />
              </div>
              <Button onClick={handleGrade} className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={marks === ""}>
                Save Grade
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Grade {selectedIds.length} Submissions</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <p className="text-sm text-slate-500">The same marks and feedback will be applied to all selected submissions.</p>
            <div>
              <Label>Marks</Label>
              <Input type="number" value={bulkMarks} onChange={e => setBulkMarks(e.target.value)} className="mt-1" placeholder="Enter marks for all" />
            </div>
            <div>
              <Label>Feedback</Label>
              <Textarea value={bulkFeedback} onChange={e => setBulkFeedback(e.target.value)} className="mt-1" rows={3} placeholder="Feedback for all selected students..." />
            </div>
            <Button onClick={handleBulkGrade} className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={bulkMarks === ""}>
              Apply to {selectedIds.length} Submissions
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}