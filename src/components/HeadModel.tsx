"use client";

import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import ParticleCutout from "./ParticleCutout";
import { createHeadUniforms, patchMaterial } from "./headRig";
import { createParticleLayer, type ParticleLayer } from "./particleLayer";
import { finishTask } from "./loadingStore";

type Cursor = { current: { x: number; y: number } };
type DrawFn = ((src: HTMLCanvasElement) => void) | null;

// Which way the model faces in the file. Your ronnel.glb faces +X, so it needs a quarter turn.
// (If it ever shows the side or back again, try "-x", "+z" or "-z".)
const FACING_RY = { "+z": 0, "+x": -Math.PI / 2, "-x": Math.PI / 2, "-z": Math.PI } as const;
type Facing = keyof typeof FACING_RY;

// How the head moves
const MAX_TURN_Y = 0.9; // left/right, radians (~50°)
const MAX_TILT_X = 0.4; // up/down, radians (~23°)
const SMOOTHING = 6; // higher = snappier

// Empty space above the head, as a fraction of the model's height
const TOP_MARGIN = 0.03;

// Average position of all vertices in a thin horizontal slice (used to find the real center of the neck)
function sliceCentroid(root: THREE.Object3D, y0: number, y1: number) {
  let sx = 0;
  let sz = 0;
  let n = 0;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const a = mesh.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i);
      if (y >= y0 && y <= y1) {
        sx += a.getX(i);
        sz += a.getZ(i);
        n++;
      }
    }
  });
  return n > 0 ? { x: sx / n, z: sz / n } : null;
}

type ModelProps = {
  src: string;
  cursor: Cursor;
  neck: number;
  blend: number;
  show: number;
  facing: Facing;
  photo: boolean;
  showNeckLine: boolean;
  calm: boolean;
};

function Model({ src, cursor, neck, blend, show, facing, photo, showNeckLine, calm }: ModelProps) {
  const { scene } = useGLTF(src);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const uniforms = useMemo(createHeadUniforms, []);
  const rot = useRef({ yaw: 0, pitch: 0 });
  const ry = FACING_RY[facing];

  const tmp = useMemo(
    () => ({
      e: new THREE.Euler(0, 0, 0, "YXZ"),
      w: new THREE.Matrix4(),
      o: new THREE.Matrix4(),
      fix: new THREE.Matrix4().makeRotationY(ry),
      fixInv: new THREE.Matrix4().makeRotationY(-ry),
    }),
    [ry]
  );

  // Measure the model and work out the neck line and pivot
  const fit = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const dim = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const neckY = box.min.y + neck * dim.y;
    // Pivot at the true center of the neck, not the bounding-box center (crossed arms stick out)
    const nc = sliceCentroid(scene, neckY - 0.01 * dim.y, neckY + 0.01 * dim.y) ?? { x: c.x, z: c.z };
    uniforms.uNeckY.value = neckY;
    uniforms.uBlend.value = blend * dim.y;
    uniforms.uPivot.value.set(nc.x, neckY, nc.z);
    return { box, dim, cx: c.x, cz: c.z, neckY, px: nc.x, pz: nc.z };
  }, [scene, neck, blend, uniforms]);

  // Materials. "photo" = show the base color texture exactly as it is (no lights involved),
  // which is the most reliable way to get true colors from a photo-scanned model.
  useLayoutEffect(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (photo && !(mesh.material as THREE.Material).userData.photoSwap) {
        const old = mesh.material as THREE.MeshStandardMaterial;
        if (!old.map) console.warn("HeadModel: no base color texture found on this model");
        const basic = new THREE.MeshBasicMaterial({ map: old.map ?? null, color: old.map ? 0xffffff : 0xc8a98f });
        basic.toneMapped = false;
        basic.userData.photoSwap = true;
        mesh.material = basic;
      }
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => patchMaterial(m, uniforms));
    });
  }, [scene, uniforms, photo]);

  // Frame the model, and never crop the shoulders sideways
  useLayoutEffect(() => {
    const sideways = facing === "+x" || facing === "-x";
    const lateral = sideways ? fit.dim.z : fit.dim.x; // how wide he looks from the front
    const aspect = size.height / size.width;
    const viewH = Math.max(fit.dim.y * (show + TOP_MARGIN), lateral * 1.04 * aspect);
    camera.zoom = size.height / viewH;
    const top = fit.box.max.y + TOP_MARGIN * fit.dim.y;
    camera.position.set(0, top - viewH / 2, 10);
    camera.updateProjectionMatrix();
  }, [camera, size, fit, show, facing]);

  useFrame((_, delta) => {
    const k = calm ? 0.3 : 1;
    const r = rot.current;
    r.yaw = THREE.MathUtils.damp(r.yaw, cursor.current.x * MAX_TURN_Y * k, SMOOTHING, delta);
    r.pitch = THREE.MathUtils.damp(r.pitch, -cursor.current.y * MAX_TILT_X * k, SMOOTHING, delta);
    tmp.e.set(r.pitch, r.yaw, 0, "YXZ");
    tmp.w.makeRotationFromEuler(tmp.e); // head turn in the screen's frame
    // The shader works in the model's own frame, so convert: fix⁻¹ · turn · fix
    tmp.o.copy(tmp.fixInv).multiply(tmp.w).multiply(tmp.fix);
    uniforms.uHeadRot.value.setFromMatrix4(tmp.o);
  });

  return (
    <group rotation={[0, ry, 0]}>
      <group position={[-fit.cx, 0, -fit.cz]}>
        <primitive object={scene} />
        {showNeckLine && (
          <mesh position={[fit.px, fit.neckY, fit.pz]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={10}>
            <planeGeometry args={[fit.dim.z * 1.2, fit.dim.z * 1.2]} />
            <meshBasicMaterial color="#fb923c" transparent opacity={0.45} side={THREE.DoubleSide} depthTest={false} />
          </mesh>
        )}
      </group>
    </group>
  );
}

// Only used with lighting="lit": a light that chases the cursor
function CursorLight({ cursor }: { cursor: Cursor }) {
  const light = useRef<THREE.PointLight>(null);
  useFrame((_, delta) => {
    const l = light.current;
    if (!l) return;
    l.position.x = THREE.MathUtils.damp(l.position.x, cursor.current.x * 0.6, 6, delta);
    l.position.y = THREE.MathUtils.damp(l.position.y, 0.35 + cursor.current.y * 0.4, 6, delta);
  });
  return <pointLight ref={light} position={[0, 0.35, 1]} intensity={1.2} color="#ffe9d2" />;
}

// Renders the 3D scene, then hands the finished frame to the particle layer,
// which is the canvas people actually see.
function Bridge({ draw }: { draw: { current: DrawFn } }) {
  const announced = useRef(false);
  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
    draw.current?.(gl.domElement);
    if (!announced.current) {
      announced.current = true;
      finishTask("model"); // first frame with the model is on screen: the loader can open
    }
  }, 1);
  return null;
}

// If the model fails to load, show your photo instead of crashing the page
class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    finishTask("model");
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

type Props = {
  src: string; // "/models/ronnel.glb"
  label: string; // accessible description
  className?: string;
  fallbackSrc?: string; // shown only if the browser can't do WebGL
  facing?: Facing; // which way the model faces in the file (ronnel.glb: "+x")
  neck?: number; // neck height, 0 (feet) to 1 (top of head)
  blend?: number; // how soft the neck bend is
  show?: number; // how much of the model to show from the top (1 = the whole model)
  lighting?: "photo" | "lit"; // "photo" = true texture colors, no lights (default)
  particles?: boolean; // false = head follow only, no scatter
  showNeckLine?: boolean; // dev helper: draws the neck line so you can tune `neck`
};

export default function HeadModel({
  src,
  label,
  className,
  fallbackSrc = "/ronnel.png",
  facing = "+x",
  neck = 0.7,
  blend = 0.025,
  show = 1,
  lighting = "photo",
  particles = true,
  showNeckLine = false,
}: Props) {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(true);
  const [calm, setCalm] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<DrawFn>(null);
  const cursor = useRef({ x: 0, y: 0 });
  const photo = lighting === "photo";

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      setWebgl(!!(c.getContext("webgl2") || c.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
  }, []);

  useEffect(() => {
    if (webgl === false) finishTask("model"); // no WebGL: the photo fallback is shown, nothing to wait for
  }, [webgl]);

  useEffect(() => {
    if (!webgl) return;
    const wrap = wrapRef.current;
    const out = outRef.current;
    if (!wrap || !out) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCalm(reduce);
    const layer: ParticleLayer | null = createParticleLayer(out, reduce || !particles);
    if (!layer) {
      setWebgl(false);
      return;
    }
    layer.resize();
    drawRef.current = layer.draw;

    const ro = new ResizeObserver(() => layer.resize());
    ro.observe(wrap);
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(wrap);

    // One set of listeners drives both effects. Head follows the mouse only (like your card tilt);
    // the scatter also reacts to touch, as before.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        cursor.current.x = (e.clientX / window.innerWidth) * 2 - 1;
        cursor.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
      }
      layer.pointer(e.clientX, e.clientY);
    };
    const onLeave = () => {
      cursor.current.x = 0;
      cursor.current.y = 0;
      layer.release();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") layer.release(); // touch: scatter on tap, then let go
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onLeave);
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      drawRef.current = null;
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [webgl, particles]);

  if (webgl === null) return null;
  if (!webgl) return <ParticleCutout src={fallbackSrc} label={label} className={className} />;

  const fill = { position: "absolute", inset: 0, width: "100%", height: "100%" } as const;

  return (
    <Boundary fallback={<ParticleCutout src={fallbackSrc} label={label} className={className} />}>
      <div ref={wrapRef} className={className} role="img" aria-label={label}>
        {/* What people see: the 3D render drawn into a 2D canvas, with the scatter on top */}
        <canvas ref={outRef} style={fill} />
        {/* The real 3D canvas stays invisible and just feeds the one above.
            `flat` = no tone mapping, so colors are not changed. */}
        <Canvas
          flat
          orthographic
          dpr={2}
          frameloop={visible ? "always" : "never"}
          gl={{ alpha: true, antialias: true }}
          camera={{ position: [0, 0, 10], near: 0.1, far: 100 }}
          style={{ ...fill, opacity: 0, pointerEvents: "none" }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", () =>
              console.warn("HeadModel: the GPU lost the WebGL context (the textures may be too big). Compress the model.")
            );
          }}
        >
          {!photo && (
            <>
              <ambientLight intensity={2.0} />
              <directionalLight position={[2, 3, 4]} intensity={1.0} />
              <directionalLight position={[-3, 1, -3]} intensity={0.5} color="#8fb4ff" />
              <CursorLight cursor={cursor} />
            </>
          )}
          <Model
            src={src}
            cursor={cursor}
            neck={neck}
            blend={blend}
            show={show}
            facing={facing}
            photo={photo}
            showNeckLine={showNeckLine}
            calm={calm}
          />
          <Bridge draw={drawRef} />
        </Canvas>
      </div>
    </Boundary>
  );
}
