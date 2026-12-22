// Venice skyline backdrop.
// Model: "Venice" by Katydid (https://sketchfab.com/3d-models/venice-27e881bfbece44aab70ada70cf052a4b), CC-BY-4.0.
// Modified for Monster Wake: decimated 1.2M -> 60k triangles, textures replaced by baked synthwave vertex colours,
// water/backdrop planes removed. The game must show the credit line in VENICE_CREDIT (e.g. on the title/credits screen).
export const VENICE_CREDIT = '"Venice" by Katydid (sketchfab.com/Katydid.) — CC BY 4.0, modified';

/** Minimal parser for the baked GLB (POSITION, NORMAL, COLOR_0, uint32 indices) — no GLTFLoader needed. */
async function loadBakedGlb(THREE, url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf);
  const jsonLen = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const binOff = 20 + jsonLen + 8;
  const read = (i, Ctor, comps) => {
    const a = json.accessors[i], bv = json.bufferViews[a.bufferView];
    return new Ctor(buf, binOff + (bv.byteOffset || 0), a.count * comps);
  };
  const prim = json.meshes[0].primitives[0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(read(prim.attributes.POSITION, Float32Array, 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(read(prim.attributes.NORMAL, Float32Array, 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(read(prim.attributes.COLOR_0, Float32Array, 3), 3));
  g.setIndex(new THREE.BufferAttribute(read(prim.indices, Uint32Array, 1), 1));
  g.computeBoundingSphere();
  return g;
}

function toonCityMaterial(THREE, sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uSun: { value: sunDir.clone().normalize() }, uTime: { value: 0 }, uPulse: { value: 0 },
      uAmbient: { value: new THREE.Color(0x3a1d6e) }, uRim: { value: new THREE.Color(0xff4fd8) },
    }]),
    vertexShader: `
      #include <fog_pars_vertex>
      attribute vec3 color; varying vec3 vCol; varying vec3 vN; varying vec3 vLocal; varying vec3 vNLocal;
      void main(){ vCol = color; vLocal = position; vNLocal = normal;
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position,1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform vec3 uSun, uAmbient, uRim; uniform float uTime, uPulse;
      varying vec3 vCol; varying vec3 vN; varying vec3 vLocal; varying vec3 vNLocal;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){
        vec3 n = normalize(vN);
        float d = max(dot(n, normalize(uSun)), 0.0);
        float band = d > 0.6 ? 1.0 : d > 0.25 ? 0.7 : 0.45;          // 3-step cel shading
        vec3 c = vCol * band + uAmbient * 0.35;
        c += uRim * pow(max(n.y, 0.0), 6.0) * 0.25;                    // rooftops catch the magenta sky
        // procedural neon windows on walls
        vec3 nl = normalize(vNLocal);
        if (abs(nl.y) < 0.35 && vLocal.y > 1.2) {
          vec2 uv = vec2(abs(nl.x) > abs(nl.z) ? vLocal.z : vLocal.x, vLocal.y);
          vec2 cell = floor(uv / vec2(1.5, 2.1)); vec2 f = fract(uv / vec2(1.5, 2.1));
          float h = hash(cell + floor(vLocal.x * 0.02) * 17.0);
          if (h > 0.68 && f.x > 0.28 && f.x < 0.72 && f.y > 0.25 && f.y < 0.7) {
            vec3 wc = h > 0.92 ? vec3(0.15,1.0,1.0) : h > 0.8 ? vec3(1.0,0.25,0.75) : vec3(1.0,0.65,0.25);
            float flick = 0.8 + 0.2 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
            c += wc * (1.4 + uPulse * 0.8) * flick;
          }
        }
        gl_FragColor = vec4(c, 1.0);
        #include <fog_fragment>
      }`,
    fog: true,
  });
}

function outlineMaterial(THREE, thickness) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uThick: { value: thickness } }]),
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float uThick;
      void main(){ vec4 mvPosition = modelViewMatrix * vec4(position + normal * uThick, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      void main(){ gl_FragColor = vec4(0.03, 0.0, 0.07, 1.0);
        #include <fog_fragment>
      }`,
    side: THREE.BackSide, fog: true,
  });
}

/**
 * Adds one or more copies of the Venice skyline around the course.
 * placements: [{ x, z, rotY, scale, y }] — model is ~1000 x 110 x 170 units (long axis = X) before scale,
 * origin at the centre of its base.
 */
export async function addVeniceSkyline(ctx, {
  url = 'assets/venice_skyline.glb',
  placements = [{ x: 0, z: -1150, rotY: 0, scale: 2.0, y: -2 }],
  sunDir = new ctx.THREE.Vector3(0.2, 0.35, -1),
  outline = 0.18,
} = {}) {
  const THREE = ctx.THREE;
  const geo = await loadBakedGlb(THREE, url);
  const mat = toonCityMaterial(THREE, sunDir), out = outlineMaterial(THREE, outline);
  const group = new THREE.Group(); group.name = 'VeniceSkyline';
  for (const p of placements) {
    const m = new THREE.Mesh(geo, mat), o = new THREE.Mesh(geo, out);
    const holder = new THREE.Group();
    holder.add(o, m);
    holder.position.set(p.x, p.y ?? -2, p.z); holder.rotation.y = p.rotY || 0; holder.scale.setScalar(p.scale || 1);
    group.add(holder);
  }
  ctx.scene.add(group);
  return {
    group, material: mat,
    update(dt, time, beat = 0) { mat.uniforms.uTime.value = time; mat.uniforms.uPulse.value = beat; },
    dispose() { ctx.scene.remove(group); geo.dispose(); mat.dispose(); out.dispose(); },
  };
}
