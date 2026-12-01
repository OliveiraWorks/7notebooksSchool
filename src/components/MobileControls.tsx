import { useRef, useState } from 'react';

interface MobileControlsProps {
  interactKind: 'notebook' | 'vault' | null;
  stamina: number;
  onMove: (x: number, y: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onSprintChange: (active: boolean) => void;
  onInteract: () => void;
}

/**
 * Multi-touch mobile FPS controls:
 * - Left thumb: floating analog virtual joystick (WASD equivalent)
 * - Right side of screen: smooth swipe-to-look camera pad (independent touch ID)
 * - Bottom-right ergonomic buttons: Correr (Sprint toggle/hold) & Ação (Pegar Caderno / Pular Grade)
 */
export function MobileControls({
  interactKind,
  stamina,
  onMove,
  onLookDelta,
  onSprintChange,
  onInteract,
}: MobileControlsProps) {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [joystickActive, setJoystickActive] = useState(false);
  const [sprinting, setSprinting] = useState(false);

  const joyTouchIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef({ x: 0, y: 0 });
  const lookTouchIdRef = useRef<number | null>(null);
  const lookLastRef = useRef({ x: 0, y: 0 });

  const maxRadius = 42;

  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    joyTouchIdRef.current = touch.identifier;
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    setJoystickActive(true);
    updateJoyFromPoint(touch.clientX, touch.clientY);
  };

  const updateJoyFromPoint = (clientX: number, clientY: number) => {
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const ox = Math.cos(angle) * clampedDist;
    const oy = Math.sin(angle) * clampedDist;
    setKnobOffset({ x: ox, y: oy });

    // Normalize to [-1..1]; screen Y down is backward (-moveY), up is forward (+moveY)
    onMove(ox / maxRadius, -oy / maxRadius);
  };

  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchIdRef.current) {
        e.stopPropagation();
        updateJoyFromPoint(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (joyTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchIdRef.current) {
        joyTouchIdRef.current = null;
        setJoystickActive(false);
        setKnobOffset({ x: 0, y: 0 });
        onMove(0, 0);
        break;
      }
    }
  };

  // Right-half invisible swipe-to-look touch surface
  const handleLookStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    lookTouchIdRef.current = touch.identifier;
    lookLastRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleLookMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchIdRef.current) {
        const dx = t.clientX - lookLastRef.current.x;
        const dy = t.clientY - lookLastRef.current.y;
        lookLastRef.current = { x: t.clientX, y: t.clientY };
        onLookDelta(dx, dy);
        break;
      }
    }
  };

  const handleLookEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchIdRef.current) {
        lookTouchIdRef.current = null;
        break;
      }
    }
  };

  const toggleSprint = () => {
    const next = !sprinting;
    setSprinting(next);
    onSprintChange(next);
  };

  const hasAction = interactKind !== null;

  return (
    <div
      data-testid="mobile-controls"
      className="fixed inset-0 z-10 pointer-events-none select-none"
      style={{ touchAction: 'none' }}
    >
      {/* Right-half camera look touch pad (leaves top HUD buttons unobstructed) */}
      <div
        aria-label="Área de toque para girar a câmera"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        onTouchCancel={handleLookEnd}
        className="pointer-events-auto fixed top-16 right-0 bottom-0 left-[44%]"
        style={{ touchAction: 'none' }}
      />

      {/* Bottom-Left Virtual Analog Joystick */}
      <div
        role="group"
        aria-label="Joystick de movimento"
        onTouchStart={handleJoyStart}
        onTouchMove={handleJoyMove}
        onTouchEnd={handleJoyEnd}
        onTouchCancel={handleJoyEnd}
        className="pointer-events-auto fixed bottom-6 left-5 flex h-32 w-32 items-center justify-center rounded-full border-2 border-[#c7ba97]/80 bg-[#14231d]/75 shadow-lg"
        style={{ touchAction: 'none' }}
      >
        {/* Crosshair guide ticks inside joystick ring */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full opacity-35" aria-hidden="true">
          <polygon points="50,10 56,20 44,20" fill="#fefce8" />
          <polygon points="50,90 56,80 44,80" fill="#fefce8" />
          <polygon points="10,50 20,44 20,56" fill="#fefce8" />
          <polygon points="90,50 80,44 80,56" fill="#fefce8" />
        </svg>

        {/* Analog thumb knob */}
        <div
          className={`h-12 w-12 rounded-full border-2 shadow-md transition-colors ${
            joystickActive
              ? 'border-[#fde047] bg-[#1f6f43]'
              : 'border-[#e6dfd0] bg-[#244135]'
          }`}
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Bottom-Right Ergonomic Mobile Action Cluster */}
      <div className="pointer-events-auto fixed bottom-6 right-5 flex flex-col items-end gap-3">
        {/* Contextual Action Button: Hand Icon ("Pular") or Notebook Icon ("Caderno") */}
        <button
          type="button"
          tabIndex={-1}
          aria-label={
            interactKind === 'vault'
              ? 'Pular grade'
              : interactKind === 'notebook'
                ? 'Pegar caderno'
                : 'Interagir'
          }
          onClick={(e) => {
            e.currentTarget.blur();
            onInteract();
          }}
          className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 shadow-lg transition-transform active:scale-90 cursor-pointer ${
            interactKind === 'vault'
              ? 'border-[#fde047] bg-[#b45309] text-[#fefce8]'
              : interactKind === 'notebook'
                ? 'border-[#fde047] bg-[#15803d] text-[#fefce8]'
                : 'border-[#c7ba97]/75 bg-[#162b22]/85 text-[#c7ba97]'
          }`}
          style={{ touchAction: 'manipulation' }}
        >
          {interactKind === 'vault' ? (
            <>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 11V6a2 2 0 0 0-4 0v4" />
                <path d="M14 10V4a2 2 0 0 0-4 0v6" />
                <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
                <path d="M6 14v-1a2 2 0 0 0-4 0v3a7 7 0 0 0 7 7h3a7 7 0 0 0 7-7v-5a2 2 0 0 0-4 0" />
              </svg>
              <span className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                Pular
              </span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 11V6a2 2 0 0 0-4 0v4" />
                <path d="M14 10V4a2 2 0 0 0-4 0v6" />
                <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
                <path d="M6 14v-1a2 2 0 0 0-4 0v3a7 7 0 0 0 7 7h3a7 7 0 0 0 7-7v-5a2 2 0 0 0-4 0" />
              </svg>
              <span className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                {hasAction ? 'Pegar' : 'Ação'}
              </span>
            </>
          )}
        </button>

        {/* Sprint Toggle Button */}
        <button
          type="button"
          tabIndex={-1}
          aria-pressed={sprinting}
          aria-label={sprinting ? 'Desativar corrida' : 'Correr'}
          onClick={(e) => {
            e.currentTarget.blur();
            toggleSprint();
          }}
          className={`flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 shadow-lg transition-transform active:scale-90 cursor-pointer ${
            sprinting && stamina > 5
              ? 'border-[#fde047] bg-[#166534] text-[#fef08a]'
              : 'border-[#c7ba97]/80 bg-[#162b22]/85 text-[#e6dfd0]'
          }`}
          style={{ touchAction: 'manipulation' }}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          <span className="text-[9px] font-bold uppercase tracking-wider">
            {sprinting ? 'ON' : 'Correr'}
          </span>
        </button>
      </div>
    </div>
  );
}
