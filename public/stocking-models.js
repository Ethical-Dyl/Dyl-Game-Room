import * as T from './vendor/three/three.module.min.js';

function wool() {
  const c = document.createElement('canvas');
  c.width=400; c.height=560;
  const p=c.getContext('2d');
  p.fillStyle='#cb132c'; p.fillRect(0,0,400,560);
  p.fillStyle='#fbf1d0';
  for (const y of [179,323]) p.fillRect(0,y,400,10);
  for (const [x,y,r] of [[33,468,98],[365,511,98]]) {
    p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill();
  }
  p.save();
  p.translate(244,256);p.lineWidth=8;p.strokeStyle='#fff4d5';
  for(let i=0;i<8;i++) {
    p.rotate(Math.PI/4);p.beginPath();
    p.moveTo(0,0);p.lineTo(0,54);
    p.moveTo(-12,29);p.lineTo(0,40);p.lineTo(12,29);p.stroke();
  }
  p.restore();
  p.fillStyle='#ffdd84';
  for(let x=16;x<400;x+=24) for(const y of [164,348]) p.fillRect(x,y,10,10);
  for(let y=0;y<c.height;y+=11) for(let x=0;x<c.width;x+=12) {
    p.lineWidth=3;p.strokeStyle='#49042265';
    p.beginPath();p.moveTo(x,y);p.lineTo(x+6,y+10);p.lineTo(x+12,y);p.stroke();
    p.lineWidth=2;p.strokeStyle='#fff3cf55';
    p.beginPath();p.moveTo(x+2,y);p.lineTo(x+6,y+7);p.stroke();
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// Each ring describes a cross-section through the padded leg, heel and curved toe.
function stockingShape() {
  const rings=[[11,18,19,13],[11,37,22,17],[11,58,21,16],[11,79,21,17],
    [8,86,24,19],[-1,92,34,20],[-5,99,39,21],[-6,109,39,21],
    [-7,118,36,17],[-7,124,30,11],[-7,127,23,5],[-7,128,21,0]];
  const points=[],uv=[],indices=[],sides=36;
  rings.forEach(([cx,h,rx,rz],i)=>{
    for(let j=0;j<sides;j++){
      const a=j*Math.PI*2/sides;
      const x=cx+rx*Math.cos(a);
      points.push(x,-h,rz*Math.sin(a));
      uv.push((x+50)/100,1-h/140);
      if(i) {
        const k=i*sides+j, m=i*sides+(j+1)%sides;
        indices.push(k-sides,m-sides,k,m-sides,m,k);
      }
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

function starShape() {
  const shape=new T.Shape();
  for(let i=0;i<10;i++) {
    const t=i*Math.PI/5,r=i%2 ? 12 : 25;
    const x=r*Math.sin(t), y=r*Math.cos(t);
    if (!i) shape.moveTo(x,y); else shape.lineTo(x,y);
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:6,bevelSegments:3,bevelThickness:3,bevelSize:2});
}

export function createScene(canvas,context) {
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const camera=new T.OrthographicCamera(0,1,1,0,1,3000),scene=new T.Scene();
  camera.position.z=1500;
  const key=new T.DirectionalLight(0xfff4e4,2.3), bounce=new T.DirectionalLight(0xff8346,2.8);
  key.position.set(-3,6,5);bounce.position.set(3,-4,-2);
  scene.add(key,bounce,new T.HemisphereLight(0xffefdf,0xffcdba,1.92));
  const map=wool(), gold=new T.MeshPhongMaterial({color:0xffbe37,specular:0xfff2a5,shininess:14});
  const cream=new T.MeshStandardMaterial({color:0xfff7d9,roughness:1});
  const knit=new T.MeshStandardMaterial({map,roughness:.94,side:T.DoubleSide});
  const loop=new T.MeshStandardMaterial({color:0xb01129});
  const shape=stockingShape(), fluff=new T.SphereGeometry(1,12,9);
  const pattern=new T.Group();
  function add(geo,mat,x,y,z) {
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);pattern.add(m);return m;
  }
  add(shape,knit,0,0,0);
  add(new T.TorusGeometry(7,2.6,8,20),loop,21,-9,0).scale.y=1.3;
  add(fluff,gold,21,-3,1).scale.setScalar(4.3);
  add(new T.CylinderGeometry(25,25,20,36),cream,11,-26,0).scale.z=.8;
  const tuft=new T.InstancedMesh(fluff,cream,48);
  const t=new T.Object3D();
  for(let i=0;i<48;i++) {
    const a=i*Math.PI/12;
    t.position.set(11+23*Math.cos(a),-21-10*Math.floor(i/24)+Math.cos(7*a),18*Math.sin(a));
    t.scale.set(5.1,7+Math.sin(i*13),4.8);t.updateMatrix();tuft.setMatrixAt(i,t.matrix);
  }
  pattern.add(tuft);
  add(fluff,gold,31,-39,14).scale.setScalar(5.4);
  add(new T.TorusGeometry(5.5,1,6,20),gold,31,-39,14).rotation.x=1.35;
  const socks=[pattern,...Array.from({length:4},()=>pattern.clone())];
  const star=new T.Mesh(starShape(),gold),light=new T.PointLight(0xffab2f,6500,200,1.6);
  scene.add(...socks,star,light);
  let width,height;
  return {
    draw(w,h,poses,size,index,starY,lift,time) {
      if (w!==width || h!==height) {
        width=w;height=h;renderer.setSize(w,h,false);
        camera.right=w;camera.top=h;camera.updateProjectionMatrix();
      }
      const scale=size/100;
      socks.forEach((sock,i)=>{
        const p=poses[i];
        sock.visible=!!p;
        if(!p)return;
        sock.position.set(p.x-7*scale,h-p.y,p.depth*size*.73);
        sock.rotation.set(.06, .09*Math.sin(time+i)+p.spin*1.35,p.spin);
        sock.scale.setScalar(scale*(1+p.depth*.11));
      });
      star.visible=light.visible=index!=null && lift>0;
      if(star.visible){
        star.position.set(poses[index].x,h-starY,size*.25);
        star.scale.setScalar(scale*lift*(1+.07*Math.sin(time*5)));
        star.rotation.set(.1,Math.sin(time*3)*.56,Math.sin(time*2)*.12);
        light.position.copy(star.position);light.position.z+=24;light.intensity=6200*scale**1.6*lift;
      }
      renderer.render(scene,camera);
    },
    dispose(){
      scene.traverse(obj=>{if(obj.isInstancedMesh)obj.dispose();});
      pattern.traverse(obj=>obj.geometry?.dispose());
      star.geometry.dispose();
      for(const m of [map,gold,cream,knit,loop])m.dispose();
      renderer.dispose();
      if(!context.isContextLost())renderer.forceContextLoss();
    }
  };
}
