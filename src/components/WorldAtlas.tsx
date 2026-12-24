"use client";

export const ROOM_PATH = [
  { id: 1, x: 18, y: 88 },
  { id: 2, x: 38, y: 80 },
  { id: 3, x: 62, y: 84 },
  { id: 4, x: 78, y: 70 },
  { id: 5, x: 58, y: 60 },
  { id: 6, x: 32, y: 54 },
  { id: 7, x: 22, y: 40 },
  { id: 8, x: 46, y: 34 },
  { id: 9, x: 70, y: 26 },
  { id: 10, x: 50, y: 12 },
];

export const WORLD_SPOTS = [
  { id: 1, x: 49.4, y: 94.6 },
  { id: 2, x: 50.3, y: 86.2 },
  { id: 3, x: 54.6, y: 75.6 },
  { id: 4, x: 50.0, y: 64.8 },
  { id: 5, x: 48.5, y: 54.8 },
  { id: 6, x: 50.4, y: 45.2 },
  { id: 7, x: 48.2, y: 35.4 },
  { id: 8, x: 50.3, y: 25.2 },
  { id: 9, x: 50.4, y: 15.6 },
  { id: 10, x: 50.0, y: 6.2 },
];

export const DAILY_SPOT = { x: 72.0, y: 85.9 };

const PATH_POINTS = ROOM_PATH.map((spot) => `${spot.x},${spot.y}`).join(" ");

export function RoomAtlas({ world }: { world: number }) {
  const safe = Math.max(1, Math.min(10, world));
  return (
    <>
      <img className="world-map world-paint" src={`/game/room-map-${safe}.jpg`} alt="" />
      <svg className="world-map room-trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline points={PATH_POINTS} fill="none" stroke="#3a2410" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
        <polyline points={PATH_POINTS} fill="none" stroke="#f0d090" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={PATH_POINTS} fill="none" stroke="#fff6d8" strokeWidth="0.55" strokeDasharray="1.6 1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </>
  );
}
