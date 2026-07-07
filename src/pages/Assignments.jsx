import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useOutletContext, Link } from "react-router-dom";
import { Plus, Search, BookOpen, Calendar, Award, Trash2, Edit, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import moment from "moment";

const SUBJECTS = ["Mathematics", "Physics", "Chemistry", "Biology", "Computer Science", "English", "History", "Geography", "Economics", "Other"];

export default function Assignments() {
  const { user } = useOutletContext();
  const isAdmin = user?.role === "admin";
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", subject: "Mathematics", due_date: "", total_marks: 100, difficulty: "medium", status: "draft" });

  const load = () => {
    const query = isAdmin ? {} : { status: "published" };
    base44.entities.Assignment.filter(query, "-created_date", 100).then(a => {
      setAssignments(a);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    const data = { ...form, due_date: new Date(form.due_date).toISOString() };
    if (editingId) {
      await base44.entities.Assignment.update(editingId, data);
    } else {
      await base44.entities.Assignment.create(data);
    }
    toast({ title: editingId ? "Assignment updated" : "Assignment created" });
    setShowForm(false);
    setEditingId(null);
    setForm({ title: "", description: "", subject: "Mathematics", due_date: "", total_marks: 100, difficulty: "medium", status: "draft" });
    load();
  };

  const handleEdit = (a) => {
    setForm({
      title: a.title,
      description: a.description || "",
      subject: a.subject,
      due_date: a.due_date ? moment(a.due_date).format("YYYY-MM-DDTHH:mm") : "",
      total_marks: a.total_marks,
      difficulty: a.difficulty || "medium",
      status: a.status || "draft",
    });
    setEditingId(a.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this assignment?")) return;
    await base44.entities.Assignment.delete(id);
    toast({ title: "Assignment deleted" });
    load();
  };

  const filtered = assignments.filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    a.subject.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Assignments</h1>
          <p className="text-slate-500 mt-1">{isAdmin ? "Manage all assignments" : "Browse available assignments"}</p>
        </div>
        {isAdmin && (
          <Button onClick={() => { setEditingId(null); setForm({ title: "", description: "", subject: "Mathematics", due_date: "", total_marks: 100, difficulty: "medium", status: "draft" }); setShowForm(true); }} className="bg-indigo-600 hover:bg-indigo-700">
            <Plus className="w-4 h-4 mr-2" />
            New Assignment
          </Button>
        )}
      </div>

      <div className="relative mb-6">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input placeholder="Search assignments..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10 bg-white border-slate-200 h-11" />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-100">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No assignments found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(a => (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all p-5 flex flex-col">
              <div className="flex items-start justify-between mb-3">
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  a.difficulty === "easy" ? "bg-emerald-50 text-emerald-700" :
                  a.difficulty === "hard" ? "bg-red-50 text-red-700" :
                  "bg-amber-50 text-amber-700"
                }`}>{a.difficulty}</span>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  a.status === "published" ? "bg-emerald-50 text-emerald-700" :
                  a.status === "closed" ? "bg-slate-100 text-slate-500" :
                  "bg-amber-50 text-amber-700"
                }`}>{a.status}</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-1">{a.title}</h3>
              <p className="text-sm text-slate-500 mb-3 line-clamp-2">{a.description || "No description"}</p>
              <div className="mt-auto pt-3 border-t border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />{a.subject}</span>
                  <span className="flex items-center gap-1"><Award className="w-3 h-3" />{a.total_marks}m</span>
                </div>
                <div className="flex items-center gap-1">
                  {!isAdmin && (
                    <Link to={`/assignment/${a.id}`}>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0"><Eye className="w-3.5 h-3.5" /></Button>
                    </Link>
                  )}
                  {isAdmin && (
                    <>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => handleEdit(a)}><Edit className="w-3.5 h-3.5" /></Button>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-red-500 hover:text-red-600" onClick={() => handleDelete(a.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </>
                  )}
                </div>
              </div>
              {a.due_date && (
                <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1"><Calendar className="w-3 h-3" />Due {moment(a.due_date).format("MMM D, YYYY h:mm A")}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Assignment" : "New Assignment"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label>Title</Label>
              <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Assignment title" className="mt-1" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Instructions and details..." className="mt-1" rows={4} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Subject</Label>
                <Select value={form.subject} onValueChange={v => setForm({ ...form, subject: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{SUBJECTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Difficulty</Label>
                <Select value={form.difficulty} onValueChange={v => setForm({ ...form, difficulty: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Due Date</Label>
                <Input type="datetime-local" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label>Total Marks</Label>
                <Input type="number" value={form.total_marks} onChange={e => setForm({ ...form, total_marks: Number(e.target.value) })} className="mt-1" />
              </div>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleSave} className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={!form.title || !form.due_date}>
              {editingId ? "Update Assignment" : "Create Assignment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}