import * as T from './vendor/three/three.module.min.js';

export function surfaces(core) {
  const maps = [];
  function texture(i) {
    if (maps[i]) return maps[i];
    const pixels = new Uint8Array(core.memory.buffer,core.paintTile(i),256*256*4);
    const map = new T.DataTexture(pixels.slice(),256,256);
    map.colorSpace = T.SRGBColorSpace;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.generateMipmaps = map.needsUpdate = true;
    map.anisotropy = 4;
    maps[i] = map;
    return map;
  }
  return {texture,grain:texture(9),halo:texture(10)};
}

function water(scene,tint,fragmentShader) {
  const material = new T.ShaderMaterial({
    uniforms:{t:{value:0},tint:{value:new T.Color(tint)},mist:{value:scene.fog.color}},
    vertexShader:`
      varying vec3 point;
      void main() {
        point=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader
  });
  const ocean = new T.Mesh(new T.PlaneGeometry(110,100),material);
  ocean.rotation.x = -Math.PI/2;
  ocean.position.y = -.125;
  scene.add(ocean);
  return t => { material.uniforms.t.value=t; };
}

const slab = new T.BoxGeometry(1,.1,.58);
export function createFloor(scene,i,core,{texture},tile,ocean) {
  const landscape = [1,2,3,5,8].includes(tile);
  const terrain = new T.PlaneGeometry(88,72,140,120).rotateX(-Math.PI/2).translate(0,0,-17);
  const {position,uv} = terrain.attributes;
  const heights = new Float32Array(core.memory.buffer,core.terrain(i,140,120),position.count);
  for (let n=0; n<position.count; n++) {
    const x = position.getX(n), z = position.getZ(n);
    const scale = tile===7 ? 4.5 : 3;
    uv.setXY(n,x/scale+.5,z/scale+.5);
    position.setY(n,heights[n]);
  }
  terrain.computeVertexNormals();
  const wet = [1,5,7,11,17,32].includes(i);
  const material = new T.MeshPhongMaterial({
    map:texture(tile),bumpMap:texture(tile),bumpScale:landscape ? .16 : .075,
    color:i===32 ? 0x896777 : i===1 ? 0xa1ceea : 0xffffff,
    specular:wet ? 0x7999bb : 0x292432,shininess:wet ? 56 : 14
  });
  const ground = new T.Mesh(terrain,material);
  ground.receiveShadow = true;
  scene.add(ground);
  // Each trail forks from the player's feet and ends at the bottom step.
  const path = new T.InstancedMesh(slab,
    new T.MeshPhongMaterial({map:texture(tile===6 ? 6 : tile===0 ? 7 : 0),color:i===32 ? 0x74555a : 0xc8beb5}),20);
  path.receiveShadow = path.castShadow = true;
  scene.add(path);
  const stone = new T.Object3D(), ripple = ocean ? water(scene,ocean,core.water) : null;
  let width;
  return (t,spread) => {
    ripple?.(t);
    if (width===spread) return;
    width = spread;
    for (let n=0; n<20; n++) {
      const j = n%10, side = n<10 ? -1 : 1, fraction = j/10;
      stone.position.set(side*spread*(1-fraction*.79),-.027,.86+j*.61);
      stone.rotation.y = -side*Math.atan(spread*.79/6.1);
      stone.scale.set(Math.min(1.25,Math.abs(stone.position.x)*1.78),1,1/Math.cos(stone.rotation.y));
      stone.updateMatrix();
      path.setMatrixAt(n,stone.matrix);
    }
    path.instanceMatrix.needsUpdate = true;
    path.computeBoundingSphere();
  };
}
