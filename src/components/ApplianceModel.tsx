import { Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Box3, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Vector3, type Material } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Materijal se bira po nazivu dijela u modelu.
const MATERIALS: Record<string, Material> = {
  steel: new MeshPhysicalMaterial({ color: '#c9ccd1', metalness: 0.92, roughness: 0.3, clearcoat: 0.25, envMapIntensity: 1.35 }),
  chrome: new MeshStandardMaterial({ color: '#eef0f3', metalness: 1, roughness: 0.12, envMapIntensity: 1.5 }),
  glass: new MeshPhysicalMaterial({ color: '#0a0b0d', metalness: 0.2, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.68, depthWrite: false, envMapIntensity: 1.6 }),
  smoked: new MeshPhysicalMaterial({ color: '#15181c', metalness: 0.2, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.45, depthWrite: false }),
  dark: new MeshStandardMaterial({ color: '#2b2f36', metalness: 0.4, roughness: 0.55 }),
  display: new MeshStandardMaterial({ color: '#020305', emissive: '#7fd0ff', emissiveIntensity: 0.07, roughness: 0.04, metalness: 0.4 }),
};
export type ModelName = 'fridge' | 'oven' | 'hob' | 'hood';

// Umanjeni modeli iz public/models, razvuceni na gabarit uredjaja.
function Loaded({ name, size }: { name: ModelName; size: [number, number, number] }) {
  const { scene } = useGLTF(`/models/${name}.glb`, false, false);
  const { object, scale, lift } = useMemo(() => {
    const object = scene.clone(true);
    object.traverse(child => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry = toCreasedNormals(mesh.geometry, 0.6);
      mesh.material = MATERIALS[mesh.name] ?? MATERIALS[mesh.parent?.name ?? ''] ?? MATERIALS.steel;
      mesh.castShadow = true;
    });
    const box = new Box3().setFromObject(object).getSize(new Vector3());
    // Ploca i napa zadrzavaju proporcije; napi dimnjak ulazi u ormaric iznad.
    const flat = name === 'hob' || name === 'hood', k = size[0] / box.x;
    const scale: [number, number, number] = flat ? [k, k, size[2] / box.z] : [k, size[1] / box.y, size[2] / box.z];
    const lift = name === 'hob' ? -size[1] / 2 + (box.y * k) / 2 - 0.05 : name === 'hood' ? size[1] / 2 - (box.y * k) / 2 + 0.39 : 0;
    return { object, scale, lift };
  }, [scene, name, size[0], size[1], size[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <primitive object={object} scale={scale} position-y={lift} />;
}
export default function ApplianceModel(props: { name: ModelName; size: [number, number, number] }) {
  return <Suspense fallback={null}><Loaded {...props} /></Suspense>;
}
