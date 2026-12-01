import { useEffect, useRef, useState } from 'react';
import {
  CURRICULUM_NOTEBOOKS,
  type MathQuestion,
} from '../game/curriculum';
import { validateMathAnswer, type ValidationResult } from '../game/mathValidator';
import { schoolAudio } from '../game/audio';

interface NotebookQuizModalProps {
  notebookNumber: number;
  onFinishNotebook: (result: {
    notebookNumber: number;
    correctCount: number;
    wrongCount: number;
  }) => void;
}

const TEACHER_IMAGE_URL =
  '/assets/aistudio/Personagem_assustador_abra_ando_coelho_azul_e7c84c79.png';

function SubjectBadge({ subject, corrupted }: { subject: string; corrupted: boolean }) {
  const palette = corrupted
    ? 'bg-[#7f1d1d] text-[#fecaca] border-[#ef4444]'
    : subject === 'Geometria Espacial'
      ? 'bg-[#1e3a5f] text-[#dbeafe] border-[#60a5fa]'
      : subject === 'Probabilidade'
        ? 'bg-[#4c1d95] text-[#ede9fe] border-[#a78bfa]'
        : 'bg-[#14532d] text-[#dcfce7] border-[#4ade80]';

  return (
    <span
      className={`inline-block rounded border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${palette}`}
    >
      {subject}
    </span>
  );
}

function QuestionVisual({ question }: { question: MathQuestion }) {
  if (question.barChart) {
    const { title, data, yUnit } = question.barChart;
    const maxVal = Math.max(...data.map((d) => d.value), 1);
    return (
      <div
        className={`my-3 rounded border-2 p-3 ${
          question.isCorrupted
            ? 'border-[#b91c1c] bg-[#2a0c0c] text-[#fecaca]'
            : 'border-[#8fa3b0] bg-[#f4efe2] text-[#1e293b]'
        }`}
      >
        <div className="mb-2 text-xs font-bold uppercase tracking-wide">{title}</div>
        <svg viewBox="0 0 320 124" className="w-full max-w-[340px] h-auto block">
          {/* Horizontal grid lines */}
          {[0, 0.5, 1].map((f) => {
            const y = 96 - f * 72;
            return (
              <line
                key={f}
                x1="34"
                y1={y}
                x2="306"
                y2={y}
                stroke={question.isCorrupted ? '#7f1d1d' : '#cbd5e1'}
                strokeWidth="1"
              />
            );
          })}
          {/* Bars */}
          {data.map((d, i) => {
            const barH = (d.value / maxVal) * 70;
            const bx = 48 + i * 64;
            const by = 96 - barH;
            return (
              <g key={d.label}>
                <rect
                  x={bx}
                  y={by}
                  width="36"
                  height={barH}
                  rx="2"
                  fill={question.isCorrupted ? '#dc2626' : '#1f7a4c'}
                />
                <text
                  x={bx + 18}
                  y={by - 5}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={question.isCorrupted ? '#fca5a5' : '#0f172a'}
                >
                  {question.isCorrupted ? '???' : d.value}
                </text>
                <text
                  x={bx + 18}
                  y="112"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={question.isCorrupted ? '#fca5a5' : '#334155'}
                >
                  {d.label}
                </text>
              </g>
            );
          })}
          <text
            x="6"
            y="18"
            fontSize="10"
            fontWeight="600"
            fill={question.isCorrupted ? '#f87171' : '#64748b'}
          >
            {yUnit}
          </text>
        </svg>
      </div>
    );
  }

  if (question.frequencyTable) {
    const { title, col1, col2, rows } = question.frequencyTable;
    return (
      <div className="my-3 rounded border-2 border-[#8fa3b0] bg-[#f4efe2] p-3 text-[#1e293b]">
        <div className="mb-2 text-xs font-bold uppercase tracking-wide">{title}</div>
        <table className="w-full max-w-[340px] border-collapse text-sm">
          <thead>
            <tr className="border-b-2 border-[#64748b] text-left">
              <th className="py-1 pr-3 font-bold">Avaliação</th>
              <th className="py-1 px-3 font-bold text-center">{col1}</th>
              <th className="py-1 pl-3 font-bold text-center">{col2}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-[#cbd5e1]">
                <td className="py-1 pr-3 font-medium">{row.label}</td>
                <td className="py-1 px-3 text-center font-mono-num font-bold">{row.value}</td>
                <td className="py-1 pl-3 text-center font-mono-num font-bold">{row.weight}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return null;
}

export function NotebookQuizModal({
  notebookNumber,
  onFinishNotebook,
}: NotebookQuizModalProps) {
  const notebook = CURRICULUM_NOTEBOOKS[notebookNumber - 1];
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answerInput, setAnswerInput] = useState('');
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [emptyError, setEmptyError] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const question = notebook.questions[questionIdx];

  useEffect(() => {
    setAnswerInput('');
    setValidation(null);
    setEmptyError(false);
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(id);
  }, [questionIdx, notebookNumber]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validation) {
      handleContinue();
      return;
    }

    if (!answerInput.trim()) {
      setEmptyError(true);
      return;
    }

    setEmptyError(false);
    const res = validateMathAnswer(question, answerInput);
    setValidation(res);

    if (res.isCorrect) {
      setCorrectCount((c) => c + 1);
      schoolAudio.playCorrectAnswer();
    } else {
      setWrongCount((w) => w + 1);
      schoolAudio.playWrongAnswer(res.isCorrupted);
    }
  };

  const handleContinue = () => {
    if (questionIdx < 2) {
      setQuestionIdx((idx) => idx + 1);
    } else {
      onFinishNotebook({
        notebookNumber,
        correctCount,
        wrongCount,
      });
    }
  };

  const isCorrupted = question.isCorrupted;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={notebook.title}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0c1411]/82 p-3 sm:p-4"
    >
      <div
        className={`relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-md border-4 shadow-2xl ${
          isCorrupted
            ? 'border-[#b91c1c] bg-[#1a0808] text-[#fee2e2] corrupted-shake'
            : 'border-[#4a321e] notebook-paper text-[#1b2420]'
        }`}
      >
        {/* Top Notebook Cover Strip */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2.5 sm:py-3 text-[#fefce8]"
          style={{ backgroundColor: isCorrupted ? '#7f1d1d' : notebook.coverColor }}
        >
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="font-chalk text-lg sm:text-xl font-bold tracking-wide">
              {notebook.title}
            </span>
            <span className="rounded bg-black/25 px-2 py-0.5 text-[11px] sm:text-xs font-semibold">
              {notebook.roomLabel}
            </span>
          </div>
          <div className="font-mono-num text-xs sm:text-sm font-bold">
            Questão {questionIdx + 1} / 3
          </div>
        </div>

        {/* Notebook Content Body */}
        <div className="relative pl-12 pr-4 py-4 sm:pl-16 sm:pr-8 sm:py-6">
          {/* Spiral Binding Rings along left spine */}
          <div
            className="absolute inset-y-4 left-2 sm:left-2.5 flex flex-col justify-between pointer-events-none"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4, 5, 6].map((ring) => (
              <div
                key={ring}
                className="h-3.5 w-5 sm:h-4 sm:w-6 rounded-full border-[3px] border-[#475569] bg-[#1e293b]/40"
              />
            ))}
          </div>

          {/* Subject & Difficulty Metadata Row */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <SubjectBadge subject={question.subject} corrupted={isCorrupted} />
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isCorrupted ? 'text-[#fca5a5]' : 'text-[#526059]'
              }`}
            >
              Nível: {question.difficulty}
            </span>
          </div>

          {/* Question Prompt */}
          <div className="flex items-start justify-between gap-4">
            <p
              data-testid="quiz-question-text"
              className={`text-lg sm:text-xl font-bold leading-snug ${
                isCorrupted ? 'font-mono text-[#fecaca]' : 'text-[#14201b]'
              }`}
            >
              {question.prompt}
            </p>
            {isCorrupted && (
              <img
                src={TEACHER_IMAGE_URL}
                alt="Professor irritado"
                className="h-24 w-auto shrink-0 object-contain drop-shadow-[0_0_12px_rgba(239,68,68,0.85)]"
              />
            )}
          </div>

          {/* Optional Bar Chart or Frequency Table */}
          <QuestionVisual question={question} />

          {/* Answer Input Form */}
          <form onSubmit={handleSubmit} className="mt-5">
            <label
              htmlFor="math-answer-input"
              className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
                isCorrupted ? 'text-[#fca5a5]' : 'text-[#3a4d44]'
              }`}
            >
              Sua Resposta {question.unit ? `(${question.unit})` : ''}
            </label>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                ref={inputRef}
                id="math-answer-input"
                type="text"
                autoComplete="off"
                disabled={validation !== null}
                value={answerInput}
                onChange={(e) => {
                  setAnswerInput(e.target.value);
                  if (emptyError) setEmptyError(false);
                }}
                placeholder={isCorrupted ? 'Digite qualquer valor...' : 'Ex: 64, 1/2, 0,5 ou 50%'}
                className={`flex-1 rounded border-2 px-4 py-2.5 font-mono-num text-lg font-bold outline-none ${
                  isCorrupted
                    ? 'border-[#ef4444] bg-[#2a0909] text-[#fef2f2] placeholder-[#f87171]/60'
                    : 'border-[#334d41] bg-white text-[#0f172a] placeholder-[#94a3b8] focus:border-[#15803d]'
                }`}
              />

              {!validation ? (
                <button
                  type="submit"
                  className={`rounded border-2 px-6 py-2.5 text-base font-bold transition-transform active:scale-95 cursor-pointer ${
                    isCorrupted
                      ? 'border-[#fca5a5] bg-[#b91c1c] text-white hover:bg-[#991b1b]'
                      : 'border-[#14532d] bg-[#166534] text-[#fefce8] hover:bg-[#15803d]'
                  }`}
                >
                  Responder
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleContinue}
                  className="rounded border-2 border-[#1e293b] bg-[#0f172a] px-6 py-2.5 text-base font-bold text-[#fefce8] hover:bg-[#1e293b] cursor-pointer"
                >
                  {questionIdx < 2 ? 'Próxima Questão →' : 'Concluir Caderno'}
                </button>
              )}
            </div>

            {emptyError && (
              <p className="mt-2 text-sm font-bold text-[#b91c1c]">
                Digite uma resposta antes de confirmar.
              </p>
            )}

            <p
              className={`mt-2 text-xs font-medium ${
                isCorrupted ? 'text-[#fca5a5]' : 'text-[#526059]'
              }`}
            >
              {question.answerFormatHint}
            </p>
          </form>

          {/* Immediate Validation Feedback */}
          {validation && (
            <div
              data-testid="quiz-feedback"
              className={`mt-4 rounded border-2 px-4 py-3 text-sm font-semibold ${
                validation.isCorrect
                  ? 'border-[#15803d] bg-[#dcfce7] text-[#14532d]'
                  : 'border-[#b91c1c] bg-[#fee2e2] text-[#7f1d1d]'
              }`}
            >
              <div className="font-bold text-base mb-0.5">
                {validation.isCorrect
                  ? '✓ Resposta Correta!'
                  : validation.isCorrupted
                    ? '✕ QUESTÃO CORROMPIDA! O PROFESSOR ESTÁ MAIS RÁPIDO!'
                    : '✕ Resposta Incorreta — O Professor ouviu seu erro!'}
              </div>
              <div>{validation.feedback}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
