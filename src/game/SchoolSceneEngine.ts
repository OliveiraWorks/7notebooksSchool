import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CURRICULUM_NOTEBOOKS } from './curriculum';
import { schoolAudio } from './audio';
import {
  createBalconyRailingGroup,
  createBathroomPropsGroup,
  createLockerBankGroup,
  createNotebookPickupGroup,
  createPatioBenchGroup,
  createPropMaterials,
  createStaircaseGroup,
  createStudentDeskGroup,
  createTeacherDeskGroup,
  createWaterPickupGroup,
  type PropMaterials,
} from './props';
import {
  buildSchoolWalls,
  CELL_SIZE,
  computeGroundY,
  EXIT_DOORS,
  findNearbyBalconyRailing,
  FLOOR_HEIGHT,
  FLOOR_ROOMS,
  getRoomAtWorldPos,
  isInSafeZone,
  NOTEBOOK_LOCATIONS,
  PLAYER_SPAWN,
  resolveCircleWallCollisions,
  STAMINA_PICKUPS,
  WALL_HEIGHT,
  type BalconyVaultTarget,
  type WallSegment,
} from './schoolMap';
import {
  createInitialTeacherState,
  hasTeacherCaughtPlayer,
  stepTeacherAI,
  type TeacherState,
} from './teacherAI';
import {
  createSchoolTextures,
  createSignTexture,
  loadTeacherCutoutTexture,
  type SchoolTextureLibrary,
} from './textures';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export interface HudSnapshot {
  floor: 1 | 2;
  roomName: string;
  inSafeZone: boolean;
  stamina: number; // 0..100
  notebooksCollected: number;
  collectedNumbers: number[];
  exitsUnlocked: boolean;
  teacherDanger: number; // 0..1 proximity danger for peripheral vignette
  teacherAnger: number;
  teacherFloor: 1 | 2;
  teacherMode: string;
  interactPrompt: string | null;
  interactKind: 'notebook' | 'vault' | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  teacherX: number;
  teacherZ: number;
  elapsedSeconds: number;
  jumpscareActive: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenNotebook: (notebookNumber: number) => void;
  onGameOver: (victory: boolean, stats: { notebooks: number; elapsed: number; floor: 1 | 2 }) => void;
  onPointerLockChange: (locked: boolean) => void;
}

const TEACHER_SPRITE_URL =
  '/assets/aistudio/Personagem_assustador_abra_ando_coelho_azul_e7c84c79.png';

// Pre-allocated scratch helpers (zero GC inside render loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class SchoolSceneEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: SchoolTextureLibrary;
  private propMats: PropMaterials;
  private dynamicTextures: THREE.Texture[] = [];

  private walls: WallSegment[] = [];
  private notebookMeshes = new Map<number, THREE.Group>();
  private waterMeshes = new Map<string, THREE.Group>();
  private exitSignMats: THREE.MeshStandardMaterial[] = [];
  private exitUnlockedTex: THREE.CanvasTexture | null = null;
  private exitLockedTex: THREE.CanvasTexture | null = null;

  private teacherGroup: THREE.Group;
  private teacherSpriteMat: THREE.SpriteMaterial;
  private teacherAuraRing: THREE.Mesh;
  private teacherState: TeacherState;

  // Player kinematic state
  private playerX = PLAYER_SPAWN.x;
  private playerY = PLAYER_SPAWN.y;
  private playerZ = PLAYER_SPAWN.z;
  private playerYaw = PLAYER_SPAWN.yaw;
  private playerPitch = 0;
  private playerFloor: 1 | 2 = 1;
  private stamina = 100;
  private walkBobPhase = 0;
  private stepDistAccum = 0;
  private wasInSafeZone = false;
  private cameraTrauma = 0;

  // Game progress
  private phase: GamePhase = 'title';
  private quizOpen = false;
  private collectedNotebooks = new Set<number>();
  private pickedUpWaters = new Set<string>();
  private elapsedSeconds = 0;
  private titleTourTime = 0;
  private jumpscareTimer = 0;
  private jumpscareActive = false;

  // Player vaulting state (fugitivo-only jump over 2nd-floor balcony railing into 1st-floor Pátio)
  private vaultAnim: {
    startX: number;
    startY: number;
    startZ: number;
    endX: number;
    endY: number;
    endZ: number;
    elapsed: number;
    duration: number;
  } | null = null;

  // Input state (desktop keyboard/mouse + mobile multi-touch)
  private keysHeld = new Set<string>();
  private touchMoveX = 0; // -1..1 right/left strafe from virtual joystick
  private touchMoveY = 0; // -1..1 forward/back from virtual joystick
  private touchSprint = false;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerLocked = false;
  private interactQueued = false;

  // Loop & timing
  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private hudEmitAccum = 0;
  private resizeObserver: ResizeObserver;

  // Bound event listeners
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;
  private onPointerMoveBound: (e: MouseEvent) => void;
  private onPointerDownBound: (e: MouseEvent) => void;
  private onPointerUpBound: () => void;
  private onPointerLockChangeBound: () => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1f2826);
    this.scene.fog = new THREE.FogExp2(0x1f2826, 0.022);

    // Studio environment reflections (RoomEnvironment) on EVERY device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(72, width / height, 0.12, 95);
    this.camera.rotation.order = 'YXZ';

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createSchoolTextures(maxAniso);
    this.propMats = createPropMaterials();
    this.walls = buildSchoolWalls();
    this.teacherState = createInitialTeacherState();

    // Lighting rig: warm fluorescent key + cool sky/ground HemisphereLight + subtle corridor fills
    this.setupLighting();

    // Build full 2-floor school geometry & props
    this.buildSchoolArchitecture(maxAniso);
    this.buildCourtyardBackdrop();

    // Build Teacher 2.5D billboard sprite + contact shadow + lunge telegraph aura
    const { group, spriteMat, auraRing } = this.buildTeacherActor();
    this.teacherGroup = group;
    this.teacherSpriteMat = spriteMat;
    this.teacherAuraRing = auraRing;
    this.scene.add(this.teacherGroup);

    // Pre-compile shaders on hardware GPU (skip on software WebGL)
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Input & Resize listeners
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = this.handleBlur.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onPointerLockChangeBound = this.handlePointerLockChange.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    document.addEventListener('visibilitychange', this.onBlurBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.renderer.domElement.addEventListener('mousedown', this.onPointerDownBound);
    window.addEventListener('mousemove', this.onPointerMoveBound);
    window.addEventListener('mouseup', this.onPointerUpBound);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Start render loop
    this.lastTimeMs = performance.now();
    this.emitHud();
    this.tick();
  }

  private setupLighting(): void {
    // Cool sky / warm linoleum ground HemisphereLight fill
    const hemi = new THREE.HemisphereLight(0xd9e8f5, 0x5c5244, 0.92);
    hemi.position.set(22, 18, 20);
    this.scene.add(hemi);

    // Warm overhead institutional key light
    const dir = new THREE.DirectionalLight(0xfff1d6, 0.88);
    dir.position.set(16, 26, 12);
    dir.castShadow = !this.isSoftwareGl;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.bias = -0.0005;
    dir.shadow.normalBias = 0.02;
    const d = 32;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
    this.scene.add(dir);

    // 4 unshadowed corridor point lights (2 per floor, within budget)
    const corridorLights: Array<[number, number, number, number]> = [
      [5.5 * CELL_SIZE, 3.2, 3.0 * CELL_SIZE, 0xfff8e6],
      [5.5 * CELL_SIZE, FLOOR_HEIGHT + 3.2, 3.0 * CELL_SIZE, 0xfff8e6],
      [3.0 * CELL_SIZE, 3.2, 6.8 * CELL_SIZE, 0xfff4d6],
      [8.0 * CELL_SIZE, 3.2, 6.8 * CELL_SIZE, 0xdcfce7], // subtle green safe-zone hallway glow
    ];
    for (const [lx, ly, lz, color] of corridorLights) {
      const pl = new THREE.PointLight(color, 8, 26, 1.5);
      pl.position.set(lx, ly, lz);
      this.scene.add(pl);
    }
  }

  private buildSchoolArchitecture(maxAniso: number): void {
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.corridorWallMap,
      bumpMap: this.textures.corridorWallBump,
      bumpScale: 0.04,
      roughness: 0.72,
      metalness: 0.04,
    });
    const bathWallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.bathroomWallMap,
      roughness: 0.34,
      metalness: 0.08,
    });
    const windowWallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.windowWallMap,
      roughness: 0.52,
      metalness: 0.12,
    });
    const corrFloorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.corridorFloorMap,
      roughness: 0.38,
      metalness: 0.06,
    });
    const classFloorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.classroomFloorMap,
      roughness: 0.68,
      metalness: 0.04,
    });
    const bathFloorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.bathroomFloorMap,
      roughness: 0.28,
      metalness: 0.06,
    });
    const patioFloorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.patioFloorMap,
      roughness: 0.84,
      metalness: 0.02,
    });
    const plasterUpperMat = new THREE.MeshStandardMaterial({
      color: 0xe8dfc8,
      roughness: 0.78,
      metalness: 0.02,
    });
    const bathUpperMat = new THREE.MeshStandardMaterial({
      color: 0xdff5ec,
      roughness: 0.36,
      metalness: 0.06,
    });
    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.ceilingMap,
      roughness: 0.9,
      metalness: 0.0,
    });
    const lampEmissiveMat = new THREE.MeshBasicMaterial({ color: 0xfefce8 });
    const safeLampMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
    const doorFrameMat = new THREE.MeshStandardMaterial({
      color: 0x5c3d24,
      roughness: 0.65,
      metalness: 0.05,
    });
    const chalkboardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.chalkboardMap,
      roughness: 0.84,
      metalness: 0.02,
    });

    // 1. Build Floors, Ceilings, Fluorescent Fixtures, and Room Props identically on Floor 1 & Floor 2
    for (const floor of [1, 2] as const) {
      const yFloor = floor === 1 ? 0 : FLOOR_HEIGHT;
      const yCeil = yFloor + WALL_HEIGHT;

      for (const room of FLOOR_ROOMS) {
        // The Pátio is open double-height air on Floor 2 — skip Floor 2 slab & ceiling over the Pátio!
        if (room.kind === 'patio' && floor === 2) {
          continue;
        }

        const rw = (room.bounds.x1 - room.bounds.x0) * CELL_SIZE;
        const rd = (room.bounds.z1 - room.bounds.z0) * CELL_SIZE;
        const cx = ((room.bounds.x0 + room.bounds.x1) * 0.5) * CELL_SIZE;
        const cz = ((room.bounds.z0 + room.bounds.z1) * 0.5) * CELL_SIZE;

        // Floor slab
        const fMat =
          room.kind === 'patio'
            ? patioFloorMat
            : room.kind === 'bathroom'
              ? bathFloorMat
              : room.kind === 'classroom'
                ? classFloorMat
                : corrFloorMat;
        const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.24, rd), fMat);
        floorMesh.position.set(cx, yFloor - 0.12, cz);
        floorMesh.receiveShadow = !this.isSoftwareGl;
        this.scene.add(floorMesh);

        // Ceiling slab (Pátio is open to the sky / high twilight canopy!)
        if (room.kind !== 'patio') {
          const ceilMesh = new THREE.Mesh(new THREE.PlaneGeometry(rw, rd), ceilMat);
          ceilMesh.rotation.x = Math.PI / 2;
          ceilMesh.position.set(cx, yCeil, cz);
          this.scene.add(ceilMesh);

          // Recessed fluorescent ceiling light panel
          const panelW = Math.min(2.6, rw * 0.4);
          const panelD = Math.min(0.65, rd * 0.2);
          const lightPanel = new THREE.Mesh(
            new THREE.PlaneGeometry(panelW, panelD),
            room.isSafeZone ? safeLampMat : lampEmissiveMat,
          );
          lightPanel.rotation.x = Math.PI / 2;
          lightPanel.position.set(cx, yCeil - 0.02, cz);
          this.scene.add(lightPanel);
        }

        // Classroom furnishings: chalkboard + teacher desk + student desks
        if (room.kind === 'classroom') {
          // Chalkboard on far wall of classroom
          const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 0.08), chalkboardMat);
          if (room.bounds.z0 === 0) {
            // North rooms (1, 2, 3, 6): chalkboard on north wall
            board.position.set(cx, yFloor + 1.85, room.bounds.z0 * CELL_SIZE + 0.22);
          } else {
            // West rooms (4, 5): chalkboard on west wall
            board.position.set(room.bounds.x0 * CELL_SIZE + 0.22, yFloor + 1.85, cz);
            board.rotation.y = Math.PI / 2;
          }
          this.scene.add(board);

          // Teacher desk
          const tDesk = createTeacherDeskGroup(this.propMats);
          if (room.bounds.z0 === 0) {
            tDesk.position.set(cx, yFloor, (room.bounds.z0 + 0.9) * CELL_SIZE);
          } else {
            tDesk.position.set((room.bounds.x0 + 0.9) * CELL_SIZE, yFloor, cz);
            tDesk.rotation.y = Math.PI / 2;
          }
          this.scene.add(tDesk);

          // Student desks neatly arranged (away from doorway entrance)
          const deskCoords: Array<[number, number]> =
            room.id === 'room-6'
              ? [
                  [cx - 4.2, cz + 1.5],
                  [cx - 1.6, cz + 1.5],
                  [cx + 1.6, cz + 1.5],
                  [cx + 4.2, cz + 1.5],
                ]
              : room.bounds.z0 === 0
                ? [
                    [cx - 1.9, cz + 1.4],
                    [cx + 1.9, cz + 1.4],
                  ]
                : [
                    [cx + 0.9, cz - 2.6],
                    [cx + 0.9, cz + 2.6],
                  ];

          for (const [dx, dz] of deskCoords) {
            const desk = createStudentDeskGroup(this.propMats);
            desk.position.set(dx, yFloor, dz);
            if (room.bounds.z0 > 0) desk.rotation.y = -Math.PI / 2;
            this.scene.add(desk);
          }
        }

        // Bathroom Safe Zone props (stalls + sinks + mirrors)
        if (room.kind === 'bathroom') {
          const bathProps = createBathroomPropsGroup(this.propMats);
          bathProps.position.set(cx, yFloor, cz);
          this.scene.add(bathProps);
        }

        // Doorway wooden jambs + overhead room plaque signs!
        for (const door of room.doors) {
          const doorWidthM = door.width * CELL_SIZE;
          const doorH = 2.65;
          const headerH = WALL_HEIGHT - doorH;

          // Transom header above door (clean upper plaster so wainscoting tiles never float overhead)
          const headerGeo =
            door.axis === 'x'
              ? new THREE.BoxGeometry(doorWidthM + 0.16, headerH, 0.34)
              : new THREE.BoxGeometry(0.34, headerH, doorWidthM + 0.16);
          const header = new THREE.Mesh(
            headerGeo,
            room.isSafeZone ? bathUpperMat : plasterUpperMat,
          );
          const dx = (door.axis === 'x' ? door.center : door.wallPos) * CELL_SIZE;
          const dz = (door.axis === 'z' ? door.center : door.wallPos) * CELL_SIZE;
          header.position.set(dx, yFloor + doorH + headerH * 0.5, dz);
          this.scene.add(header);

          // Wooden door frame lintel
          const lintelGeo =
            door.axis === 'x'
              ? new THREE.BoxGeometry(doorWidthM + 0.18, 0.12, 0.38)
              : new THREE.BoxGeometry(0.38, 0.12, doorWidthM + 0.18);
          const lintel = new THREE.Mesh(lintelGeo, doorFrameMat);
          lintel.position.set(dx, yFloor + doorH, dz);
          this.scene.add(lintel);

          // Corridor-facing room plaque sign above doorway
          const signTitle = room.isSafeZone
            ? 'BANHEIRO'
            : `${room.label.toUpperCase()} · ${floor}º ANDAR`;
          const signSub = room.isSafeZone ? 'ZONA SEGURA' : 'SALA DE AULA';
          const signTex = createSignTexture(
            signTitle,
            signSub,
            room.isSafeZone ? '#14532d' : '#1e3a2f',
            room.isSafeZone ? '#bbf7d0' : '#fef3c7',
            maxAniso,
          );
          this.dynamicTextures.push(signTex);
          const signMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: signTex,
            roughness: 0.4,
          });
          const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.54), signMat);
          if (door.axis === 'x') {
            signMesh.position.set(dx, yFloor + doorH + 0.46, dz + 0.21);
          } else if (room.isSafeZone) {
            signMesh.position.set(dx - 0.21, yFloor + doorH + 0.46, dz);
            signMesh.rotation.y = -Math.PI / 2;
          } else {
            signMesh.position.set(dx + 0.21, yFloor + doorH + 0.46, dz);
            signMesh.rotation.y = Math.PI / 2;
          }
          this.scene.add(signMesh);
        }
      }

      // Corridor Locker Bank in the gap between Room 1 & Room 6 (x = 6..7, z = 2)
      const lockers = createLockerBankGroup(this.propMats);
      lockers.position.set(6.5 * CELL_SIZE, yFloor, 2.0 * CELL_SIZE + 0.42);
      this.scene.add(lockers);

      // Stairwell Directional Sign above East Stairwell opening
      const stairTex = createSignTexture(
        floor === 1 ? '↑ SUBIDA AO 2º ANDAR' : '↓ DESCIDA AO 1º ANDAR',
        floor === 1 ? 'ESCADA LESTE' : 'VOLTAR AO 1º ANDAR',
        '#92400e',
        '#fef3c7',
        maxAniso,
      );
      this.dynamicTextures.push(stairTex);
      const stairSign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 0.78),
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: stairTex, roughness: 0.4 }),
      );
      stairSign.position.set(
        10.82 * CELL_SIZE,
        yFloor + 3.1,
        (floor === 1 ? 2.5 : 3.5) * CELL_SIZE,
      );
      stairSign.rotation.y = -Math.PI / 2;
      this.scene.add(stairSign);
    }

    // 2. Build All Wall Segments (Floor 1, Floor 2, Stairwell Enclosure, and Open Floor 2 Balcony Railings)
    for (const w of this.walls) {
      const length = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
      if (length < 0.05) continue;

      if (w.isRailing) {
        // Floor 2 open balcony guardrail overlooking the 1st-floor Pátio
        const railing = createBalconyRailingGroup(length, this.propMats);
        railing.position.set(
          (w.x1 + w.x2) * 0.5,
          w.yBase,
          (w.z1 + w.z2) * 0.5,
        );
        railing.rotation.y = -Math.atan2(w.z2 - w.z1, w.x2 - w.x1);
        this.scene.add(railing);
        continue;
      }

      const thick = w.thickness ?? 0.28;
      const geo = new THREE.BoxGeometry(length, w.height, thick);
      const baseMat = w.isBathroomWall
        ? bathWallMat
        : w.isWindow
          ? windowWallMat
          : wallMat;
      const mesh = new THREE.Mesh(geo, baseMat);
      mesh.position.set(
        (w.x1 + w.x2) * 0.5,
        w.yBase + w.height * 0.5,
        (w.z1 + w.z2) * 0.5,
      );
      mesh.rotation.y = -Math.atan2(w.z2 - w.z1, w.x2 - w.x1);
      mesh.receiveShadow = !this.isSoftwareGl;
      this.scene.add(mesh);
    }

    // Floor 1 Pátio entrance sign above north archway
    const patioSignTex = createSignTexture(
      'PÁTIO CENTRAL',
      '1º ANDAR · ÁREA ABERTA',
      '#1e3a2f',
      '#fef3c7',
      maxAniso,
    );
    this.dynamicTextures.push(patioSignTex);
    const patioSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.72),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: patioSignTex, roughness: 0.4 }),
    );
    patioSign.position.set(5.5 * CELL_SIZE, 3.25, 4.0 * CELL_SIZE - 0.22);
    patioSign.rotation.y = Math.PI;
    this.scene.add(patioSign);

    // 3. Build 3D U-Shaped Staircase + Stairwell Ceiling
    const stairs = createStaircaseGroup(this.propMats);
    this.scene.add(stairs);

    const stairCeil = new THREE.Mesh(
      new THREE.PlaneGeometry(3 * CELL_SIZE, 2 * CELL_SIZE),
      ceilMat,
    );
    stairCeil.rotation.x = Math.PI / 2;
    stairCeil.position.set(12.5 * CELL_SIZE, FLOOR_HEIGHT + WALL_HEIGHT, 3.0 * CELL_SIZE);
    this.scene.add(stairCeil);

    // 4. Build Exit Doors on Floor 1 South Ends (Saída Oeste & Saída Leste)
    this.exitLockedTex = createSignTexture(
      'SAÍDA TRANCADA',
      'COLETE OS 7 CADERNOS',
      '#7f1d1d',
      '#fecaca',
      maxAniso,
    );
    this.exitUnlockedTex = createSignTexture(
      'SAÍDA LIBERADA!',
      'CORRA PARA ESCAPAR',
      '#15803d',
      '#dcfce7',
      maxAniso,
    );
    this.dynamicTextures.push(this.exitLockedTex, this.exitUnlockedTex);

    for (const exit of EXIT_DOORS) {
      const doorPanel = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.8, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45, metalness: 0.2 }),
      );
      doorPanel.position.set(exit.x, 1.4, 10 * CELL_SIZE - 0.2);
      this.scene.add(doorPanel);

      // Push bar on exit door
      const pushBar = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.1, 0.1),
        this.propMats.chrome,
      );
      pushBar.position.set(exit.x, 1.15, 10 * CELL_SIZE - 0.32);
      this.scene.add(pushBar);

      const signMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.exitLockedTex,
        emissive: 0x220000,
        emissiveIntensity: 0.4,
      });
      this.exitSignMats.push(signMat);

      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.8), signMat);
      sign.position.set(exit.x, 3.2, 10 * CELL_SIZE - 0.22);
      sign.rotation.y = Math.PI;
      this.scene.add(sign);
    }

    // 5. Build 7 Floating Spiral-Bound Notebooks (4 on Floor 1, 3 on Floor 2)
    for (const loc of NOTEBOOK_LOCATIONS) {
      const cur = CURRICULUM_NOTEBOOKS[loc.notebookNumber - 1];
      const nbGroup = createNotebookPickupGroup(
        loc.notebookNumber,
        cur.coverColor,
        this.propMats,
      );
      nbGroup.position.set(loc.x, loc.y, loc.z);
      this.scene.add(nbGroup);
      this.notebookMeshes.set(loc.notebookNumber, nbGroup);
    }

    // 6. Build Stamina Water Pickups ("Água Gelada")
    for (const w of STAMINA_PICKUPS) {
      const wGroup = createWaterPickupGroup(this.propMats);
      wGroup.position.set(w.x, w.y, w.z);
      this.scene.add(wGroup);
      this.waterMeshes.set(w.id, wGroup);
    }
  }

  /**
   * Walkable open-air school Pátio (1st floor) with courtyard benches, shade tree,
   * and an open twilight sky canopy above Floor 2 so the 2nd-floor balcony feels airy and open!
   */
  private buildCourtyardBackdrop(): void {
    // Soft twilight sky canopy overhead above the double-height Pátio atrium
    const skyMat = new THREE.MeshBasicMaterial({
      color: 0x5c7c93,
      side: THREE.DoubleSide,
    });
    const skyPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4 * CELL_SIZE, 6.4 * CELL_SIZE),
      skyMat,
    );
    skyPanel.rotation.x = Math.PI / 2;
    skyPanel.position.set(5.5 * CELL_SIZE, FLOOR_HEIGHT + WALL_HEIGHT + 0.15, 7.0 * CELL_SIZE);
    this.scene.add(skyPanel);

    // High south wall above the Pátio so the atrium stays architecturally framed on Floor 2
    const upperSouthWall = new THREE.Mesh(
      new THREE.BoxGeometry(3.0 * CELL_SIZE, FLOOR_HEIGHT + WALL_HEIGHT - WALL_HEIGHT, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xd9d2bf, roughness: 0.8 }),
    );
    upperSouthWall.position.set(5.5 * CELL_SIZE, WALL_HEIGHT + (FLOOR_HEIGHT * 0.5), 10 * CELL_SIZE);
    this.scene.add(upperSouthWall);

    // Composite courtyard shade tree tucked toward south-center of Pátio (clear of vault landing edges!)
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.36, 3.0, 10),
      this.propMats.woodDark,
    );
    trunk.position.set(0, 1.5, 0);
    tree.add(trunk);

    // Planter curb around tree base
    const planter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.0, 0.36, 12),
      this.propMats.stairConcrete,
    );
    planter.position.set(0, 0.18, 0);
    tree.add(planter);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b44, roughness: 0.85 });
    const crowns: Array<[number, number, number, number]> = [
      [0, 3.6, 0, 1.5],
      [-0.85, 3.2, 0.45, 1.05],
      [0.85, 3.3, -0.35, 1.1],
    ];
    for (const [cx, cy, cz, r] of crowns) {
      const sphere = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
      sphere.position.set(cx, cy, cz);
      tree.add(sphere);
    }
    tree.position.set(5.5 * CELL_SIZE, 0, 8.6 * CELL_SIZE);
    this.scene.add(tree);

    // Two Brazilian school benches facing the center of the Pátio
    const westBench = createPatioBenchGroup(this.propMats);
    westBench.position.set(4.55 * CELL_SIZE, 0, 5.55 * CELL_SIZE);
    westBench.rotation.y = Math.PI / 2;
    this.scene.add(westBench);

    const eastBench = createPatioBenchGroup(this.propMats);
    eastBench.position.set(6.45 * CELL_SIZE, 0, 5.55 * CELL_SIZE);
    eastBench.rotation.y = -Math.PI / 2;
    this.scene.add(eastBench);
  }

  /**
   * Builds the Teacher actor using the user's exact uploaded image as a retro 2.5D billboard sprite,
   * anchored with a radial ground contact shadow and a red telegraph warning ring.
   */
  private buildTeacherActor(): {
    group: THREE.Group;
    spriteMat: THREE.SpriteMaterial;
    auraRing: THREE.Mesh;
  } {
    const group = new THREE.Group();

    const spriteMat = new THREE.SpriteMaterial({
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.12,
    });

    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(1.55, 2.35, 1);
    sprite.position.set(0, 1.18, 0);
    sprite.name = 'teacherSprite';
    group.add(sprite);

    // Load the exact uploaded character PNG with border-flood-filled alpha cutout
    loadTeacherCutoutTexture(TEACHER_SPRITE_URL, (tex, aspect) => {
      if (this.disposed) {
        tex.dispose();
        return;
      }
      this.dynamicTextures.push(tex);
      spriteMat.map = tex;
      spriteMat.needsUpdate = true;
      const heightM = 2.42;
      sprite.scale.set(heightM * aspect, heightM, 1);
      sprite.position.set(0, heightM * 0.5, 0);
    });

    // Grounded radial contact shadow disc
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 24),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadowMap,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.set(0, 0.02, 0);
    group.add(shadowDisc);

    // Red telegraph ring beneath teacher when about to lunge
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 1.05, 28),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.set(0, 0.04, 0);
    group.add(auraRing);

    group.position.set(this.teacherState.x, this.teacherState.y, this.teacherState.z);
    return { group, spriteMat, auraRing };
  }

  // ============================================================================
  // PUBLIC GAME LIFECYCLE API
  // ============================================================================

  public startNewGame(fromUserGesture = true): void {
    if (fromUserGesture) {
      schoolAudio.unlock();
    }
    this.phase = 'playing';
    this.quizOpen = false;
    this.jumpscareActive = false;
    this.jumpscareTimer = 0;
    this.elapsedSeconds = 0;

    this.playerX = PLAYER_SPAWN.x;
    this.playerY = PLAYER_SPAWN.y;
    this.playerZ = PLAYER_SPAWN.z;
    this.playerYaw = PLAYER_SPAWN.yaw;
    this.playerPitch = 0;
    this.playerFloor = 1;
    this.stamina = 100;
    this.wasInSafeZone = false;
    this.cameraTrauma = 0;
    this.vaultAnim = null;

    this.collectedNotebooks.clear();
    this.pickedUpWaters.clear();
    this.keysHeld.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.interactQueued = false;

    for (const mesh of this.notebookMeshes.values()) {
      mesh.visible = true;
    }
    for (const mesh of this.waterMeshes.values()) {
      mesh.visible = true;
    }
    for (const mat of this.exitSignMats) {
      if (this.exitLockedTex) {
        mat.map = this.exitLockedTex;
        mat.emissive.setHex(0x220000);
        mat.needsUpdate = true;
      }
    }

    this.teacherState = createInitialTeacherState();
    this.teacherGroup.position.set(
      this.teacherState.x,
      this.teacherState.y,
      this.teacherState.z,
    );
    this.emitHud();
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase !== 'playing') {
      this.keysHeld.clear();
      this.isDragging = false;
      this.exitPointerLock();
    }
  }

  public setQuizOpen(open: boolean): void {
    this.quizOpen = open;
    if (open) {
      this.keysHeld.clear();
      this.isDragging = false;
      this.exitPointerLock();
    }
  }

  /** Called when the player finishes all 3 questions in a Notebook. */
  public completeNotebook(notebookNumber: number, wrongAnswers: number): void {
    this.collectedNotebooks.add(notebookNumber);
    const mesh = this.notebookMeshes.get(notebookNumber);
    if (mesh) mesh.visible = false;

    // Increase teacher anger on wrong / corrupted answers (and wake him after Notebook 1)
    if (wrongAnswers > 0) {
      this.teacherState.angerLevel = Math.min(
        10,
        this.teacherState.angerLevel + wrongAnswers * 1.15,
      );
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.45);
    } else if (this.collectedNotebooks.size === 1 && this.teacherState.angerLevel === 0) {
      // Gentle start after Notebook 1 even with 3/3 correct so tension begins softly
      this.teacherState.angerLevel = 0.5;
    }

    // Unlock exits when all 7 notebooks are collected!
    if (this.collectedNotebooks.size >= 7) {
      schoolAudio.playExitsUnlockedBell();
      for (const mat of this.exitSignMats) {
        if (this.exitUnlockedTex) {
          mat.map = this.exitUnlockedTex;
          mat.emissive.setHex(0x166534);
          mat.emissiveIntensity = 0.75;
          mat.needsUpdate = true;
        }
      }
    }

    this.quizOpen = false;
    this.emitHud();
  }

  public requestPointerLock(): void {
    if (this.phase !== 'playing' || this.quizOpen) return;
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Headless / sandboxed frames may reject pointer lock; drag & keyboard turn still work seamlessly
    }
  }

  public exitPointerLock(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
  }

  /** Mobile virtual joystick & look controls */
  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public addTouchLook(dx: number, dy: number): void {
    if (this.phase !== 'playing' || this.quizOpen || this.jumpscareActive) return;
    this.playerYaw -= dx * 0.0052;
    this.playerPitch = THREE.MathUtils.clamp(
      this.playerPitch - dy * 0.0042,
      -0.65,
      0.58,
    );
  }

  /** Optional direct Floor 2 balcony entry (used only when ?floor=2 query param is set) */
  public teleportToFloor2Balcony(): void {
    this.playerX = 5.5 * CELL_SIZE;
    this.playerY = FLOOR_HEIGHT;
    this.playerZ = 3.72 * CELL_SIZE;
    this.playerFloor = 2;
    this.playerYaw = Math.PI; // facing South over the balcony railing into the 1st-floor Pátio
    this.playerPitch = -0.22;
    this.emitHud();
  }

  private startBalconyVault(target: BalconyVaultTarget): void {
    this.vaultAnim = {
      startX: this.playerX,
      startY: this.playerY,
      startZ: this.playerZ,
      endX: target.landX,
      endY: target.landY,
      endZ: target.landZ,
      elapsed: 0,
      duration: 0.62,
    };
    schoolAudio.playVaultJump();
    this.emitHud();
  }

  /** Opens nearest uncollected notebook OR vaults over a nearby 2nd-floor Pátio railing */
  public tryInteract(): boolean {
    if (this.phase !== 'playing' || this.quizOpen || this.jumpscareActive || this.vaultAnim) {
      return false;
    }
    const nearby = this.findNearbyNotebook(3.8);
    if (nearby !== null) {
      schoolAudio.playNotebookOpen();
      this.setQuizOpen(true);
      this.callbacks.onOpenNotebook(nearby);
      return true;
    }
    const vaultTarget = findNearbyBalconyRailing(
      this.playerX,
      this.playerZ,
      this.playerFloor,
    );
    if (vaultTarget) {
      this.startBalconyVault(vaultTarget);
      return true;
    }
    return false;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    document.removeEventListener('visibilitychange', this.onBlurBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.renderer.domElement.removeEventListener('mousedown', this.onPointerDownBound);
    window.removeEventListener('mousemove', this.onPointerMoveBound);
    window.removeEventListener('mouseup', this.onPointerUpBound);
    this.exitPointerLock();

    this.textures.dispose();
    this.propMats.dispose();
    this.dynamicTextures.forEach((t) => t.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  // ============================================================================
  // INPUT HANDLERS
  // ============================================================================

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.phase !== 'playing' || this.quizOpen) return;
    const code = e.code;
    this.keysHeld.add(code);
    if (code === 'KeyE' || code === 'KeyF' || code === 'Space') {
      if (!e.repeat) {
        this.interactQueued = true;
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  private handleBlur(): void {
    this.keysHeld.clear();
    this.isDragging = false;
  }

  private handlePointerDown(e: MouseEvent): void {
    if (this.phase !== 'playing' || this.quizOpen) return;
    schoolAudio.unlock();
    if (e.button === 0) {
      // Clicking directly while near a notebook opens it; otherwise enables drag/pointer lock look
      const near = this.findNearbyNotebook(3.2);
      if (near !== null && this.pointerLocked) {
        this.interactQueued = true;
        return;
      }
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      if (!this.pointerLocked) {
        this.requestPointerLock();
      }
    }
  }

  private handlePointerUp(): void {
    this.isDragging = false;
  }

  private handlePointerMove(e: MouseEvent): void {
    if (this.phase !== 'playing' || this.quizOpen || this.jumpscareActive) return;
    if (this.pointerLocked) {
      this.playerYaw -= e.movementX * 0.0024;
      this.playerPitch = THREE.MathUtils.clamp(
        this.playerPitch - e.movementY * 0.002,
        -0.55,
        0.55,
      );
    } else if (this.isDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.playerYaw -= dx * 0.0045;
      this.playerPitch = THREE.MathUtils.clamp(
        this.playerPitch - dy * 0.0035,
        -0.55,
        0.55,
      );
    }
  }

  private handlePointerLockChange(): void {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.callbacks.onPointerLockChange(this.pointerLocked);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // ============================================================================
  // SIMULATION & RENDER LOOP (GPU rAF / Software WebGL afterDraw)
  // ============================================================================

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max((now - this.lastTimeMs) / 1000, 0.001);
    this.lastTimeMs = now;

    // Sub-step physics in <= 0.05s slices so fast entities never tunnel through walls
    // while preserving real-time movement pace on software WebGL
    let remaining = Math.min(rawDt, 0.25);
    while (remaining > 0.0001) {
      const step = Math.min(remaining, 0.05);
      this.updateScene(step);
      remaining -= step;
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateScene(dt: number): void {
    // Animate floating spiral notebooks & water bottles
    const t = performance.now() * 0.001;
    for (const [num, group] of this.notebookMeshes.entries()) {
      if (!group.visible) continue;
      const pivot = group.getObjectByName('bookPivot');
      if (pivot) {
        pivot.rotation.y = t * 1.45 + num;
        pivot.position.y = 1.32 + Math.sin(t * 2.6 + num) * 0.09;
      }
    }
    for (const [id, group] of this.waterMeshes.entries()) {
      if (!group.visible) continue;
      group.rotation.y = t * 1.8 + id.length;
    }

    // Title Screen Live World Camera Tour gliding down Floor 1 Main Corridor framing the teacher & blue bunny
    if (this.phase === 'title') {
      this.titleTourTime += dt;
      const sway = Math.sin(this.titleTourTime * 0.32);
      const camX = (6.15 + sway * 0.95) * CELL_SIZE;
      const camZ = (3.1 + Math.cos(this.titleTourTime * 0.24) * 0.22) * CELL_SIZE;
      this.camera.position.set(camX, 1.75, camZ);
      _camLookTarget.set(
        this.teacherState.x - 0.5,
        1.48,
        this.teacherState.z - 0.15,
      );
      this.camera.lookAt(_camLookTarget);
      return;
    }

    if (this.phase !== 'playing') return;

    // Handle active jumpscare beat (0.55s dramatic camera lock on teacher before Game Over modal)
    if (this.jumpscareActive) {
      this.jumpscareTimer -= dt;
      this.cameraTrauma = 1.0;
      const shakeX = (Math.random() - 0.5) * 0.28;
      const shakeY = (Math.random() - 0.5) * 0.28;
      this.camera.position.set(
        this.playerX + shakeX,
        this.playerY + 1.62 + shakeY,
        this.playerZ,
      );
      _camLookTarget.set(
        this.teacherState.x,
        this.teacherState.y + 1.45,
        this.teacherState.z,
      );
      this.camera.lookAt(_camLookTarget);

      if (this.jumpscareTimer <= 0) {
        this.jumpscareActive = false;
        this.phase = 'gameover';
        this.exitPointerLock();
        this.callbacks.onGameOver(false, {
          notebooks: this.collectedNotebooks.size,
          elapsed: Math.round(this.elapsedSeconds),
          floor: this.playerFloor,
        });
      }
      return;
    }

    if (!this.quizOpen) {
      this.elapsedSeconds += dt;
      this.updatePlayer(dt);
      this.updateTeacher(dt);
      this.checkPickupsAndExits();
    }

    // Update FPS camera position & trauma shake
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.8);
    const shakeAmt = this.cameraTrauma * this.cameraTrauma * 0.08;
    const bobY = Math.sin(this.walkBobPhase) * 0.055;
    this.camera.position.set(
      this.playerX + (Math.random() - 0.5) * shakeAmt,
      this.playerY + 1.66 + bobY + (Math.random() - 0.5) * shakeAmt,
      this.playerZ,
    );
    this.camera.rotation.set(
      this.playerPitch + (Math.random() - 0.5) * shakeAmt * 0.5,
      this.playerYaw,
      0,
      'YXZ',
    );

    // Throttled HUD update (~10Hz) so React never reconciles at 60Hz
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    // Active parabolic vault arc over the 2nd-floor balcony railing down into the 1st-floor Pátio!
    if (this.vaultAnim) {
      this.vaultAnim.elapsed += dt;
      const p = Math.min(1, this.vaultAnim.elapsed / this.vaultAnim.duration);
      const ease = 1 - Math.pow(1 - p, 2);

      this.playerX = THREE.MathUtils.lerp(this.vaultAnim.startX, this.vaultAnim.endX, ease);
      this.playerZ = THREE.MathUtils.lerp(this.vaultAnim.startZ, this.vaultAnim.endZ, ease);

      // Smooth upward hop (+1.18m to clear the railing) followed by gravity drop down to Floor 1!
      const baseLineY = THREE.MathUtils.lerp(this.vaultAnim.startY, this.vaultAnim.endY, p * p);
      const hopArc = Math.sin(p * Math.PI) * 1.18;
      this.playerY = Math.max(0, baseLineY + hopArc);
      this.playerFloor = this.playerY >= FLOOR_HEIGHT * 0.5 ? 2 : 1;

      if (p >= 1) {
        this.playerX = this.vaultAnim.endX;
        this.playerY = this.vaultAnim.endY;
        this.playerZ = this.vaultAnim.endZ;
        this.playerFloor = 1;
        this.vaultAnim = null;
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.42);
        schoolAudio.playVaultLand();
        this.emitHud();
      }
      return;
    }

    // Keyboard smooth turning (Q/ArrowLeft & ArrowRight) alongside mouse & touch look
    const turnSpeed = 2.05;
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyQ')) {
      this.playerYaw += turnSpeed * dt;
    }
    if (this.keysHeld.has('ArrowRight')) {
      this.playerYaw -= turnSpeed * dt;
    }

    let moveForward = this.touchMoveY;
    let moveRight = this.touchMoveX;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveForward += 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveForward -= 1;
    if (this.keysHeld.has('KeyD')) moveRight += 1;
    if (this.keysHeld.has('KeyA')) moveRight -= 1;

    const inputMag = Math.hypot(moveForward, moveRight);
    const moving = inputMag > 0.08;
    const wantsSprint =
      moving &&
      (this.keysHeld.has('ShiftLeft') ||
        this.keysHeld.has('ShiftRight') ||
        this.touchSprint) &&
      this.stamina > 2;

    const inSafe = isInSafeZone(this.playerX, this.playerZ);

    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 24 * dt);
    } else {
      const regen = inSafe ? 28 : moving ? 9 : 18;
      this.stamina = Math.min(100, this.stamina + regen * dt);
    }

    if (moving) {
      const clampedMag = Math.min(1, inputMag);
      const speed = (wantsSprint ? 7.8 : 4.7) * clampedMag;
      _forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
      _right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));

      let vx = _forward.x * moveForward + _right.x * moveRight;
      let vz = _forward.z * moveForward + _right.z * moveRight;
      const len = Math.hypot(vx, vz);
      if (len > 0.001) {
        vx = (vx / len) * speed * dt;
        vz = (vz / len) * speed * dt;
      }

      const resolved = resolveCircleWallCollisions(
        this.playerX + vx,
        this.playerZ + vz,
        this.playerY,
        0.38,
        this.walls,
      );
      const movedDist = Math.hypot(resolved.x - this.playerX, resolved.z - this.playerZ);
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      const elev = computeGroundY(this.playerX, this.playerZ, this.playerY);
      this.playerY = elev.y;
      this.playerFloor = elev.floor;

      // Sync walk bob & footstep sound to real distance traveled
      this.walkBobPhase += movedDist * (wantsSprint ? 2.4 : 2.1);
      this.stepDistAccum += movedDist;
      if (this.stepDistAccum >= 2.2) {
        this.stepDistAccum = 0;
        schoolAudio.playFootstep(wantsSprint);
      }
    } else {
      this.walkBobPhase = THREE.MathUtils.damp(this.walkBobPhase, 0, 8, dt);
    }

    // Safe Zone enter sound feedback
    const nowSafe = isInSafeZone(this.playerX, this.playerZ);
    if (nowSafe && !this.wasInSafeZone) {
      schoolAudio.playSafeZoneEnter();
    }
    this.wasInSafeZone = nowSafe;

    // Edge-triggered notebook or balcony railing vault interaction
    if (this.interactQueued) {
      this.interactQueued = false;
      this.tryInteract();
    }
  }

  private updateTeacher(dt: number): void {
    stepTeacherAI(
      this.teacherState,
      dt,
      {
        x: this.playerX,
        y: this.playerY,
        z: this.playerZ,
        floor: this.playerFloor,
      },
      this.quizOpen,
      this.collectedNotebooks.size,
    );

    const dist = Math.hypot(
      this.teacherState.x - this.playerX,
      this.teacherState.z - this.playerZ,
    );
    const sameFloor = this.teacherState.floor === this.playerFloor;

    if (this.teacherState.justStepped) {
      schoolAudio.playTeacherStep(dist, sameFloor, this.teacherState.angerLevel);
      if (sameFloor && dist < 10) {
        this.cameraTrauma = Math.min(0.42, this.cameraTrauma + (1 - dist / 10) * 0.22);
      }
    }
    if (this.teacherState.justTelegraphed) {
      schoolAudio.playTeacherTelegraph();
    }

    // Position 2.5D teacher sprite with rhythmic bounce during stride
    const bounce = Math.abs(Math.sin(this.teacherState.bouncePhase)) * 0.14;
    this.teacherGroup.position.set(
      this.teacherState.x,
      this.teacherState.y + bounce,
      this.teacherState.z,
    );

    // Visual windup telegraph (crimson tint + floor ring during TELEGRAPH lunge windup)
    const auraMat = this.teacherAuraRing.material as THREE.MeshBasicMaterial;
    if (this.teacherState.mode === 'TELEGRAPH') {
      this.teacherSpriteMat.color.setHex(0xffb4b4);
      auraMat.opacity = 0.85;
      this.teacherAuraRing.scale.setScalar(1.18);
    } else {
      this.teacherSpriteMat.color.setHex(0xffffff);
      auraMat.opacity = 0.0;
    }

    // Check catch condition
    if (
      hasTeacherCaughtPlayer(
        this.teacherState,
        { x: this.playerX, y: this.playerY, z: this.playerZ },
        this.collectedNotebooks.size,
      )
    ) {
      this.jumpscareActive = true;
      this.jumpscareTimer = 0.55;
      schoolAudio.playJumpscare();
      this.emitHud();
    }
  }

  private checkPickupsAndExits(): void {
    // Auto-collect water bottles when walking close
    for (const w of STAMINA_PICKUPS) {
      if (this.pickedUpWaters.has(w.id)) continue;
      if (w.floor !== this.playerFloor) continue;
      if (Math.hypot(w.x - this.playerX, w.z - this.playerZ) < 1.5) {
        this.pickedUpWaters.add(w.id);
        const mesh = this.waterMeshes.get(w.id);
        if (mesh) mesh.visible = false;
        this.stamina = Math.min(100, this.stamina + 48);
        schoolAudio.playWaterPickup();
        this.emitHud();
      }
    }

    // Auto-trigger Victory when reaching either Floor 1 Exit Door after 7/7 notebooks!
    if (this.collectedNotebooks.size >= 7 && this.playerFloor === 1) {
      for (const exit of EXIT_DOORS) {
        if (Math.hypot(exit.x - this.playerX, exit.z - this.playerZ) < 2.3) {
          this.phase = 'gameover';
          this.exitPointerLock();
          schoolAudio.playVictoryFanfare();
          this.callbacks.onGameOver(true, {
            notebooks: this.collectedNotebooks.size,
            elapsed: Math.round(this.elapsedSeconds),
            floor: this.playerFloor,
          });
          return;
        }
      }
    }
  }

  private findNearbyNotebook(maxDist: number): number | null {
    for (const loc of NOTEBOOK_LOCATIONS) {
      if (this.collectedNotebooks.has(loc.notebookNumber)) continue;
      if (loc.floor !== this.playerFloor) continue;
      const dist = Math.hypot(loc.x - this.playerX, loc.z - this.playerZ);
      if (dist <= maxDist) {
        return loc.notebookNumber;
      }
    }
    return null;
  }

  private emitHud(): void {
    const room = getRoomAtWorldPos(this.playerX, this.playerZ);
    const inSafe = room !== null && room.isSafeZone;
    const roomName = room
      ? room.label
      : this.playerX >= 11 * CELL_SIZE
        ? 'Escada (1º ↔ 2º Andar)'
        : 'Corredor Principal';

    const nearbyNb = this.findNearbyNotebook(3.8);
    const nearbyRailing =
      !this.vaultAnim && nearbyNb === null
        ? findNearbyBalconyRailing(this.playerX, this.playerZ, this.playerFloor)
        : null;

    let interactPrompt: string | null = null;
    let interactKind: 'notebook' | 'vault' | null = null;
    if (nearbyNb !== null) {
      interactPrompt = `[E / Espaço] Pegar Caderno ${nearbyNb}`;
      interactKind = 'notebook';
    } else if (nearbyRailing !== null) {
      interactPrompt = 'Aperte E para pular';
      interactKind = 'vault';
    } else if (this.collectedNotebooks.size >= 7 && this.playerFloor === 2) {
      interactPrompt = 'Desça ao 1º Andar para a Saída!';
    }

    const dist = Math.hypot(
      this.teacherState.x - this.playerX,
      this.teacherState.z - this.playerZ,
    );
    const sameFloor = this.teacherState.floor === this.playerFloor;
    const activePursuit =
      this.teacherState.mode !== 'CALM' && !inSafe && sameFloor;
    const teacherDanger = activePursuit
      ? Math.max(0, Math.min(1, 1 - (dist - 2.0) / 14.0))
      : 0;

    this.callbacks.onHudUpdate({
      floor: this.playerFloor,
      roomName,
      inSafeZone: inSafe,
      stamina: Math.round(this.stamina),
      notebooksCollected: this.collectedNotebooks.size,
      collectedNumbers: Array.from(this.collectedNotebooks),
      exitsUnlocked: this.collectedNotebooks.size >= 7,
      teacherDanger,
      teacherAnger: this.teacherState.angerLevel,
      teacherFloor: this.teacherState.floor,
      teacherMode: this.teacherState.mode,
      interactPrompt,
      interactKind,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      teacherX: this.teacherState.x,
      teacherZ: this.teacherState.z,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      jumpscareActive: this.jumpscareActive,
    });
  }
}
