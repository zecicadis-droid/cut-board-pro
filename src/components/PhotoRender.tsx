import { useEffect, useRef, useState } from 'react';
import { ACESFilmicToneMapping, Box3, DirectionalLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Camera, type OrthographicCamera } from 'three';
import { GradientEquirectTexture, WebGLPathTracer } from 'three-gpu-pathtracer';

// Cista kopija scene: samo ploce i uredjaji (bez kota, linija, mreze i oznaka).
function photoScene(source: Scene) {
  const scene = new Scene(), furniture = new Box3();
  source.updateMatrixWorld(true);
  source.traverseVisible(object => {
    const mesh = object as Mesh;
    const material = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as MeshStandardMaterial | undefined;
    if (!mesh.isMesh || !material?.isMeshStandardMaterial) return;
    const copy = new Mesh(mesh.geometry, mesh.material);
    mesh.matrixWorld.decompose(copy.position, copy.quaternion, copy.scale);
    const plane = (mesh.geometry as { parameters?: { width?: number } }).parameters?.width === 30;
    if (plane) {
      const floor = Math.abs(mesh.rotation.x) > 1;
      if (!floor) copy.material = new MeshStandardMaterial({ color: '#e9e5dd', roughness: 0.95 });
    }
    scene.add(copy);
    if (!plane && !mesh.userData.room) furniture.expandByObject(copy);
  });
  const sky = new GradientEquirectTexture();
  sky.topColor.set('#ffffff'); sky.bottomColor.set('#8d8a85'); sky.update();
  scene.environment = sky; scene.background = sky; scene.environmentIntensity = 0.75;
  const sun = new DirectionalLight('#fff1de', 2.2);
  sun.position.set(-3, 5, 6);
  scene.add(sun);
  scene.updateMatrixWorld(true);
  return { scene, furniture, sky };
}

// Perspektivna kamera iz istog smjera kao trenutni pogled, da slika lici na fotografiju.
function photoCamera(view: Camera, box: Box3, aspect: number) {
  const center = box.getCenter(new Vector3()), size = box.getSize(new Vector3());
  const direction = view.getWorldDirection(new Vector3()).negate();
  const camera = new PerspectiveCamera(32, aspect, 0.1, 100);
  const ortho = view as OrthographicCamera;
  const visible = ortho.isOrthographicCamera ? (ortho.top - ortho.bottom) / ortho.zoom : size.length();
  const distance = visible / 2 / Math.tan((16 * Math.PI) / 180);
  camera.position.copy(center).addScaledVector(direction, distance);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  return camera;
}

export default function PhotoRender({ scene, camera, samples, onClose }: { scene: Scene; camera: Camera; samples: number; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let frame = 0, start = 0, closed = false, renderer: WebGLRenderer | undefined, tracer: WebGLPathTracer | undefined;
    const run = () => { try {
      const small = window.matchMedia('(max-width: 767px)').matches;
      renderer = new WebGLRenderer({ canvas: canvas.current!, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1);
      renderer.setSize(small ? 800 : 1280, small ? 500 : 800, false);
      renderer.toneMapping = ACESFilmicToneMapping;
      const photo = photoScene(scene);
      tracer = new WebGLPathTracer(renderer);
      tracer.tiles.set(4, 4); // manji komadi posla: stranica ostaje upotrebljiva
      tracer.bounces = 5;
      tracer.renderDelay = 0; tracer.minSamples = 1; tracer.fadeDuration = 0; tracer.rasterizeScene = false;
      tracer.setScene(photo.scene, photoCamera(camera, photo.furniture, 1.6));
      const step = () => {
        if (closed) return;
        tracer!.renderSample();
        setDone(Math.min(samples, Math.floor(tracer!.samples)));
        if (tracer!.samples < samples) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    } catch (cause) {
      console.error(cause);
      setError('Ovaj uređaj ne podržava foto render. Probajte na računaru s grafičkom karticom.');
    } };
    // Prvo se iscrta prozor s dugmetom Zatvori, pa tek onda krece tezak posao.
    start = window.setTimeout(run, 100);
    return () => {
      closed = true;
      window.clearTimeout(start); cancelAnimationFrame(frame);
      // Biblioteka puca ako se zatvori prije prvog uzorka; to ne smije srusiti aplikaciju.
      try { tracer?.dispose(); } catch (cause) { console.warn('photo render cleanup', cause); }
      renderer?.dispose();
    };
  }, [scene, camera, samples]);

  const save = () => {
    const link = document.createElement('a');
    link.href = canvas.current!.toDataURL('image/png');
    link.download = 'cutmaster-foto-render.png';
    link.click();
  };
  const button = 'min-h-9 rounded-lg border border-[#232735] bg-[#161922] px-3 text-xs font-medium text-[#f8fafc] hover:border-[#f97316]';
  return <div role="dialog" aria-label="Foto render" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#0e1015]/95 p-4">
    {error ? <p className="text-sm text-[#f8fafc]">{error}</p> : <canvas ref={canvas} className="max-h-[80vh] w-full max-w-6xl object-contain" />}
    {!error && <p className="text-xs text-[#f8fafc]" aria-live="polite">{done < samples ? `Računam sliku… ${Math.round((done / samples) * 100)} %` : 'Slika je gotova.'}</p>}
    <div className="flex gap-2">
      {!error && <button type="button" className={button} disabled={done < 1} onClick={save}>Sačuvaj PNG</button>}
      <button type="button" className={button} onClick={onClose}>Zatvori</button>
    </div>
  </div>;
}
