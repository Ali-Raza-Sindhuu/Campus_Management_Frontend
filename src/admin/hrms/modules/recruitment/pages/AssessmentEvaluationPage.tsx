import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ClipboardList, Save } from 'lucide-react';
import { completeAssessmentRound, listCandidates, listInterviewRounds, submitAssessmentScore, type InterviewRoundRecord } from '../recruitmentApi';

const rubrics = {
  INTERVIEW: [
    ['Subject knowledge', 'Depth and accuracy of role-related knowledge.'],
    ['Communication', 'Clarity, structure, and professional communication.'],
    ['Problem solving', 'Analytical thinking and practical reasoning.'],
    ['Relevant experience', 'Evidence of experience and role readiness.'],
    ['Professional conduct', 'Preparation, collaboration, and professional approach.'],
  ],
  RESEARCH_SEMINAR: [
    ['Research contribution', 'Originality, relevance, and significance of the research.'],
    ['Methodology', 'Appropriateness and rigor of the research methods.'],
    ['Subject expertise', 'Command of the research area and supporting literature.'],
    ['Presentation quality', 'Clarity, structure, and effective use of presentation material.'],
    ['Discussion and responses', 'Ability to address questions and defend research decisions.'],
  ],
  TEACHING_DEMONSTRATION: [
    ['Subject mastery', 'Accuracy and depth of the lesson content.'],
    ['Instructional design', 'Logical learning objectives and lesson structure.'],
    ['Teaching delivery', 'Clarity, engagement, and appropriate pacing.'],
    ['Student engagement', 'Ability to invite participation and check understanding.'],
    ['Learning assessment', 'Effective ways to assess student learning.'],
  ],
} as const;

type AssessmentType = keyof typeof rubrics;

export default function AssessmentEvaluationPage({ type }: { type: AssessmentType }) {
  const [roundId, setRoundId] = useState<number | null>(null);
  const [scores, setScores] = useState<number[]>([0, 0, 0, 0, 0]);
  const [recommendation, setRecommendation] = useState<'STRONG_HIRE' | 'HIRE' | 'RESERVE' | 'REJECT'>('HIRE');
  const [notes, setNotes] = useState('');
  const [completeRemarks, setCompleteRemarks] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const queryClient = useQueryClient();
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const roundsQuery = useQuery({ queryKey: ['hr-recruitment-interview-rounds'], queryFn: () => listInterviewRounds() });
  const candidates = candidatesQuery.data?.rows ?? [];
  const rounds = (roundsQuery.data ?? []).filter((round) => round.roundType === type);
  const scheduledRounds = rounds.filter((round) => round.status === 'SCHEDULED');
  const selectedRound: InterviewRoundRecord | undefined = scheduledRounds.find((round) => round.id === roundId) ?? scheduledRounds[0];
  const candidate = candidates.find((row) => row.id === selectedRound?.candidateId);
  const total = useMemo(() => scores.reduce((sum, score) => sum + score, 0), [scores]);
  const title = type === 'INTERVIEW' ? 'Interview evaluation' : type === 'RESEARCH_SEMINAR' ? 'Research seminar evaluation' : 'Teaching demonstration evaluation';
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-interview-rounds'] });
    await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-candidates'] });
  };
  const scoreMutation = useMutation({
    mutationFn: () => {
      if (!selectedRound) throw new Error('Select a scheduled assessment.');
      return submitAssessmentScore({
        roundId: selectedRound.id,
        criteria: Object.fromEntries(rubrics[type].map(([name], index) => [name, scores[index]])),
        recommendation,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: async () => { setError(''); setFeedback('Your panel score was saved.'); await refresh(); },
    onError: (reason) => setError(reason.message),
  });
  const completeMutation = useMutation({
    mutationFn: () => {
      if (!selectedRound) throw new Error('Select a scheduled assessment.');
      return completeAssessmentRound(selectedRound.id, completeRemarks.trim() || undefined);
    },
    onSuccess: async () => { setError(''); setFeedback('Assessment round completed.'); await refresh(); },
    onError: (reason) => setError(reason.message),
  });
  const completedCount = rounds.filter((round) => round.status === 'COMPLETED').length;

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <div><p className="text-sm font-medium text-blue-600">Recruitment / Assessment</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">Score a scheduled assessment as an assigned panelist. Each rubric item is scored from 0 to 20.</p></div>
        {feedback && <p role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={17} />{feedback}</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {candidatesQuery.isError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{candidatesQuery.error.message}</p>}
        {roundsQuery.isPending && <p role="status" className="rounded-xl border bg-white p-6 text-sm text-slate-500">Loading scheduled assessments…</p>}
        {roundsQuery.isError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{roundsQuery.error.message}</p>}
        {!roundsQuery.isPending && !roundsQuery.isError && !scheduledRounds.length && <section className="rounded-xl border bg-white p-8 text-center"><ClipboardList className="mx-auto text-slate-400" /><h2 className="mt-3 font-semibold text-slate-800">No scheduled assessments</h2><p className="mt-1 text-sm text-slate-500">{completedCount ? `${completedCount} round(s) already completed.` : 'A scheduled round of this type is required before evaluation.'}</p></section>}
        {selectedRound && <div className="grid gap-5 lg:grid-cols-[1fr_290px]">
          <section className="rounded-xl border bg-white p-5 sm:p-6">
            <label className="block text-sm font-medium text-slate-700">Scheduled assessment<select value={selectedRound.id} onChange={(event) => { setRoundId(Number(event.target.value)); setScores([0, 0, 0, 0, 0]); setFeedback(''); setError(''); }} className="mt-2 h-11 w-full rounded-lg border bg-white px-3">{scheduledRounds.map((round) => { const applicant = candidates.find((row) => row.id === round.candidateId); return <option key={round.id} value={round.id}>{applicant ? `${applicant.applicationNumber} · ${applicant.firstName} ${applicant.lastName}` : `Candidate ${round.candidateId}`} · Round {round.roundNo} · ${new Date(round.scheduledAt).toLocaleString()}</option>; })}</select></label>
            <div className="mt-5 border-b pb-4"><h2 className="font-semibold text-slate-900">{candidate ? `${candidate.firstName} ${candidate.lastName}` : `Candidate ${selectedRound.candidateId}`}</h2><p className="mt-1 text-sm text-slate-500">{candidate?.applicationNumber ?? 'Candidate application'} · {new Date(selectedRound.scheduledAt).toLocaleString()}</p></div>
            <div className="mt-5 space-y-5">{rubrics[type].map(([name, description], index) => <label key={name} className="block border-b border-slate-100 pb-4 last:border-0"><span className="flex items-start justify-between gap-3"><span><span className="block text-sm font-semibold text-slate-800">{name}</span><span className="mt-1 block text-xs text-slate-500">{description}</span></span><span className="text-sm font-semibold text-slate-700">{scores[index]}/20</span></span><input type="range" min="0" max="20" value={scores[index]} onChange={(event) => setScores((current) => current.map((score, itemIndex) => itemIndex === index ? Number(event.target.value) : score))} className="mt-3 w-full accent-blue-600" aria-label={`${name} score`} /></label>)}</div>
            <label className="mt-5 block text-sm font-semibold text-slate-700">Evaluator notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} maxLength={5000} className="mt-2 w-full rounded-lg border p-3 text-sm font-normal" placeholder="Document evidence, strengths, and concerns…" /></label>
            <label className="mt-5 block text-sm font-semibold text-slate-700">Recommendation<select value={recommendation} onChange={(event) => setRecommendation(event.target.value as typeof recommendation)} className="mt-2 h-11 w-full rounded-lg border bg-white px-3 text-sm font-normal"><option value="STRONG_HIRE">Strong hire</option><option value="HIRE">Hire</option><option value="RESERVE">Reserve</option><option value="REJECT">Reject</option></select></label>
            <div className="mt-6 flex flex-wrap justify-end gap-2"><button type="button" disabled={scoreMutation.isPending || total > 100} onClick={() => { setFeedback(''); scoreMutation.mutate(); }} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Save size={16} />{scoreMutation.isPending ? 'Saving…' : 'Submit my score'}</button><button type="button" disabled={completeMutation.isPending} onClick={() => { setFeedback(''); completeMutation.mutate(); }} className="rounded-lg border px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">{completeMutation.isPending ? 'Completing…' : 'Complete round'}</button></div>
          </section>
          <aside className="h-fit rounded-xl border bg-white p-5"><h2 className="font-semibold text-slate-900">Evaluation summary</h2><p className="mt-4 text-4xl font-bold text-slate-900">{total}<span className="text-base font-medium text-slate-400"> / 100</span></p><p className="mt-1 text-xs text-slate-500">Your score across {rubrics[type].length} criteria</p><div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${total}%` }} /></div><div className="mt-5 border-t pt-4"><p className="text-xs text-slate-500">Current recommendation</p><p className="mt-1 font-semibold text-slate-800">{recommendation.replaceAll('_', ' ')}</p></div><label className="mt-5 block text-sm font-medium text-slate-700">Completion remarks (optional)<input value={completeRemarks} onChange={(event) => setCompleteRemarks(event.target.value)} className="mt-2 h-10 w-full rounded-lg border px-3 text-sm" /></label><p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">Completion is accepted only after every assigned panelist has submitted a score.</p></aside>
        </div>}
      </div>
    </div>
  );
}
