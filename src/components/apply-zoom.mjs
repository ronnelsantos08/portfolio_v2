// Run from the folder that holds Services.tsx:  node apply-zoom.mjs
import { readFileSync, writeFileSync } from "node:fs";

const read = (f) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");
let code = read("Services.tsx");
let css = read("Services.module.css");

// replace everything from `start` up to (not including) `end`
const swap = (start, end, text) => {
  const a = code.indexOf(start);
  const b = code.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw new Error("Nothing changed. Could not find: " + start);
  code = code.slice(0, a) + text + code.slice(b);
};

swap('import styles from', 'const anton', 'import styles from "./Services.module.css";\nimport Showcase from "./Showcase";\n\n');
swap("const DRONE", "// The hologram screens", `const DRONE = [0.2, 0.52]; // the camera circles him
const DIVE_1 = [0.52, 0.6, 0.74, 0.8]; // into Digital Product, then back out: in from, in to, out from, out to
const DIVE_2 = [0.81, 0.89]; // into Freelance

// Camera moves: [time in shot, angle around him, height angle, distance, how much it centres on him]
const SHOT = [
  [0, 0, 0, 1, 0],
  [0.17, 60, 4, 0.72, 1],
  [0.4, 170, 9, 0.74, 1],
  [0.65, 290, 13, 0.76, 1],
  [1, 410, 12, 0.85, 1],
];

`);
swap("  const skyRef", "  const [status", "  const skyRef = useRef<HTMLDivElement>(null);\n  const showRef = useRef<HTMLDivElement>(null);\n");
swap("      const screen = slid +", "\n", "      const screen = slid;");
swap("      const travel = slid", "\n", "      const travel = slid * width + x * ppu;");
swap("sample(SHOT,", ";", "sample(SHOT, shot)");
swap("      sun.position.set(x + 2", "      // Screens open", `      // Dive into one screen: blend the camera until it faces that panel head on
      const out = ramp(shown, DIVE_1[2], DIVE_1[3]);
      const second = shown >= DIVE_1[3];
      const raw = second ? ramp(shown, DIVE_2[0], DIVE_2[1]) : ramp(shown, DIVE_1[0], DIVE_1[1]) - out;
      const dive = raw * raw * (3 - 2 * raw);
      const chosen = second ? 3 : 2; // FREELANCE : DIGITAL PRODUCT
      sun.position.set(x + 2, 3, 4);
      sun.target.position.set(x, 0, 0);
      disc.position.x = x;
      disc.material.opacity = focus;

`);
swap("      // Screens open", "      screens.forEach", `      // Screens open one by one and turn around him
      holo.visible = shot > 0.1;
      holo.position.x = x;
`);
swap("        const open = ramp", "\n", "        const open = ramp(shot, 0.11 + i * 0.035, 0.23 + i * 0.035);");
swap("        material.opacity = open", "\n", `        material.opacity = open * (1 - 0.65 * ramp(front, 0.5, 1)) * (0.93 + 0.07 * Math.sin(now * 0.02 + i * 3));
        material.opacity = i === chosen ? THREE.MathUtils.lerp(material.opacity, 1, dive) : material.opacity * (1 - dive);`);
swap("      ringMaterial.opacity", "    const io =", `      ringMaterial.opacity = 0.75 * ramp(shot, 0.1, 0.22) * (1 - dive);

      if (dive > 0) {
        const { panel } = screens[chosen];
        const px = panel.position.x;
        const pz = panel.position.z;
        const fit = 0.9 * Math.min(0.375, 0.6 / camera.aspect) / 2 / Math.tan(THREE.MathUtils.degToRad(10));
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
      renderer.render(scene, camera);

      // Text, backdrop and the two close-up views
      if (stripRef.current) {
        stripRef.current.style.transform = \`translate3d(\${-screen * width}px,0,0)\`;
        stripRef.current.style.setProperty("--build", String(ramp(shown, ENTER * 0.3, ENTER)));
        stripRef.current.style.opacity = String(1 - ramp(shot, 0.04, 0.25));
      }
      if (skyRef.current) skyRef.current.style.opacity = String(ramp(shot, 0.1, 0.4));
      const views = [
        [ramp(shown, 0.585, 0.615) * (1 - ramp(shown, 0.73, 0.76)), ramp(shown, 0.62, 0.7)],
        [ramp(shown, 0.875, 0.91), 1],
      ];
      views.forEach(([seen, draw], i) => {
        const view = showRef.current?.children[i] as HTMLElement | undefined;
        if (!view) return;
        view.style.opacity = String(seen);
        view.style.visibility = seen > 0.01 ? "visible" : "hidden";
        view.style.transform = \`scale(\${0.85 + 0.15 * seen})\`;
        view.style.setProperty("--draw", String(draw));
      });
    };

`);
swap("          <div ref={veilRef}", "          {status &&", "          <Showcase ref={showRef} href={HREF} />\n");

// dark studio backdrop, heading readable on light and dark, old cloud and card styles removed
const a = css.indexOf("/* Drone shot");
const b = css.indexOf(".canvas {");
if (a < 0 || b < 0) throw new Error("Nothing changed. CSS markers not found.");
css = css.slice(0, a) + `/* Night studio behind the holograms */
.sky { position: absolute; inset: 0; opacity: 0; pointer-events: none; background: radial-gradient(circle at 50% 70%, #35296e, #0b0c1f 70%); }

` + css.slice(b);
css += "\n.head { color: #fff; mix-blend-mode: difference; }\n";

writeFileSync("Services.tsx", code);
writeFileSync("Services.module.css", css);
console.log("Done.");
