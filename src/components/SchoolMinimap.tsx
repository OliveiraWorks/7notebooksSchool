import {
  CELL_SIZE,
  EXIT_DOORS,
  FLOOR_ROOMS,
  NOTEBOOK_LOCATIONS,
} from '../game/schoolMap';

interface SchoolMinimapProps {
  floor: 1 | 2;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  teacherX: number;
  teacherZ: number;
  teacherFloor: 1 | 2;
  teacherAnger: number;
  collectedNumbers: number[];
  exitsUnlocked: boolean;
  expanded?: boolean;
}

/**
 * Architectural blueprint minimap matching the exact reference map layout
 * identically for both 1st and 2nd floors.
 */
export function SchoolMinimap({
  floor,
  playerX,
  playerZ,
  playerYaw,
  teacherX,
  teacherZ,
  teacherFloor,
  teacherAnger,
  collectedNumbers,
  exitsUnlocked,
  expanded = false,
}: SchoolMinimapProps) {
  const scale = 12; // 14*12 = 168 wide, 10*12 = 120 tall
  const collectedSet = new Set(collectedNumbers);
  const pgx = playerX / CELL_SIZE;
  const pgz = playerZ / CELL_SIZE;
  const tgx = teacherX / CELL_SIZE;
  const tgz = teacherZ / CELL_SIZE;

  // Player heading angle in SVG coords (Three.js forward is (-sin(yaw), -cos(yaw)))
  const angleDeg = (-playerYaw * 180) / Math.PI;

  return (
    <div
      className="rounded border-2 border-[#b9ad8e] bg-[#14231d]/94 p-2.5 shadow-lg max-w-[calc(100vw-1.5rem)]"
      style={{ width: expanded ? 320 : 224 }}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 whitespace-nowrap text-[10px] font-bold uppercase tracking-wider text-[#d9d2bf]">
        <span>{floor}º Andar</span>
        <span className="text-[#86efac]">
          {floor === 2 ? 'Grade [E] · Safe' : 'Pátio · Safe'}
        </span>
      </div>
      <svg
        viewBox="-4 -4 176 128"
        className="w-full h-auto block"
        aria-label={`Mapa do ${floor}º andar`}
      >
        {/* Rooms 1-6, Corridors, Pátio / Open Balcony Atrium, and Bathrooms */}
        {FLOOR_ROOMS.map((room) => {
          const rx = room.bounds.x0 * scale;
          const ry = room.bounds.z0 * scale;
          const rw = (room.bounds.x1 - room.bounds.x0) * scale;
          const rh = (room.bounds.z1 - room.bounds.z0) * scale;
          const isPatio = room.kind === 'patio';
          const isOpenBalconyVoid = isPatio && floor === 2;

          const fill = room.isSafeZone
            ? '#14532d'
            : isOpenBalconyVoid
              ? '#0d1713'
              : isPatio
                ? '#375242'
                : room.kind === 'corridor'
                  ? '#2e453b'
                  : '#1e322a';
          const stroke = room.isSafeZone
            ? '#4ade80'
            : isOpenBalconyVoid
              ? '#fbbf24'
              : '#9eb0a6';

          return (
            <g key={room.id}>
              <rect
                x={rx}
                y={ry}
                width={rw}
                height={rh}
                fill={fill}
                stroke={stroke}
                strokeWidth={isOpenBalconyVoid ? '1.8' : '1.4'}
                strokeDasharray={isOpenBalconyVoid ? '3 2' : undefined}
              />
              {room.kind === 'classroom' && (
                <text
                  x={rx + 4}
                  y={ry + 9.5}
                  textAnchor="start"
                  fill="#d9d2bf"
                  fontSize="7.8"
                  fontWeight="700"
                >
                  {room.shortLabel}
                </text>
              )}
              {isPatio && (
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 + 2.5}
                  textAnchor="middle"
                  fill={isOpenBalconyVoid ? '#fde047' : '#dcfce7'}
                  fontSize="6.6"
                  fontWeight="800"
                >
                  {isOpenBalconyVoid ? 'GRADE [E]' : 'PÁTIO'}
                </text>
              )}
              {room.isSafeZone && (
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 + 2.5}
                  textAnchor="middle"
                  fill="#bbf7d0"
                  fontSize="6.5"
                  fontWeight="700"
                >
                  SAFE
                </text>
              )}
            </g>
          );
        })}

        {/* East Stairwell Wing ("subida ao 2° andar") — 2 horizontal lanes */}
        <rect
          x={11 * scale}
          y={2 * scale}
          width={3 * scale}
          height={1 * scale}
          fill="#78350f"
          stroke="#fbbf24"
          strokeWidth="1.2"
        />
        <rect
          x={11 * scale}
          y={3 * scale}
          width={3 * scale}
          height={1 * scale}
          fill="#5c280b"
          stroke="#fbbf24"
          strokeWidth="1.2"
        />
        <text
          x={12.5 * scale}
          y={2.65 * scale}
          textAnchor="middle"
          fill="#fef3c7"
          fontSize="5.8"
          fontWeight="700"
        >
          {floor === 1 ? '↑ 2º' : '↓ 1º'}
        </text>

        {/* Remaining Notebooks on the current floor */}
        {NOTEBOOK_LOCATIONS.filter(
          (nb) => nb.floor === floor && !collectedSet.has(nb.notebookNumber),
        ).map((nb) => (
          <g key={nb.notebookNumber}>
            <circle
              cx={(nb.x / CELL_SIZE) * scale}
              cy={(nb.z / CELL_SIZE) * scale}
              r="3.8"
              fill="#facc15"
              stroke="#14231d"
              strokeWidth="1"
            />
          </g>
        ))}

        {/* Floor 1 Exit markers when unlocked */}
        {floor === 1 &&
          EXIT_DOORS.map((ex) => (
            <rect
              key={ex.id}
              x={(ex.x / CELL_SIZE) * scale - 6}
              y={10 * scale - 2.5}
              width="12"
              height="4.5"
              rx="1"
              fill={exitsUnlocked ? '#22c55e' : '#991b1b'}
              stroke="#ffffff"
              strokeWidth="0.7"
            />
          ))}

        {/* Teacher blip only when on same floor & actively hunting */}
        {teacherFloor === floor && teacherAnger > 0 && (
          <circle
            cx={tgx * scale}
            cy={tgz * scale}
            r="4.2"
            fill="#ef4444"
            stroke="#fef2f2"
            strokeWidth="1.1"
          />
        )}

        {/* Player directional chevron */}
        <g transform={`translate(${pgx * scale}, ${pgz * scale}) rotate(${angleDeg})`}>
          <polygon
            points="0,-5.2 4,4.2 0,2.2 -4,4.2"
            fill="#38bdf8"
            stroke="#0c1914"
            strokeWidth="1"
          />
        </g>
      </svg>
    </div>
  );
}
