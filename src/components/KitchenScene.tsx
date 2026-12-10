import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { type CanvasTexture, type Group } from 'three';
import { boardBounds, type KitchenBoard, type Appliance } from '@/lib/kitchen';
import FurnitureAppliances from './FurnitureAppliances';
import { PanelSurface, useDecorMap } from './PanelSurface';
import { textureResolution } from '@/lib/decor-appearance';
import { useIsMobile } from '@/hooks/use-mobile';

export interface KitchenPalette { stage: string; body: string; front: string; back: string; counter: string; floor: string; light: string; fill: string; grain: string; metal: string; glass: string; porcelain: string; wall: string }
interface Props { boards: KitchenBoard[]; length: number; fronts: boolean; frontView: boolean; reset: number; palette: KitchenPalette; onReady: () => void; doorsOpen?: boolean; appliances?: Appliance[]; materials: { body: string; bodyName: string; front: string; frontName: string }; decorTextures?: Record<string, string> }

function Panel({ board, palette, texture, material, doorsOpen, cutout, onToggle }: { board: KitchenBoard; palette: KitchenPalette; texture?: CanvasTexture; material: { id: string; name: string }; doorsOpen: boolean; cutout?: Appliance; onToggle: () => void }) {
  const pivot = useRef<Group>(null);
  const open = doorsOpen;
  const { invalidate } = useThree();
  const reducedMotion = useRef(false);
  useEffect(() => { reducedMotion.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }, []);
  useEffect(() => { invalidate(); }, [doorsOpen, invalidate]);
  const side = board.hinge === 'right' ? 1 : -1;
  const offset = board.hinge ? side * board.size[0] / 2000 : 0;
  useFrame((_, delta) => {
    if (!pivot.current) return;
    if (board.motion) {
      const axis = board.motion === 'drawer' ? 'z' : 'x';
      const target = open ? board.motion === 'drawer' ? 0.35 : (board.motionSign ?? 1) * (board.size[0] / 1000 - 0.03) : 0;
      const distance = target - pivot.current.position[axis];
      if (reducedMotion.current) { pivot.current.position[axis] = target; return; }
      if (Math.abs(distance) < 0.001) { pivot.current.position[axis] = target; return; }
      pivot.current.position[axis] += distance * (1 - Math.exp(-12 * Math.min(delta, 0.05))); invalidate(); return;
    }
    if (!board.hinge) return;
    const target = open ? side * Math.PI / 2 : 0;
    const distance = target - pivot.current.rotation.y;
    if (reducedMotion.current) { pivot.current.rotation.y = target; return; }
    if (Math.abs(distance) < 0.001) { pivot.current.rotation.y = target; return; }
    pivot.current.rotation.y += distance * (1 - Math.exp(-12 * Math.min(delta, 0.05)));
    invalidate();
  });
  return <group position={board.position.map(v => v / 1000) as [number, number, number]} rotation-y={board.rotation ?? 0}>
    <group position-x={offset} ref={pivot}>
      {cutout ? <group>{[
        [board.size[0], board.size[1], (board.size[2]-cutout.size[2])/2, 0, (board.size[2]+cutout.size[2])/4],
        [board.size[0], board.size[1], (board.size[2]-cutout.size[2])/2, 0, -(board.size[2]+cutout.size[2])/4],
        [(board.size[0]-cutout.size[0])/2,board.size[1],cutout.size[2],(board.size[0]+cutout.size[0])/4,0],
        [(board.size[0]-cutout.size[0])/2,board.size[1],cutout.size[2],-(board.size[0]+cutout.size[0])/4,0]
      ].map(([w,h,d,x,z],i)=><mesh key={i} position={[x/1000,0,z/1000]} castShadow receiveShadow><PanelSurface board={{...board,size:[w,h,d]}} map={texture} id={material.id} name={material.name}/></mesh>)}</group> : <mesh position-x={-offset} castShadow receiveShadow onClick={board.hinge || board.motion ? e => { e.stopPropagation(); onToggle(); invalidate(); } : undefined}>
        <PanelSurface board={board} map={texture} id={material.id} name={material.name} />
      </mesh>}
      {board.role === 'front' && (board.hinge || board.motion) && <mesh position={[board.hinge ? -offset-side*board.size[0]/2500 : 0,0,board.size[2]/2000+0.012]}><boxGeometry args={[board.motion==='drawer'?0.12:0.012,board.motion==='drawer'?0.012:0.12,0.018]}/><meshStandardMaterial color={palette.metal} metalness={0.9} roughness={0.25}/></mesh>}
    </group>
  </group>;
}

function Drawing({ boards, fronts, frontView, reset, palette, onReady, doorsOpen = false, appliances = [], materials, decorTextures }: Props) {
  const mobile = useIsMobile();
  const resolution = textureResolution(mobile);
  const bodyMap = useDecorMap(materials.body, materials.bodyName, decorTextures?.[materials.body], resolution);
  const frontMap = useDecorMap(materials.front, materials.frontName, decorTextures?.[materials.front], resolution);
  const backMap = useDecorMap('kitchen-back', 'HDF leđa', undefined, resolution);
  const counterMap = useDecorMap('kitchen-counter', 'Beton tamni', undefined, resolution);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  useEffect(() => setToggled({}), [doorsOpen, reset]);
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
    <ambientLight intensity={0.5} />
    <hemisphereLight args={[palette.light, palette.floor, 0.8]} />
    <directionalLight position={[cx - 3, 7, cz + 5]} intensity={2} castShadow shadow-mapSize={mobile ? [512, 512] : [1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-normalBias={0.012} shadow-bias={-0.0002} shadow-radius={4} />
    <Environment resolution={64}>
      <Lightformer intensity={2} color={palette.light} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
      <Lightformer intensity={1} color={palette.fill} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
    </Environment>
    <group>
      {boards.filter(b => fronts || b.role !== 'front').map(board => {
        const key = board.motionGroup ?? board.id;
        const material = board.role === 'body' ? {id:materials.body,name:materials.bodyName} : board.role === 'front' ? {id:materials.front,name:materials.frontName} : {id:`kitchen-${board.role}`,name:board.role==='counter'?'Beton tamni':'HDF leđa'};
        const map = board.role === 'body' ? bodyMap : board.role === 'front' ? frontMap : board.role === 'back' ? backMap : counterMap;
        return <Panel key={`${reset}-${board.id}`} board={board} palette={palette} material={material} texture={map} doorsOpen={toggled[key] ? !doorsOpen : doorsOpen} onToggle={()=>setToggled(prev=>({...prev,[key]:!prev[key]}))} cutout={board.role==='counter' ? appliances.find(a=>a.id===board.moduleId && (a.type==='sink'||a.type==='hob')) : undefined} />;
      })}
      {appliances.map(a=><FurnitureAppliances key={a.id} appliance={a} palette={palette}/>)}
    </group>
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.015, 0]} receiveShadow>
      <planeGeometry args={[30, 30]} /><meshStandardMaterial color={palette.floor} roughness={0.95} />
    </mesh>
    <mesh position={[cx, 3, cz - bounds.size[2] / 2 - 0.25]} receiveShadow><planeGeometry args={[30, 6]} /><meshStandardMaterial color={palette.wall} roughness={0.9} /></mesh>
    <OrbitControls key={`${frontView}-${reset}`} makeDefault target={bounds.center} enableDamping={false} enablePan minZoom={10} maxZoom={450} maxPolarAngle={Math.PI / 2 - 0.02} />
  </>;
}

export default function KitchenScene(props: Props) {
  const mobile = useIsMobile();
  return <Canvas orthographic shadows="soft" frameloop="demand" dpr={mobile ? 1 : [1, 1.5]} camera={{ position: [3, 2.8, 6], zoom: 110, near: 0.1, far: 100 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
    <Drawing {...props} />
  </Canvas>;
}