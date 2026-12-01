interface StatusModalProps {
  mode: 'paused' | 'victory' | 'defeat';
  notebooksCollected: number;
  totalCorrect: number;
  totalAnswered: number;
  elapsedSeconds: number;
  floor: 1 | 2;
  onResume?: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

const TEACHER_IMAGE_URL =
  '/assets/aistudio/Personagem_assustador_abra_ando_coelho_azul_e7c84c79.png';

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = Math.floor(totalSec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StatusModal({
  mode,
  notebooksCollected,
  totalCorrect,
  totalAnswered,
  elapsedSeconds,
  floor,
  onResume,
  onRestart,
  onReturnTitle,
}: StatusModalProps) {
  const isVictory = mode === 'victory';
  const isDefeat = mode === 'defeat';

  const title = isVictory
    ? 'VOCÊ ESCAPOU DA ESCOLA!'
    : isDefeat
      ? 'PEGO PELO PROFESSOR!'
      : 'JOGO PAUSADO';

  const subtitle = isVictory
    ? 'Todos os 7 cadernos foram resolvidos e você chegou à saída a salvo.'
    : isDefeat
      ? `O professor te alcançou no ${floor}º andar. Lembre-se: os banheiros são Zona Segura!`
      : 'Recupere o fôlego antes de voltar aos corredores.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b1310]/85 p-3 sm:p-4"
    >
      <div
        className={`w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-md border-4 p-5 sm:p-8 shadow-2xl ${
          isDefeat
            ? 'border-[#b91c1c] bg-[#1c0c0c] text-[#fef2f2]'
            : isVictory
              ? 'border-[#fde047] bg-[#132d21] text-[#fefce8]'
              : 'border-[#c7ba97] bg-[#162b22] text-[#f5f1e6]'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              className={`font-chalk text-3xl font-bold tracking-wide ${
                isVictory
                  ? 'text-[#fde047]'
                  : isDefeat
                    ? 'text-[#fca5a5]'
                    : 'text-[#fefce8]'
              }`}
            >
              {title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#d9d2bf]">
              {subtitle}
            </p>
          </div>

          {isDefeat && (
            <img
              src={TEACHER_IMAGE_URL}
              alt="Professor segurando coelho azul"
              className="h-24 w-auto shrink-0 object-contain"
            />
          )}
        </div>

        {/* 3 Tabular-Nums Stat Tiles */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded border-2 border-[#395748] bg-[#0e1d17] p-3 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#9db0a4]">
              Cadernos
            </div>
            <div className="mt-1 font-mono-num text-2xl font-extrabold text-[#fef08a]">
              {notebooksCollected}/7
            </div>
          </div>

          <div className="rounded border-2 border-[#395748] bg-[#0e1d17] p-3 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#9db0a4]">
              Acertos
            </div>
            <div className="mt-1 font-mono-num text-2xl font-extrabold text-[#86efac]">
              {totalCorrect}/{totalAnswered}
            </div>
          </div>

          <div className="rounded border-2 border-[#395748] bg-[#0e1d17] p-3 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#9db0a4]">
              Tempo
            </div>
            <div className="mt-1 font-mono-num text-2xl font-extrabold text-[#f5f1e6]">
              {formatTime(elapsedSeconds)}
            </div>
          </div>
        </div>

        {/* Action CTAs */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {mode === 'paused' && onResume && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onResume();
              }}
              className="flex-1 rounded border-2 border-[#fef08a] bg-[#166534] px-5 py-3 text-base font-bold text-[#fefce8] hover:bg-[#15803d] cursor-pointer"
            >
              Continuar
            </button>
          )}

          <button
            type="button"
            data-start={mode !== 'paused' ? 'true' : undefined}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className={`flex-1 rounded border-2 px-5 py-3 text-base font-bold cursor-pointer ${
              mode === 'paused'
                ? 'border-[#c7ba97] bg-[#243d32] text-[#f5f1e6] hover:bg-[#2d4c3e]'
                : 'border-[#fef08a] bg-[#166534] text-[#fefce8] hover:bg-[#15803d]'
            }`}
          >
            {mode === 'paused' ? 'Reiniciar' : 'Jogar Novamente'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnTitle();
            }}
            className="rounded border-2 border-[#6e7d74] bg-[#131e19] px-4 py-3 text-sm font-bold text-[#d9d2bf] hover:bg-[#1d2e26] cursor-pointer"
          >
            Menu Inicial
          </button>
        </div>
      </div>
    </div>
  );
}
