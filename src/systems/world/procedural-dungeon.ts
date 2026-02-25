/**
 * Procedural Dungeon Generator
 * 
 * Generates dungeons with swarm-focused encounters:
 * - Horde rooms (many weak enemies)
 * - Ambush chambers (triggered spawns)
 * - Arena rooms (survive waves)
 * - Nest rooms (enemy generators)
 * - Trap rooms (environmental hazards)
 */

export const enum RoomType {
  Empty = 0,
  Entrance = 1,
  Exit = 2,
  Combat = 3,
  Horde = 4,        // Swarm room
  Ambush = 5,       // Triggered spawns
  Arena = 6,        // Wave survival
  Nest = 7,         // Enemy spawner
  Trap = 8,         // Hazard room
  Treasure = 9,
  Boss = 10,
  Shrine = 11,
}

export interface Room {
  id: number;
  type: RoomType;
  x: number;
  y: number;
  width: number;
  height: number;
  connections: number[];
  cleared: boolean;
  visited: boolean;
  
  // Swarm-specific
  spawnPoints: { x: number; y: number; type: string; count: number }[];
  hazardIds: number[];
  waveConfig?: {
    waves: number;
    enemiesPerWave: number;
    spawnInterval: number;
    currentWave: number;
  };
  nestSpawner?: {
    maxEnemies: number;
    spawnRate: number;
    spawnTimer: number;
  };
}

export interface Dungeon {
  id: string;
  name: string;
  floor: number;
  rooms: Map<number, Room>;
  width: number;
  height: number;
  currentRoom: number;
  theme: 'crypt' | 'cave' | 'ruins' | 'dungeon';
  difficulty: number;
}

// Configuration
const DUNGEON_CONFIG = {
  minRooms: 8,
  maxRooms: 20,
  roomMinSize: 120,
  roomMaxSize: 250,
  corridorWidth: 40,
  
  // Swarm room weights (higher = more swarm-focused)
  roomWeights: {
    [RoomType.Combat]: 20,
    [RoomType.Horde]: 25,      // Swarm!
    [RoomType.Ambush]: 15,     // Triggered swarm
    [RoomType.Arena]: 10,      // Wave survival
    [RoomType.Nest]: 8,        // Continuous spawn
    [RoomType.Trap]: 12,       // Hazards + enemies
    [RoomType.Treasure]: 5,
    [RoomType.Shrine]: 5,
  },
};

// Enemy types by swarm size
const SWARM_TYPES = {
  small: ['bat', 'rat', 'spider'],           // Fast, weak
  medium: ['goblin', 'skeleton', 'zombie'],  // Standard
  large: ['orc', 'ogre', 'troll'],           // Tough
  flying: ['bat', 'harpy', 'imp'],           // Aerial swarm
};

let activeDungeon: Dungeon | null = null;
let nextRoomId = 1;

/**
 * Generate a new dungeon
 */
export function generateDungeon(
  floor: number = 1,
  theme: Dungeon['theme'] = 'dungeon'
): Dungeon {
  const roomCount = Math.min(
    DUNGEON_CONFIG.maxRooms,
    DUNGEON_CONFIG.minRooms + Math.floor(floor * 1.5)
  );
  
  const dungeon: Dungeon = {
    id: `dungeon_${Date.now()}`,
    name: generateDungeonName(theme, floor),
    floor,
    rooms: new Map(),
    width: 2000,
    height: 2000,
    currentRoom: 0,
    theme,
    difficulty: 1 + (floor - 1) * 0.2,
  };
  
  // Generate rooms using cellular automata approach
  generateRoomLayout(dungeon, roomCount);
  
  // Place special rooms
  placeEntranceAndExit(dungeon);
  placeBossRoom(dungeon);
  
  // Populate rooms with swarm encounters
  populateSwarmRooms(dungeon);
  
  activeDungeon = dungeon;
  nextRoomId = 1;
  
  return dungeon;
}

function generateDungeonName(theme: string, floor: number): string {
  const prefixes = ['Dark', 'Cursed', 'Forgotten', 'Ancient', 'Twisted'];
  const types: Record<string, string[]> = {
    crypt: ['Crypt', 'Catacombs', 'Tombs', 'Graveyard'],
    cave: ['Caverns', 'Depths', 'Abyss', 'Warrens'],
    ruins: ['Ruins', 'Remnants', 'Fallen City', 'Wreckage'],
    dungeon: ['Dungeon', 'Prison', 'Cells', 'Oubliette'],
  };
  
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const type = types[theme][Math.floor(Math.random() * types[theme].length)];
  return `The ${prefix} ${type} - Floor ${floor}`;
}

function generateRoomLayout(dungeon: Dungeon, count: number): void {
  const rooms: Room[] = [];
  const maxAttempts = 100;
  let attempts = 0;
  
  while (rooms.length < count && attempts < maxAttempts) {
    attempts++;
    
    const width = DUNGEON_CONFIG.roomMinSize + Math.random() * 
      (DUNGEON_CONFIG.roomMaxSize - DUNGEON_CONFIG.roomMinSize);
    const height = DUNGEON_CONFIG.roomMinSize + Math.random() * 
      (DUNGEON_CONFIG.roomMaxSize - DUNGEON_CONFIG.roomMinSize);
    
    const x = Math.random() * (dungeon.width - width);
    const y = Math.random() * (dungeon.height - height);
    
    // Check overlap with existing rooms
    let overlaps = false;
    for (const room of rooms) {
      if (rectsOverlap(x, y, width, height, room.x, room.y, room.width, room.height, 20)) {
        overlaps = true;
        break;
      }
    }
    
    if (!overlaps) {
      const roomType = selectRoomType();
      rooms.push({
        id: nextRoomId++,
        type: roomType,
        x, y, width, height,
        connections: [],
        cleared: false,
        visited: false,
        spawnPoints: [],
        hazardIds: [],
      });
    }
  }
  
  // Store rooms
  for (const room of rooms) {
    dungeon.rooms.set(room.id, room);
  }
  
  // Connect rooms with corridors
  connectRooms(dungeon);
}

function rectsOverlap(
  x1: number, y1: number, w1: number, h1: number,
  x2: number, y2: number, w2: number, h2: number,
  padding: number = 0
): boolean {
  return !(x1 + w1 + padding < x2 || x2 + w2 + padding < x1 ||
           y1 + h1 + padding < y2 || y2 + h2 + padding < y1);
}

function selectRoomType(): RoomType {
  const weights = DUNGEON_CONFIG.roomWeights;
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  
  for (const [type, weight] of Object.entries(weights)) {
    roll -= weight;
    if (roll <= 0) return parseInt(type) as RoomType;
  }
  
  return RoomType.Combat;
}

function connectRooms(dungeon: Dungeon): void {
  const rooms = Array.from(dungeon.rooms.values());
  
  // Use minimum spanning tree with some extra connections
  const connected = new Set<number>([rooms[0].id]);
  const unconnected = new Set<number>(rooms.slice(1).map(r => r.id));
  
  while (unconnected.size > 0) {
    let bestDist = Infinity;
    let bestPair: [number, number] | null = null;
    
    for (const connectedId of connected) {
      const room1 = dungeon.rooms.get(connectedId)!;
      for (const unconnectedId of unconnected) {
        const room2 = dungeon.rooms.get(unconnectedId)!;
        const dist = roomDistance(room1, room2);
        if (dist < bestDist) {
          bestDist = dist;
          bestPair = [connectedId, unconnectedId];
        }
      }
    }
    
    if (bestPair) {
      const [id1, id2] = bestPair;
      dungeon.rooms.get(id1)!.connections.push(id2);
      dungeon.rooms.get(id2)!.connections.push(id1);
      connected.add(id2);
      unconnected.delete(id2);
    }
  }
  
  // Add some extra connections for loops
  for (const room of rooms) {
    for (const other of rooms) {
      if (room.id !== other.id && !room.connections.includes(other.id)) {
        if (Math.random() < 0.1 && roomDistance(room, other) < 300) {
          room.connections.push(other.id);
          other.connections.push(room.id);
        }
      }
    }
  }
}

function roomDistance(r1: Room, r2: Room): number {
  const dx = (r1.x + r1.width / 2) - (r2.x + r2.width / 2);
  const dy = (r1.y + r1.height / 2) - (r2.y + r2.height / 2);
  return Math.sqrt(dx * dx + dy * dy);
}

function placeEntranceAndExit(dungeon: Dungeon): void {
  const rooms = Array.from(dungeon.rooms.values());
  
  // Find rooms furthest apart
  let maxDist = 0;
  let entrance = rooms[0];
  let exit = rooms[0];
  
  for (const r1 of rooms) {
    for (const r2 of rooms) {
      const dist = roomDistance(r1, r2);
      if (dist > maxDist) {
        maxDist = dist;
        entrance = r1;
        exit = r2;
      }
    }
  }
  
  entrance.type = RoomType.Entrance;
  exit.type = RoomType.Exit;
}

function placeBossRoom(dungeon: Dungeon): void {
  const rooms = Array.from(dungeon.rooms.values())
    .filter(r => r.type !== RoomType.Entrance && r.type !== RoomType.Exit);
  
  if (rooms.length > 0) {
    // Furthest room from entrance becomes boss room
    const entrance = Array.from(dungeon.rooms.values()).find(r => r.type === RoomType.Entrance)!;
    const bossRoom = rooms.reduce((furthest, room) => 
      roomDistance(room, entrance) > roomDistance(furthest, entrance) ? room : furthest
    );
    bossRoom.type = RoomType.Boss;
  }
}

function populateSwarmRooms(dungeon: Dungeon): void {
  for (const room of dungeon.rooms.values()) {
    populateRoom(room, dungeon.difficulty);
  }
}

function populateRoom(room: Room, difficulty: number): void {
  // Room center position - room center is not used directly
  room.x + room.width / 2;
  room.y + room.height / 2;
  
  switch (room.type) {
    case RoomType.Horde:
      // Many weak enemies
      populateHordeRoom(room, difficulty);
      break;
      
    case RoomType.Ambush:
      // Enemies hidden, triggered on entry
      populateAmbushRoom(room, difficulty);
      break;
      
    case RoomType.Arena:
      // Wave-based combat
      populateArenaRoom(room, difficulty);
      break;
      
    case RoomType.Nest:
      // Continuous enemy spawn
      populateNestRoom(room, difficulty);
      break;
      
    case RoomType.Trap:
      // Hazards + some enemies
      populateTrapRoom(room, difficulty);
      break;
      
    case RoomType.Combat:
      // Standard enemy group
      populateCombatRoom(room, difficulty);
      break;
      
    case RoomType.Boss:
      populateBossRoom(room, difficulty);
      break;
  }
}

function populateHordeRoom(room: Room, difficulty: number): void {
  const enemyCount = Math.floor(15 + difficulty * 5);
  const types = SWARM_TYPES.small;
  
  for (let i = 0; i < enemyCount; i++) {
    const angle = (i / enemyCount) * Math.PI * 2;
    const dist = 30 + Math.random() * (Math.min(room.width, room.height) * 0.3);
    
    room.spawnPoints.push({
      x: room.x + room.width / 2 + Math.cos(angle) * dist,
      y: room.y + room.height / 2 + Math.sin(angle) * dist,
      type: types[Math.floor(Math.random() * types.length)],
      count: 1,
    });
  }
}

function populateAmbushRoom(room: Room, difficulty: number): void {
  // Enemies spawn from hidden positions when player enters
  const ambushPoints = 4;
  const enemiesPerPoint = Math.floor(3 + difficulty * 2);
  
  for (let i = 0; i < ambushPoints; i++) {
    const angle = (i / ambushPoints) * Math.PI * 2 + Math.PI / 4;
    const dist = Math.min(room.width, room.height) * 0.35;
    
    room.spawnPoints.push({
      x: room.x + room.width / 2 + Math.cos(angle) * dist,
      y: room.y + room.height / 2 + Math.sin(angle) * dist,
      type: SWARM_TYPES.medium[Math.floor(Math.random() * SWARM_TYPES.medium.length)],
      count: enemiesPerPoint,
      // These would be triggered, not immediate
    });
  }
}

function populateArenaRoom(room: Room, difficulty: number): void {
  room.waveConfig = {
    waves: Math.floor(3 + difficulty),
    enemiesPerWave: Math.floor(5 + difficulty * 3),
    spawnInterval: 2,
    currentWave: 0,
  };
  
  // Initial spawn points around the edges
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const dist = Math.min(room.width, room.height) * 0.4;
    
    room.spawnPoints.push({
      x: room.x + room.width / 2 + Math.cos(angle) * dist,
      y: room.y + room.height / 2 + Math.sin(angle) * dist,
      type: SWARM_TYPES.small[Math.floor(Math.random() * SWARM_TYPES.small.length)],
      count: 0, // Spawned in waves
    });
  }
}

function populateNestRoom(room: Room, difficulty: number): void {
  room.nestSpawner = {
    maxEnemies: Math.floor(8 + difficulty * 4),
    spawnRate: Math.max(1, 5 - difficulty * 0.5),
    spawnTimer: 0,
  };
  
  // Nest spawners at corners
  for (let i = 0; i < 4; i++) {
    const x = room.x + (i % 2 === 0 ? 30 : room.width - 30);
    const y = room.y + (i < 2 ? 30 : room.height - 30);
    
    room.spawnPoints.push({
      x, y,
      type: SWARM_TYPES.small[0],
      count: 0, // Spawned continuously
    });
  }
}

function populateTrapRoom(_room: Room, _difficulty: number): void {
  // Spawned via environmental hazards system
  // Would integrate with hazard spawner
}

function populateCombatRoom(room: Room, difficulty: number): void {
  const groupCount = Math.floor(2 + difficulty);
  
  for (let i = 0; i < groupCount; i++) {
    const angle = (i / groupCount) * Math.PI * 2;
    const dist = 40 + Math.random() * 30;
    
    room.spawnPoints.push({
      x: room.x + room.width / 2 + Math.cos(angle) * dist,
      y: room.y + room.height / 2 + Math.sin(angle) * dist,
      type: SWARM_TYPES.medium[Math.floor(Math.random() * SWARM_TYPES.medium.length)],
      count: Math.floor(2 + difficulty),
    });
  }
}

function populateBossRoom(room: Room, difficulty: number): void {
  // Boss + minions
  room.spawnPoints.push({
    x: room.x + room.width / 2,
    y: room.y + room.height / 2,
    type: 'boss',
    count: 1,
  });
  
  // Surrounding minions
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const dist = 60;
    
    room.spawnPoints.push({
      x: room.x + room.width / 2 + Math.cos(angle) * dist,
      y: room.y + room.height / 2 + Math.sin(angle) * dist,
      type: SWARM_TYPES.medium[Math.floor(Math.random() * SWARM_TYPES.medium.length)],
      count: Math.floor(2 + difficulty),
    });
  }
}

/**
 * Get current dungeon
 */
export function getActiveDungeon(): Dungeon | null {
  return activeDungeon;
}

/**
 * Enter a room
 */
export function enterRoom(roomId: number): Room | null {
  if (!activeDungeon) return null;
  
  const room = activeDungeon.rooms.get(roomId);
  if (room) {
    room.visited = true;
    activeDungeon.currentRoom = roomId;
  }
  
  return room || null;
}

/**
 * Get room by ID
 */
export function getRoom(roomId: number): Room | undefined {
  return activeDungeon?.rooms.get(roomId);
}

/**
 * Mark room as cleared
 */
export function clearRoom(roomId: number): void {
  const room = activeDungeon?.rooms.get(roomId);
  if (room) room.cleared = true;
}

/**
 * Get dungeon completion percentage
 */
export function getDungeonProgress(): number {
  if (!activeDungeon) return 0;
  
  const rooms = Array.from(activeDungeon.rooms.values());
  const cleared = rooms.filter(r => r.cleared).length;
  return cleared / rooms.length;
}

/**
 * Clear dungeon data
 */
export function clearDungeon(): void {
  activeDungeon = null;
  nextRoomId = 1;
}
