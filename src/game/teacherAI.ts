import {
  computeGroundY,
  findNavPath,
  findNearestNavNode,
  isInSafeZone,
  NAV_GRAPH,
  TEACHER_SPAWN,
  type NavNode,
} from './schoolMap';

export type TeacherMode =
  | 'CALM'
  | 'PATROL'
  | 'CHASE'
  | 'TELEGRAPH'
  | 'WAIT_OUTSIDE_SAFEZONE';

export interface TeacherState {
  x: number;
  y: number;
  z: number;
  floor: 1 | 2;
  mode: TeacherMode;
  angerLevel: number; // starts at 0; increases on wrong / corrupted answers
  stepTimer: number;
  lungeTimer: number;
  telegraphTimer: number;
  safeZonePatience: number;
  path: NavNode[];
  pathRefreshTimer: number;
  patrolTargetId: string;
  justStepped: boolean;
  justTelegraphed: boolean;
  bouncePhase: number;
}

const PATROL_NODES = [
  'f1-m2',
  'f1-m4',
  'f1-l2',
  'f1-c2',
  'f1-r6w',
  'f2-m2',
  'f2-m4',
  'f2-l2',
  'f2-c2',
];

export function createInitialTeacherState(): TeacherState {
  return {
    x: TEACHER_SPAWN.x,
    y: TEACHER_SPAWN.y,
    z: TEACHER_SPAWN.z,
    floor: TEACHER_SPAWN.floor,
    mode: 'CALM',
    angerLevel: 0,
    stepTimer: 1.4,
    lungeTimer: 0,
    telegraphTimer: 0,
    safeZonePatience: 0,
    path: [],
    pathRefreshTimer: 0,
    patrolTargetId: 'f1-m2',
    justStepped: false,
    justTelegraphed: false,
    bouncePhase: 0,
  };
}

/**
 * Computes Baldi-inspired rhythmic step interval and burst speed from anger level.
 * Accessible at low anger so players can explore and manage stamina; tense at high anger!
 */
export function getTeacherPace(angerLevel: number): {
  stepInterval: number;
  lungeDuration: number;
  lungeSpeed: number;
} {
  const clamped = Math.max(0, Math.min(10, angerLevel));
  const stepInterval = Math.max(0.46, 1.42 - clamped * 0.092);
  const lungeDuration = Math.min(0.46, 0.30 + clamped * 0.015);
  const lungeSpeed = 7.4 + clamped * 1.15;
  return { stepInterval, lungeDuration, lungeSpeed };
}

/**
 * Pure simulation update for the teacher AI across both floors.
 * Respects Safe Zone bathrooms strictly: never enters a bathroom and waits outside before patrolling away.
 */
export function stepTeacherAI(
  state: TeacherState,
  dt: number,
  player: { x: number; y: number; z: number; floor: 1 | 2 },
  quizOpen: boolean,
  notebooksCollected: number,
): void {
  state.justStepped = false;
  state.justTelegraphed = false;

  // Pause teacher pursuit while the player is answering a notebook (or before NB1 is finished & anger is 0)
  if (quizOpen) return;
  if (state.mode === 'CALM' && notebooksCollected === 0 && state.angerLevel === 0) {
    return;
  }

  // Wake up teacher once Notebook 1 is completed or player has any mistake
  if (state.mode === 'CALM' && (notebooksCollected >= 1 || state.angerLevel > 0)) {
    state.mode = 'CHASE';
    state.stepTimer = 0.6;
  }

  const playerSafe = isInSafeZone(player.x, player.z);
  const distToPlayer = Math.hypot(
    player.x - state.x,
    player.z - state.z,
    (player.y - state.y) * 1.5,
  );

  // Mode transitions based on Safe Zone & proximity
  if (playerSafe) {
    if (state.mode === 'CHASE' || state.mode === 'TELEGRAPH') {
      state.mode = 'WAIT_OUTSIDE_SAFEZONE';
      state.safeZonePatience = 3.2;
      state.path = [];
    } else if (state.mode === 'WAIT_OUTSIDE_SAFEZONE') {
      state.safeZonePatience -= dt;
      if (state.safeZonePatience <= 0) {
        state.mode = 'PATROL';
        state.patrolTargetId =
          PATROL_NODES[Math.floor((state.x + state.z + state.angerLevel) % PATROL_NODES.length)] ??
          'f1-m2';
        state.pathRefreshTimer = 0;
      }
    }
  } else {
    // Player left Safe Zone -> resume hunting
    if (state.mode === 'WAIT_OUTSIDE_SAFEZONE' || state.mode === 'PATROL') {
      state.mode = 'CHASE';
      state.pathRefreshTimer = 0;
    }

    // Close-range visible/audible lunge telegraph
    if (
      state.mode === 'CHASE' &&
      distToPlayer < 8.5 &&
      state.floor === player.floor &&
      state.telegraphTimer <= 0 &&
      state.lungeTimer <= 0 &&
      state.stepTimer <= 0.08
    ) {
      state.mode = 'TELEGRAPH';
      state.telegraphTimer = 0.34;
      state.justTelegraphed = true;
    }
  }

  if (state.mode === 'TELEGRAPH') {
    state.telegraphTimer -= dt;
    if (state.telegraphTimer <= 0) {
      state.mode = 'CHASE';
      const pace = getTeacherPace(state.angerLevel);
      state.lungeTimer = pace.lungeDuration * 1.25;
      state.stepTimer = pace.stepInterval;
      state.justStepped = true;
    }
    return;
  }

  // Refresh 2-floor BFS navigation path periodically
  state.pathRefreshTimer -= dt;
  if (state.pathRefreshTimer <= 0) {
    state.pathRefreshTimer = 0.45;
    const startNode = findNearestNavNode(state.x, state.y, state.z);
    let goalId: string;

    if (state.mode === 'PATROL') {
      if (startNode.id === state.patrolTargetId) {
        const idx = (PATROL_NODES.indexOf(state.patrolTargetId) + 1) % PATROL_NODES.length;
        state.patrolTargetId = PATROL_NODES[idx];
      }
      goalId = state.patrolTargetId;
    } else {
      // Even if player is in a Safe Zone, NAV_GRAPH has NO nodes inside bathrooms,
      // so the teacher naturally stops at the hallway node outside the bathroom door!
      const goalNode = findNearestNavNode(player.x, player.y, player.z);
      goalId = goalNode.id;
    }

    const found = findNavPath(startNode.id, goalId);
    state.path = found.length > 1 ? found.slice(1) : found;
  }

  // Rhythmic stride timing
  const pace = getTeacherPace(state.angerLevel);
  if (state.lungeTimer > 0) {
    state.lungeTimer -= dt;
    state.bouncePhase += dt * 16;

    // Choose target point: next nav waypoint, or direct player if same floor & close & NOT safe
    let targetX = state.x;
    let targetZ = state.z;
    let hasTarget = false;

    const directChase =
      state.mode === 'CHASE' &&
      !playerSafe &&
      state.floor === player.floor &&
      distToPlayer < 7.0 &&
      state.path.length <= 1;

    if (directChase) {
      targetX = player.x;
      targetZ = player.z;
      hasTarget = true;
    } else if (state.path.length > 0) {
      const wp = state.path[0];
      targetX = wp.x;
      targetZ = wp.z;
      hasTarget = true;
      if (Math.hypot(wp.x - state.x, wp.z - state.z) < 0.75) {
        state.path.shift();
      }
    } else if (state.mode === 'PATROL') {
      const targetNode = NAV_GRAPH.get(state.patrolTargetId);
      if (targetNode) {
        targetX = targetNode.x;
        targetZ = targetNode.z;
        hasTarget = true;
      }
    }

    if (hasTarget) {
      const dx = targetX - state.x;
      const dz = targetZ - state.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05) {
        const moveDist = Math.min(dist, pace.lungeSpeed * dt);
        const nextX = state.x + (dx / dist) * moveDist;
        const nextZ = state.z + (dz / dist) * moveDist;

        // Hard Safe Zone guard: teacher can NEVER cross into a bathroom!
        if (!isInSafeZone(nextX, nextZ)) {
          state.x = nextX;
          state.z = nextZ;
          const elev = computeGroundY(state.x, state.z, state.y);
          state.y = elev.y;
          state.floor = elev.floor;
        }
      }
    }
  } else {
    state.bouncePhase = 0;
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) {
      state.stepTimer = pace.stepInterval;
      state.lungeTimer = pace.lungeDuration;
      // Don't step in place noisily if patiently glaring outside bathroom
      if (state.mode !== 'WAIT_OUTSIDE_SAFEZONE') {
        state.justStepped = true;
      }
    }
  }
}

/**
 * Checks whether the teacher caught the player.
 * Never triggers if the player is inside a Safe Zone bathroom!
 */
export function hasTeacherCaughtPlayer(
  teacher: TeacherState,
  player: { x: number; y: number; z: number },
  notebooksCollected: number,
): boolean {
  if (teacher.mode === 'CALM' && notebooksCollected === 0 && teacher.angerLevel === 0) {
    return false;
  }
  if (isInSafeZone(player.x, player.z)) return false;
  const dx = teacher.x - player.x;
  const dz = teacher.z - player.z;
  const dy = Math.abs(teacher.y - player.y);
  return dy < 1.35 && dx * dx + dz * dz < 1.45 * 1.45;
}
