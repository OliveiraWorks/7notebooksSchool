/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { MobileControls } from './components/MobileControls';
import { NotebookQuizModal } from './components/NotebookQuizModal';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { schoolAudio } from './game/audio';
import {
  SchoolSceneEngine,
  type GamePhase,
  type HudSnapshot,
} from './game/SchoolSceneEngine';
import { PLAYER_SPAWN, TEACHER_SPAWN } from './game/schoolMap';

const INITIAL_HUD: HudSnapshot = {
  floor: 1,
  roomName: 'Corredor Principal',
  inSafeZone: false,
  stamina: 100,
  notebooksCollected: 0,
  collectedNumbers: [],
  exitsUnlocked: false,
  teacherDanger: 0,
  teacherAnger: 0,
  teacherFloor: 1,
  teacherMode: 'CALM',
  interactPrompt: null,
  interactKind: null,
  playerX: PLAYER_SPAWN.x,
  playerZ: PLAYER_SPAWN.z,
  playerYaw: PLAYER_SPAWN.yaw,
  teacherX: TEACHER_SPAWN.x,
  teacherZ: TEACHER_SPAWN.z,
  elapsedSeconds: 0,
  jumpscareActive: false,
};

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 900 ||
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window
  );
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SchoolSceneEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [activeNotebook, setActiveNotebook] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(detectMobileViewport);
  const [touchControlsOverride, setTouchControlsOverride] = useState<boolean | null>(null);
  const [runOutcome, setRunOutcome] = useState<'victory' | 'defeat'>('defeat');
  const [runStats, setRunStats] = useState({
    notebooks: 0,
    correct: 0,
    answered: 0,
    elapsed: 0,
    floor: 1 as 1 | 2,
  });

  const showMobileControls = touchControlsOverride ?? isMobileViewport;

  // Refs so callbacks stored in Three.js engine stay fresh without ever remounting the canvas
  const correctRef = useRef(0);
  const answeredRef = useRef(0);
  const phaseRef = useRef<GamePhase>('title');
  const activeNotebookRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => {
      setIsMobileViewport(detectMobileViewport());
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase;
    if (phase !== 'playing') {
      engineRef.current?.setTouchMove(0, 0);
      engineRef.current?.setTouchSprint(false);
    }
  }, [phase]);

  useEffect(() => {
    activeNotebookRef.current = activeNotebook;
    if (activeNotebook !== null) {
      engineRef.current?.setTouchMove(0, 0);
      engineRef.current?.setTouchSprint(false);
    }
  }, [activeNotebook]);

  const startGame = useCallback(() => {
    correctRef.current = 0;
    answeredRef.current = 0;
    setActiveNotebook(null);
    setMapExpanded(false);
    document.body.dataset.state = 'playing';
    setPhase('playing');
    engineRef.current?.startNewGame();
  }, []);

  const resumeGame = useCallback(() => {
    document.body.dataset.state = 'playing';
    setPhase('playing');
    engineRef.current?.setPhase('playing');
  }, []);

  const pauseGame = useCallback(() => {
    if (phaseRef.current !== 'playing' || activeNotebookRef.current !== null) return;
    document.body.dataset.state = 'paused';
    setPhase('paused');
    engineRef.current?.setPhase('paused');
  }, []);

  const returnToTitle = useCallback(() => {
    setActiveNotebook(null);
    document.body.dataset.state = 'title';
    setPhase('title');
    engineRef.current?.setPhase('title');
  }, []);

  const toggleMute = useCallback(() => {
    const nextMuted = schoolAudio.toggleMute();
    setMuted(nextMuted);
  }, []);

  const toggleMobileControls = useCallback(() => {
    setTouchControlsOverride((prev) => !(prev ?? isMobileViewport));
  }, [isMobileViewport]);

  const handleFinishNotebook = useCallback(
    (res: { notebookNumber: number; correctCount: number; wrongCount: number }) => {
      correctRef.current += res.correctCount;
      answeredRef.current += res.correctCount + res.wrongCount;
      setActiveNotebook(null);
      engineRef.current?.completeNotebook(res.notebookNumber, res.wrongCount);
    },
    [],
  );

  // Mount Three.js WebGLRenderer strictly once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new SchoolSceneEngine(mountEl, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onOpenNotebook: (nbNum) => {
        setActiveNotebook(nbNum);
      },
      onGameOver: (victory, stats) => {
        setRunOutcome(victory ? 'victory' : 'defeat');
        setRunStats({
          notebooks: stats.notebooks,
          correct: correctRef.current,
          answered: answeredRef.current,
          elapsed: stats.elapsed,
          floor: stats.floor,
        });
        document.body.dataset.state = 'gameover';
        setPhase('gameover');
      },
      onPointerLockChange: () => {},
    });

    engineRef.current = engine;

    // Support ?autostart=1 and optional ?floor=2 for direct automated verification
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      document.body.dataset.state = 'playing';
      setPhase('playing');
      engine.startNewGame(false);
      if (params.get('floor') === '2') {
        engine.teleportToFloor2Balcony();
      }
    } else {
      document.body.dataset.state = 'title';
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global Game Shell keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Never intercept typing inside the math notebook input
      if (activeNotebookRef.current !== null) return;

      if (phaseRef.current === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startGame();
        } else if (e.code === 'KeyM') {
          toggleMute();
        }
        return;
      }

      if (phaseRef.current === 'playing') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          pauseGame();
        } else if (e.code === 'KeyM') {
          toggleMute();
        } else if (e.code === 'Tab') {
          e.preventDefault();
          setMapExpanded((v) => !v);
        }
        return;
      }

      if (phaseRef.current === 'paused') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          resumeGame();
        } else if (e.code === 'KeyM') {
          toggleMute();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pauseGame, resumeGame, startGame, toggleMute]);

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#121614]">
      {/* Isolated sibling WebGL mount container so HUD updates never remount the 3D scene */}
      <div
        ref={canvasMountRef}
        data-testid="school-canvas-mount"
        className="fixed inset-0 h-full w-full"
      />

      {phase === 'title' && (
        <TitleScreen
          onStart={startGame}
          muted={muted}
          isMobile={showMobileControls}
          onToggleMute={toggleMute}
        />
      )}

      {phase === 'playing' && showMobileControls && activeNotebook === null && (
        <MobileControls
          interactKind={hud.interactKind}
          stamina={hud.stamina}
          onMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onLookDelta={(dx, dy) => engineRef.current?.addTouchLook(dx, dy)}
          onSprintChange={(active) => engineRef.current?.setTouchSprint(active)}
          onInteract={() => engineRef.current?.tryInteract()}
        />
      )}

      {phase === 'playing' && (
        <GameHud
          hud={hud}
          muted={muted}
          mapExpanded={mapExpanded}
          showMobileControls={showMobileControls}
          onToggleMute={toggleMute}
          onTogglePause={pauseGame}
          onToggleMap={() => setMapExpanded((v) => !v)}
          onToggleMobileControls={toggleMobileControls}
          onInteractClick={() => engineRef.current?.tryInteract()}
        />
      )}

      {phase === 'playing' && activeNotebook !== null && (
        <NotebookQuizModal
          notebookNumber={activeNotebook}
          onFinishNotebook={handleFinishNotebook}
        />
      )}

      {phase === 'paused' && (
        <StatusModal
          mode="paused"
          notebooksCollected={hud.notebooksCollected}
          totalCorrect={correctRef.current}
          totalAnswered={answeredRef.current}
          elapsedSeconds={hud.elapsedSeconds}
          floor={hud.floor}
          onResume={resumeGame}
          onRestart={startGame}
          onReturnTitle={returnToTitle}
        />
      )}

      {phase === 'gameover' && (
        <StatusModal
          mode={runOutcome}
          notebooksCollected={runStats.notebooks}
          totalCorrect={runStats.correct}
          totalAnswered={runStats.answered}
          elapsedSeconds={runStats.elapsed}
          floor={runStats.floor}
          onRestart={startGame}
          onReturnTitle={returnToTitle}
        />
      )}
    </main>
  );
}
