import * as THREE from 'three';
import { CELL_SIZE, FLOOR_HEIGHT } from './schoolMap';

/**
 * Shared materials for composite 3-12 part school props with deliberate roughness contrast
 * (matte wood 0.72, glossy notebook cover 0.22, metallic steel 0.28, porcelain 0.14).
 */
export interface PropMaterials {
  woodDesk: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  steelFrame: THREE.MeshStandardMaterial;
  lockerBlue: THREE.MeshStandardMaterial;
  porcelain: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  stallGreen: THREE.MeshStandardMaterial;
  paperWhite: THREE.MeshStandardMaterial;
  waterPlastic: THREE.MeshStandardMaterial;
  waterCap: THREE.MeshStandardMaterial;
  stairConcrete: THREE.MeshStandardMaterial;
  stairTread: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createPropMaterials(): PropMaterials {
  const mats: PropMaterials = {
    woodDesk: new THREE.MeshStandardMaterial({ color: 0xc28f52, roughness: 0.72, metalness: 0.04 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.78, metalness: 0.05 }),
    steelFrame: new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.34, metalness: 0.72 }),
    lockerBlue: new THREE.MeshStandardMaterial({ color: 0x385e72, roughness: 0.42, metalness: 0.45 }),
    porcelain: new THREE.MeshStandardMaterial({ color: 0xf4f9f7, roughness: 0.14, metalness: 0.08 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xd9e2e6, roughness: 0.18, metalness: 0.88 }),
    stallGreen: new THREE.MeshStandardMaterial({ color: 0x347c60, roughness: 0.48, metalness: 0.18 }),
    paperWhite: new THREE.MeshStandardMaterial({ color: 0xfaf6e8, roughness: 0.85, metalness: 0.0 }),
    waterPlastic: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.18,
      metalness: 0.1,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
    }),
    waterCap: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.1 }),
    stairConcrete: new THREE.MeshStandardMaterial({ color: 0x9aa29a, roughness: 0.86, metalness: 0.02 }),
    stairTread: new THREE.MeshStandardMaterial({ color: 0x45504a, roughness: 0.65, metalness: 0.08 }),
    dispose: () => {
      Object.values(mats).forEach((v) => {
        if (v && typeof v === 'object' && 'dispose' in v) {
          (v as THREE.Material).dispose();
        }
      });
    },
  };
  return mats;
}

/**
 * Composite 7-part Brazilian student desk & chair pivoted at bottom-center (y = 0).
 */
export function createStudentDeskGroup(mats: PropMaterials): THREE.Group {
  const group = new THREE.Group();

  // Desktop slab
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.56), mats.woodDesk);
  top.position.set(0, 0.74, 0);
  group.add(top);

  // Under-desk book tray
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.03, 0.44), mats.woodDark);
  tray.position.set(0, 0.58, 0);
  group.add(tray);

  // 4 tubular steel legs
  const legGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.74, 8);
  const legOffsets: Array<[number, number]> = [
    [-0.36, -0.22],
    [0.36, -0.22],
    [-0.36, 0.22],
    [0.36, 0.22],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, mats.steelFrame);
    leg.position.set(lx, 0.37, lz);
    group.add(leg);
  }

  // Student chair (seat + backrest + frame)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.44), mats.woodDesk);
  seat.position.set(0, 0.44, 0.46);
  group.add(seat);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.04), mats.woodDesk);
  backrest.position.set(0, 0.72, 0.66);
  group.add(backrest);

  const chairPost = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.04), mats.steelFrame);
  chairPost.position.set(0, 0.22, 0.66);
  group.add(chairPost);

  return group;
}

/**
 * Composite 5-part Teacher's Desk where Notebooks sit (pivoted at bottom-center).
 */
export function createTeacherDeskGroup(mats: PropMaterials): THREE.Group {
  const group = new THREE.Group();

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.07, 0.85), mats.woodDesk);
  top.position.set(0, 0.82, 0);
  group.add(top);

  const modesty = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.62, 0.06), mats.woodDark);
  modesty.position.set(0, 0.48, -0.34);
  group.add(modesty);

  const drawerBox = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.76, 0.74), mats.woodDark);
  drawerBox.position.set(0.56, 0.4, 0);
  group.add(drawerBox);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), mats.chrome);
  handle.position.set(0.56, 0.62, 0.38);
  group.add(handle);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.74), mats.steelFrame);
  leftLeg.position.set(-0.74, 0.4, 0);
  group.add(leftLeg);

  return group;
}

/**
 * Composite 6-part floating Spiral-Bound Brazilian School Notebook ("Caderno").
 * Sits above a teacher's desk with rotating spiral rings and glowing pickup beacon.
 */
export function createNotebookPickupGroup(
  notebookNumber: number,
  coverHex: string,
  mats: PropMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.userData.notebookNumber = notebookNumber;

  const bookPivot = new THREE.Group();
  bookPivot.name = 'bookPivot';
  bookPivot.position.set(0, 1.32, 0);
  bookPivot.rotation.z = 0.14;

  const coverMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(coverHex),
    roughness: 0.25,
    metalness: 0.12,
    emissive: new THREE.Color(coverHex),
    emissiveIntensity: 0.38,
  });

  // Front & back covers
  const frontCover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.025), coverMat);
  frontCover.position.set(0, 0, 0.04);
  bookPivot.add(frontCover);

  const backCover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.025), coverMat);
  backCover.position.set(0, 0, -0.04);
  bookPivot.add(backCover);

  // White ruled pages core
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.53, 0.065), mats.paperWhite);
  bookPivot.add(pages);

  // White title label sticker on cover
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.01), mats.paperWhite);
  label.position.set(0.02, 0.08, 0.056);
  bookPivot.add(label);

  // Metallic spiral rings along spine
  const ringGeo = new THREE.TorusGeometry(0.042, 0.011, 8, 12);
  for (let i = -2; i <= 2; i++) {
    const ring = new THREE.Mesh(ringGeo, mats.chrome);
    ring.position.set(-0.21, i * 0.1, 0);
    ring.rotation.y = Math.PI / 2;
    bookPivot.add(ring);
  }

  group.add(bookPivot);

  // Subtle glowing desk halo ring underneath
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(coverHex),
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 24), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(0, 0.88, 0);
  group.add(halo);

  return group;
}

/**
 * Composite 5-part School Locker Bank placed along corridor walls.
 */
export function createLockerBankGroup(mats: PropMaterials): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.05, 0.52), mats.lockerBlue);
  body.position.set(0, 1.025, 0);
  group.add(body);

  // 3 locker doors + handles + top vent louvers
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.68;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.92, 0.04), mats.lockerBlue);
    door.position.set(x, 1.025, 0.27);
    group.add(door);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.05), mats.chrome);
    handle.position.set(x + 0.22, 1.05, 0.3);
    group.add(handle);

    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.02), mats.steelFrame);
    vent.position.set(x, 1.72, 0.295);
    group.add(vent);
  }
  return group;
}

/**
 * Composite 6-part Bathroom Safe Zone interior props (stalls + porcelain sinks + chrome faucets + green lamp).
 */
export function createBathroomPropsGroup(mats: PropMaterials): THREE.Group {
  const group = new THREE.Group();

  // Two tiled bathroom stalls against the east wall
  for (const zOff of [-2.2, 2.2]) {
    const divider = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 0.08), mats.stallGreen);
    divider.position.set(2.2, 1.1, zOff);
    group.add(divider);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 1.5), mats.stallGreen);
    door.position.set(1.22, 1.08, zOff - 0.85);
    group.add(door);
  }

  // Twin porcelain sinks + chrome faucets along north bathroom wall
  for (const xOff of [-1.2, 0.3]) {
    const basin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.55), mats.porcelain);
    basin.position.set(xOff, 0.86, -4.9);
    group.add(basin);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.75, 10), mats.porcelain);
    pedestal.position.set(xOff, 0.38, -4.95);
    group.add(pedestal);

    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8), mats.chrome);
    faucet.position.set(xOff, 1.03, -5.08);
    group.add(faucet);

    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.95, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xbde8e0, roughness: 0.08, metalness: 0.78 }),
    );
    mirror.position.set(xOff, 1.65, -5.22);
    group.add(mirror);
  }

  return group;
}

/**
 * Composite 4-part Stamina Water Bottle ("Água Gelada") pickup prop.
 */
export function createWaterPickupGroup(mats: PropMaterials): THREE.Group {
  const group = new THREE.Group();

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.44, 12), mats.waterPlastic);
  body.position.set(0, 0.88, 0);
  group.add(body);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.12, 10), mats.waterPlastic);
  neck.position.set(0, 1.15, 0);
  group.add(neck);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 10), mats.waterCap);
  cap.position.set(0, 1.24, 0);
  group.add(cap);

  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.14, 12), mats.paperWhite);
  label.position.set(0, 0.88, 0);
  group.add(label);

  return group;
}

/**
 * Builds the 3D U-shaped School Staircase inside the East Stairwell Wing ("subida ao 2° andar"):
 * - Lower flight (gz = 2..3, gx = 11..13): 12 steps climbing East from y=0 to y=FLOOR_HEIGHT/2
 * - Mid-landing (gz = 2..4, gx = 13..14): flat platform at y=FLOOR_HEIGHT/2
 * - Upper flight (gz = 3..4, gx = 13..11): 12 steps climbing West from y=FLOOR_HEIGHT/2 to y=FLOOR_HEIGHT
 */
export function createStaircaseGroup(mats: PropMaterials): THREE.Group {
  const group = new THREE.Group();
  const steps = 12;
  const runLength = 2 * CELL_SIZE; // 8m
  const halfH = FLOOR_HEIGHT * 0.5;
  const stepDepth = runLength / steps;
  const stepHeight = halfH / steps;
  const laneWidth = CELL_SIZE - 0.18;

  // Lower flight (top lane, z centered at 2.5 * CELL_SIZE)
  for (let i = 0; i < steps; i++) {
    const sx = 11 * CELL_SIZE + (i + 0.5) * stepDepth;
    const sh = (i + 1) * stepHeight;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stepDepth + 0.02, sh, laneWidth),
      mats.stairConcrete,
    );
    step.position.set(sx, sh * 0.5, 2.5 * CELL_SIZE);
    group.add(step);

    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(stepDepth + 0.03, 0.04, laneWidth),
      mats.stairTread,
    );
    tread.position.set(sx, sh + 0.015, 2.5 * CELL_SIZE);
    group.add(tread);
  }

  // Mid-landing platform (gx = 13..14, gz = 2..4)
  const landing = new THREE.Mesh(
    new THREE.BoxGeometry(CELL_SIZE, 0.28, 2 * CELL_SIZE),
    mats.stairConcrete,
  );
  landing.position.set(13.5 * CELL_SIZE, halfH - 0.14, 3.0 * CELL_SIZE);
  group.add(landing);

  // Upper flight (bottom lane, z centered at 3.5 * CELL_SIZE, climbing West gx 13 -> 11)
  for (let i = 0; i < steps; i++) {
    const sx = 13 * CELL_SIZE - (i + 0.5) * stepDepth;
    const topY = halfH + (i + 1) * stepHeight;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stepDepth + 0.02, stepHeight + 0.22, laneWidth),
      mats.stairConcrete,
    );
    step.position.set(sx, topY - (stepHeight + 0.22) * 0.5, 3.5 * CELL_SIZE);
    group.add(step);

    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(stepDepth + 0.03, 0.04, laneWidth),
      mats.stairTread,
    );
    tread.position.set(sx, topY + 0.015, 3.5 * CELL_SIZE);
    group.add(tread);
  }

  // Handrails on both flights
  const railLength = Math.hypot(runLength, halfH);
  const railAngle = Math.atan2(halfH, runLength);
  const lowerRail = new THREE.Mesh(new THREE.BoxGeometry(railLength, 0.07, 0.07), mats.woodDark);
  lowerRail.position.set(12 * CELL_SIZE, halfH * 0.5 + 0.95, 2.9 * CELL_SIZE);
  lowerRail.rotation.z = railAngle;
  group.add(lowerRail);

  const upperRail = new THREE.Mesh(new THREE.BoxGeometry(railLength, 0.07, 0.07), mats.woodDark);
  upperRail.position.set(12 * CELL_SIZE, halfH * 1.5 + 0.95, 3.1 * CELL_SIZE);
  upperRail.rotation.z = -railAngle;
  group.add(upperRail);

  return group;
}

/**
 * Composite multi-part metallic balcony guardrail ("Grade") along the 2nd-floor edge
 * overlooking the 1st-floor Pátio. Open sightlines between bars so players can spot the
 * Pátio and teacher below and press E to vault over!
 */
export function createBalconyRailingGroup(
  length: number,
  mats: PropMaterials,
): THREE.Group {
  const group = new THREE.Group();
  const railHeight = 1.12;

  // Low concrete safety curb at floor edge
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(length, 0.14, 0.22),
    mats.stairConcrete,
  );
  curb.position.set(0, 0.07, 0);
  group.add(curb);

  // Top brushed handrail bar
  const topRail = new THREE.Mesh(
    new THREE.BoxGeometry(length, 0.065, 0.075),
    mats.chrome,
  );
  topRail.position.set(0, railHeight, 0);
  group.add(topRail);

  // Mid horizontal safety bar
  const midRail = new THREE.Mesh(
    new THREE.BoxGeometry(length, 0.04, 0.045),
    mats.steelFrame,
  );
  midRail.position.set(0, railHeight * 0.54, 0);
  group.add(midRail);

  // Vertical steel balusters spaced cleanly along the railing
  const postCount = Math.max(3, Math.floor(length / 0.55));
  const barGeo = new THREE.CylinderGeometry(0.018, 0.018, railHeight - 0.14, 6);
  for (let i = 0; i <= postCount; i++) {
    const t = i / postCount;
    const x = -length * 0.5 + t * length;
    const isMajor = i === 0 || i === postCount || i % 4 === 0;
    const post = new THREE.Mesh(
      isMajor
        ? new THREE.BoxGeometry(0.075, railHeight, 0.075)
        : barGeo,
      mats.steelFrame,
    );
    post.position.set(x, isMajor ? railHeight * 0.5 : 0.14 + (railHeight - 0.14) * 0.5, 0);
    group.add(post);
  }

  return group;
}

/**
 * Composite 5-part Brazilian school courtyard wooden bench for the 1st-floor Pátio.
 */
export function createPatioBenchGroup(mats: PropMaterials): THREE.Group {
  const group = new THREE.Group();

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.07, 0.46), mats.woodDesk);
  seat.position.set(0, 0.46, 0);
  group.add(seat);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.34, 0.06), mats.woodDesk);
  backrest.position.set(0, 0.74, -0.22);
  backrest.rotation.x = -0.14;
  group.add(backrest);

  for (const lx of [-0.78, 0.78]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.42), mats.steelFrame);
    leg.position.set(lx, 0.23, 0);
    group.add(leg);

    const support = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), mats.steelFrame);
    support.position.set(lx, 0.65, -0.22);
    group.add(support);
  }

  return group;
}

