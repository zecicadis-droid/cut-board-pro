import { useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Vector3, type Group } from 'three';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { KitchenBoard } from '@/lib/kitchen';
import { clampOpening, OPENING, wallLength, WALL_THICKNESS, type OpeningKind, type Opening, type Room as RoomData, type WallId } from '@/lib/room';

RectAreaLightUniformsLib.init();

// Parket nacrtan u pregledniku: nema tudjih slika.
function parquet() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let row = 0; row < 8; row++) for (let x = -random() * 500; x < 1024;) {
    const length = 380 + random() * 320, tone = 44 + random() * 9;
    g.fillStyle = `hsl(31 38% ${tone}%)`;
    g.fillRect(x, row * 128, length, 128);
    for (let i = 0; i < 26; i++) { g.fillStyle = `hsl(28 35% ${tone - 6 - random() * 8}% / 0.28)`; g.fillRect(x, row * 128 + random() * 126, length, 1 + random() * 2); }
    g.fillStyle = 'rgb(70 45 25 / 0.35)'; g.fillRect(x, row * 128, 2, 128); g.fillRect(x, row * 128, length, 2);
    x += length;
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping; texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

const flag = { room: true };
const T = WALL_THICKNESS / 1000;

interface Props { boards: KitchenBoard[]; room: RoomData; moving: boolean; onOpening?: (kind: OpeningKind, opening: Opening) => void }

export default function Room({ boards, room, moving, onOpening }: Props) {
  const W = room.width / 1000, D = room.depth / 1000, H = room.height / 1000, x0 = room.x0 / 1000, back = -0.012;
  const floor = useMemo(() => { const t = parquet(); t.repeat.set(W / 1.6, D / 1.6); return t; }, [W, D]);
  // Pocetak svakog zida je njegov lijevi kraj gledano iznutra; lokalni +x ide uz zid, +z u prostoriju.
  const walls: Record<WallId, { origin: [number, number, number]; turn: number; along: Vector3; inward: Vector3 }> = {
    A: { origin: [x0, 0, back], turn: 0, along: new Vector3(1, 0, 0), inward: new Vector3(0, 0, 1) },
    B: { origin: [x0 + W, 0, back], turn: -Math.PI / 2, along: new Vector3(0, 0, 1), inward: new Vector3(-1, 0, 0) },
    C: { origin: [x0 + W, 0, back + D], turn: Math.PI, along: new Vector3(-1, 0, 0), inward: new Vector3(0, 0, -1) },
    D: { origin: [x0, 0, back + D], turn: Math.PI / 2, along: new Vector3(0, 0, -1), inward: new Vector3(1, 0, 0) },
  };
  const refs = useRef<Partial<Record<WallId, Group | null>>>({});
  const view = useMemo(() => new Vector3(), []);
  // Zid koji bi zaklonio pogled (gledan izvana) se sakrije.
  const [hidden, setHidden] = useState('');
  useFrame(({ camera }) => {
    camera.getWorldDirection(view);
    let next = '';
    for (const id of Object.keys(walls) as WallId[]) { const g = refs.current[id], shown = view.dot(walls[id].inward) < 0.05; if (g) g.visible = shown; if (!shown) next += id; }
    if (next !== hidden) setHidden(next);
  });
  const { invalidate } = useThree();
  const [drag, setDrag] = useState<{ kind: OpeningKind; pos: number }>();
  const posAt = (e: ThreeEvent<PointerEvent>, wall: WallId, kind: OpeningKind) => {
    const { origin, along, inward } = walls[wall], o = new Vector3(...origin), facing = e.ray.direction.dot(inward);
    // Pogled odozgo je paralelan sa zidom, pa se tada koristi vodoravna ravnina.
    const t = Math.abs(facing) > 0.2 ? o.clone().sub(e.ray.origin).dot(inward) / facing : (1 - e.ray.origin.y) / e.ray.direction.y;
    const s = e.ray.at(t, new Vector3()).sub(o).dot(along) * 1000 - OPENING[kind].w / 2;
    return clampOpening(room, kind, { wall, pos: Math.round(s / 10) * 10 }).pos;
  };
  const opening = (kind: OpeningKind) => {
    const chosen = clampOpening(room, kind, room[kind]), size = OPENING[kind], w = size.w / 1000, h = size.h / 1000;
    const pos = (drag?.kind === kind ? drag.pos : chosen.pos) / 1000;
    const handlers = moving ? {
      onPointerDown: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); (e.target as Element).setPointerCapture(e.pointerId); setDrag({ kind, pos: chosen.pos }); },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => { if (drag?.kind !== kind) return; setDrag({ kind, pos: posAt(e, chosen.wall, kind) }); invalidate(); },
      onPointerUp: () => { if (drag?.kind === kind) onOpening?.(kind, { wall: chosen.wall, pos: drag.pos }); setDrag(undefined); },
    } : {};
    return <group position={[pos + w / 2, size.y / 1000 + h / 2, -T / 2 + 0.012]} {...handlers}>
      <mesh userData={flag}><boxGeometry args={[w, h, T]} />{kind === 'window'
        ? <meshStandardMaterial color="#bfd8ee" emissive="#cfe4f7" emissiveIntensity={0.7} />
        : <meshStandardMaterial color="#b08a62" roughness={0.6} />}</mesh>
      {[[0, h / 2, w + 0.08, 0.06], [-w / 2, 0, 0.06, h], [w / 2, 0, 0.06, h], ...(kind === 'window' ? [[0, -h / 2, w + 0.08, 0.06], [0, 0, 0.04, h]] : [])].map(([x, y, fw, fh], i) => <mesh key={i} position={[x, y, 0.01]} userData={flag}><boxGeometry args={[fw, fh, T]} /><meshStandardMaterial color="#fafafa" roughness={0.4} /></mesh>)}
      {kind === 'door' && <mesh position={[w / 2 - 0.1, 0, T / 2 + 0.03]} userData={flag}><sphereGeometry args={[0.028, 12, 12]} /><meshStandardMaterial color="#9ea3ab" metalness={0.9} roughness={0.3} /></mesh>}
    </group>;
  };
  // LED traka ispod donjeg reda gornjih korpusa.
  const uppers = boards.filter(b => b.role === 'body' && b.label.includes('dno') && /G\d|gornji/.test(b.label) && b.position[1] < 1800);
  const labels: [WallId, number, number][] = [['A', x0 + W / 2, back - T - 0.18], ['B', x0 + W + T + 0.18, back + D / 2], ['C', x0 + W / 2, back + D + T + 0.18], ['D', x0 - T - 0.18, back + D / 2]];
  return <group>
    <mesh rotation-x={-Math.PI / 2} position={[x0 + W / 2, -0.015, back + D / 2]} receiveShadow userData={{ floor: true, room: true }}><planeGeometry args={[W, D]} /><meshStandardMaterial map={floor} roughness={0.55} /></mesh>
    {(Object.keys(walls) as WallId[]).map(id => {
      const length = wallLength(room, id) / 1000;
      return <group key={id} ref={g => { refs.current[id] = g; }} position={walls[id].origin} rotation-y={walls[id].turn}>
        <mesh position={[length / 2, H / 2, -T / 2]} receiveShadow userData={flag}><boxGeometry args={[length + 2 * T, H, T]} /><meshStandardMaterial color="#ece7de" roughness={0.95} /></mesh>
        {(['window', 'door'] as const).filter(k => room[k].wall === id).map(k => <group key={k}>{opening(k)}</group>)}
      </group>;
    })}
    {labels.map(([id, x, z]) => <Html key={id} position={[x, hidden.includes(id) ? 0 : H + 0.12, z]} center zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#161922] text-xs font-bold text-white">{id}</span></Html>)}
    {uppers.map(b => {
      const [x, y, z] = b.position.map(v => v / 1000), turn = b.rotation ?? 0, w = b.size[0] / 1000, under = y - b.size[1] / 2000;
      return <group key={`led-${b.id}`} position={[x, under - 0.006, z]} rotation-y={turn}>
        <mesh position={[0, 0, -0.07]} userData={room}><boxGeometry args={[w, 0.008, 0.02]} /><meshStandardMaterial color="#fff3d6" emissive="#ffd9a0" emissiveIntensity={2.5} /></mesh>
        <rectAreaLight width={w} height={0.08} intensity={5} color="#ffd9a0" position={[0, -0.01, -0.06]} rotation-x={-Math.PI / 2} />
      </group>;
    })}
  </group>;
}
