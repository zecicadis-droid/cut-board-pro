import { useEffect, useMemo, useState } from 'react';
import { BoxGeometry, CanvasTexture, ExtrudeGeometry, RepeatWrapping, Shape, SRGBColorSpace } from 'three';
import { useThree } from '@react-three/fiber';
import { decorAppearance, panelGrainAxis } from '@/lib/decor-appearance';
import { decorImage } from '@/lib/decor-images';
import type { KitchenBoard } from '@/lib/kitchen';

// Shared bitmap for swatches and the PBR map; per-panel UVs preserve fabrication grain.
export function useDecorMap(id: string, name: string, image: string | undefined, resolution: number) {
  const [map, setMap] = useState<CanvasTexture>();
  const { invalidate } = useThree();
  useEffect(() => {
    let alive = true;
    let texture: CanvasTexture | undefined;
    const source = new Image();
    source.onload = () => {
      if (!alive) return;
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = resolution;
      const ctx = canvas.getContext('2d'); if (!ctx) return;
      ctx.drawImage(source, 0, 0, resolution, resolution);
      texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace;
      texture.wrapS = texture.wrapT = RepeatWrapping; texture.anisotropy = 2;
      setMap(texture); invalidate();
    };
    source.onerror = () => { if (alive) source.src = decorImage({ id, name }, resolution); };
    source.src = image || decorImage({ id, name }, resolution);
    return () => { alive = false; texture?.dispose(); };
  }, [id, name, image, resolution, invalidate]);
  return map;
}

export function PanelSurface({ board, map, id, name }: { board: KitchenBoard; map?: CanvasTexture; id: string; name: string }) {
  const geometry = useMemo(() => {
    let geom: BoxGeometry | ExtrudeGeometry;
    if (board.slope) {
      const [w, h, d] = board.size.map(v => v / 1000);
      const bottom = (board.slope.bottom ?? 0) / 1000;
      const shape = new Shape();
      shape.moveTo(-w / 2, -h / 2 + bottom);
      shape.lineTo(w / 2, -h / 2 + bottom);
      shape.lineTo(w / 2, -h / 2 + bottom + board.slope.rightHeight / 1000);
      shape.lineTo(-w / 2, -h / 2 + bottom + board.slope.leftHeight / 1000);
      shape.closePath();
      geom = new ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
      geom.translate(0, 0, -d / 2);
    } else geom = new BoxGeometry(...board.size.map(v => v / 1000) as [number, number, number]);
    if (!geom.getAttribute('uv')) geom.setAttribute('uv', geom.getAttribute('position').clone());
    const positions = geom.getAttribute('position'), uv = geom.getAttribute('uv'), normals = geom.getAttribute('normal');
    const grain = panelGrainAxis(board);
    for (let i = 0; i < positions.count; i++) {
      const coords = [positions.getX(i), positions.getY(i), positions.getZ(i)];
      const normal = [normals.getX(i), normals.getY(i), normals.getZ(i)];
      const detected = normal.findIndex(v => Math.abs(v) > 0.5);
      const face = detected >= 0 ? detected : 2;
      const along = grain === face ? (face + 1) % 3 : grain;
      const across = [0, 1, 2].find(axis => axis !== face && axis !== along) ?? 0;
      uv.setXY(i, (coords[across] + board.size[across] / 2000) / 0.6, (coords[along] + board.size[along] / 2000) / 1.2);
    }
    uv.needsUpdate = true; return geom;
  }, [board]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const finish = decorAppearance({ id, name });
  return <><primitive object={geometry} attach="geometry" /><meshPhysicalMaterial key={map?.uuid ?? 'loading'} map={map} roughness={finish.roughness} metalness={0} clearcoat={finish.clearcoat} clearcoatRoughness={0.12} /></>;
}