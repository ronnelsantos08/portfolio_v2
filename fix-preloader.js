const fs = require("fs");
const file = fs.existsSync("src/components/Preloader.tsx") ? "src/components/Preloader.tsx" : "components/Preloader.tsx";
let code = fs.readFileSync(file, "utf8");

const start = code.indexOf("const textures = new THREE.TextureLoader();");
const end = code.indexOf("readyAt = performance.now();");
if (start < 0 || end < 0) throw new Error("Nothing changed. Loader code not found.");

code = code.slice(0, start) + `const manager = new THREE.LoadingManager();
      manager.setURLModifier((url) => {
        if (url.includes("tripo_model_basecolor")) return DIR + "basecolor.png";
        if (url.includes("tripo_model_normal")) return DIR + "normal.png";
        return url;
      });
      const loader = new FBXLoader(manager);
      const textures = new THREE.TextureLoader();
      const [fbx, music, map, normalMap] = await Promise.all([
        loader.loadAsync(DIR + "character.fbx"),
        loader.loadAsync(DIR + "listening_music.fbx"),
        textures.loadAsync(DIR + "basecolor.png"),
        textures.loadAsync(DIR + "normal.png"),
      ]);
      if (dead) return;
      fbx.getObjectByName("Icosphere")?.removeFromParent();
      map.colorSpace = THREE.SRGBColorSpace;
      const skin = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.8 });
      const key = (n: string) => n.replace(/^mixamorig[0-9]*:?/i, "");
      const bones = new Map<string, THREE.Object3D>();
      fbx.traverse((o) => {
        if ((o as THREE.Bone).isBone) bones.set(key(o.name), o);
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.material = skin;
          mesh.frustumCulled = false;
        }
      });

      // fit the music animation to this character's skeleton
      fbx.updateMatrixWorld(true);
      const upright = bones.get("Hips")!.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
      const clip = music.animations[0].clone();
      clip.tracks = clip.tracks.filter((track) => {
        const [node, prop] = track.name.split(".");
        const bone = bones.get(key(node));
        if (!bone || prop !== "quaternion") return false;
        track.name = bone.name + "." + prop;
        if (key(node) === "Hips") {
          const q = new THREE.Quaternion();
          for (let i = 0; i < track.values.length; i += 4) q.fromArray(track.values, i).premultiply(upright).toArray(track.values, i);
        }
        return true;
      });

      const box = new THREE.Box3().setFromObject(fbx);
      const scale = HEIGHT / (box.max.y - box.min.y);
      fbx.scale.multiplyScalar(scale);
      fbx.position.y = -box.min.y * scale;
      scene.add(fbx);
      mixer = new THREE.AnimationMixer(fbx);
      mixer.clipAction(clip).play();
      ` + code.slice(end);

const edits = [
  ["Math.max(HEIGHT / 0.5, 1.5 / camera.aspect)", "Math.max(HEIGHT / 0.38, 1.9 / camera.aspect)"], // smaller
  ["DirectionalLight(0xffc477, 3)", "DirectionalLight(0xffe6c8, 3)"], // less orange, truer colours
  ["scene.add(ambient, lamp, rim);", "const fill = new THREE.DirectionalLight(0xffffff, 1);\n    fill.position.set(0, 1, 3);\n    scene.add(ambient, lamp, rim, fill);"],
];
for (const [from, to] of edits) {
  if (!code.includes(from)) throw new Error("Nothing changed. Could not find: " + from);
  code = code.replace(from, () => to);
}
fs.writeFileSync(file, code);
console.log("Done.");
