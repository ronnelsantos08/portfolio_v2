// 3D part of the Experience section: the preloader character under a spotlight
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const MODEL = "/models/preloader/preloader";
const ANIMS = "/models/experience/anims.glb";
const HEIGHT = 1.7;
const IDLE = ["texting", "standing", "pacing", "music"]; // picked at random
const PACE_KEEP = 0.6; // how much of the pacing travel to keep (1 = all)
const FADE = 0.7; // seconds to blend between animations

type Options = { reduceMotion: boolean; onArrive: () => void; onLeave: () => void; getWalk: () => number };

export function createExperienceScene(canvas: HTMLCanvasElement, { reduceMotion, onArrive, onLeave, getWalk }: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 100);
  const rim = new THREE.DirectionalLight(0x7c3aed, 1.6);
  rim.position.set(-2, 1.5, -2);
  const key = new THREE.DirectionalLight(0xffe6c8, 2.8);
  key.position.set(0.6, 3, 1.5);
  const front = new THREE.DirectionalLight(0xffffff, 0.8);
  front.position.set(0, 1, 3);
  scene.add(new THREE.HemisphereLight(0x8877cc, 0x110a1a, 0.6), key, rim, front);

  // the walker moves this group; the model inside never moves by itself
  const actor = new THREE.Group();
  actor.visible = false;
  scene.add(actor);

  // a simple phone, held in his right hand
  const phone = new THREE.Group();
  phone.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.012), new THREE.MeshStandardMaterial({ color: 0x14121c, roughness: 0.35, metalness: 0.6 })));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.146), new THREE.MeshBasicMaterial({ color: 0x9fd8ff }));
  screen.position.z = 0.0065;
  phone.add(screen);
  phone.visible = false;
  scene.add(phone);
  let grip: THREE.Object3D[] = []; // hand, first finger joint, head
  const hand = new THREE.Vector3();
  const finger = new THREE.Vector3();
  const face = new THREE.Vector3();

  const holdPhone = () => {
    phone.visible = actor.visible && currentName !== "music" && grip.length === 3;
    if (!phone.visible) return;
    actor.updateMatrixWorld(true);
    grip[0].getWorldPosition(hand);
    grip[1].getWorldPosition(finger);
    grip[2].getWorldPosition(face);
    phone.position.lerpVectors(hand, finger, 0.8);
    phone.lookAt(face); // screen towards him
    phone.translateZ(0.03); // rest on the palm, not inside it
  };

  let halfWidth = 2;
  let mixer: THREE.AnimationMixer | null = null;
  let current: THREE.AnimationAction | null = null;
  let currentName = "";
  let state: "waiting" | "walking" | "idle" = "waiting";
  let wantsStart = false;
  let walked = 0; // smoothed 0..1 from the scroll
  let heading = 1; // 1 = walking right, -1 = walking left
  let held = 0;
  let holdFor = 8;
  let raf = 0;
  let last = 0;
  let disposed = false;
  let walkSpeed = 0.68;
  let bake: (name: string) => THREE.AnimationClip;
  let hipsBone: THREE.Object3D;
  let hipsRestX = 0;
  let hipsRestZ = 0;

  const resize = (w: number, h: number) => {
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const narrow = w < 900;
    const share = narrow ? 0.28 : 0.36; // screen height he takes up
    const floorAt = narrow ? 0.95 : 0.93; // where his feet are, from the top
    const visible = Math.max(HEIGHT / share, 1.5 / camera.aspect);
    const look = (floorAt - 0.5) * visible;
    camera.position.set(0, look, visible / 2 / Math.tan(THREE.MathUtils.degToRad(12.5)));
    camera.lookAt(0, look, 0);
    halfWidth = (visible * camera.aspect) / 2;
  };

  const play = (name: string) => {
    if (!mixer) return;
    const next = mixer.clipAction(bake(name));
    next.reset().setEffectiveWeight(1).play();
    if (current && current !== next) current.crossFadeTo(next, FADE, false);
    current = next;
    currentName = name;
  };

  const nextIdle = () => {
    const options = IDLE.filter((n) => n !== currentName);
    play(options[Math.floor(Math.random() * options.length)]);
    held = 0;
    holdFor = 6 + Math.random() * 5;
  };

  const arrive = () => {
    state = "idle";
    actor.position.x = 0;
    nextIdle();
    onArrive();
  };

  const begin = () => {
    if (!mixer || state !== "waiting") return;
    actor.visible = true;
    if (reduceMotion) {
      actor.rotation.y = 0;
      play("texting");
      mixer.update(1);
      state = "idle";
      holdPhone();
      onArrive();
      renderer.render(scene, camera);
      return;
    }
    state = "walking";
    actor.position.x = -(halfWidth + 0.6); // just outside the left edge
    actor.rotation.y = Math.PI / 2;
    play("walk");
    current!.setEffectiveTimeScale(0); // the scroll moves the legs, not the clock
  };

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(now - last, 50) / 1000;
    last = now;
    if (!reduceMotion && mixer) {
      mixer.update(dt);
      if (state !== "waiting") walked += (getWalk() - walked) * Math.min(1, dt * 8);
      if (state === "idle" && walked < 0.97) {
        state = "walking";
        play("walk");
        current!.setEffectiveTimeScale(0);
        onLeave();
      }
      if (state === "walking") {
        const startX = -(halfWidth + 0.6);
        const x = startX * (1 - Math.min(1, walked / 0.99));
        const moved = x - actor.position.x;
        actor.position.x = x;
        current!.time = ((x - startX) / walkSpeed) % current!.getClip().duration; // feet match the ground
        if (Math.abs(moved) > 0.001) heading = moved > 0 ? 1 : -1;
        actor.rotation.y += ((heading * Math.PI) / 2 - actor.rotation.y) * Math.min(1, dt * 8);
        if (walked >= 0.99) arrive();
      } else if (state === "idle") {
        actor.rotation.y += (0 - actor.rotation.y) * Math.min(1, dt * 6); // turn to the viewer
        held += dt;
        // switch only when he is near the middle, so he never slides back
        const off = Math.hypot(hipsBone.position.x - hipsRestX, hipsBone.position.z - hipsRestZ);
        const centred = currentName !== "pacing" || off < 0.08 || held > holdFor + 12;
        if (held > holdFor && centred) nextIdle();
      }
    }
    holdPhone();
    renderer.render(scene, camera);
  };

  const load = async () => {
    const gltfLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const texture = async (url: string) => {
      const bitmap = await new THREE.ImageBitmapLoader().loadAsync(url);
      const t = new THREE.Texture(bitmap);
      t.flipY = false;
      t.needsUpdate = true;
      return t;
    };
    const [model, anims, map, normalMap] = await Promise.all([
      gltfLoader.loadAsync(MODEL + ".glb"),
      gltfLoader.loadAsync(ANIMS),
      texture(MODEL + "_color.webp"),
      texture(MODEL + "_normal.webp"),
    ]);
    if (disposed) return;
    map.colorSpace = THREE.SRGBColorSpace;
    const skin = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, -1), roughness: 0.85 });
    const person = model.scene;
    const skeletons: THREE.Skeleton[] = [];
    person.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isMesh) return;
      mesh.material = skin;
      mesh.frustumCulled = false;
      if (mesh.isSkinnedMesh) skeletons.push(mesh.skeleton);
    });
    person.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(person);
    const scale = HEIGHT / (box.max.y - box.min.y);
    person.scale.multiplyScalar(scale);
    person.position.y = -box.min.y * scale;
    person.updateMatrixWorld(true);

    // ---- Fit the animations to this model's own rest pose ----
    const source = anims.scene;
    source.updateMatrixWorld(true);
    const sourceRest = new Map<string, THREE.Quaternion>();
    source.traverse((o) => sourceRest.set(o.name, o.getWorldQuaternion(new THREE.Quaternion())));
    const sourceHips = source.getObjectByName("mixamorigHips")!;
    const sourceHipsRest = sourceHips.getWorldPosition(new THREE.Vector3());

    const bindRest = new Map<THREE.Object3D, THREE.Quaternion>();
    skeletons.forEach((s) =>
      s.bones.forEach((bone, i) => {
        const q = new THREE.Quaternion();
        s.boneInverses[i].clone().invert().decompose(new THREE.Vector3(), q, new THREE.Vector3());
        bindRest.set(bone, q);
      })
    );
    type Bone = { bone: THREE.Object3D; rest: THREE.Quaternion; parentRest: THREE.Quaternion; world: THREE.Quaternion };
    const bones: Bone[] = []; // parents come before children
    person.traverse((bone) => {
      const rest = bindRest.get(bone);
      if (rest && sourceRest.has(bone.name))
        bones.push({ bone, rest, parentRest: bone.parent!.getWorldQuaternion(new THREE.Quaternion()), world: new THREE.Quaternion() });
    });
    const byBone = new Map(bones.map((b) => [b.bone, b]));
    const hips = bones.find((b) => b.bone.name === "mixamorigHips")?.bone;
    if (!hips) throw new Error("preloader.glb does not use the mixamorig bone names");
    hipsBone = hips;
    hipsRestX = hips.position.x;
    hipsRestZ = hips.position.z;
    const hipsRest = hips.getWorldPosition(new THREE.Vector3());
    const hipsParentInverse = hips.parent!.matrixWorld.clone().invert();
    const ratio = hipsRest.y / sourceHipsRest.y;
    walkSpeed = (1.6 / 4) * ratio; // the walk clip covers 1.6 units in 4 s

    const cache = new Map<string, THREE.AnimationClip>();
    bake = (name) => {
      const done = cache.get(name);
      if (done) return done;
      const clip = anims.animations.find((a) => a.name === name)!;
      const sampler = new THREE.AnimationMixer(source);
      sampler.clipAction(clip).play();
      const frames = Math.max(2, Math.round(clip.duration * 30) + 1);
      const times = new Float32Array(frames);
      const rotations = bones.map(() => new Float32Array(frames * 4));
      const positions = new Float32Array(frames * 3);
      const q = new THREE.Quaternion();
      const inv = new THREE.Quaternion();
      const p = new THREE.Vector3();
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let f = 0; f < frames; f++) {
        times[f] = (f / (frames - 1)) * clip.duration;
        sampler.setTime(Math.min(times[f], clip.duration - 1e-4));
        source.updateMatrixWorld(true);
        bones.forEach((b, i) => {
          const s = source.getObjectByName(b.bone.name)!;
          // how far the bone turned from rest, applied to this model's rest
          s.getWorldQuaternion(b.world).multiply(inv.copy(sourceRest.get(b.bone.name)!).invert()).multiply(b.rest);
          const parent = byBone.get(b.bone.parent!);
          q.copy(parent ? parent.world : b.parentRest).invert().multiply(b.world);
          q.toArray(rotations[i], f * 4);
        });
        sourceHips.getWorldPosition(p).sub(sourceHipsRest).multiplyScalar(ratio).toArray(positions, f * 3);
        minZ = Math.min(minZ, positions[f * 3 + 2]);
        maxZ = Math.max(maxZ, positions[f * 3 + 2]);
      }
      for (let f = 0; f < frames; f++) {
        p.fromArray(positions, f * 3);
        if (name === "walk") p.x = p.z = 0; // the group does the travelling
        else if (name === "pacing") p.z = (p.z - (minZ + maxZ) / 2) * PACE_KEEP;
        p.add(hipsRest).applyMatrix4(hipsParentInverse).toArray(positions, f * 3);
      }
      const tracks: THREE.KeyframeTrack[] = bones.map(
        (b, i) => new THREE.QuaternionKeyframeTrack(b.bone.name + ".quaternion", times as never, rotations[i] as never)
      );
      tracks.push(new THREE.VectorKeyframeTrack(hips.name + ".position", times as never, positions as never));
      const baked = new THREE.AnimationClip(name, clip.duration, tracks);
      cache.set(name, baked);
      return baked;
    };

    grip = ["RightHand", "RightHandMiddle1", "Head"]
      .map((n) => person.getObjectByName("mixamorig" + n))
      .filter((o): o is THREE.Object3D => !!o);
    actor.add(person);
    mixer = new THREE.AnimationMixer(person);
    if (wantsStart) begin();
  };

  load().catch((error) => {
    console.error("Experience scene:", error);
    if (!disposed) onArrive(); // show the messages even without him
  });

  return {
    resize,
    start() {
      wantsStart = true;
      begin();
    },
    setRunning(running: boolean) {
      cancelAnimationFrame(raf);
      if (!running) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          (mesh.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
    },
  };
}
