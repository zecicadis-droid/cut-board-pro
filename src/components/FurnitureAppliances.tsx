import ApplianceModel from '@/components/ApplianceModel';
import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { CatmullRomCurve3, Vector3 } from 'three';
import type { Appliance } from '@/lib/kitchen';
import type { KitchenPalette } from './KitchenScene';

// Dimensioned appliance envelopes are visual references, never cutting parts.
export default function FurnitureAppliances({ appliance, palette }: { appliance: Appliance; palette: KitchenPalette }) {
  const [w, h, d] = appliance.size.map(v => v / 1000);
  const faucet = useMemo(() => new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(0, 0.26, 0), new Vector3(0, 0.34, 0.06), new Vector3(0, 0.32, 0.15), new Vector3(0, 0.24, 0.17)]), []);
  return <group position={appliance.position.map(v => v / 1000) as [number, number, number]} rotation-y={appliance.rotation}>
    {appliance.type === 'hob' ? <>
      {/* Crno staklo sa svijetlim krugovima, da se ploca vidi i na tamnoj radnoj ploci. */}
      <mesh position-y={0.004}><boxGeometry args={[w, 0.008, d]} /><meshStandardMaterial color="#0a0b0d" metalness={0.5} roughness={0.08} /></mesh>
      {[-1, 1].flatMap(x => [-1, 1].map(z => <mesh key={`${x}${z}`} rotation-x={-Math.PI / 2} position={[x * w * 0.24, 0.0095, z * d * 0.22]}><ringGeometry args={[0.072, 0.078, 40]} /><meshBasicMaterial color="#c9ced6" /></mesh>))}
    </>
    : appliance.type === 'oven' && h > 0.25 ? <ApplianceModel name="oven" size={[w, h, d]} />
    : appliance.type === 'hood' ? <ApplianceModel name="hood" size={[w, h, d]} />
    : appliance.type === 'fridge' && w > 0.8 ? <ApplianceModel name="fridge" size={[w, h, d]} />
    : appliance.type === 'stool' ? <>
      <RoundedBox args={[w, 0.07, d]} radius={0.03} position-y={h / 2 - 0.035} castShadow><meshStandardMaterial color="#9b8273" roughness={0.9} /></RoundedBox>
      <RoundedBox args={[w, 0.24, 0.05]} radius={0.02} position={[0, h / 2 + 0.11, -d / 2 + 0.03]} castShadow><meshStandardMaterial color="#9b8273" roughness={0.9} /></RoundedBox>
      {[-1, 1].flatMap(x => [-1, 1].map(z => <mesh key={`${x}${z}`} position={[x * (w / 2 - 0.04), -0.035, z * (d / 2 - 0.04)]} castShadow><cylinderGeometry args={[0.014, 0.012, h - 0.07, 10]} /><meshStandardMaterial color="#1d1f23" metalness={0.6} roughness={0.4} /></mesh>))}
    </> : appliance.type === 'vitrine' ? <>
      {/* Staklena vrata u alu ramu: narucuju se gotova, nisu u krojnoj listi. */}
      {([[0, h / 2 - 0.018, w, 0.036], [0, -h / 2 + 0.018, w, 0.036], [-w / 2 + 0.018, 0, 0.036, h], [w / 2 - 0.018, 0, 0.036, h]] as const).map(([x, y, fw, fh], i) => <mesh key={i} position={[x, y, 0]}><boxGeometry args={[fw, fh, d]} /><meshStandardMaterial color="#25272c" metalness={0.7} roughness={0.35} /></mesh>)}
      <mesh><boxGeometry args={[w - 0.07, h - 0.07, 0.004]} /><meshPhysicalMaterial color="#b9d2da" transparent opacity={0.22} roughness={0.03} depthWrite={false} /></mesh>
      <mesh position={[0, h / 2 - 0.05, -0.08]}><boxGeometry args={[w - 0.1, 0.01, 0.02]} /><meshStandardMaterial color="#fff3d6" emissive="#ffd9a0" emissiveIntensity={3} /></mesh>
      <pointLight position={[0, h / 2 - 0.1, -0.14]} intensity={0.25} distance={0.9} color="#ffd9a0" />
    </> : appliance.type === 'sink' ? <>
      {[-1,1].map(sign=><group key={`rim-${sign}`}><mesh position={[sign*(w/2-0.009),0,0]}><boxGeometry args={[0.018,0.012,d]}/><meshStandardMaterial color={palette.metal} metalness={0.85} roughness={0.27}/></mesh><mesh position={[0,0,sign*(d/2-0.009)]}><boxGeometry args={[w,0.012,0.018]}/><meshStandardMaterial color={palette.metal} metalness={0.85} roughness={0.27}/></mesh></group>)}
      <RoundedBox args={[w - 0.055, 0.012, d - 0.055]} radius={0.02} smoothness={2} position-y={-h + 0.016}><meshStandardMaterial color={palette.metal} metalness={0.9} roughness={0.22} /></RoundedBox>
      {[-1, 1].map(sign => <group key={sign}>
        <mesh position={[sign * (w / 2 - 0.025), -h / 2, 0]}><boxGeometry args={[0.016, h, d - 0.03]} /><meshStandardMaterial color={palette.metal} metalness={0.9} roughness={0.28} /></mesh>
        <mesh position={[0, -h / 2, sign * (d / 2 - 0.025)]}><boxGeometry args={[w - 0.04, h, 0.016]} /><meshStandardMaterial color={palette.metal} metalness={0.9} roughness={0.28} /></mesh>
      </group>)}
      <mesh position={[0, 0.01, -d / 2 + 0.02]}><tubeGeometry args={[faucet, 16, 0.012, 8, false]} /><meshStandardMaterial color={palette.metal} metalness={1} roughness={0.15} /></mesh>
      <mesh position={[0, 0.03, -d / 2 + 0.02]} castShadow><cylinderGeometry args={[0.022, 0.026, 0.06, 20]} /><meshStandardMaterial color={palette.metal} metalness={1} roughness={0.18} /></mesh>
      <mesh position={[0.04, 0.065, -d / 2 + 0.02]} rotation-z={1.2}><cylinderGeometry args={[0.006, 0.006, 0.08, 12]} /><meshStandardMaterial color={palette.metal} metalness={1} roughness={0.18} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -h + 0.024, 0]}><circleGeometry args={[0.024, 16]} /><meshStandardMaterial color={palette.glass} /></mesh>
    </> : appliance.type === 'oven' ? <>
      <RoundedBox args={[w, h, d]} radius={0.005} smoothness={2} castShadow><meshStandardMaterial color={palette.metal} metalness={0.7} roughness={0.35} /></RoundedBox>
      <RoundedBox args={[w - 0.03, h - 0.12, 0.012]} radius={0.005} smoothness={2} position={[0,-0.045,d/2+0.009]}><meshPhysicalMaterial color={palette.glass} roughness={0.1} metalness={0.15} clearcoat={1} /></RoundedBox>
      <mesh position={[0,h/2-0.115,d/2+0.035]}><boxGeometry args={[w-0.1,0.018,0.024]} /><meshStandardMaterial color={palette.metal} metalness={1} roughness={0.22} /></mesh>
      <mesh position={[0, h/2-0.045, d/2+0.006]}><boxGeometry args={[0.13, 0.038, 0.008]} /><meshStandardMaterial color="#0b0d10" emissive="#2a6f97" emissiveIntensity={0.35} /></mesh>
      {[-0.12, -0.02, 0.08].map(y => <mesh key={y} position={[0, y - 0.045, d/2+0.017]}><boxGeometry args={[w - 0.11, 0.004, 0.002]} /><meshStandardMaterial color="#6b7077" metalness={0.8} roughness={0.4} /></mesh>)}
      {[-1,1].map(sign=><mesh key={sign} position={[sign*w*0.3,h/2-0.045,d/2+0.017]} rotation-x={Math.PI/2}><cylinderGeometry args={[0.018,0.018,0.02,16]} /><meshStandardMaterial color={palette.glass}/></mesh>)}
    </> : <>
      <RoundedBox args={[w,h,d]} radius={0.015} smoothness={2} castShadow><meshStandardMaterial color={palette.porcelain} roughness={0.3} metalness={0.12}/></RoundedBox>
      <mesh position={[0,-h*0.19,d/2+0.001]}><boxGeometry args={[w-0.02,0.008,0.005]}/><meshStandardMaterial color={palette.glass}/></mesh>
      {[h*0.15,-h*0.32].map(y=><mesh key={y} position={[-w*0.35,y,d/2+0.028]}><boxGeometry args={[0.015,0.22,0.025]}/><meshStandardMaterial color={palette.metal} metalness={1} roughness={0.22}/></mesh>)}
    </>}
  </group>;
}