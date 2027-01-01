/* The 3D desk. Loaded only when a shopper asks for it (ProductView imports it lazily), never on the server. */
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls, useGLTF } from "@react-three/drei";
import { Box3, Mesh, MeshStandardMaterial, PerspectiveCamera, Vector3 } from "three";
import type { DeskModel } from "../../wix/storefront/product";

export interface DeskViewerProps {
  model: DeskModel;
  /** The picked finish: which color preset the desk wears. */
  choiceId: string;
  /** Steps turned with the arrows; negative is left. */
  turn: number;
  label: string;
  onReady: () => void;
  onContextLost: () => void;
  onDragTurn: () => void;
}

const TURN = Math.PI / 6;
const FOV = 30;
/** How far above the desk the camera looks down from. */
const ELEVATION = (20 * Math.PI) / 180;

/** Drop a failed or stale download so the next try fetches the file again. */
export const forgetModel = (url: string) => useGLTF.clear(url);

function Desk({ model, choiceId, turn, onReady, onDragTurn }: DeskViewerProps) {
  // No Draco decoder (the models don't use it, and it would come from a CDN); meshopt is bundled.
  const { scene } = useGLTF(model.url, false);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const dragFrom = useRef(0);

  const frame = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new Box3().setFromObject(scene);
    const dimensions = box.getSize(new Vector3());
    return { center: box.getCenter(new Vector3()), radius: dimensions.length() / 2, floor: box.min.y, width: Math.max(dimensions.x, dimensions.z) };
  }, [scene]);

  useLayoutEffect(() => {
    const zones = model.presets.find((preset) => preset.choiceId === choiceId)?.zones;
    if (!zones) throw new Error("3D model has no preset for this finish");
    for (const { node, zone } of model.parts) {
      const part = scene.getObjectByName(node);
      if (!part || !zones[zone]) throw new Error(`3D model is missing the part ${node} or its color`);
      part.traverse((child) => {
        if (child instanceof Mesh) (child.material as MeshStandardMaterial).color.set(zones[zone]);
      });
    }
    invalidate();
  }, [scene, model, choiceId, invalidate]);

  // Fit the desk's bounding sphere, so no turn pushes it out of the frame.
  useLayoutEffect(() => {
    const lens = camera as PerspectiveCamera;
    const half = (FOV * Math.PI) / 360;
    const narrowest = Math.min(half, Math.atan(Math.tan(half) * (size.width / size.height)));
    const distance = (frame.radius / Math.sin(narrowest)) * 0.94;
    lens.position.set(frame.center.x, frame.center.y + Math.sin(ELEVATION) * distance, frame.center.z + Math.cos(ELEVATION) * distance);
    lens.lookAt(frame.center);
    controls.current?.target.copy(frame.center);
    controls.current?.update();
    invalidate();
  }, [camera, frame, size.width, size.height, invalidate]);

  useEffect(() => {
    invalidate();
    const id = requestAnimationFrame(onReady);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <>
      {/* Turn about the desk's own middle, not the file's origin. */}
      <group position={[frame.center.x, 0, frame.center.z]} rotation={[0, turn * TURN, 0]}>
        <group position={[-frame.center.x, 0, -frame.center.z]}>
          <primitive object={scene} />
        </group>
      </group>
      <ContactShadows position={[frame.center.x, frame.floor, frame.center.z]} scale={frame.width * 2} far={frame.radius * 2} blur={2.5} opacity={0.35} resolution={512} />
      <OrbitControls
        ref={controls}
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI * 0.25}
        maxPolarAngle={Math.PI * 0.49}
        onStart={() => (dragFrom.current = controls.current?.getAzimuthalAngle() ?? 0)}
        onEnd={() => {
          if (Math.abs((controls.current?.getAzimuthalAngle() ?? 0) - dragFrom.current) > 0.05) onDragTurn();
        }}
      />
    </>
  );
}

export default function DeskViewer(props: DeskViewerProps) {
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);
  return (
    // flat: no tone mapping, so a preset color shows as its finish photo does.
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: FOV, near: 0.05, far: 50 }}
      role="img"
      aria-label={props.label}
      onCreated={({ gl }) =>
        // Closing the viewer drops the context on purpose: only report a loss while it's shown.
        gl.domElement.addEventListener("webglcontextlost", () => alive.current && props.onContextLost())
      }
    >
      <ambientLight intensity={2.1} />
      <directionalLight position={[2, 4, 3]} intensity={1.4} />
      <directionalLight position={[-3, 2, -2]} intensity={0.5} />
      <Suspense fallback={null}>
        <Desk {...props} />
      </Suspense>
    </Canvas>
  );
}
