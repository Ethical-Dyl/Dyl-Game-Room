import * as T from './vendor/three/three.module.min.js';
import {nature} from './reality-nature.js';
import {cities} from './reality-cities.js';
import {frontiers} from './reality-frontiers.js';

const forms = new Map();
const yAxis = new T.Vector3(0,1,0);

export function archShape(width, base, spring) {
  const shape = new T.Shape();
  shape.moveTo(-width,base);
  shape.lineTo(width,base);
  shape.absarc(0,spring,width,0,Math.PI);
  shape.closePath();
  return shape;
}

export function createProps(scene, i, materials) {
  const build = [1,4,8,13,14,17,20,23,28,29,31].includes(i) ? nature :
    [5,6,7,10,16,18,19,22,24,25,27].includes(i) ? cities : frontiers;
  const kit = primitives(scene,materials,i);
  const animate = build(i,kit);
  kit.flush();
  return animate;
}

export function primitives(scene, materials, i=0) {
  // Collect repeated details into one instanced draw per shape and moving parent.
  const batches = new Map(), pose = new T.Object3D(), axis = new T.Vector3();
  let parent = scene, seed = i+37;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  function batch(key, create, color) {
    if (!forms.has(key)) forms.set(key,create());
    const finish = typeof color === 'string' ? 1 : color >>> 24;
    const id = parent.id + '-' + key + '-' + finish;
    if (!batches.has(id)) batches.set(id,{parent,geometry:forms.get(key),finish,items:[]});
    pose.updateMatrix();
    batches.get(id).items.push([pose.matrix.clone(),color]);
  }
  function shape(key, create) {
    return (x,y,z,w,h,d,color,rx=0,ry=0,rz=0) => {
      pose.position.set(x,y,z);
      pose.rotation.set(rx,ry,rz);
      pose.scale.set(w,h,d);
      batch(key,create,color);
    };
  }
  function rod(x,y,z,X,Y,Z,r,color,end=r) {
    if (end<0) end=r;
    const radius = Math.max(r,end);
    axis.set(X-x,Y-y,Z-z);
    const len = axis.length();
    if (!radius || !len) return;
    const ratio = Math.round(16*Math.min(r,end)/radius)/16;
    pose.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);
    pose.scale.set(radius,len,radius);
    pose.quaternion.setFromUnitVectors(yAxis,axis.multiplyScalar((r<end?-1:1)/len));
    batch('rod'+ratio,()=>new T.CylinderGeometry(ratio,1,1,12),color);
  }
  function arch(width,base,spring,z,depth,color) {
    const key = 'arch'+[width,base,spring,depth].join(',');
    shape(key,()=>new T.ExtrudeGeometry(archShape(width,base,spring),{
      depth,curveSegments:24,bevelEnabled:false
    }))(0,0,z-depth/2,1,1,1,color);
  }
  function ring(x,y,z,r,tube,color,rx=0,ry=0,rz=0) {
    const ratio = Math.max(1,Math.round(tube/r*128))/128;
    shape('ring'+ratio,()=>new T.TorusGeometry(1,ratio,6,40))(x,y,z,r,r,r,color,rx,ry,rz);
  }
  function group(x,y,z,build) {
    const node = new T.Group(), previous = parent;
    node.position.set(x,y,z);
    parent.add(node);
    parent = node;
    build();
    parent = previous;
    return node;
  }
  function glow(x,y,z,size,color) {
    const sprite = new T.Sprite(new T.SpriteMaterial({map:materials.halo,color,opacity:.58,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    sprite.position.set(x,y,z);
    sprite.scale.setScalar(size);
    parent.add(sprite);
  }
  function flush() {
    const surfaces = [
      new T.MeshPhongMaterial({map:materials.grain,specular:0x26212a,shininess:15}),
      new T.MeshBasicMaterial({fog:false}),
      new T.MeshPhongMaterial({specular:0xffdd93,shininess:42})
    ];
    for (const {parent,geometry,finish,items} of batches.values()) {
      const mesh = new T.InstancedMesh(geometry,surfaces[finish],items.length);
      items.forEach(([matrix,color],n) => {
        mesh.setMatrixAt(n,matrix);
        mesh.setColorAt(n,new T.Color(color));
      });
      mesh.castShadow = mesh.receiveShadow = finish!==1;
      parent.add(mesh);
    }
    batches.clear();
  }
  return {
    box:shape('box',()=>new T.BoxGeometry()),
    ball:shape('ball',()=>new T.SphereGeometry(1,14,10)),
    rock:shape('rock',()=>new T.DodecahedronGeometry(1)),
    rod,ring,group,glow,random,arch,flush,
    target(node) { parent = node; }
  };
}
