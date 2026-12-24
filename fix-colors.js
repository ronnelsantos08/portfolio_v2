const fs = require("fs");
const file = fs.existsSync("src/components/Preloader.tsx") ? "src/components/Preloader.tsx" : "components/Preloader.tsx";
let code = fs.readFileSync(file, "utf8");
const start = code.indexOf("const textures = new THREE.TextureLoader();");
const end = code.indexOf("readyAt = performance.now();");
if (start < 0 || end < 0) throw new Error("Nothing changed. Loader code not found.");

code = code.slice(0, start) + `const textures = new THREE.TextureLoader();
      const P = "/models/preloader/preloader_";
      const [fbx, map, normalMap, uv] = await Promise.all([
        new FBXLoader().loadAsync(DIR + "listening_music.fbx"),
        textures.loadAsync(P + "color.jpg"),
        textures.loadAsync(P + "normal.jpg"),
        fetch(P + "uv.bin").then((r) => {
          if (!r.ok) throw new Error("uv file missing");
          return r.arrayBuffer();
        }),
      ]);
      if (dead) return;
      map.colorSpace = THREE.SRGBColorSpace;
      map.flipY = normalMap.flipY = false;
      const skin = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, -1), roughness: 0.85 });
      fbx.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          // the colour mapping that belongs to these textures
          mesh.geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
          mesh.material = skin;
          mesh.frustumCulled = false;
        }
      });
      const box = new THREE.Box3().setFromObject(fbx);
      const scale = HEIGHT / (box.max.y - box.min.y);
      fbx.scale.multiplyScalar(scale);
      fbx.position.y = -box.min.y * scale;
      scene.add(fbx);
      mixer = new THREE.AnimationMixer(fbx);
      mixer.clipAction(fbx.animations[0]).play();
      ` + code.slice(end);
fs.writeFileSync(file, code);
console.log("Done.");
