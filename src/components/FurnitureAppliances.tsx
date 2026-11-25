import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { CatmullRomCurve3, Vector3 } from 'three';
import type { Appliance } from '@/lib/kitchen';
import type { KitchenPalette } from './KitchenScene';

// Dimensioned appliance envelopes are visual references, never cutting parts.
export default function FurnitureAppliances({ appliance, palette }: { appliance: Appliance; palette: KitchenPalette }) {
  const [w, h, d] = appliance.size.map(v => v / 1000);
  const faucet = useMemo(() => new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(0, 0.22, 0), new Vector3(0, 0.28, 0.08), new Vector3(0, 0.24, 0.13)]), []);
  return <group position={appliance.position.map(v => v / 1000) as [number, number, number]} rotation-y={appliance.rotation}>
    {appliance.type === 'sink' ? <>
      {[-1,1].map(sign=><group key={`rim-${sign}`}><mesh position={[sign*(w/2-0.009),0,0]}><boxGeometry args={[0.018,0.012,d]}/><meshStandardMaterial color={palette.metal} metalness={0.85} roughness={0.27}/></mesh><mesh position={[0,0,sign*(d/2-0.009)]}><boxGeometry args={[w,0.012,0.018]}/><meshStandardMaterial color={palette.metal} metalness={0.85} roughness={0.27}/></mesh></group>)}
      <RoundedBox args={[w - 0.055, 0.012, d - 0.055]} radius={0.02} smoothness={2} position-y={-h + 0.016}><meshStandardMaterial color={palette.metal} metalness={0.9} roughness={0.22} /></RoundedBox>
      {[-1, 1].map(sign => <group key={sign}>
        <mesh position={[sign * (w / 2 - 0.025), -h / 2, 0]}><boxGeometry args={[0.016, h, d - 0.03]} /><meshStandardMaterial color={palette.metal} metalness={0.9} roughness={0.28} /></mesh>
        <mesh position={[0, -h / 2, sign * (d / 2 - 0.025)]}><boxGeometry args={[w - 0.04, h, 0.016]} /><meshStandardMaterial color={palette.metal} metalness={0.9} roughness={0.28} /></mesh>
      </group>)}
      <mesh position={[0, 0.01, -d / 2 + 0.02]} rotation-y={Math.PI}><tubeGeometry args={[faucet, 16, 0.012, 8, false]} /><meshStandardMaterial color={palette.metal} metalness={1} roughness={0.15} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -h + 0.024, 0]}><circleGeometry args={[0.024, 16]} /><meshStandardMaterial color={palette.glass} /></mesh>
    </> : appliance.type === 'hob' ? <>
      <RoundedBox args={[w, 0.012, d]} radius={0.006} smoothness={2} position-y={0.006}><meshPhysicalMaterial color={palette.glass} metalness={0.25} roughness={0.08} clearcoat={1} /></RoundedBox>
      {[-1,1].flatMap(x => [-1,1].map(z => <mesh key={`${x}-${z}`} position={[x*w*0.23,0.013,z*d*0.23]} rotation-x={-Math.PI/2}><ringGeometry args={[0.062,0.065,32]} /><meshStandardMaterial color={palette.metal} roughness={0.4}/></mesh>))}
    </> : appliance.type === 'oven' ? <>
      <RoundedBox args={[w, h, d]} radius={0.005} smoothness={2} castShadow><meshStandardMaterial color={palette.metal} metalness={0.7} roughness={0.35} /></RoundedBox>
      <RoundedBox args={[w - 0.03, h - 0.12, 0.012]} radius={0.005} smoothness={2} position={[0,-0.045,d/2+0.009]}><meshPhysicalMaterial color={palette.glass} roughness={0.1} metalness={0.15} clearcoat={1} /></RoundedBox>
      <mesh position={[0,h/2-0.115,d/2+0.035]}><boxGeometry args={[w-0.1,0.018,0.024]} /><meshStandardMaterial color={palette.metal} metalness={1} roughness={0.22} /></mesh>
      {[-1,1].map(sign=><mesh key={sign} position={[sign*w*0.3,h/2-0.045,d/2+0.017]} rotation-x={Math.PI/2}><cylinderGeometry args={[0.018,0.018,0.02,16]} /><meshStandardMaterial color={palette.glass}/></mesh>)}
    </> : <>
      <RoundedBox args={[w,h,d]} radius={0.015} smoothness={2} castShadow><meshStandardMaterial color={palette.porcelain} roughness={0.3} metalness={0.12}/></RoundedBox>
      <mesh position={[0,-h*0.19,d/2+0.001]}><boxGeometry args={[w-0.02,0.008,0.005]}/><meshStandardMaterial color={palette.glass}/></mesh>
      {[h*0.15,-h*0.32].map(y=><mesh key={y} position={[-w*0.35,y,d/2+0.028]}><boxGeometry args={[0.015,0.22,0.025]}/><meshStandardMaterial color={palette.metal} metalness={1} roughness={0.22}/></mesh>)}
    </>}
  </group>;
}