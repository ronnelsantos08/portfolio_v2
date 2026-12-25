"use client";

import { useEffect, useRef, useState } from "react";
import { Anton, Russo_One } from "next/font/google";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import styles from "./Services.module.css";
import Showcase from "./Showcase";

const anton = Anton({ weight: "400", subsets: ["latin"] });
const russo = Russo_One({ weight: "400", subsets: ["latin"] });
const DIR = "/models/services/";
const HREF = "https://m.me/ronnel.santos08";

const services = [
  { name: "Business & Personal Website", desc: "A professional website that increases your visibility and credibility." },
  { name: "Portfolio", desc: "Showcase your work and personal brand with a sleek, modern design." },
  { name: "Digital Product", desc: "Design and development of products that are functional, engaging and scalable.", tags: ["Functional", "Engaging", "Scalable"] },
  { name: "Freelance", desc: "Landing pages, logo and banner design, and video editing for your business.", tags: ["Landing pages", "Logo design", "Banner design", "Video editing"] },
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

// The scroll timeline (0 = start of the section, 1 = end)
const ENTER = 0.1; // he runs in
const TO_PORTFOLIO = [0.11, 0.18]; // Website -> Portfolio
const DRONE = [0.2, 0.52]; // the camera circles him
const DIVE_1 = [0.52, 0.6, 0.69, 0.74];
const SPIN = [0.74, 0.85]; // one full turn between the two close-ups // into Digital Product, then back out: in from, in to, out from, out to
const DIVE_2 = [0.85, 0.92]; // into Freelance

// Camera moves: [time in shot, angle around him, height angle, distance, how much it centres on him]
const SHOT = [
  [0, 0, 0, 1, 0],
  [0.17, 35, 4, 0.72, 1],
  [0.4, 80, 9, 0.74, 1],
  [0.65, 125, 13, 0.76, 1],
  [1, 180, 12, 0.85, 1],
];

// The hologram screens that circle him: [title, colour]
const SCREENS: [string, string][] = [
  ["WEBSITE", "#22d3ee"],
  ["PORTFOLIO", "#c084fc"],
  ["DIGITAL PRODUCT", "#fb923c"],
  ["FREELANCE", "#22d3ee"],
  ["LOGO DESIGN", "#c084fc"],
  ["VIDEO EDITING", "#fb923c"],
];

// Draws one hologram screen: dark glass, glowing edge, a few interface shapes and scan lines
const screenTexture = (title: string, colour: string, kind: number) => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(8, 14, 38, 0.72)";
  g.fillRect(8, 8, 496, 304);
  g.strokeStyle = g.fillStyle = g.shadowColor = colour;
  g.shadowBlur = 14;
  g.lineWidth = 3;
  g.strokeRect(9, 9, 494, 302);
  g.lineWidth = 8;
  for (const [x, y, dx, dy] of [[9, 9, 1, 1], [503, 9, -1, 1], [9, 311, 1, -1], [503, 311, -1, -1]]) {
    g.beginPath();
    g.moveTo(x, y + 34 * dy);
    g.lineTo(x, y);
    g.lineTo(x + 34 * dx, y);
    g.stroke();
  }
  g.font = "700 40px sans-serif";
  g.fillText(title, 36, 68, 440);
  g.fillRect(36, 86, 440, 2);
  g.lineWidth = 4;
  if (kind % 3 === 0) {
    g.strokeRect(36, 112, 190, 160);
    [0, 1, 2, 3].forEach((i) => g.fillRect(250, 120 + i * 40, 220 - i * 35, 14));
  } else if (kind % 3 === 1) {
    [70, 120, 95, 150, 115, 165].forEach((h, i) => g.fillRect(44 + i * 74, 280 - h, 42, h));
  } else {
    g.beginPath();
    g.arc(130, 192, 72, -1.2, 3.9);
    g.stroke();
    g.beginPath();
    g.moveTo(108, 160);
    g.lineTo(170, 192);
    g.lineTo(108, 224);
    g.fill();
    [0, 1, 2].forEach((i) => g.strokeRect(250, 118 + i * 54, 220, 38));
  }
  g.shadowBlur = 0;
  g.globalAlpha = 0.12;
  for (let y = 12; y < 308; y += 7) g.fillRect(12, y, 488, 2);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

// Smooth curve through the keyframes, so the camera never jerks between them
const sample = (keys: number[][], t: number) => {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, b, c, d] = [keys[Math.max(0, i - 1)], keys[i], keys[i + 1], keys[Math.min(keys.length - 1, i + 2)]];
  const u = ramp(t, b[0], c[0]);
  return [1, 2, 3, 4].map((j) => {
    const m1 = i === 0 ? 0 : (c[j] - a[j]) / 2;
    const m2 = i === keys.length - 2 ? 0 : (d[j] - b[j]) / 2;
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c[j] + (u3 - u2) * m2;
  });
};

// His height: 70% of 56% of the screen. The camera shows 2.65 units.
const HEIGHT = 0.7 * 0.56 * 2.65;

export default function Services() {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const showRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Loading character…");

  useEffect(() => {
    const track = trackRef.current;
    const canvas = canvasRef.current;
    if (!track || !canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 760 ? 1.25 : 2));
    const scene = new THREE.Scene();
    // A long lens looks almost flat from the front, but still has depth when it circles him
    const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 100);
    const DIST = 2.65 / 2 / Math.tan(THREE.MathUtils.degToRad(10)); // shows 2.65 units of height
    const LOOK = 0.745; // puts his feet at 78% of the screen
    const target = new THREE.Vector3();
    let halfW = 1; // half the visible width, in scene units
    renderer.shadowMap.enabled = true;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x443366, 2.2));
    const sun = new THREE.DirectionalLight(0xffd7aa, 2);
    sun.position.set(2, 3, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun, sun.target);

    // Ground: his shadow, plus a soft disc that only shows during the drone shot
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.28 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    const dot = document.createElement("canvas");
    dot.width = dot.height = 256;
    const g = dot.getContext("2d")!;
    const fade = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    fade.addColorStop(0, "rgba(124,58,237,0.35)");
    fade.addColorStop(0.7, "rgba(124,58,237,0.12)");
    fade.addColorStop(1, "rgba(124,58,237,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 256, 256);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 64),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dot), transparent: true, opacity: 0, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -0.002;
    scene.add(floor, disc);
    const rig = new THREE.Group(); // turns and moves the character
    scene.add(rig);

    // Hologram screens in a ring around him, plus the glowing ring they are projected from
    const holo = new THREE.Group();
    const glass = new THREE.PlaneGeometry(0.6, 0.375);
    const screens = SCREENS.map(([title, colour], i) => {
      const map = screenTexture(title, colour, i);
      const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
      const panel = new THREE.Group();
      const back = new THREE.Mesh(glass, material); // second face, so the text is never mirrored
      back.rotation.y = Math.PI;
      panel.add(new THREE.Mesh(glass, material), back);
      holo.add(panel);
      return { panel, material };
    });
    const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    for (const radius of [0.55, 0.98]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + 0.015, 96), ringMaterial);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.003;
      holo.add(ring);
    }
    scene.add(holo);

    let mixer: THREE.AnimationMixer | null = null;
    let actions: THREE.AnimationAction[] = []; // idle, walk, run, then the four strafes
    let dead = false;
    let raf = 0;
    let lastT = performance.now();
    let shown = -1; // smoothed scroll progress (0..1)
    let speed = 0; // how fast he covers ground, in px per second
    let walk = 0; // 0 = idle, 1 = moving
    let run = 0; // 0 = walking, 1 = running
    let prevTravel: number | null = null; // ground covered in the last frame, in px
    let moving = false;
    let strafing = false; // side-stepping while facing the visitor
    let side = 0; // 0 = normal, 1 = strafing
    let nextSwitch = 1.5 + Math.random() * 2; // seconds of movement until he changes style
    let dir = 1;

    let fallen = false; // stays true until the page is refreshed
    let fallTime = 0;
    let runIn = 0; // 0..1, the last run across the Freelance screen
    let lastX: number | null = null;
    let stride = 0;
    let moveW = 0;
    let hipH = 0;
    let fallKeys: { times: ArrayLike<number>; values: ArrayLike<number> } | null = null;

    const load = async () => {
      // The FBX points at textures on your Mac, so send those requests to the site's copies
      const manager = new THREE.LoadingManager();
      manager.setURLModifier((url) => {
        if (url.includes("tripo_model_basecolor")) return `${DIR}basecolor.png`;
        if (url.includes("tripo_model_normal")) return `${DIR}normal.png`;
        return url;
      });
      const loader = new FBXLoader(manager);
      const [model, ...anims] = await Promise.all(
        ["character", "idle", "walking", "standard_run", "left_strafe_walking", "left_strafe", "right_strafe_walking", "right_strafe", "hologram_Idle", "after_digital", "fall_flat"].map((f) => loader.loadAsync(`${DIR}${f}.fbx`))
      );
      if (dead) return;
      model.getObjectByName("Icosphere")?.removeFromParent(); // leftover ball from the export

      const textures = new THREE.TextureLoader();
      const [map, normalMap] = await Promise.all(
        ["basecolor", "normal"].map((n) => textures.loadAsync(`${DIR}${n}.png`))
      );
      if (dead) return;
      map.colorSpace = THREE.SRGBColorSpace;
      const skin = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.8 });

      // Match animation bones to the character's bones, whatever their "mixamorig" prefix is
      const key = (n: string) => n.replace(/^mixamorig\d*:?/i, "");
      const bones = new Map<string, THREE.Object3D>();
      model.traverse((o) => {
        if ((o as THREE.Bone).isBone) bones.set(key(o.name), o);
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.material = skin;
          mesh.frustumCulled = false;
          mesh.castShadow = true;
        }
      });

      const box = new THREE.Box3().setFromObject(model);
      const scale = HEIGHT / (box.max.y - box.min.y);
      model.scale.multiplyScalar(scale);
      model.position.y = -box.min.y * scale;
      rig.add(model);
      model.updateMatrixWorld(true);
      hipH = bones.get("Hips")!.getWorldPosition(new THREE.Vector3()).y;
      const hips = anims[9].animations[0].tracks.find((t) => /Hips[.]position$/.test(t.name))!;
      fallKeys = { times: hips.times, values: hips.values };

      mixer = new THREE.AnimationMixer(model);
      actions = anims.map((a) => {
        const clip = a.animations[0].clone();
        clip.tracks = clip.tracks.filter((t) => {
          const [node, prop] = t.name.split(".");
          const bone = bones.get(key(node));
          // Rotations only: position tracks carry the forward travel that snaps back on each loop
          if (!bone || prop === "position") return false;
          t.name = `${bone.name}.${prop}`;
          return true;
        });
        const action = mixer!.clipAction(clip);
        action.play();
        return action;
      });
      setStatus("");
    };

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      halfW = (2.65 * w) / h / 2;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - lastT) / 1000, 0.05) || 0.016;
      lastT = now;
      const r = track.getBoundingClientRect();
      // skip the work while the section is off screen, and reset the final fall
      if (r.bottom <= 0 || r.top >= window.innerHeight) {
        fallen = false;
        fallTime = runIn = stride = moveW = 0;
        lastX = null;
        return;
      }
      // the first 15 of 17 screens drive the old timeline; the rest is the final run
      const scroll = -r.top / Math.max(1, ((r.height - window.innerHeight) * 15) / 18.5);
      const p = clamp(scroll);
      if (shown < 0) shown = p;
      // Where he is: off-screen left -> left of centre
      const ppu = canvas.clientHeight / 2.65; // pixels per scene unit
      const home = halfW * -0.3;
      const edge = halfW + 0.9 * HEIGHT; // raise 0.9 if part of him still peeks in
      const width = canvas.clientWidth;

      // Follow the scroll closely, with a little easing
      shown += (p - shown) * (1 - Math.exp(-dt * 6));

      const enter = ramp(shown, 0, ENTER);
      const x = home - (1 - enter) * (home + edge);

      // Which screen is showing. The jump from Portfolio to Digital Product happens inside the clouds.
      const shot = ramp(shown, DRONE[0], DRONE[1]);
      const slid = ramp(shown, TO_PORTFOLIO[0], TO_PORTFOLIO[1]) ;
      const screen = slid;

      // His legs follow the ground he covers: his own movement plus the sliding world
      const travel = slid * width + x * ppu;
      const delta = prevTravel === null ? 0 : travel - prevTravel;
      prevTravel = travel;
      speed += (Math.abs(delta) / dt - speed) * (1 - Math.exp(-dt * 8));
      if (speed > 40) moving = true;
      else if (speed < 12) moving = false;
      if (moving && Math.abs(delta) > 0.1) dir = Math.sign(delta);

      // He runs in. After that he walks, and runs only if you scroll really fast.
      const entering = shown < ENTER;
      const blend = 1 - Math.exp(-dt * 6);
      walk += ((moving ? 1 : 0) - walk) * blend;
      const pace = speed / ppu; // scene units per second
      run += ((entering ? 1 : ramp(speed, 1400, 2400)) - run) * blend; // raise these if he runs too easily

      // Every so often while moving, switch between walking side-on and strafing
      if (moving) nextSwitch -= dt;
      if (nextSwitch <= 0) {
        strafing = !strafing;
        nextSwitch = strafing ? 1 + Math.random() * 1.5 : 2 + Math.random() * 3; // strafe 1-2.5 s, normal 2-5 s
      }
      side += ((strafing ? 1 : 0) - side) * blend;

      if (mixer) {
        const [idle, w, rn, leftWalk, leftRun, rightWalk, rightRun, holoIdle, after] = actions;
        // Facing the visitor, his left is the right of the screen
        const left = dir > 0 ? 1 : 0;
        const inHolo = ramp(shot, 0.08, 0.3);
        const leaving = ramp(shown, SPIN[0] - 0.02, SPIN[0] + 0.01);
        if (inHolo === 0) holoIdle.time = 0;
        if (leaving === 0) after.time = 0; // starts from the beginning each time
        idle.setEffectiveWeight((1 - walk) * (1 - inHolo));
        holoIdle.setEffectiveWeight((1 - walk) * inHolo * (1 - leaving));
        after.setEffectiveWeight((1 - walk) * inHolo * leaving);
        w.setEffectiveWeight(walk * (1 - run) * (1 - side));
        rn.setEffectiveWeight(walk * run * (1 - side));
        leftWalk.setEffectiveWeight(walk * (1 - run) * side * left);
        leftRun.setEffectiveWeight(walk * run * side * left);
        rightWalk.setEffectiveWeight(walk * (1 - run) * side * (1 - left));
        rightRun.setEffectiveWeight(walk * run * side * (1 - left));

        const wd = w.getClip().duration;
        const rd = rn.getClip().duration;
        // Match the legs to the ground speed. Raise 0.85 or 2.15 to slow the legs down.
        const walkRate = clamp(pace / (0.85 * HEIGHT), 0.6, 1);
        const runRate = clamp(pace / (2.15 * HEIGHT), 0.65, 0.85);
        w.setEffectiveTimeScale(walkRate + run * ((runRate * wd) / rd - walkRate));
        actions[9].setEffectiveWeight(0);
        mixer.update(dt);
        // keep every moving animation on the same stride
        for (const a of actions.slice(2, 7)) a.time = (w.time / wd) * a.getClip().duration;
        mixer.update(0);
      }

      // Side view while moving, front view while idle or strafing
      const facing = moving && !strafing ? dir * (Math.PI / 2) : 0;
      rig.rotation.y += (facing - rig.rotation.y) * (1 - Math.exp(-dt * 7));
      rig.position.x = x;

      // Place the camera for this moment of the shot
      const [angle, lift, zoom, focus] = sample(SHOT, shot);
      const t = ramp(shown, SPIN[0], SPIN[1]);
      const a = THREE.MathUtils.degToRad(angle + 360 * t * t * (3 - 2 * t));
      const e = THREE.MathUtils.degToRad(lift);
      // step back on narrow screens so the ring of screens still fits
      const narrow = 1; // same size as the start on every screen
      const reach = DIST * zoom * (1 + (narrow - 1) * focus);
      target.set(x * focus, THREE.MathUtils.lerp(LOOK, HEIGHT * 0.55, focus), 0);
      camera.position.set(
        target.x + reach * Math.cos(e) * Math.sin(a),
        target.y + reach * Math.sin(e),
        reach * Math.cos(e) * Math.cos(a)
      );
      camera.lookAt(target);
      // Dive into one screen: blend the camera until it faces that panel head on
      const out = ramp(shown, DIVE_1[2], DIVE_1[3]);
      const second = shown >= DIVE_1[3];
      const raw = second ? ramp(shown, DIVE_2[0], DIVE_2[1]) : ramp(shown, DIVE_1[0], DIVE_1[1]) - out;
      const dive = raw * raw * (3 - 2 * raw);
      const chosen = second ? 3 : 2; // FREELANCE : DIGITAL PRODUCT
      sun.position.set(x + 2, 3, 4);
      sun.target.position.set(x, 0, 0);
      disc.position.x = x;
      disc.material.opacity = focus;

      // Screens open one by one and turn around him
      holo.visible = shot > 0.1;
      holo.position.x = x;
      screens.forEach(({ panel, material }, i) => {
        const open = ramp(shot, 0.11 + i * 0.035, 0.23 + i * 0.035);
        const turn = (i / screens.length) * Math.PI * 2 - shot * 1.2 + now * 0.00008;
        const small = clamp(camera.aspect, 0.6, 1);
        const radius = 0.98 * small * (0.4 + 0.6 * open);
        const y = HEIGHT * 0.62 + (i % 2 ? 0.17 : -0.13) + Math.sin(now * 0.0012 + i * 1.7) * 0.025;
        panel.position.set(Math.sin(turn) * radius, y, Math.cos(turn) * radius);
        panel.rotation.y = turn;
        panel.scale.set(open * small || 0.001, open * small || 0.001, 1);
        // the ones passing in front turn see-through, so he stays visible
        const front = (panel.position.x * (camera.position.x - x) + panel.position.z * camera.position.z) / (radius * Math.hypot(camera.position.x - x, camera.position.z));
        material.opacity = open * (1 - 0.65 * ramp(front, 0.5, 1)) * (0.93 + 0.07 * Math.sin(now * 0.02 + i * 3));
        material.opacity = i === chosen ? THREE.MathUtils.lerp(material.opacity, 1, dive) : material.opacity * (1 - dive);
      });
      ringMaterial.opacity = 0.75 * ramp(shot, 0.1, 0.22) * (1 - dive);

      if (dive > 0) {
        const { panel } = screens[chosen];
        const px = panel.position.x;
        const pz = panel.position.z;
        const fit = clamp(camera.aspect, 0.6, 1) * 0.9 * Math.min(0.375, 0.6 / camera.aspect) / 2 / Math.tan(THREE.MathUtils.degToRad(10));
        const from = camera.position.clone().sub(target);
        const start = Math.atan2(from.x, from.z);
        const turnBy = Math.atan2(Math.sin(panel.rotation.y - start), Math.cos(panel.rotation.y - start));
        const angle2 = start + turnBy * dive;
        const dist = THREE.MathUtils.lerp(Math.hypot(from.x, from.z), Math.hypot(px, pz) + fit, dive);
        const height = THREE.MathUtils.lerp(camera.position.y, panel.position.y, dive);
        camera.position.set(x + Math.sin(angle2) * dist, height, Math.cos(angle2) * dist);
        target.lerp(new THREE.Vector3(x + px, panel.position.y, pz), dive);
        camera.lookAt(target);
      }
      // Finale: he runs to the centre of the Freelance screen and falls flat
      if (shown < 0.9) {
        fallen = false;
        fallTime = runIn = stride = moveW = 0;
        lastX = null;
      }
      runIn += (ramp(scroll, 1.005, 1.11) - runIn) * (1 - Math.exp(-dt * 6));
      if (runIn > 0.985 && mixer) fallen = true;
      const finale = fallen || runIn > 0.005;
      canvas.style.zIndex = finale ? "3" : "";
      if (finale && mixer && fallKeys) {
        const k = 1; // step back on narrow screens
        camera.position.set(0, LOOK * k, DIST * k);
        camera.lookAt(0, LOOK * k, 0);
        holo.visible = false;
        disc.material.opacity = 0;

        const unit = hipH / 0.5; // the clip's standing hip height is 0.5
        const spot = -Math.min(1.6 * unit, halfW * 1.2); // where the fall starts, so he lands in the middle
        const offscreen = -halfW * k - 0.9 * HEIGHT;
        const runX = THREE.MathUtils.lerp(offscreen, spot, clamp(runIn / 0.985));
        const step = lastX === null ? 0 : runX - lastX;
        lastX = runX;
        moveW += ((Math.abs(step) > 0.002 ? 1 : 0) - moveW) * (1 - Math.exp(-dt * 10));
        stride += step;

        const idle = actions[0];
        const runner = actions[2];
        const fall = actions[9];
        actions.forEach((action) => action.setEffectiveWeight(0));
        if (fallen) {
          fallTime = Math.min(fallTime + dt, fall.getClip().duration - 0.001);
          fall.setEffectiveTimeScale(0);
          fall.time = fallTime;
          fall.setEffectiveWeight(1);
          let i = 0;
          while (i < fallKeys.times.length - 1 && fallKeys.times[i + 1] <= fallTime) i++;
          const forward = -(fallKeys.values[i * 3 + 1] - fallKeys.values[1]) * (-spot / 1.6);
          const height = (fallKeys.values[i * 3 + 2] - 0.5) * unit;
          rig.position.set(spot + forward, height, 0);
          rig.rotation.y = Math.PI / 2;
        } else {
          const length = runner.getClip().duration;
          runner.time = ((((stride / (1.6 * HEIGHT)) % 1) + 1) % 1) * length;
          runner.setEffectiveWeight(moveW);
          idle.setEffectiveWeight(1 - moveW);
          rig.position.set(runX, 0, 0);
          rig.rotation.y = moveW > 0.5 ? (step < 0 ? -Math.PI / 2 : Math.PI / 2) : 0;
        }
        mixer.update(0);
        sun.position.set(rig.position.x + 2, 3, 4);
        sun.target.position.set(rig.position.x, 0, 0);
      } else {
        rig.position.y = 0;
        lastX = null;
      }
      renderer.render(scene, camera);

      // Text, backdrop and the two close-up views
      if (stripRef.current) {
        stripRef.current.style.transform = `translate3d(${-screen * width}px,0,0)`;
        stripRef.current.style.setProperty("--build", String(ramp(shown, ENTER * 0.3, ENTER)));
        stripRef.current.style.opacity = String(1 - ramp(shot, 0.04, 0.25));
      }
      if (skyRef.current) skyRef.current.style.opacity = String(ramp(shot, 0.1, 0.4));
      // dark heading, white only over the dark hologram backdrop
      const heading = track.querySelector("h2");
      const onDark = ramp(shot, 0.1, 0.4) > 0.5 && !(shown > 0.6 && shown < 0.695) && shown < 0.92;
      if (heading) heading.style.color = onDark ? "#fff" : "#11121c";
      const views = [
        [ramp(shown, 0.585, 0.615) * (1 - ramp(shown, 0.68, 0.71)), ramp(shown, 0.62, 0.67)],
        [ramp(shown, 0.905, 0.94), 1],
      ];
      views.forEach(([seen, draw], i) => {
        const view = showRef.current?.children[i] as HTMLElement | undefined;
        if (!view) return;
        view.style.opacity = String(seen);
        view.style.visibility = seen > 0.01 ? "visible" : "hidden";
        view.style.transform = `scale(${0.85 + 0.15 * seen})`;
        view.style.setProperty("--draw", String(draw));
      });
    };

    load().catch(() => !dead && setStatus("The character could not be loaded."));
    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      
      window.removeEventListener("resize", resize);
      renderer.dispose();
    };
  }, []);

  return (
    <section id="services" aria-label="Services" className="keep-color w-full">
      <div ref={trackRef} className={styles.track}>
        <div className={styles.stage}>
          <h2 className={`${styles.head} ${russo.className}`}>Here's what you'll get:</h2>

          <div ref={skyRef} className={styles.sky} aria-hidden="true" />

          <div ref={stripRef} className={styles.strip}>
            {/* Website: a giant laptop showing a real-looking page, built as he runs in */}
            <div className={styles.panel}>
              <div className={styles.laptop}>
                <div className={styles.screen}>
                  <div className={styles.bar} aria-hidden="true">
                    <i /><i /><i />
                    <span>🔒 yourbusiness.com</span>
                  </div>
                  <div className={styles.nav} aria-hidden="true">
                    <strong>YourBrand</strong>
                    <span>Home</span><span>Services</span><span>About</span><span>Contact</span>
                  </div>
                  <div className={styles.page}>
                    <div className={styles.photo} aria-hidden="true" />
                    <div className={styles.copy}>
                      <h3 className={anton.className}>WEBSITE</h3>
                      <p className="max-w-3xl text-center font-sans text-lg leading-relaxed text-gray-600 sm:text-2xl">
                        {services[0].desc}
                      </p>
                      <div className={styles.actions} aria-hidden="true">
                        <b>Get started</b>
                        <em>Learn more</em>
                      </div>
                    </div>
                  </div>
                </div>
                <div className={styles.base} aria-hidden="true" />
              </div>
              <p className={`${styles.placard} ${styles.phoneOnly} max-w-3xl text-center font-sans text-lg leading-relaxed text-gray-600 sm:text-2xl`}>
                {services[0].desc}
              </p>
            </div>

            {/* Portfolio: a lit gallery wall he walks past */}
            <div className={styles.panel}>
              <h3 className={`${styles.galleryTitle} ${anton.className}`}>PORTFOLIO</h3>
              <div className={styles.gallery} aria-hidden="true">
                {["Brand site", "Online shop", "Mobile app", "Landing page"].map((label) => (
                  <figure key={label}>
                    <div className={styles.art}>
                      <i /><b /><em />
                    </div>
                    <figcaption>{label}</figcaption>
                  </figure>
                ))}
              </div>
              <p className={`${styles.placard} max-w-3xl text-center font-sans text-lg leading-relaxed text-gray-600 sm:text-2xl`}>
                {services[1].desc}
              </p>
            </div>
          </div>

          <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
          <Showcase ref={showRef} href={HREF} />
          {status && <p className={styles.status} role="status">{status}</p>}
          <a className={styles.btn} href={HREF} target="_blank" rel="noopener noreferrer">Start a project ↗</a>
        </div>
      </div>
    </section>
  );
}
