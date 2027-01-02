import type { Room as RoomData, Opening, OpeningKind } from '@/lib/room';
import Room from '@/components/Room';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type ThreeEvent, Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Edges, Environment, Html, Lightformer, Line, OrbitControls } from '@react-three/drei';
import PhotoRender from '@/components/PhotoRender';
import { type Camera, type Scene, Vector3, type CanvasTexture, type Group, type Object3D } from 'three';
import { boardBounds, type KitchenBoard, type Appliance } from '@/lib/kitchen';
import FurnitureAppliances from './FurnitureAppliances';
import { PanelSurface, useDecorMap } from './PanelSurface';
import { textureResolution } from '@/lib/decor-appearance';
import { useIsMobile } from '@/hooks/use-mobile';

export interface KitchenPalette { stage: string; body: string; front: string; back: string; counter: string; floor: string; light: string; fill: string; grain: string; metal: string; glass: string; porcelain: string; wall: string }
type Point = [number, number, number];
// Hvata ugao ili ivicu ploce ako je klik blizu (40 mm po osi).
function snap(object: Object3D, point: Vector3, size: KitchenBoard['size']): Point {
  const local = object.worldToLocal(point.clone());
  (['x', 'y', 'z'] as const).forEach((axis, i) => { const half = size[i] / 2000; if (half - Math.abs(local[axis]) < 0.04) local[axis] = Math.sign(local[axis] || 1) * half; });
  return object.localToWorld(local).toArray() as Point;
}
function Dimension({ from, to, text, color = '#f97316' }: { from: Point; to: Point; text?: string; color?: string }) {
  const mm = text ?? `${Math.round(new Vector3(...from).distanceTo(new Vector3(...to)) * 1000)} mm`;
  return <>
    <Line points={[from, to]} color={color} lineWidth={1.5} depthTest={false} />
    <Html position={from.map((v, i) => (v + to[i]) / 2) as Point} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <span className="whitespace-nowrap rounded bg-[#161922] px-1.5 py-0.5 text-[11px] font-semibold text-[#f8fafc]" style={{ border: `1px solid ${color}` }}>{mm}</span>
    </Html>
  </>;
}
type View = 'iso' | 'front' | 'top' | 'left';
const VIEWS: [View, string, string][] = [['iso', '3D', 'Perspektiva'], ['front', 'Sprijeda', 'Pogled sprijeda'], ['top', 'Odozgo', 'Pogled odozgo'], ['left', 'Lijevo', 'Pogled slijeva']];
interface Props {
  room?: RoomData;
  onOpening?: (kind: OpeningKind, opening: Opening) => void;
  movable?: string[]; // moduli reda A koji se mogu prevlaciti
  onReorder?: (moduleId: string, index: number) => void;
  onIsland?: (dx: number, dz: number) => void; // pomak otoka u mm
  presentation?: boolean; // cista slika za AI render: bez kota, linija i X-Raya
  boards: KitchenBoard[]; length: number; fronts: boolean; frontView: boolean; reset: number; palette: KitchenPalette; onReady: () => void; doorsOpen?: boolean; appliances?: Appliance[]; materials: { body: string; bodyName: string; front: string; frontName: string }; decorTextures?: Record<string, string> }

function Panel({ board, palette, texture, material, doorsOpen, cutout, onToggle, xray, selected, onSelect, spread, onGrab }: { onGrab?: (e: ThreeEvent<PointerEvent>) => void; spread: Point; xray: boolean; selected: boolean; onSelect: (point: Point) => void; board: KitchenBoard; palette: KitchenPalette; texture?: CanvasTexture; material: { id: string; name: string }; doorsOpen: boolean; cutout?: Appliance; onToggle: () => void }) {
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
  return <group position={board.position.map((v, i) => v / 1000 + spread[i]) as [number, number, number]} rotation-y={board.rotation ?? 0}>
    <group position-x={offset} ref={pivot}>
      {cutout ? <group>{(() => {
        const [W, H, D] = board.size, [cw, , cd] = cutout.size, turn = board.rotation ?? 0;
        const dx = cutout.position[0] - board.position[0], dz = cutout.position[2] - board.position[2];
        const sx = dx * Math.cos(turn) - dz * Math.sin(turn), sz = dx * Math.sin(turn) + dz * Math.cos(turn);
        const back = D / 2 + sz - cd / 2, front = D / 2 - sz - cd / 2, left = W / 2 + sx - cw / 2, right = W / 2 - sx - cw / 2;
        return [[W, H, back, 0, -D / 2 + back / 2], [W, H, front, 0, D / 2 - front / 2], [left, H, cd, -W / 2 + left / 2, sz], [right, H, cd, W / 2 - right / 2, sz]].filter(p => p[0] > 0 && p[2] > 0);
      })().map(([w,h,d,x,z],i)=><mesh key={i} position={[x/1000,0,z/1000]} castShadow receiveShadow><PanelSurface board={{...board,size:[w,h,d]}} map={texture} id={material.id} name={material.name}/></mesh>)}</group> : <mesh position-x={-offset} castShadow receiveShadow onPointerDown={onGrab} onClick={e => { e.stopPropagation(); if (e.delta < 6) onSelect(snap(e.eventObject, e.point, board.size)); }} onDoubleClick={e => { e.stopPropagation(); if (board.hinge || board.motion) { onToggle(); invalidate(); } }}>
        {xray ? <><boxGeometry args={board.size.map(v => v / 1000) as [number, number, number]} /><meshStandardMaterial color={selected ? '#f97316' : '#60a5fa'} transparent opacity={selected ? 0.55 : 0.12} depthWrite={false} /></> : <PanelSurface board={board} map={texture} id={material.id} name={material.name} />}
        <Edges threshold={15} color={selected ? '#f97316' : xray ? '#93c5fd' : '#8b8f99'} lineWidth={selected ? 3 : 0.7} />
      </mesh>}
      {board.handle === 'jpull' && <mesh position={[-offset, board.size[1] / 2000 - 0.012, board.size[2] / 2000 + 0.001]}><boxGeometry args={[board.size[0] / 1000 - 0.004, 0.02, 0.003]} /><meshStandardMaterial color="#4a4d55" roughness={0.6} /></mesh>}
      {board.role === 'front' && !board.handle && (board.hinge || board.motion) && <mesh position={[board.hinge ? -offset-side*board.size[0]/2500 : 0,0,board.size[2]/2000+0.012]}><boxGeometry args={[board.motion==='drawer'?0.12:0.012,board.motion==='drawer'?0.012:0.12,0.018]}/><meshStandardMaterial color={palette.metal} metalness={0.9} roughness={0.25}/></mesh>}
    </group>
  </group>;
}

function Drawing({ room, onOpening, onIsland, moving, movable, onReorder, explode, dimensions, points, hidden, view, xray, selectedId, onSelect, boards, fronts, reset, palette, onReady, doorsOpen = false, appliances = [], materials, decorTextures }: Props & { view: View; xray: boolean; selectedId?: string; onSelect: (b: KitchenBoard, point: Point) => void; explode: boolean; dimensions: boolean; points: Point[]; hidden: string[]; moving: boolean }) {
  const mobile = useIsMobile();
  const resolution = textureResolution(mobile);
  const bodyMap = useDecorMap(materials.body, materials.bodyName, decorTextures?.[materials.body], resolution);
  const frontMap = useDecorMap(materials.front, materials.frontName, decorTextures?.[materials.front], resolution);
  const backMap = useDecorMap('kitchen-back', 'HDF leđa', undefined, resolution);
  const counterMap = useDecorMap('kitchen-counter', 'Beton tamni', undefined, resolution);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  useEffect(() => setToggled({}), [doorsOpen, reset]);
  const { camera, size, invalidate } = useThree();
  const [drag, setDrag] = useState<{ id: string; from: number; dx: number; fromZ: number; dz: number }>();
  // Presjek zrake pokazivaca s prednjom ravninom namjestaja daje polozaj po sirini.
  const floorAt = (e: ThreeEvent<PointerEvent>) => { const k = (0.5 - e.ray.origin.y) / (e.ray.direction.y || -1e-6); return [e.ray.origin.x + e.ray.direction.x * k, e.ray.origin.z + e.ray.direction.z * k]; };
  const xAt = (e: ThreeEvent<PointerEvent>) => { const k = (0.58 - e.ray.origin.z) / (e.ray.direction.z || 1e-6); return e.ray.origin.x + e.ray.direction.x * k; };
  const bounds = useMemo(() => boardBounds(boards), [boards]);
  const [cx, cy, cz] = bounds.center;
  const signaled = useRef(false);
  useEffect(() => {
    // Kadar obuhvata cijelu prostoriju.
    const [w, h, d] = room ? [room.width / 1000 + 0.4, bounds.size[1], room.depth / 1000 + 0.4] : bounds.size, far = Math.max(w, d) * 1.2 + 4;
    const [tx, tz] = room ? [(room.x0 + room.width / 2) / 1000, room.depth / 2000] : [cx, cz];
    const directions: Record<View, [number, number, number]> = { iso: boards.some(b => b.label.includes('slijepi')) ? [-0.55, 0.42, 0.72] : [0.38, 0.28, 0.88], front: [0, 0, 1], top: [0, 1, 0.0001], left: [-1, 0, 0] };
    const out = new Vector3(...directions[view]).normalize();
    camera.position.set(tx, cy, tz).addScaledVector(out, far);
    camera.lookAt(tx, cy, tz);
    const right = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    let across = 0, tall = 0;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const corner = new Vector3((sx * w) / 2, (sy * h) / 2, (sz * d) / 2);
      across = Math.max(across, Math.abs(corner.dot(right)) * 2); tall = Math.max(tall, Math.abs(corner.dot(up)) * 2);
    }
    if ('zoom' in camera) { camera.zoom = Math.min(size.width / (across + 0.35), size.height / (tall + 0.6)); camera.updateProjectionMatrix(); }
    invalidate();
  }, [camera, size.width, size.height, bounds, cx, cy, cz, view, reset, invalidate, room?.width, room?.depth, room?.x0]);
  useFrame(() => {
    if (signaled.current) return;
    signaled.current = true;
    requestAnimationFrame(onReady);
  });
  return <>
    <color attach="background" args={['#e7eaee']} />
    <ambientLight intensity={0.5} />
    <hemisphereLight args={[palette.light, palette.floor, 0.8]} />
    <directionalLight position={[cx - 3, 7, cz + 5]} intensity={2} castShadow shadow-mapSize={mobile ? [512, 512] : [1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-normalBias={0.012} shadow-bias={-0.0002} shadow-radius={4} />
    <Environment resolution={64}>
      <Lightformer intensity={2} color={palette.light} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
      <Lightformer intensity={1} color={palette.fill} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
    </Environment>
    <group>
      {boards.filter(b => (fronts || b.role !== 'front') && !hidden.includes(b.id)).map(board => {
        const key = board.motionGroup ?? board.id;
        const material = board.role === 'body' ? {id:materials.body,name:materials.bodyName} : board.role === 'front' ? {id:materials.front,name:materials.frontName} : {id:`kitchen-${board.role}`,name:board.role==='counter'?'Beton tamni':'HDF leđa'};
        const map = board.role === 'body' ? bodyMap : board.role === 'front' ? frontMap : board.role === 'back' ? backMap : counterMap;
        return <Panel key={`${reset}-${board.id}`} board={board} palette={palette} material={material} texture={map} xray={xray} selected={board.id === selectedId} onSelect={point => onSelect(board, point)} onGrab={moving && (movable?.includes(board.moduleId) || board.moduleId.startsWith('O')) ? e => { e.stopPropagation(); (e.target as Element).setPointerCapture(e.pointerId); setDrag({ id: board.moduleId, from: board.moduleId.startsWith('O') ? floorAt(e)[0] : xAt(e), dx: 0, fromZ: floorAt(e)[1], dz: 0 }); } : undefined} spread={(drag?.id.startsWith('O') && board.moduleId.startsWith('O') ? [drag.dx, 0, drag.dz] : drag?.id === board.moduleId ? [drag.dx, 0, 0.05] : explode ? board.position.map((v, i) => (v / 1000 - bounds.center[i]) * 0.4) : [0, 0, 0]) as Point} doorsOpen={toggled[key] ? !doorsOpen : doorsOpen} onToggle={()=>setToggled(prev=>({...prev,[key]:!prev[key]}))} cutout={board.role === 'counter' ? appliances.find(a => { if (a.type !== 'sink') return false; const turn = board.rotation ?? 0, dx = a.position[0] - board.position[0], dz = a.position[2] - board.position[2]; return Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)) < board.size[0] / 2 && Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn)) < board.size[2] / 2; }) : undefined} />;
      })}
      {/* Gola profil stoji na korpusu i ne pomjera se s vratima. */}
      {!explode && fronts && boards.filter(b => b.handle === 'gola' && !hidden.includes(b.id)).map(b => <group key={`gola-${b.id}`} position={b.position.map(v => v / 1000) as Point} rotation-y={b.rotation ?? 0}>
        <mesh position={[0, b.size[1] / 2000 + 0.018, -0.012]}><boxGeometry args={[b.size[0] / 1000 + 0.003, 0.03, 0.016]} /><meshStandardMaterial color="#8d9299" metalness={0.85} roughness={0.35} /></mesh>
      </group>)}
      {!explode && appliances.map(a=><FurnitureAppliances key={a.id} appliance={a} palette={palette}/>)}
    </group>
    {room && <Room boards={boards} room={room} moving={moving} onOpening={onOpening} />}
    <ContactShadows position={[cx, -0.008, cz]} scale={Math.max(bounds.size[0], bounds.size[2]) + 2} opacity={0.55} blur={2} far={1.5} frames={1} key={`${boards.length}-${bounds.size.join()}`} />
    {/* Zid i zidna obloga iza svake radne ploce (samo prikaz, nije u krojnoj listi). */}
    {boards.filter(b => b.role === 'counter' && !b.label.includes('otoka')).map(b => {
      const turn = b.rotation ?? 0, [x, y, z] = b.position.map(v => v / 1000), half = b.size[2] / 2000, length = b.size[0] / 1000;
      const bx = x - Math.sin(turn) * half, bz = z - Math.cos(turn) * half, splash = Math.max(0.1, 1.45 - y - 0.019);
      return <group key={`wall-${b.id}`} position={[bx, 0, bz]} rotation-y={turn}>
        <mesh position={[0, y + 0.019 + splash / 2, -0.004]} receiveShadow userData={{ room: true }}><planeGeometry args={[length, splash]} /><meshStandardMaterial color="#cfc9bd" roughness={0.3} /></mesh>
      </group>;
    })}
    {dimensions && !explode && (() => {
      const [w, h, d] = bounds.size, x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
      return <>
        <Dimension from={[x0, y1 + 0.15, z1]} to={[x1, y1 + 0.15, z1]} />
        {view !== 'top' && <Dimension from={[x1 + 0.15, y0, z1]} to={[x1 + 0.15, y1, z1]} />}
        {view !== 'front' && <Dimension from={[x0 - 0.15, y0, z0]} to={[x0 - 0.15, y0, z1]} />}
      </>;
    })()}
    {points.map((p, i) => <mesh key={i} position={p} renderOrder={10}><sphereGeometry args={[0.018, 12, 12]} /><meshBasicMaterial color="#10b981" depthTest={false} /></mesh>)}
    {points.length === 2 && <Dimension from={points[0]} to={points[1]} color="#10b981" />}
    {drag && <mesh visible={false} onPointerMove={e => setDrag(d => d && (d.id.startsWith('O') ? { ...d, dx: floorAt(e)[0] - d.from, dz: floorAt(e)[1] - d.fromZ } : { ...d, dx: xAt(e) - d.from }))}
      onPointerUp={e => {
        if (drag.id.startsWith('O')) { onIsland?.(Math.round((floorAt(e)[0] - drag.from) * 1000), Math.round((floorAt(e)[1] - drag.fromZ) * 1000)); setDrag(undefined); return; }
        const centre = (id: string) => { const own = boards.filter(b => b.moduleId === id && b.position[1] < 900); return own.reduce((s, b) => s + b.position[0], 0) / (own.length || 1) / 1000; };
        const target = centre(drag.id) + xAt(e) - drag.from;
        if (Math.abs(xAt(e) - drag.from) > 0.05) onReorder?.(drag.id, (movable ?? []).filter(id => id !== drag.id && centre(id) < target).length);
        setDrag(undefined);
      }} position={drag.id.startsWith('O') ? [cx, 1.2, cz] : [cx, cy, 1.5]} rotation-x={drag.id.startsWith('O') ? -Math.PI / 2 : 0}><planeGeometry args={[40, 40]} /><meshBasicMaterial /></mesh>}
    <OrbitControls enabled={!moving} key={`${view}-${reset}`} makeDefault target={bounds.center} enableDamping={false} enablePan minZoom={10} maxZoom={450} maxPolarAngle={Math.PI / 2} />
  </>;
}

export default function KitchenScene(props: Props) {
  const mobile = useIsMobile();
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(props.frontView ? 'front' : 'iso');
  const [xray, setXray] = useState(false);
  const [picked, setPicked] = useState<string>();
  const [fit, setFit] = useState(0);
  const [moving, setMoving] = useState(false);
  const [more, setMore] = useState(false);
  const three = useRef<() => { scene: Scene; camera: Camera }>();
  const [photo, setPhoto] = useState<{ scene: Scene; camera: Camera; samples: number }>();
  const startPhoto = (samples: number) => { const state = three.current?.(); if (state) { setXray(false); setExplode(false); setPhoto({ scene: state.scene, camera: state.camera, samples }); } };
  const [explode, setExplode] = useState(false);
  const [dimensions, setDimensions] = useState(true);
  const [measuring, setMeasuring] = useState(false);
  const [points, setPoints] = useState<Point[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => setPoints([]), [props.boards, props.doorsOpen, explode]);
  const selected = props.boards.find(b => b.id === picked);
  const total = useMemo(() => boardBounds(props.boards).size.map(v => Math.round(v * 1000)), [props.boards]);
  const chip = (active = false) => `min-h-8 rounded-lg border px-2 text-[11px] sm:min-h-9 sm:px-3 sm:text-xs font-medium ${active ? 'border-[#f97316] bg-[#f97316] text-black' : 'border-[#232735] bg-[#161922]/90 text-[#f8fafc] hover:border-[#f97316]'}`;
  const fullscreen = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void host.current?.requestFullscreen?.(); };
  return <div ref={host} className="relative h-full w-full bg-[#e9e7e2]">
    <Canvas onCreated={state => { three.current = state.get; }} orthographic shadows="soft" frameloop="demand" dpr={mobile ? 1 : [1, 1.5]} camera={{ position: [3, 2.8, 6], zoom: 110, near: 0.1, far: 100 }} gl={{ antialias: true, preserveDrawingBuffer: true }} onPointerMissed={() => setPicked(undefined)}>
      <Drawing {...props} reset={props.reset * 1000 + fit} view={view} xray={xray && !props.presentation} selectedId={props.presentation ? undefined : picked} explode={explode && !props.presentation} dimensions={dimensions && !props.presentation} moving={moving} points={props.presentation ? [] : points} hidden={hidden}
        onSelect={(b, point) => { if (measuring) setPoints(p => p.length === 1 ? [p[0], point] : [point]); else setPicked(b.id); }} />
    </Canvas>
    <div className="absolute left-2 right-2 top-2 flex flex-wrap gap-1">
      {VIEWS.map(([id, text, label]) => <button key={id} type="button" aria-label={label} aria-pressed={view === id} className={chip(view === id)} onClick={() => { setView(id); setFit(v => v + 1); }}>{text}</button>)}
      {props.movable && <button type="button" aria-pressed={moving} className={chip(moving)} onClick={() => { setMoving(v => !v); setMeasuring(false); if (props.boards.some(b => b.moduleId.startsWith('O'))) setView('top'); setExplode(false); }}>Pomjeri</button>}
      <button type="button" className={chip()} onClick={() => setFit(v => v + 1)}>Uklopi</button>
      <button type="button" aria-expanded={more} className={chip(more)} onClick={() => setMore(v => !v)}>Više alata</button>
      {more && <>
      <button type="button" aria-pressed={xray} className={chip(xray)} onClick={() => setXray(v => !v)}>X-Ray</button>
      <button type="button" aria-pressed={dimensions} className={chip(dimensions)} onClick={() => setDimensions(v => !v)}>Kote</button>
      <button type="button" aria-pressed={measuring} className={chip(measuring)} onClick={() => { setMeasuring(v => !v); setPoints([]); setPicked(undefined); }}>Mjeri</button>
      <button type="button" aria-pressed={explode} className={chip(explode)} onClick={() => setExplode(v => !v)}>Rastavi</button>
      <button type="button" className={chip()} onClick={fullscreen}>Puni ekran</button>
      <button type="button" className={chip()} disabled={xray || explode} title="Brzi pregled" onClick={() => startPhoto(48)}>Foto: brzo</button>
      <button type="button" className={chip()} disabled={xray || explode} title="Fina slika, traje duže" onClick={() => startPhoto(200)}>Foto: fino</button>
      {selected && <button type="button" className={chip()} onClick={() => { setHidden(h => [...h, selected.id]); setPicked(undefined); }}>Sakrij dio</button>}
      {hidden.length > 0 && <button type="button" className={chip()} onClick={() => setHidden([])}>Prikaži sve ({hidden.length})</button>}
      </>}
    </div>
    <div data-info="" className={`pointer-events-none absolute bottom-2 left-2 max-w-[70%] ${selected || measuring ? '' : 'hidden sm:block'} rounded-lg border border-[#232735] bg-[#161922]/90 px-3 py-2 text-xs text-[#f8fafc]`} aria-live="polite">
      {measuring ? <>{points.length === 1 ? 'Kliknite drugu tačku.' : 'Kliknite dvije tačke. Uglovi i ivice se hvataju sami.'}</> : selected ? <><b className="text-[#f97316]">{selected.label}</b><br />{selected.length} × {selected.width} × {selected.thickness} mm (gotova mjera)</> : <>Ukupno: Š {total[0]} · V {total[1]} · D {total[2]} mm<br />Klik bira dio, dvoklik otvara frontu.</>}
    </div>
    {photo && <PhotoRender {...photo} onClose={() => setPhoto(undefined)} />}
  </div>;
}
