import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSchoolWalls,
  CELL_SIZE,
  computeGroundY,
  EXIT_DOORS,
  findNearbyBalconyRailing,
  findNavPath,
  findNearestNavNode,
  FLOOR_HEIGHT,
  FLOOR_ROOMS,
  isInSafeZone,
  NAV_GRAPH,
  NOTEBOOK_LOCATIONS,
  PLAYER_SPAWN,
} from './schoolMap';
import {
  createInitialTeacherState,
  getTeacherPace,
  hasTeacherCaughtPlayer,
  stepTeacherAI,
} from './teacherAI';

test('floor plan matches reference: rooms 1-6, corridors, and 2 Safe Zone bathrooms', () => {
  const roomIds = new Set(FLOOR_ROOMS.map((r) => r.id));
  for (const id of ['room-1', 'room-2', 'room-3', 'room-4', 'room-5', 'room-6']) {
    assert.ok(roomIds.has(id), `Missing ${id}`);
  }
  const safeZones = FLOOR_ROOMS.filter((r) => r.isSafeZone);
  assert.equal(safeZones.length, 2, 'Expected 2 Safe Zone bathrooms per floor');

  // Bathroom center is Safe Zone; Main corridor spawn is NOT Safe Zone
  assert.equal(isInSafeZone(10 * CELL_SIZE, 5.5 * CELL_SIZE), true);
  assert.equal(isInSafeZone(10 * CELL_SIZE, 8.5 * CELL_SIZE), true);
  assert.equal(isInSafeZone(PLAYER_SPAWN.x, PLAYER_SPAWN.z), false);
});

test('staircase smoothly connects Floor 1 (y=0) to Floor 2 (y=FLOOR_HEIGHT)', () => {
  const startLower = computeGroundY(11.0 * CELL_SIZE, 2.5 * CELL_SIZE, 0);
  assert.equal(startLower.y, 0);
  assert.equal(startLower.onStairs, true);

  const midLanding = computeGroundY(13.5 * CELL_SIZE, 3.0 * CELL_SIZE, FLOOR_HEIGHT * 0.5);
  assert.equal(midLanding.y, FLOOR_HEIGHT * 0.5);
  assert.equal(midLanding.onStairs, true);

  const topUpper = computeGroundY(11.0 * CELL_SIZE, 3.5 * CELL_SIZE, FLOOR_HEIGHT);
  assert.equal(topUpper.y, FLOOR_HEIGHT);
  assert.equal(topUpper.floor, 2);
});

test('2-floor navigation graph connects spawn to all 7 notebooks and both exits while excluding Safe Zones', () => {
  const spawnNode = findNearestNavNode(PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.z);

  // Verify every single notebook on Floor 1 AND Floor 2 is reachable from spawn
  assert.equal(NOTEBOOK_LOCATIONS.length, 7);
  for (const nb of NOTEBOOK_LOCATIONS) {
    const nbNode = findNearestNavNode(nb.x, nb.y, nb.z);
    const path = findNavPath(spawnNode.id, nbNode.id);
    assert.ok(path.length > 0, `Notebook ${nb.notebookNumber} (${nb.roomLabel}) must be reachable`);
  }

  // Verify both Floor 1 exits are reachable
  for (const exit of EXIT_DOORS) {
    const exitNode = findNearestNavNode(exit.x, exit.y, exit.z);
    const path = findNavPath(spawnNode.id, exitNode.id);
    assert.ok(path.length > 0, `Exit ${exit.id} must be reachable`);
  }

  // Verify NO nav node lies inside any Safe Zone bathroom
  for (const node of NAV_GRAPH.values()) {
    assert.equal(
      isInSafeZone(node.x, node.z),
      false,
      `Nav node ${node.id} must never be inside a Safe Zone bathroom`,
    );
  }
});

test('teacher AI escalates pace with anger and strictly respects Safe Zone bathrooms', () => {
  const calmPace = getTeacherPace(0);
  const angryPace = getTeacherPace(6);
  assert.ok(angryPace.lungeSpeed > calmPace.lungeSpeed);
  assert.ok(angryPace.stepInterval < calmPace.stepInterval);

  const teacher = createInitialTeacherState();
  // Initially calm and does not catch player on spawn
  assert.equal(hasTeacherCaughtPlayer(teacher, PLAYER_SPAWN, 0), false);

  // Move teacher right next to player inside a Safe Zone bathroom -> must NOT catch player
  teacher.mode = 'CHASE';
  teacher.angerLevel = 3;
  const bathPlayer = { x: 10 * CELL_SIZE, y: 0, z: 5.5 * CELL_SIZE, floor: 1 as const };
  teacher.x = 9.1 * CELL_SIZE;
  teacher.z = 5.5 * CELL_SIZE;
  assert.equal(hasTeacherCaughtPlayer(teacher, bathPlayer, 2), false);

  // Stepping teacher while player is in Safe Zone transitions to WAIT_OUTSIDE_SAFEZONE
  stepTeacherAI(teacher, 0.1, bathPlayer, false, 2);
  assert.equal(teacher.mode, 'WAIT_OUTSIDE_SAFEZONE');
});

test('school wall builder creates Floor 1 Pátio openings and exactly 3 Floor 2 open balcony railings', () => {
  const walls = buildSchoolWalls();
  const f1 = walls.filter((w) => w.floor === 1);
  const f2 = walls.filter((w) => w.floor === 2);
  const f2Railings = f2.filter((w) => w.isRailing);
  const f1Railings = f1.filter((w) => w.isRailing);
  const st = walls.filter((w) => w.floor === 'stairs');

  assert.equal(f1Railings.length, 0, 'Floor 1 Pátio has open archways, not balcony railings');
  assert.equal(f2Railings.length, 3, 'Floor 2 must have 3 open railings overlooking the Pátio');
  assert.ok(st.length >= 4, 'Stairwell must be enclosed');
});

test('only Floor 2 balcony edges trigger vault target landing inside Floor 1 Pátio', () => {
  // Floor 1 near Pátio edge -> cannot vault
  assert.equal(findNearbyBalconyRailing(5.5 * CELL_SIZE, 3.85 * CELL_SIZE, 1), null);

  // Floor 2 north edge (Corredor Principal overlooking Pátio) -> vaults south into Floor 1 Pátio
  const northVault = findNearbyBalconyRailing(5.5 * CELL_SIZE, 3.85 * CELL_SIZE, 2);
  assert.ok(northVault, 'Expected north balcony railing vault prompt');
  assert.equal(northVault.edge, 'north');
  assert.equal(northVault.landY, 0);
  assert.ok(northVault.landZ > 4.0 * CELL_SIZE);

  // Floor 2 west edge -> vaults east into Pátio
  const westVault = findNearbyBalconyRailing(3.85 * CELL_SIZE, 6.5 * CELL_SIZE, 2);
  assert.ok(westVault && westVault.edge === 'west' && westVault.landY === 0);

  // Floor 2 east edge -> vaults west into Pátio
  const eastVault = findNearbyBalconyRailing(7.15 * CELL_SIZE, 6.5 * CELL_SIZE, 2);
  assert.ok(eastVault && eastVault.edge === 'east' && eastVault.landY === 0);

  // Verify Teacher NAV_GRAPH has Floor 1 Pátio nodes but NO Floor 2 Pátio nodes (teacher cannot jump railing!)
  assert.ok(NAV_GRAPH.has('f1-p-north'));
  for (const node of NAV_GRAPH.values()) {
    if (node.floor === 2) {
      const gx = node.x / CELL_SIZE;
      const gz = node.z / CELL_SIZE;
      const inPatio = gx > 4.01 && gx < 6.99 && gz > 4.01 && gz < 9.99;
      assert.equal(inPatio, false, `Floor 2 nav node ${node.id} must never be over the Pátio`);
    }
  }
});
