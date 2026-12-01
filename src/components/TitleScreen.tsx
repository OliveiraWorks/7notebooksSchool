interface TitleScreenProps {
  onStart: () => void;
  muted: boolean;
  isMobile?: boolean;
  onToggleMute: () => void;
}

export function TitleScreen({ onStart, muted, isMobile = false, onToggleMute }: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-10 pointer-events-none overflow-y-auto"
      style={{
        background:
          'linear-gradient(105deg, rgba(12,22,18,0.92) 0%, rgba(12,22,18,0.68) 52%, rgba(12,22,18,0.18) 100%)',
      }}
    >
      {/* Top-right compact audio toggle */}
      <div className="flex justify-end shrink-0">
        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded border-2 border-[#d4c8a8] bg-[#173026] text-[#f5f1e6] shadow-md transition-transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          {muted ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>
      </div>

      {/* Left-third negative-space title lockup & Start CTA */}
      <div className="w-full max-w-lg my-auto py-3 pointer-events-auto">
        {/* Bespoke inline SVG chalkboard & spiral notebook title emblem */}
        <svg
          viewBox="0 0 520 225"
          className="w-full max-w-[490px] h-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label="A Escola dos 7 Cadernos"
        >
          {/* Wooden chalkboard frame */}
          <rect
            x="6"
            y="8"
            width="508"
            height="196"
            rx="10"
            fill="#5c3d24"
            stroke="#2a190d"
            strokeWidth="4"
          />
          {/* Deep green chalkboard surface */}
          <rect
            x="18"
            y="20"
            width="484"
            height="172"
            rx="4"
            fill="#173b2c"
            stroke="#0e261c"
            strokeWidth="3"
          />
          {/* Subtle chalk geometry doodles in background */}
          <g opacity="0.22" stroke="#eef5ee" strokeWidth="2" fill="none">
            <rect x="415" y="38" width="44" height="44" />
            <rect x="431" y="26" width="44" height="44" />
            <line x1="415" y1="38" x2="431" y2="26" />
            <line x1="459" y1="38" x2="475" y2="26" />
            <line x1="459" y1="82" x2="475" y2="70" />
            <line x1="415" y1="82" x2="431" y2="70" />
            <path d="M 412 162 L 480 162 M 422 162 L 422 142 M 442 162 L 442 126 M 462 162 L 462 136" strokeWidth="6" />
          </g>
          {/* Chalk tray */}
          <rect x="145" y="192" width="230" height="12" rx="3" fill="#472d18" stroke="#24150a" strokeWidth="2" />
          <rect x="172" y="187" width="38" height="7" rx="2" fill="#f3f1e6" />
          <rect x="220" y="187" width="26" height="7" rx="2" fill="#f59e0b" />

          {/* Main chalk lettering */}
          <text
            x="38"
            y="78"
            fill="#f7f4e9"
            fontSize="36"
            fontWeight="700"
            fontFamily="'Architects Daughter', cursive"
            letterSpacing="1.2"
          >
            A ESCOLA DOS
          </text>
          <text
            x="36"
            y="148"
            fill="#fde047"
            fontSize="66"
            fontWeight="800"
            fontFamily="'Architects Daughter', cursive"
            stroke="#10221a"
            strokeWidth="4"
            paintOrder="stroke fill"
          >
            7 CADERNOS
          </text>
          <text
            x="40"
            y="176"
            fill="#bbf7d0"
            fontSize="15"
            fontWeight="600"
            fontFamily="'Space Grotesk', sans-serif"
            letterSpacing="2.4"
          >
            GEOMETRIA · PROBABILIDADE · ESTATÍSTICA
          </text>
        </svg>

        <p className="mt-3 sm:mt-4 max-w-md text-sm sm:text-[15px] leading-relaxed text-[#e6dfd0]">
          Explore os dois andares e o pátio central, resolva os 7 cadernos e fuja pelas saídas do 1º andar. Pule a <strong className="text-[#fde047]">grade do 2º andar</strong> para despistar o professor ou use os <strong className="text-[#86efac]">Banheiros</strong> como Zona Segura.
        </p>

        <div className="mt-5 sm:mt-6 flex items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="flex w-full sm:w-auto items-center justify-center gap-3 rounded border-2 border-[#fef08a] bg-[#166534] px-7 py-3.5 text-base sm:text-lg font-bold tracking-wide text-[#fefce8] shadow-[0_5px_0_#0b351b] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
              <polygon points="6,4 20,12 6,20" />
            </svg>
            Entrar na Escola
          </button>
        </div>
      </div>

      {/* Single flat borderless control-hint line */}
      <div className="shrink-0 text-center text-[11px] sm:text-sm font-medium tracking-wide text-[#d9d2bf]/90 pb-1">
        {isMobile
          ? 'Joystick Mover · Arraste à Direita Olhar · Botão Mão Pular Grade / Caderno · Raio Correr'
          : 'WASD Mover · Mouse ou Q/Setas Olhar · Shift Correr · E Pular Grade / Pegar Caderno · Esc/P Pausar · M Áudio'}
      </div>
    </div>
  );
}
