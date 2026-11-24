import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Color, DataTexture, RepeatWrapping, RGBAFormat, SRGBColorSpace, type Group, type Texture } from 'three';
import { boardBounds, type KitchenBoard } from '@/lib/kitchen';

export interface KitchenPalette { stage: string; body: string; front: string; back: string; counter: string; floor: string; light: string; fill: string; grain: string }
interface Props { boards: KitchenBoard[]; length: number; fronts: boolean; frontView: boolean; reset: number; palette: KitchenPalette; onReady: () => void; doorsOpen?: boolean }

// Deterministic surface grain, generated locally with no external texture requests.
function useGrain(palette: KitchenPalette) {
  const texture = useMemo(() => {
    const data = new Uint8Array(128 * 128 * 4);
    const base = new Color(palette.light);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const value = 0.94 + Math.sin(x * 2.1 + Math.sin(y * 0.07) * 2) * 0.025 + ((x * 13 + y * 7) % 17) / 600;
      const i = (y * 128 + x) * 4;
      data[i] = base.r * value * 255; data[i + 1] = base.g * value * 255; data[i + 2] = base.b * value * 255; data[i + 3] = 255;
    }
    const result = new DataTexture(data, 128, 128, RGBAFormat);
    result.colorSpace = SRGBColorSpace;
    result.wrapS = result.wrapT = RepeatWrapping;
    result.repeat.set(3, 2);
    result.needsUpdate = true;
    return result;
  }, [palette.light]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Panel({ board, palette, texture, doorsOpen }: { board: KitchenBoard; palette: KitchenPalette; texture: Texture; doorsOpen: boolean }) {
  const pivot = useRef<Group>(null);
  const [open, setOpen] = useState(doorsOpen);
  const { invalidate } = useThree();
  useEffect(() => { setOpen(doorsOpen); invalidate(); }, [doorsOpen, invalidate]);
  const side = board.hinge === 'right' ? 1 : -1;
  const offset = board.hinge ? side * board.size[0] / 2000 : 0;
  useFrame((_, delta) => {
    if (!pivot.current || !board.hinge) return;
    const target = open ? side * Math.PI / 2 : 0;
    const distance = target - pivot.current.rotation.y;
    if (Math.abs(distance) < 0.001) { pivot.current.rotation.y = target; return; }
    pivot.current.rotation.y += distance * (1 - Math.exp(-12 * Math.min(delta, 0.05)));
    invalidate();
  });
  return <group position={board.position.map(v => v / 1000) as [number, number, number]} rotation-y={board.rotation ?? 0}>
    <group position-x={offset} ref={pivot}>
      <mesh position-x={-offset} castShadow receiveShadow onClick={board.hinge ? e => { e.stopPropagation(); setOpen(v => !v); invalidate(); } : undefined}>
        <boxGeometry args={[board.size[0] / 1000, board.size[1] / 1000, board.size[2] / 1000]} />
        <meshStandardMaterial color={palette[board.role]} map={texture} roughness={board.role === 'counter' ? 0.45 : 0.72} />
      </mesh>
    </group>
  </group>;
}

function Drawing({ boards, fronts, frontView, reset, palette, onReady, doorsOpen = false }: Props) {
  const texture = useGrain(palette);
  const { camera, size, invalidate } = useThree();
  const bounds = useMemo(() => boardBounds(boards), [boards]);
  const [cx, cy, cz] = bounds.center;
  const signaled = useRef(false);
  useEffect(() => {
    const span = Math.max(bounds.size[0], bounds.size[2]);
    camera.position.set(frontView ? cx : cx + span * 0.65, frontView ? cy : cy + 2.5, cz + span * 1.2 + 3);
    camera.lookAt(cx, cy, cz);
    if ('zoom' in camera) { camera.zoom = Math.min(size.width / (bounds.size[0] + bounds.size[2] * 0.65 + 1.3), size.height / (bounds.size[1] + bounds.size[2] * 0.5 + 1.2)); camera.updateProjectionMatrix(); }
    invalidate();
  }, [camera, size.width, size.height, bounds, cx, cy, cz, frontView, reset, invalidate]);
  useFrame(() => {
    if (signaled.current) return;
    signaled.current = true;
    requestAnimationFrame(onReady);
  });
  return <>
    <color attach="background" args={[palette.stage]} />
    <ambientLight intensity={0.65} />
    <directionalLight position={[3, 6, 5]} intensity={2.5} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-normalBias={0.04} />
    <Environment resolution={64}>
      <Lightformer intensity={2} color={palette.light} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
      <Lightformer intensity={1} color={palette.fill} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
    </Environment>
    <group>
      {boards.filter(b => fronts || b.role !== 'front').map(board => <Panel key={`${reset}-${board.id}`} board={board} palette={palette} texture={texture} doorsOpen={doorsOpen} />)}
    </group>
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.015, 0]} receiveShadow>
      <planeGeometry args={[30, 20]} /><meshStandardMaterial color={palette.floor} map={texture} roughness={0.95} />
    </mesh>
    <OrbitControls key={`${frontView}-${reset}`} makeDefault target={bounds.center} enableDamping={false} enablePan minZoom={10} maxZoom={450} maxPolarAngle={Math.PI / 2 - 0.02} />
  </>;
}

export default function KitchenScene(props: Props) {
  return <Canvas orthographic shadows frameloop="demand" dpr={[1, 1.5]} camera={{ position: [3, 2.8, 6], zoom: 110, near: 0.1, far: 100 }} gl={{ antialias: true }}>
    <Drawing {...props} />
  </Canvas>;
}