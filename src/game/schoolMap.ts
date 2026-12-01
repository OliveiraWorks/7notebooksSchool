/**
 * Two-floor Brazilian school architectural layout matching the user's floor plan reference
 * identically on both Floor 1 (1º Andar) and Floor 2 (2º Andar):
 *
 *   [ 3 ][ 2 ][ 1 ]   [      6      ]
 *   [       Corredor principal       ][ subida ao 2º andar (top) / retorno (bottom) ]
 *   [ 4 ][ Corredor ]     [ Corredor ][ Banheiro N (Safe Zone) ]
 *   [ 5 ][  Oeste   ]     [  Leste   ][ Banheiro S (Safe Zone) ]
 */

export const CELL_SIZE = 4.0; // meters per tile
export const FLOOR_HEIGHT = 4.8; // vertical distance between Floor 1 and Floor 2
export const WALL_HEIGHT = 3.8;

export type ZoneKind =
  | 'corridor'
  | 'classroom'
  | 'bathroom'
  | 'patio'
  | 'stairs_up_lane'
  | 'stairs_down_lane'
  | 'stairs_landing';

export interface RectBounds {
  x0: number; // grid col inclusive
  z0: number; // grid row inclusive
  x1: number; // grid col exclusive
  z1: number; // grid row exclusive
}

export interface RoomDef {
  id: string; // e.g. 'room-1'
  label: string; // e.g. 'Sala 1'
  shortLabel: string; // e.g. '1'
  kind: ZoneKind;
  bounds: RectBounds;
  isSafeZone: boolean;
  /** Door opening on a wall edge: orientation + center grid coordinate */
  doors: Array<{
    axis: 'x' | 'z'; // 'x' = wall running along X (north/south wall), 'z' = wall running along Z (east/west wall)
    wallPos: number; // grid line coordinate of the wall
    center: number; // grid coordinate along the wall
    width: number; // width in grid units (e.g. 0.55 = 2.2m wide door)
  }>;
}

/**
 * Exact floor plan rooms shared identically by Floor 1 and Floor 2!
 * Grid dimensions: X in [0..14], Z in [0..10]
 */
export const FLOOR_ROOMS: RoomDef[] = [
  // North wing classrooms above Corredor principal: 3 | 2 | 1 ... 6
  {
    id: 'room-3',
    label: 'Sala 3',
    shortLabel: '3',
    kind: 'classroom',
    bounds: { x0: 0, z0: 0, x1: 2, z1: 2 },
    isSafeZone: false,
    doors: [{ axis: 'x', wallPos: 2, center: 1.0, width: 0.78 }],
  },
  {
    id: 'room-2',
    label: 'Sala 2',
    shortLabel: '2',
    kind: 'classroom',
    bounds: { x0: 2, z0: 0, x1: 4, z1: 2 },
    isSafeZone: false,
    doors: [{ axis: 'x', wallPos: 2, center: 3.0, width: 0.78 }],
  },
  {
    id: 'room-1',
    label: 'Sala 1',
    shortLabel: '1',
    kind: 'classroom',
    bounds: { x0: 4, z0: 0, x1: 6, z1: 2 },
    isSafeZone: false,
    doors: [{ axis: 'x', wallPos: 2, center: 5.0, width: 0.78 }],
  },
  {
    id: 'room-6',
    label: 'Sala 6',
    shortLabel: '6',
    kind: 'classroom',
    bounds: { x0: 7, z0: 0, x1: 11, z1: 2 },
    isSafeZone: false,
    doors: [
      { axis: 'x', wallPos: 2, center: 8.2, width: 0.78 },
      { axis: 'x', wallPos: 2, center: 9.8, width: 0.78 },
    ],
  },

  // Main horizontal corridor ("Corredor principal")
  {
    id: 'corridor-main',
    label: 'Corredor Principal',
    shortLabel: 'Corredor principal',
    kind: 'corridor',
    bounds: { x0: 0, z0: 2, x1: 11, z1: 4 },
    isSafeZone: false,
    doors: [],
  },

  // South-west wing: Rooms 4 & 5 + Left Vertical Corridor
  {
    id: 'room-4',
    label: 'Sala 4',
    shortLabel: '4',
    kind: 'classroom',
    bounds: { x0: 0, z0: 4, x1: 2, z1: 7 },
    isSafeZone: false,
    doors: [{ axis: 'z', wallPos: 2, center: 5.5, width: 0.78 }],
  },
  {
    id: 'room-5',
    label: 'Sala 5',
    shortLabel: '5',
    kind: 'classroom',
    bounds: { x0: 0, z0: 7, x1: 2, z1: 10 },
    isSafeZone: false,
    doors: [{ axis: 'z', wallPos: 2, center: 8.5, width: 0.78 }],
  },
  {
    id: 'corridor-left',
    label: 'Corredor Oeste',
    shortLabel: 'Corredor',
    kind: 'corridor',
    bounds: { x0: 2, z0: 4, x1: 4, z1: 10 },
    isSafeZone: false,
    doors: [],
  },

  // South-east wing: Right Vertical Corridor + 2 Bathrooms (Safe Zones!)
  {
    id: 'corridor-right',
    label: 'Corredor Leste',
    shortLabel: 'Corredor',
    kind: 'corridor',
    bounds: { x0: 7, z0: 4, x1: 9, z1: 10 },
    isSafeZone: false,
    doors: [],
  },
  {
    id: 'bath-north',
    label: 'Banheiro Norte (Zona Segura)',
    shortLabel: 'Banheiro',
    kind: 'bathroom',
    bounds: { x0: 9, z0: 4, x1: 11, z1: 7 },
    isSafeZone: true,
    doors: [{ axis: 'z', wallPos: 9, center: 5.5, width: 0.78 }],
  },
  {
    id: 'bath-south',
    label: 'Banheiro Sul (Zona Segura)',
    shortLabel: 'Banheiro',
    kind: 'bathroom',
    bounds: { x0: 9, z0: 7, x1: 11, z1: 10 },
    isSafeZone: true,
    doors: [{ axis: 'z', wallPos: 9, center: 8.5, width: 0.78 }],
  },

  // Central Courtyard ("Pátio") — Walkable on Floor 1, open double-height atrium on Floor 2!
  {
    id: 'patio',
    label: 'Pátio',
    shortLabel: 'Pátio',
    kind: 'patio',
    bounds: { x0: 4, z0: 4, x1: 7, z1: 10 },
    isSafeZone: false,
    doors: [],
  },
];

export interface WallSegment {
  floor: 1 | 2 | 'stairs';
  x1: number; // world meters
  z1: number;
  x2: number;
  z2: number;
  yBase: number;
  height: number;
  isWindow?: boolean;
  isBathroomWall?: boolean;
  isRailing?: boolean; // Floor 2 balcony guardrail overlooking Floor 1 Pátio (player can vault with E)
  thickness?: number;
}

export interface NotebookLocation {
  notebookNumber: number;
  floor: 1 | 2;
  roomId: string; // e.g. 'room-1'
  roomLabel: string;
  x: number; // world meters
  z: number;
  y: number;
}

export interface StaminaPickupLocation {
  id: string;
  floor: 1 | 2;
  x: number;
  z: number;
  y: number;
}

export interface ExitDoorLocation {
  id: string;
  label: string;
  floor: 1;
  x: number;
  z: number;
  y: number;
}

/** Convert grid coordinates (gx, gz) to world meters */
export function gridToWorld(gx: number, gz: number): { x: number; z: number } {
  return { x: gx * CELL_SIZE, z: gz * CELL_SIZE };
}

/** Convert world meters to grid coordinates */
export function worldToGrid(x: number, z: number): { gx: number; gz: number } {
  return { gx: x / CELL_SIZE, gz: z / CELL_SIZE };
}

/**
 * Stairwell bounds in grid coordinates (east of Corredor principal, matching "subida ao 2° andar"):
 * - Top lane (lower flight): gx in [11..13], gz in [2..3] -> rises from y=0 (at gx=11) to y=FLOOR_HEIGHT/2 (at gx=13)
 * - Landing: gx in [13..14], gz in [2..4] -> flat at y=FLOOR_HEIGHT/2
 * - Bottom lane (upper flight): gx in [11..13], gz in [3..4] -> rises from y=FLOOR_HEIGHT/2 (at gx=13) to y=FLOOR_HEIGHT (at gx=11)
 */
export const STAIR_BOUNDS = {
  xStart: 11,
  xMid: 13,
  xEnd: 14,
  zTop0: 2,
  zMid: 3,
  zBot1: 4,
} as const;

export function isInsideStairwell(x: number, z: number): boolean {
  const { gx, gz } = worldToGrid(x, z);
  return (
    gx >= STAIR_BOUNDS.xStart - 0.02 &&
    gx <= STAIR_BOUNDS.xEnd + 0.02 &&
    gz >= STAIR_BOUNDS.zTop0 - 0.02 &&
    gz <= STAIR_BOUNDS.zBot1 + 0.02
  );
}

/**
 * Computes ground elevation (Y in meters) for a point (x, z) given current floor/vertical state.
 * Smoothly handles the U-shaped staircase connecting Floor 1 (y = 0) and Floor 2 (y = FLOOR_HEIGHT).
 */
export function computeGroundY(
  x: number,
  z: number,
  currentY: number,
): { y: number; floor: 1 | 2; onStairs: boolean } {
  const { gx, gz } = worldToGrid(x, z);

  // Inside the eastern stairwell wing
  if (gx >= STAIR_BOUNDS.xStart && gx <= STAIR_BOUNDS.xEnd && gz >= 2 && gz <= 4) {
    if (gx >= STAIR_BOUNDS.xMid) {
      // Mid-landing connects top and bottom flights at half height
      const midY = FLOOR_HEIGHT * 0.5;
      return { y: midY, floor: midY >= FLOOR_HEIGHT * 0.5 ? 2 : 1, onStairs: true };
    }
    const t = Math.max(0, Math.min(1, (gx - STAIR_BOUNDS.xStart) / (STAIR_BOUNDS.xMid - STAIR_BOUNDS.xStart)));
    if (gz < STAIR_BOUNDS.zMid) {
      // Lower flight (top lane: subida ao 2º andar): rises East from 0 -> FLOOR_HEIGHT/2
      const y = t * (FLOOR_HEIGHT * 0.5);
      return { y, floor: 1, onStairs: true };
    } else {
      // Upper flight (bottom lane): rises West from FLOOR_HEIGHT/2 -> FLOOR_HEIGHT
      const y = FLOOR_HEIGHT - t * (FLOOR_HEIGHT * 0.5);
      return { y, floor: 2, onStairs: true };
    }
  }

  // Outside stairwell: snap to whichever floor the entity is vertically closer to
  const floor: 1 | 2 = currentY >= FLOOR_HEIGHT * 0.5 ? 2 : 1;
  return { y: floor === 2 ? FLOOR_HEIGHT : 0, floor, onStairs: false };
}

/**
 * Returns the room definition containing (x, z), or null if outside rooms (e.g. stairwell / courtyard).
 */
export function getRoomAtWorldPos(x: number, z: number): RoomDef | null {
  const { gx, gz } = worldToGrid(x, z);
  for (const room of FLOOR_ROOMS) {
    if (
      gx >= room.bounds.x0 &&
      gx <= room.bounds.x1 &&
      gz >= room.bounds.z0 &&
      gz <= room.bounds.z1
    ) {
      return room;
    }
  }
  return null;
}

/**
 * True if (x, z) is inside one of the two Safe Zone bathrooms (on either Floor 1 or Floor 2).
 */
export function isInSafeZone(x: number, z: number): boolean {
  const room = getRoomAtWorldPos(x, z);
  return room !== null && room.isSafeZone;
}

/**
 * Helper to split a wall segment along one axis by doorway openings.
 */
function addSegmentedWall(
  walls: WallSegment[],
  floor: 1 | 2 | 'stairs',
  axis: 'x' | 'z',
  wallPosGrid: number,
  startGrid: number,
  endGrid: number,
  doors: Array<{ center: number; width: number }>,
  yBase: number,
  height: number,
  opts?: { isWindow?: boolean; isBathroomWall?: boolean; isRailing?: boolean },
) {
  const sorted = [...doors]
    .filter((d) => d.center > startGrid && d.center < endGrid)
    .sort((a, b) => a.center - b.center);

  let cursor = startGrid;
  for (const d of sorted) {
    const gapStart = Math.max(startGrid, d.center - d.width / 2);
    const gapEnd = Math.min(endGrid, d.center + d.width / 2);
    if (gapStart - cursor > 0.02) {
      walls.push(makeWall(floor, axis, wallPosGrid, cursor, gapStart, yBase, height, opts));
    }
    cursor = Math.max(cursor, gapEnd);
  }
  if (endGrid - cursor > 0.02) {
    walls.push(makeWall(floor, axis, wallPosGrid, cursor, endGrid, yBase, height, opts));
  }
}

function makeWall(
  floor: 1 | 2 | 'stairs',
  axis: 'x' | 'z',
  wallPosGrid: number,
  aGrid: number,
  bGrid: number,
  yBase: number,
  height: number,
  opts?: { isWindow?: boolean; isBathroomWall?: boolean; isRailing?: boolean },
): WallSegment {
  if (axis === 'x') {
    return {
      floor,
      x1: aGrid * CELL_SIZE,
      z1: wallPosGrid * CELL_SIZE,
      x2: bGrid * CELL_SIZE,
      z2: wallPosGrid * CELL_SIZE,
      yBase,
      height,
      isWindow: opts?.isWindow,
      isBathroomWall: opts?.isBathroomWall,
      isRailing: opts?.isRailing,
    };
  }
  return {
    floor,
    x1: wallPosGrid * CELL_SIZE,
    z1: aGrid * CELL_SIZE,
    x2: wallPosGrid * CELL_SIZE,
    z2: bGrid * CELL_SIZE,
    yBase,
    height,
    isWindow: opts?.isWindow,
    isBathroomWall: opts?.isBathroomWall,
    isRailing: opts?.isRailing,
  };
}

/**
 * Generates all architectural wall segments for Floor 1, Floor 2, and the connecting U-shaped staircase.
 */
export function buildSchoolWalls(): WallSegment[] {
  const walls: WallSegment[] = [];

  const floors: Array<1 | 2> = [1, 2];
  for (const floor of floors) {
    const yBase = floor === 1 ? 0 : FLOOR_HEIGHT;

    // --- North perimeter of classrooms 3, 2, 1 (z = 0, x = 0..6) and room 6 (z = 0, x = 7..11)
    walls.push(makeWall(floor, 'x', 0, 0, 6, yBase, WALL_HEIGHT));
    walls.push(makeWall(floor, 'x', 0, 7, 11, yBase, WALL_HEIGHT));

    // Gap between Room 1 (x=6) and Room 6 (x=7) -> sealed north wall of Main Corridor at z=2
    walls.push(makeWall(floor, 'x', 2, 6, 7, yBase, WALL_HEIGHT));

    // Classroom dividers in north wing
    walls.push(makeWall(floor, 'z', 0, 0, 4, yBase, WALL_HEIGHT)); // West exterior wall (rooms 3 + corridor)
    walls.push(makeWall(floor, 'z', 2, 0, 2, yBase, WALL_HEIGHT)); // Between room 3 & 2
    walls.push(makeWall(floor, 'z', 4, 0, 2, yBase, WALL_HEIGHT)); // Between room 2 & 1
    walls.push(makeWall(floor, 'z', 6, 0, 2, yBase, WALL_HEIGHT)); // East wall of room 1
    walls.push(makeWall(floor, 'z', 7, 0, 2, yBase, WALL_HEIGHT)); // West wall of room 6
    walls.push(makeWall(floor, 'z', 11, 0, 2, yBase, WALL_HEIGHT)); // East wall of room 6

    // North wall of Main Corridor (z = 2) with doorways to rooms 3, 2, 1, 6
    addSegmentedWall(
      walls,
      floor,
      'x',
      2,
      0,
      6,
      [
        { center: 1.0, width: 0.78 }, // Room 3 door
        { center: 3.0, width: 0.78 }, // Room 2 door
        { center: 5.0, width: 0.78 }, // Room 1 door
      ],
      yBase,
      WALL_HEIGHT,
    );
    addSegmentedWall(
      walls,
      floor,
      'x',
      2,
      7,
      11,
      [
        { center: 8.2, width: 0.78 }, // Room 6 west door
        { center: 9.8, width: 0.78 }, // Room 6 east door
      ],
      yBase,
      WALL_HEIGHT,
    );

    // South wall of Main Corridor (z = 4):
    // - x = 0..2 separates corridor from Room 4
    // - x = 2..4 OPEN into Left Corridor
    // - x = 4..7 Pátio border:
    //     * Floor 1: wide open archway entrance into the walkable Pátio!
    //     * Floor 2: open balcony overlook with ONLY a jumpable railing ("grade")!
    // - x = 7..9 OPEN into Right Corridor
    // - x = 9..11 separates corridor from North Bathroom
    walls.push(makeWall(floor, 'x', 4, 0, 2, yBase, WALL_HEIGHT));
    if (floor === 1) {
      // Wide open entry from Corredor Principal into Pátio (x=4.5..6.5 open)
      addSegmentedWall(
        walls,
        floor,
        'x',
        4,
        4,
        7,
        [{ center: 5.5, width: 1.8 }],
        yBase,
        WALL_HEIGHT,
      );
      // South exterior wall closing the Pátio perimeter (z = 10, x = 4..7)
      walls.push(makeWall(floor, 'x', 10, 4, 7, yBase, WALL_HEIGHT));
    } else {
      // Floor 2: NO solid wall — open balcony overlooking Floor 1 Pátio with jumpable metal guardrail!
      walls.push(makeWall(floor, 'x', 4, 4, 7, yBase, 1.35, { isRailing: true }));
    }
    walls.push(makeWall(floor, 'x', 4, 9, 11, yBase, WALL_HEIGHT, { isBathroomWall: true }));

    // East boundary of Main Corridor (x = 11, z = 2..4):
    // On Floor 1: z = 2..3 is OPEN to stairs UP; z = 3..4 is CLOSED (under-stair wall)
    // On Floor 2: z = 2..3 is CLOSED (stairwell safety balustrade); z = 3..4 is OPEN to stairs DOWN
    if (floor === 1) {
      walls.push(makeWall(floor, 'z', 11, 3, 4, yBase, WALL_HEIGHT));
    } else {
      walls.push(makeWall(floor, 'z', 11, 2, 3, yBase, WALL_HEIGHT));
    }

    // --- South-West Wing (Rooms 4, 5 + Left Corridor) ---
    walls.push(makeWall(floor, 'z', 0, 4, 10, yBase, WALL_HEIGHT)); // Outer west wall
    walls.push(makeWall(floor, 'x', 7, 0, 2, yBase, WALL_HEIGHT)); // Divider between Room 4 & 5
    walls.push(makeWall(floor, 'x', 10, 0, 4, yBase, WALL_HEIGHT)); // South end of Room 5 & Left Corridor (Exit on F1!)
    // Inner border between Left Corridor and Pátio (x = 4, z = 4..10):
    // * Floor 1: open archway connecting Left Corridor <-> Pátio
    // * Floor 2: open balcony with ONLY jumpable metal guardrail!
    if (floor === 1) {
      addSegmentedWall(
        walls,
        floor,
        'z',
        4,
        4,
        10,
        [{ center: 7.0, width: 2.2 }],
        yBase,
        WALL_HEIGHT,
      );
    } else {
      walls.push(makeWall(floor, 'z', 4, 4, 10, yBase, 1.35, { isRailing: true }));
    }
    // Wall between Rooms 4/5 and Left Corridor (x = 2, z = 4..10) with doors
    addSegmentedWall(
      walls,
      floor,
      'z',
      2,
      4,
      10,
      [
        { center: 5.5, width: 0.78 }, // Room 4 door
        { center: 8.5, width: 0.78 }, // Room 5 door
      ],
      yBase,
      WALL_HEIGHT,
    );

    // --- South-East Wing (Right Corridor + 2 Safe Zone Bathrooms) ---
    // Inner border between Right Corridor and Pátio (x = 7, z = 4..10):
    // * Floor 1: open archway connecting Right Corridor <-> Pátio
    // * Floor 2: open balcony with ONLY jumpable metal guardrail!
    if (floor === 1) {
      addSegmentedWall(
        walls,
        floor,
        'z',
        7,
        4,
        10,
        [{ center: 7.0, width: 2.2 }],
        yBase,
        WALL_HEIGHT,
      );
    } else {
      walls.push(makeWall(floor, 'z', 7, 4, 10, yBase, 1.35, { isRailing: true }));
    }
    walls.push(makeWall(floor, 'z', 11, 4, 10, yBase, WALL_HEIGHT, { isBathroomWall: true })); // Outer east wall
    walls.push(makeWall(floor, 'x', 7, 9, 11, yBase, WALL_HEIGHT, { isBathroomWall: true })); // Divider between North & South Bathrooms
    walls.push(makeWall(floor, 'x', 10, 7, 11, yBase, WALL_HEIGHT)); // South end of Right Corridor & South Bathroom (Exit on F1!)
    // Wall between Right Corridor and Bathrooms (x = 9, z = 4..10) with doors
    addSegmentedWall(
      walls,
      floor,
      'z',
      9,
      4,
      10,
      [
        { center: 5.5, width: 0.78 }, // North Bathroom door
        { center: 8.5, width: 0.78 }, // South Bathroom door
      ],
      yBase,
      WALL_HEIGHT,
      { isBathroomWall: true },
    );
  }

  // --- East Stairwell Exterior Enclosure (spans from Floor 1 to Floor 2 ceiling!) ---
  const stairTotalH = FLOOR_HEIGHT + WALL_HEIGHT;
  walls.push(makeWall('stairs', 'x', 2, 11, 14, 0, stairTotalH)); // North stairwell wall
  walls.push(makeWall('stairs', 'x', 4, 11, 14, 0, stairTotalH)); // South stairwell wall
  walls.push(makeWall('stairs', 'z', 14, 2, 4, 0, stairTotalH)); // East stairwell end wall
  // Center divider between lower flight (z=2..3) and upper flight (z=3..4), leaving landing open at x=13..14!
  walls.push(makeWall('stairs', 'x', 3, 11, 13, 0, stairTotalH));

  return walls;
}

/**
 * Resolves 2D circle-vs-wall-segment collisions for an entity on a given floor/vertical elevation.
 */
export function resolveCircleWallCollisions(
  x: number,
  z: number,
  y: number,
  radius: number,
  walls: WallSegment[],
): { x: number; z: number } {
  let px = x;
  let pz = z;

  const entityBottom = y;
  const entityTop = y + 1.8;

  for (let pass = 0; pass < 3; pass++) {
    for (const w of walls) {
      // Vertical overlap check: ignore walls strictly on the other floor
      if (w.yBase + w.height <= entityBottom + 0.15 || w.yBase >= entityTop - 0.15) {
        continue;
      }

      const halfThick = (w.thickness ?? 0.28) * 0.5;
      const effR = radius + halfThick;

      // Closest point on segment (x1,z1)-(x2,z2) to (px,pz)
      const dx = w.x2 - w.x1;
      const dz = w.z2 - w.z1;
      const lenSq = dx * dx + dz * dz;
      let t = 0;
      if (lenSq > 0.00001) {
        t = ((px - w.x1) * dx + (pz - w.z1) * dz) / lenSq;
        t = Math.max(0, Math.min(1, t));
      }
      const cx = w.x1 + t * dx;
      const cz = w.z1 + t * dz;
      const offX = px - cx;
      const offZ = pz - cz;
      const distSq = offX * offX + offZ * offZ;

      if (distSq < effR * effR) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = effR - dist;
          px += (offX / dist) * push;
          pz += (offZ / dist) * push;
        } else {
          // Fallback push perpendicular to wall
          if (Math.abs(dx) > Math.abs(dz)) {
            pz += effR;
          } else {
            px += effR;
          }
        }
      }
    }
  }

  return { x: px, z: pz };
}

/**
 * Exact spawn position for the player: center of Floor 1 Corredor principal,
 * facing West/North-West along the open corridor toward Salas 1, 2, 3 (never facing a wall).
 */
export const PLAYER_SPAWN = {
  x: 5.0 * CELL_SIZE,
  z: 3.15 * CELL_SIZE,
  y: 0,
  yaw: 0.04, // dead-ahead view into Sala 1 doorway + glowing Caderno 1
};

/**
 * Exact spawn position for the teacher: further east-north in Floor 1 Corredor principal,
 * visible in the Title Screen flyover and calmly waiting until Notebook 1 triggers pursuit.
 */
export const TEACHER_SPAWN = {
  x: 9.2 * CELL_SIZE,
  z: 2.8 * CELL_SIZE,
  y: 0,
  floor: 1 as 1 | 2,
};

/**
 * Seven Notebooks distributed cleanly across both floors (4 on 1st floor, 3 on 2nd floor).
 */
export const NOTEBOOK_LOCATIONS: NotebookLocation[] = [
  { notebookNumber: 1, floor: 1, roomId: 'room-1', roomLabel: 'Sala 1 (1º Andar)', x: 5.0 * CELL_SIZE, z: 0.9 * CELL_SIZE, y: 0 },
  { notebookNumber: 2, floor: 1, roomId: 'room-3', roomLabel: 'Sala 3 (1º Andar)', x: 1.0 * CELL_SIZE, z: 0.9 * CELL_SIZE, y: 0 },
  { notebookNumber: 3, floor: 1, roomId: 'room-5', roomLabel: 'Sala 5 (1º Andar)', x: 0.9 * CELL_SIZE, z: 8.5 * CELL_SIZE, y: 0 },
  { notebookNumber: 4, floor: 1, roomId: 'room-6', roomLabel: 'Sala 6 (1º Andar)', x: 9.0 * CELL_SIZE, z: 0.9 * CELL_SIZE, y: 0 },
  { notebookNumber: 5, floor: 2, roomId: 'room-2', roomLabel: 'Sala 2 (2º Andar)', x: 3.0 * CELL_SIZE, z: 0.9 * CELL_SIZE, y: FLOOR_HEIGHT },
  { notebookNumber: 6, floor: 2, roomId: 'room-4', roomLabel: 'Sala 4 (2º Andar)', x: 0.9 * CELL_SIZE, z: 5.5 * CELL_SIZE, y: FLOOR_HEIGHT },
  { notebookNumber: 7, floor: 2, roomId: 'room-6', roomLabel: 'Sala 6 (2º Andar)', x: 9.0 * CELL_SIZE, z: 0.9 * CELL_SIZE, y: FLOOR_HEIGHT },
];

/**
 * Stamina drink pickups ("Água Gelada") placed in corridors on both floors for survival strategy.
 */
export const STAMINA_PICKUPS: StaminaPickupLocation[] = [
  { id: 'water-f1-left', floor: 1, x: 3.0 * CELL_SIZE, z: 6.8 * CELL_SIZE, y: 0 },
  { id: 'water-f1-right', floor: 1, x: 8.0 * CELL_SIZE, z: 6.8 * CELL_SIZE, y: 0 },
  { id: 'water-f2-main', floor: 2, x: 5.5 * CELL_SIZE, z: 3.0 * CELL_SIZE, y: FLOOR_HEIGHT },
  { id: 'water-f2-right', floor: 2, x: 8.0 * CELL_SIZE, z: 8.2 * CELL_SIZE, y: FLOOR_HEIGHT },
];

/**
 * Two Exit Doors at the south ends of Floor 1 Left and Right Corridors (unlocked at 7/7 notebooks!).
 */
export const EXIT_DOORS: ExitDoorLocation[] = [
  { id: 'exit-west', label: 'Saída Oeste (1º Andar)', floor: 1, x: 3.0 * CELL_SIZE, z: 9.6 * CELL_SIZE, y: 0 },
  { id: 'exit-east', label: 'Saída Leste (1º Andar)', floor: 1, x: 8.0 * CELL_SIZE, z: 9.6 * CELL_SIZE, y: 0 },
];

// ============================================================================
// 2-FLOOR WAYPOINT NAVIGATION GRAPH (Teacher AI + Path Verification)
// Deliberately EXCLUDES Safe Zone Bathrooms so the teacher can NEVER path inside!
// ============================================================================

export interface NavNode {
  id: string;
  x: number;
  y: number;
  z: number;
  floor: 1 | 2;
  neighbors: string[];
}

function buildNavGraph(): Map<string, NavNode> {
  const nodes = new Map<string, NavNode>();

  const addNode = (id: string, gx: number, gz: number, y: number, floor: 1 | 2) => {
    nodes.set(id, { id, x: gx * CELL_SIZE, y, z: gz * CELL_SIZE, floor, neighbors: [] });
  };

  const link = (a: string, b: string) => {
    const na = nodes.get(a);
    const nb = nodes.get(b);
    if (!na || !nb) return;
    if (!na.neighbors.includes(b)) na.neighbors.push(b);
    if (!nb.neighbors.includes(a)) nb.neighbors.push(a);
  };

  for (const floor of [1, 2] as const) {
    const p = `f${floor}`;
    const y = floor === 1 ? 0 : FLOOR_HEIGHT;

    // Main corridor spine nodes
    addNode(`${p}-m1`, 1.0, 3.0, y, floor);
    addNode(`${p}-m2`, 3.0, 3.0, y, floor);
    addNode(`${p}-m3`, 5.0, 3.0, y, floor);
    addNode(`${p}-m4`, 8.0, 3.0, y, floor);
    addNode(`${p}-m5`, 9.8, 3.0, y, floor);
    addNode(`${p}-m6`, 10.6, floor === 1 ? 2.5 : 3.5, y, floor); // stairwell entry

    link(`${p}-m1`, `${p}-m2`);
    link(`${p}-m2`, `${p}-m3`);
    link(`${p}-m3`, `${p}-m4`);
    link(`${p}-m4`, `${p}-m5`);
    link(`${p}-m5`, `${p}-m6`);

    // North classrooms (3, 2, 1, 6)
    addNode(`${p}-r3`, 1.0, 1.0, y, floor);
    addNode(`${p}-r2`, 3.0, 1.0, y, floor);
    addNode(`${p}-r1`, 5.0, 1.0, y, floor);
    addNode(`${p}-r6w`, 8.2, 1.0, y, floor);
    addNode(`${p}-r6e`, 9.8, 1.0, y, floor);

    link(`${p}-m1`, `${p}-r3`);
    link(`${p}-m2`, `${p}-r2`);
    link(`${p}-m3`, `${p}-r1`);
    link(`${p}-m4`, `${p}-r6w`);
    link(`${p}-m5`, `${p}-r6e`);
    link(`${p}-r6w`, `${p}-r6e`);

    // Left vertical corridor + Rooms 4 & 5
    addNode(`${p}-l1`, 3.0, 5.5, y, floor);
    addNode(`${p}-l2`, 3.0, 8.5, y, floor);
    addNode(`${p}-r4`, 1.0, 5.5, y, floor);
    addNode(`${p}-r5`, 1.0, 8.5, y, floor);

    link(`${p}-m2`, `${p}-l1`);
    link(`${p}-l1`, `${p}-l2`);
    link(`${p}-l1`, `${p}-r4`);
    link(`${p}-l2`, `${p}-r5`);

  // Right vertical corridor (passes outside Safe Zone bathrooms, NEVER inside!)
    addNode(`${p}-c1`, 8.0, 5.5, y, floor);
    addNode(`${p}-c2`, 8.0, 8.5, y, floor);

    link(`${p}-m4`, `${p}-c1`);
    link(`${p}-c1`, `${p}-c2`);
  }

  // Floor 1 walkable Pátio waypoints (connects Corredor Principal, Oeste & Leste on Floor 1 ONLY —
  // Floor 2 has NO nodes over the Pátio so the Teacher can NEVER jump the 2nd-floor balcony railing!)
  addNode('f1-p-north', 5.5, 5.2, 0, 1);
  addNode('f1-p-south', 5.5, 7.2, 0, 1);
  link('f1-m3', 'f1-p-north');
  link('f1-p-north', 'f1-p-south');
  link('f1-l2', 'f1-p-south');
  link('f1-c2', 'f1-p-south');

  // Stairwell waypoints connecting Floor 1 to Floor 2 seamlessly!
  addNode('st-low', 12.0, 2.5, FLOOR_HEIGHT * 0.25, 1);
  addNode('st-land-n', 13.5, 2.5, FLOOR_HEIGHT * 0.5, 1);
  addNode('st-land-s', 13.5, 3.5, FLOOR_HEIGHT * 0.5, 2);
  addNode('st-high', 12.0, 3.5, FLOOR_HEIGHT * 0.75, 2);

  link('f1-m6', 'st-low');
  link('st-low', 'st-land-n');
  link('st-land-n', 'st-land-s');
  link('st-land-s', 'st-high');
  link('st-high', 'f2-m6');

  return nodes;
}

export const NAV_GRAPH = buildNavGraph();

/** Finds the closest walkable navigation node to a 3D world point. */
export function findNearestNavNode(x: number, y: number, z: number): NavNode {
  let best: NavNode | null = null;
  let bestDist = Infinity;

  for (const node of NAV_GRAPH.values()) {
    const dx = node.x - x;
    const dz = node.z - z;
    // Penalize vertical floor difference heavily so Floor 1 points never snap to Floor 2
    const dy = (node.y - y) * 3.5;
    const d = dx * dx + dz * dz + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best!;
}

/**
 * Shortest path of NavNodes from startId to goalId using BFS.
 */
export function findNavPath(startId: string, goalId: string): NavNode[] {
  if (startId === goalId) {
    const n = NAV_GRAPH.get(startId);
    return n ? [n] : [];
  }

  const queue: string[] = [startId];
  const prev = new Map<string, string | null>([[startId, null]]);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const node = NAV_GRAPH.get(curr);
    if (!node) continue;

    for (const next of node.neighbors) {
      if (!prev.has(next)) {
        prev.set(next, curr);
        if (next === goalId) {
          const path: NavNode[] = [];
          let step: string | null = goalId;
          while (step) {
            const sn = NAV_GRAPH.get(step);
            if (sn) path.unshift(sn);
            step = prev.get(step) ?? null;
          }
          return path;
        }
        queue.push(next);
      }
    }
  }

  return [];
}

export interface BalconyVaultTarget {
  edge: 'north' | 'west' | 'east';
  landX: number;
  landZ: number;
  landY: number;
}

/**
 * Checks whether the player (fugitivo) is standing on Floor 2 near one of the three
 * open balcony railings ("grades") overlooking the 1st-floor Pátio, and returns the
 * safe landing coordinates inside the 1st-floor Pátio if so.
 */
export function findNearbyBalconyRailing(
  x: number,
  z: number,
  floor: 1 | 2,
  maxDist = 1.65,
): BalconyVaultTarget | null {
  if (floor !== 2) return null;

  const { gx, gz } = worldToGrid(x, z);
  const thresholdGrid = maxDist / CELL_SIZE;

  // 1. North balcony edge (south edge of Corredor Principal: z = 4, x in [4.15..6.85])
  if (
    gx >= 4.12 &&
    gx <= 6.88 &&
    gz <= 4.05 &&
    4.0 - gz <= thresholdGrid
  ) {
    return {
      edge: 'north',
      landX: Math.max(4.45, Math.min(6.55, gx)) * CELL_SIZE,
      landZ: 4.55 * CELL_SIZE,
      landY: 0,
    };
  }

  // 2. West balcony edge (east edge of Corredor Oeste: x = 4, z in [4.15..9.85])
  if (
    gz >= 4.12 &&
    gz <= 9.88 &&
    gx <= 4.05 &&
    4.0 - gx <= thresholdGrid
  ) {
    return {
      edge: 'west',
      landX: 4.55 * CELL_SIZE,
      landZ: Math.max(4.45, Math.min(9.45, gz)) * CELL_SIZE,
      landY: 0,
    };
  }

  // 3. East balcony edge (west edge of Corredor Leste: x = 7, z in [4.15..9.85])
  if (
    gz >= 4.12 &&
    gz <= 9.88 &&
    gx >= 6.95 &&
    gx - 7.0 <= thresholdGrid
  ) {
    return {
      edge: 'east',
      landX: 6.45 * CELL_SIZE,
      landZ: Math.max(4.45, Math.min(9.45, gz)) * CELL_SIZE,
      landY: 0,
    };
  }

  return null;
}

