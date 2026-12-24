// Draws the preloader character off the main thread, so page loading cannot freeze him
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const HEIGHT = 1.7;
const port = self as unknown as Worker;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 100);
const ambient = new THREE.HemisphereLight(0x8877cc, 0x110a1a, 0.6);
const lamp = new THREE.DirectionalLight(0xffe6c8, 3);
lamp.position.set(1, 3, 1.5);
const rim = new THREE.DirectionalLight(0x7c3aed, 1.5);
rim.position.set(-2, 1.5, -2);
const fill = new THREE.DirectionalLight(0xffffff, 1);
fill.position.set(0, 1, 3);
scene.add(ambient, lamp, rim, fill);

let renderer: THREE.WebGLRenderer | null = null;
let mixer: THREE.AnimationMixer | null = null;

const resize = (w: number, h: number) => {
  renderer?.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const visible = Math.max(HEIGHT / 0.38, 1.9 / camera.aspect);
  const look = 0.22 * visible;
  camera.position.set(0, look, visible / 2 / Math.tan(THREE.MathUtils.degToRad(12.5)));
  camera.lookAt(0, look, 0);
};

const texture = async (url: string) => {
  const bitmap = await new THREE.ImageBitmapLoader().loadAsync(url);
  const t = new THREE.Texture(bitmap);
  t.flipY = false;
  t.needsUpdate = true;
  return t;
};

const load = async () => {
  const P = "/models/preloader/preloader";
  const [gltf, map, normalMap] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(P + ".glb"),
    texture(P + "_color.webp"),
    texture(P + "_normal.webp"),
  ]);
  map.colorSpace = THREE.SRGBColorSpace;
  const skin = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, -1), roughness: 0.85 });
  const person = gltf.scene;
  person.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.material = skin;
      mesh.frustumCulled = false;
    }
  });
  person.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(person);
  const scale = HEIGHT / (box.max.y - box.min.y);
  person.scale.multiplyScalar(scale);
  person.position.y = -box.min.y * scale;
  scene.add(person);
  mixer = new THREE.AnimationMixer(person);
  mixer.clipAction(gltf.animations[0]).play();
  port.postMessage("ready");
};

let last = performance.now();
const loop = (now: number) => {
  self.requestAnimationFrame(loop);
  mixer?.update(Math.max(0, Math.min(now - last, 100)) / 1000);
  last = now;
  renderer?.render(scene, camera);
};

self.onmessage = ({ data }) => {
  if (data.canvas) {
    renderer = new THREE.WebGLRenderer({ canvas: data.canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(data.ratio);
    resize(data.width, data.height);
    load().catch(() => port.postMessage("failed"));
    self.requestAnimationFrame(loop);
  } else if (data.width) resize(data.width, data.height);
  else if (data.lit !== undefined) {
    lamp.intensity = 3 * data.lit;
    ambient.intensity = 0.25 + 0.35 * data.lit;
  }
};
