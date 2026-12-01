import { useEffect, useRef } from 'react';
import type { HudSnapshot } from '../game/SchoolSceneEngine';
import { SchoolMinimap } from './SchoolMinimap';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  mapExpanded: boolean;
  showMobileControls: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onToggleMap: () => void;
  onToggleMobileControls: () => void;
  onInteractClick: () => void;
}

const TEACHER_IMAGE_URL =
  '/assets/aistudio/Personagem_assustador_abra_ando_coelho_azul_e7c84c79.png';

export function GameHud({
  hud,
  muted,
  mapExpanded,
  showMobileControls,
  onToggleMute,
  onTogglePause,
  onToggleMap,
  onToggleMobileControls,
  onInteractClick,
}: GameHudProps) {
  // Trailing stamina drain ghost bar
  const ghostStaminaRef = useRef(100);
  const ghostBarElRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (hud.stamina < ghostStaminaRef.current) {
      const id = window.setTimeout(() => {
        ghostStaminaRef.current = hud.stamina;
        if (ghostBarElRef.current) {
          ghostBarElRef.current.style.width = `${hud.stamina}%`;
        }
      }, 280);
      return () => window.clearTimeout(id);
    } else {
      ghostStaminaRef.current = hud.stamina;
      if (ghostBarElRef.current) {
        ghostBarElRef.current.style.width = `${hud.stamina}%`;
      }
    }
  }, [hud.stamina]);

  const staminaLow = hud.stamina < 25;
  const isVaultPrompt = hud.interactKind === 'vault';

  const staminaBarBlock = (
    <div
      data-testid="hud-stamina"
      className={
        showMobileControls
          ? 'w-44 sm:w-52 rounded border-2 border-[#c7ba97] bg-[#162b22]/92 px-2.5 py-1.5 shadow-md'
          : 'w-56 rounded border-2 border-[#c7ba97] bg-[#162b22]/92 px-3 py-2 shadow-md'
      }
    >
      <div className="mb-1 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#d9d2bf]">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-[#fde047]" aria-hidden="true">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          {showMobileControls ? 'Fôlego' : 'Fôlego [Shift]'}
        </span>
        <span className="font-mono-num text-xs font-bold text-[#f5f1e6]">
          {hud.stamina}%
        </span>
      </div>
      <div className="relative h-2.5 sm:h-3 w-full overflow-hidden rounded-sm bg-[#0c1712] border border-[#324d40]">
        <div
          ref={ghostBarElRef}
          className="absolute inset-y-0 left-0 bg-[#f59e0b]/70 transition-[width] duration-300"
          style={{ width: `${hud.stamina}%` }}
        />
        <div
          className={`absolute inset-y-0 left-0 transition-[width] duration-100 ${
            staminaLow ? 'bg-[#ef4444]' : 'bg-[#22c55e]'
          }`}
          style={{ width: `${hud.stamina}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Peripheral proximity danger vignette (strictly radial edge tint, clear center) */}
      {hud.teacherDanger > 0.05 && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            opacity: hud.teacherDanger * 0.72,
            background:
              'radial-gradient(circle at center, transparent 52%, rgba(153, 27, 27, 0.85) 100%)',
          }}
        />
      )}

      {/* Dramatic Jumpscare overlay during the 0.55s defeat beat */}
      {hud.jumpscareActive && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#180606]/90">
          <img
            src={TEACHER_IMAGE_URL}
            alt="Professor"
            className="h-[88vh] max-w-none object-contain jumpscare-anim drop-shadow-[0_0_40px_rgba(239,68,68,0.85)]"
          />
        </div>
      )}

      {/* TOP-LEFT CLUSTER: Notebooks Progress + Floor/Room + Mobile Stamina + Safe Zone Plaque */}
      <div className="fixed top-3 left-2.5 sm:top-4 sm:left-4 flex flex-col gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1.5 sm:gap-3 rounded border-2 border-[#c7ba97] bg-[#162b22]/92 px-2 py-1.5 sm:px-3.5 sm:py-2 shadow-md max-w-[calc(100vw-11rem)] sm:max-w-none overflow-hidden">
          {/* Code-authored spiral notebook SVG icon matching in-world prop */}
          <svg viewBox="0 0 24 24" className="h-6 w-6 sm:h-8 sm:w-8 shrink-0" aria-hidden="true">
            <rect x="5" y="3" width="15" height="18" rx="2" fill="#1f7a4c" stroke="#0d1d16" strokeWidth="1.8" />
            <rect x="9" y="6.5" width="8" height="4.5" rx="0.8" fill="#fbf7ec" />
            <line x1="3.5" y1="6" x2="6.5" y2="6" stroke="#d9e2e6" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="3.5" y1="10" x2="6.5" y2="10" stroke="#d9e2e6" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="3.5" y1="14" x2="6.5" y2="14" stroke="#d9e2e6" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="3.5" y1="18" x2="6.5" y2="18" stroke="#d9e2e6" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <div className="flex flex-col leading-none shrink-0">
            <span className="text-[8.5px] sm:text-[10px] font-bold uppercase tracking-[0.12em] text-[#b9c7be]">
              Cadernos
            </span>
            <span
              data-testid="hud-notebooks"
              className="font-mono-num text-lg sm:text-2xl font-extrabold text-[#fef08a]"
              style={{ textShadow: '0 2px 0 #0c1712' }}
            >
              {hud.notebooksCollected}/7
            </span>
          </div>

          <div className="mx-0.5 sm:mx-1 h-7 sm:h-8 w-[2px] shrink-0 bg-[#365346]" />

          <div className="flex min-w-0 flex-col leading-tight">
            <span
              data-testid="hud-floor"
              className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#f5f1e6] whitespace-nowrap"
            >
              {hud.floor}º Andar
            </span>
            <span
              data-testid="hud-room"
              className="text-[10px] sm:text-[11px] font-medium text-[#b9c7be] truncate"
            >
              {hud.roomName}
            </span>
          </div>
        </div>

        {/* Relocate Stamina Bar below Top-Left badge when Touch Controls are active so joystick stays unobstructed */}
        {showMobileControls && staminaBarBlock}

        {/* Safe Zone indicator when inside any Bathroom */}
        {hud.inSafeZone && (
          <div
            data-testid="hud-safezone"
            className="inline-flex items-center gap-1.5 self-start rounded border-2 border-[#86efac] bg-[#14532d]/95 px-2.5 py-1 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#dcfce7] shadow-md"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-none stroke-current" strokeWidth="2.4">
              <path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
            Zona Segura · Banheiro
          </div>
        )}

        {/* Exits Unlocked Banner when 7/7 collected */}
        {hud.exitsUnlocked && (
          <div className="inline-flex items-center gap-2 self-start rounded border-2 border-[#fde047] bg-[#15803d]/95 px-2.5 py-1 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#fefce8] shadow-md">
            Saídas Abertas no 1º Andar!
          </div>
        )}
      </div>

      {/* TOP-RIGHT CLUSTER: Compact Square Utility Controls */}
      <div className="fixed top-3 right-2.5 sm:top-4 sm:right-4 flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Alternar controles touch"
          title="Controles Touch (Mobile)"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMobileControls();
          }}
          className={`hidden sm:flex h-10 w-10 items-center justify-center rounded border-2 shadow cursor-pointer ${
            showMobileControls
              ? 'border-[#fde047] bg-[#166534] text-[#fef08a]'
              : 'border-[#c7ba97] bg-[#162b22]/92 text-[#f5f1e6] hover:bg-[#1f3d30]'
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="6" y="2" width="12" height="20" rx="2" />
            <line x1="11" y1="18" x2="13" y2="18" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Alternar mapa"
          title="Mapa [Tab]"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMap();
          }}
          className={`flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded border-2 shadow cursor-pointer ${
            showMobileControls && mapExpanded
              ? 'border-[#fde047] bg-[#166534] text-[#fef08a]'
              : 'border-[#c7ba97] bg-[#162b22]/92 text-[#f5f1e6] hover:bg-[#1f3d30]'
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6" />
            <line x1="9" y1="3" x2="9" y2="18" />
            <line x1="15" y1="6" x2="15" y2="21" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
          title="Áudio [M]"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded border-2 border-[#c7ba97] bg-[#162b22]/92 text-[#f5f1e6] shadow hover:bg-[#1f3d30] cursor-pointer"
        >
          {muted ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Pausar jogo"
          title="Pausar [P / Esc]"
          onClick={(e) => {
            e.currentTarget.blur();
            onTogglePause();
          }}
          className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded border-2 border-[#c7ba97] bg-[#162b22]/92 text-[#f5f1e6] shadow hover:bg-[#1f3d30] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        </button>
      </div>

      {/* EXACT CENTER CROSSHAIR + CONTEXTUAL INTERACTION PROMPT (WITH HAND ICON FOR RAILING VAULT) */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
        <svg viewBox="0 0 20 20" className="h-5 w-5 opacity-80" aria-hidden="true">
          <circle cx="10" cy="10" r="2.2" fill="#fefce8" stroke="#111a15" strokeWidth="1.4" />
        </svg>

        {hud.interactPrompt && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="interact-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteractClick();
            }}
            className={`pointer-events-auto mt-5 flex items-center gap-2.5 rounded border-2 px-4 py-2 text-sm sm:text-base font-bold text-[#fefce8] shadow-lg transition-transform active:scale-95 cursor-pointer ${
              isVaultPrompt
                ? 'border-[#fde047] bg-[#92400e]/95'
                : 'border-[#fde047] bg-[#162b22]/95'
            }`}
          >
            {isVaultPrompt && (
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6 shrink-0 text-[#fef08a]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 11V6a2 2 0 0 0-4 0v4" />
                <path d="M14 10V4a2 2 0 0 0-4 0v6" />
                <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
                <path d="M6 14v-1a2 2 0 0 0-4 0v3a7 7 0 0 0 7 7h3a7 7 0 0 0 7-7v-5a2 2 0 0 0-4 0" />
              </svg>
            )}
            <span>{hud.interactPrompt}</span>
          </button>
        )}
      </div>

      {/* DESKTOP BOTTOM-LEFT CLUSTER: Stamina Meter */}
      {!showMobileControls && (
        <div className="fixed bottom-4 left-4">
          {staminaBarBlock}
        </div>
      )}

      {/* MINIMAP: Persistent bottom-right on Desktop; Toggleable top-right overlay on Mobile */}
      {(!showMobileControls || mapExpanded) && (
        <div
          className={
            showMobileControls
              ? 'fixed top-16 right-3 pointer-events-none'
              : 'fixed bottom-4 right-4 pointer-events-none'
          }
        >
          <SchoolMinimap
            floor={hud.floor}
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            playerYaw={hud.playerYaw}
            teacherX={hud.teacherX}
            teacherZ={hud.teacherZ}
            teacherFloor={hud.teacherFloor}
            teacherAnger={hud.teacherAnger}
            collectedNumbers={hud.collectedNumbers}
            exitsUnlocked={hud.exitsUnlocked}
            expanded={!showMobileControls && mapExpanded}
          />
        </div>
      )}
    </div>
  );
}
