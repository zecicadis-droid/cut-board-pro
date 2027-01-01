import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { CanvasTexture, Object3D, RepeatWrapping, SRGBColorSpace } from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { KitchenBoard } from '@/lib/kitchen';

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
  texture.wrapS = texture.wrapT = RepeatWrapping; texture.repeat.set(18, 18); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

const room = { room: true };
function Wall({ width, position, turn = 0 }: { width: number; position: [number, number, number]; turn?: number }) {
  // Vidljiv samo iznutra, pa nikad ne zaklanja namjestaj.
  return <mesh position={position} rotation-y={turn} receiveShadow userData={room}><planeGeometry args={[width, 2.6]} /><meshStandardMaterial color="#ece7de" roughness={0.95} /></mesh>;
}

export default function Room({ boards, center, size, window: withWindow }: { boards: KitchenBoard[]; center: number[]; size: number[]; window: boolean }) {
  const floor = useMemo(parquet, []);
  // Prozor se vidi samo kad se zid gleda iznutra.
  const pane = useRef<Group>(null);
  useFrame(({ camera }) => { if (pane.current) pane.current.visible = camera.position.x > center[0] - size[0] / 2 - 0.9; });
  const back = center[2] - size[2] / 2 - 0.012, left = center[0] - size[0] / 2 - 0.9, right = center[0] + size[0] / 2 + 0.01;
  const depth = Math.max(3.2, size[2] + 1.4), width = right - left;
  // LED traka ispod donjeg reda gornjih korpusa.
  const uppers = boards.filter(b => b.role === 'body' && b.label.includes('dno') && /G\d|gornji/.test(b.label) && b.position[1] < 1800);
  return <group>
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.015, 0]} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial map={floor} roughness={0.55} /></mesh>
    <Wall width={width} position={[left + width / 2, 1.3, back]} />
    <Wall width={depth} position={[left, 1.3, back + depth / 2]} turn={Math.PI / 2} />
    <Wall width={depth} position={[right, 1.3, back + depth / 2]} turn={-Math.PI / 2} />
    {withWindow && <group ref={pane} position={[left + 0.01, 1.45, back + 1.5]} rotation-y={Math.PI / 2}>
      <mesh userData={room}><planeGeometry args={[1.3, 1.25]} /><meshStandardMaterial color="#bfd8ee" emissive="#cfe4f7" emissiveIntensity={0.75} /></mesh>
      {[[0, 0.645, 1.38, 0.05], [0, -0.645, 1.38, 0.08], [-0.665, 0, 0.05, 1.34], [0.665, 0, 0.05, 1.34], [0, 0, 0.04, 1.25]].map(([x, y, w, h], i) => <mesh key={i} position={[x, y, 0.025]} castShadow userData={room}><boxGeometry args={[w, h, 0.05]} /><meshStandardMaterial color="#fafafa" roughness={0.4} /></mesh>)}
    </group>}
    {uppers.map(b => {
      const [x, y, z] = b.position.map(v => v / 1000), turn = b.rotation ?? 0, w = b.size[0] / 1000, under = y - b.size[1] / 2000;
      const light = new Object3D();
      light.position.set(x, 0, z);
      return <group key={`led-${b.id}`} position={[x, under - 0.006, z]} rotation-y={turn}>
        <mesh position={[0, 0, -0.07]} userData={room}><boxGeometry args={[w, 0.008, 0.02]} /><meshStandardMaterial color="#fff3d6" emissive="#ffd9a0" emissiveIntensity={2.5} /></mesh>
        <rectAreaLight width={w} height={0.08} intensity={5} color="#ffd9a0" position={[0, -0.01, -0.06]} rotation-x={-Math.PI / 2} />
      </group>;
    })}
  </group>;
}
