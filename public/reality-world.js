import * as T from './vendor/three/three.module.min.js';
import {createProps} from './reality-props.js';
import {createFloor} from './reality-floor.js';

function sky(scene,i,level,core) {
  const colors = new Float32Array(core.memory.buffer,core.skyColors(i),9);
  const material = new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{
      world:{value:i},mist:{value:scene.fog.color},clock:{value:0},
      zenith:{value:new T.Vector3().fromArray(colors)},
      twilight:{value:new T.Vector3().fromArray(colors,3)},
      sunlight:{value:new T.Vector3().fromArray(colors,6)},
      shift:{value:Math.floor((level-1)/33)*1.87}
    },
    vertexShader:`
      varying vec3 direction;
      void main() {
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:core.sky
  });
  const dome = new T.Mesh(new T.SphereGeometry(60,48,32),material);
  dome.renderOrder = 10;
  scene.add(dome);
  return material.uniforms.clock;
}

function weather(scene,i,halo,core) {
  const rain = [5,11,15,24].includes(i), snow = [7,21].includes(i), leaves = [8,14,20,28].includes(i);
  const color = i===32 || i===2 ? 0xff4328 : leaves ? 0xff9745 : rain ? 0xa2ddff : 0xfff5d0;
  const geometry = new T.BufferGeometry(), count = rain ? 660 : snow ? 460 : 185;
  const coords = new T.BufferAttribute(new Float32Array(count*(rain?6:3)),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',coords);
  const cloud = rain ? new T.LineSegments(geometry,new T.LineBasicMaterial({color,opacity:.4,transparent:true})) :
    new T.Points(geometry,new T.PointsMaterial({color,size:leaves?.064:snow?.075:.1,map:leaves?null:halo,
      transparent:true,opacity:.86,depthWrite:false}));
  cloud.frustumCulled = false;
  scene.add(cloud);
  return time => {
    const offset = core.weather(time,count,rain,snow,rain || snow || leaves);
    coords.array.set(new Float32Array(core.memory.buffer,offset,coords.array.length));
    coords.needsUpdate = true;
  };
}

export function createWorld(level,materials,core) {
  const i = window.RealityFX.index(level), scene = new T.Scene();
  const [tile,haze,sun,ocean] = new Uint32Array(core.memory.buffer,core.landscape(i),4);
  const dark = [2,4,5,9,16,24,32].includes(i);
  scene.fog = new T.FogExp2(haze,i===32?.055:i===1?.044:.026);
  const clock = sky(scene,i,level,core);
  const key = new T.DirectionalLight(sun,dark?1.95:2.35);
  key.position.set(i%2?6:-7,9,5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-12,right:12,top:11,bottom:-11,near:.1,far:45});
  key.shadow.normalBias = .024;
  key.shadow.bias = -.00035;
  const fill = new T.HemisphereLight(i===32?0xff8888:0xdde6ff,haze,dark?.88:1.59);
  const rim = new T.DirectionalLight(haze,1.5);
  rim.position.set(1,5,-6);
  scene.add(key,fill,rim);
  const ground = createFloor(scene,i,core,materials,tile,ocean), animate = createProps(scene,i,materials);
  const particles = weather(scene,i,materials.halo,core);
  return {
    level,scene,watcher:i===32,
    update(t,spread) {
      clock.value = t;
      ground(t,spread);
      animate?.(t);
      particles(t);
    },
    dispose() {
      key.shadow.dispose();
      const used = new Set();
      scene.traverse(obj => {
        if (obj.isInstancedMesh) obj.dispose();
        else if (obj.geometry && !obj.isSprite) obj.geometry.dispose();
        if (obj.material) used.add(obj.material);
      });
      for (const material of used) material.dispose();
    }
  };
}
