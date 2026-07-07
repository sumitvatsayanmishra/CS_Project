import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useParams, useOutletContext, Link } from "react-router-dom";
import { ArrowLeft, Calendar, Award, BookOpen, Sparkles, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import moment from "moment";

export default function AssignmentDetail() {
  const { id } = useParams();
  const { user } = useOutletContext();
  const [assignment, setAssignment] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [aiHint, setAiHint] = useState("");
  const [loadingHint, setLoadingHint] = useState(false);

  useEffect(() => {
    Promise.all([
      base44.entities.Assignment.get(id),
      base44.entities.Submission.filter({ assignment_id: id, created_by_id: user?.id }),
    ]).then(([a, subs]) => {
      setAssignment(a);
      if (subs.length > 0) setSubmission(subs[0]);
      setLoading(false);
    });
  }, [id, user]);

  const handleSubmit = async () => {
    setSubmitting(true);
    await base44.entities.Submission.create({
      assignment_id: id,
      answer_text: answer,
      student_name: user?.full_name || "",
      student_email: user?.email || "",
    });
    toast({ title: "Submitted successfully!" });
    const subs = await base44.entities.Submission.filter({ assignment_id: id, created_by_id: user?.id });
    if (subs.length > 0) setSubmission(subs[0]);
    setSubmitting(false);
  };

  const getAiHint = async () => {
    setLoadingHint(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a helpful tutor. A student needs help with this assignment:
Title: ${assignment.title}
Subject: ${assignment.subject}
Description: ${assignment.description || "N/A"}

Give a brief, helpful hint or approach to solve this assignment. Don't give the full answer, just guide them in the right direction. Keep it to 3-4 sentences.`,
    });
    setAiHint(res);
    setLoadingHint(false);
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500">Assignment not found</p>
        <Link to="/assignments"><Button variant="outline" className="mt-4">Go back</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      <Link to="/assignments" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6">
        <ArrowLeft className="w-4 h-4" />Back to Assignments
      </Link>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{assignment.title}</h1>
            <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
              <span className="flex items-center gap-1"><BookOpen className="w-4 h-4" />{assignment.subject}</span>
              <span className="flex items-center gap-1"><Award className="w-4 h-4" />{assignment.total_marks} marks</span>
              {assignment.due_date && (
                <span className="flex items-center gap-1"><Calendar className="w-4 h-4" />{moment(assignment.due_date).format("MMM D, YYYY h:mm A")}</span>
              )}
            </div>
          </div>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
            assignment.difficulty === "easy" ? "bg-emerald-50 text-emerald-700" :
            assignment.difficulty === "hard" ? "bg-red-50 text-red-700" :
            "bg-amber-50 text-amber-700"
          }`}>{assignment.difficulty}</span>
        </div>
        {assignment.description && (
          <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-wrap">{assignment.description}</p>
        )}
      </div>

      {!submission ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Your Answer</h2>
          <Textarea
            placeholder="Write your answer here..."
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            rows={8}
            className="mb-4"
          />
          <div className="flex items-center gap-3">
            <Button onClick={handleSubmit} disabled={!answer.trim() || submitting} className="bg-indigo-600 hover:bg-indigo-700">
              {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...</> : <><Send className="w-4 h-4 mr-2" />Submit Answer</>}
            </Button>
            <Button variant="outline" onClick={getAiHint} disabled={loadingHint}>
              {loadingHint ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Thinking...</> : <><Sparkles className="w-4 h-4 mr-2" />Get AI Hint</>}
            </Button>
          </div>
          {aiHint && (
            <div className="mt-4 p-4 rounded-xl bg-indigo-50 border border-indigo-100">
              <p className="text-sm font-medium text-indigo-800 mb-1 flex items-center gap-1.5"><Sparkles className="w-4 h-4" />AI Hint</p>
              <p className="text-sm text-indigo-700">{aiHint}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Your Submission</h2>
          <div className="p-4 bg-slate-50 rounded-xl mb-4">
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{submission.answer_text}</p>
          </div>
          <div className="flex items-center gap-4">
            <span className={`text-sm px-3 py-1.5 rounded-full font-medium ${
              submission.status === "graded" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
            }`}>{submission.status === "graded" ? "Graded" : "Awaiting Grade"}</span>
            {submission.status === "graded" && (
              <span className="text-lg font-bold text-indigo-600">{submission.marks_obtained}/{assignment.total_marks}</span>
            )}
          </div>
          {submission.feedback && (
            <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-100">
              <p className="text-sm font-medium text-blue-800 mb-1">Feedback</p>
              <p className="text-sm text-blue-700">{submission.feedback}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}