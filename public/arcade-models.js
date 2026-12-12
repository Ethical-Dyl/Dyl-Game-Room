import * as T from './vendor/three/three.module.min.js';

const W = window.ArcadeWorld, tau = Math.PI * 2;
const brass = 0xd48332, gold = 0xffc551, cream = 0xffefbe, dark = 0x190f29;
const mint = 0x73ffec, rose = 0xff3d72;
const glass = [0xfa618a, 0x28dbc4, 0xb381ff, 0x68caff, 0xfc7847];

function starShape() {
  const path = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10, r = i % 2 ? .45 : 1;
    path[i ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a));
  }
  return new T.ExtrudeGeometry(path, {depth:.22, bevelSize:.05, bevelThickness:.05, bevelSegments:2});
}

// Round head tapering into a scalloped, trailing sheet.
function sheet() {
  const geo = new T.SphereGeometry(1, 36, 24), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const skirt = Math.max(0, -y), wave = Math.sin(Math.atan2(x, z) * 6);
    const edge = Math.min(1, skirt * 1.24);
    const width = (1 + .16 * edge) / Math.max(.56, Math.hypot(x,z));
    if (skirt) pos.setXYZ(i, x * width + .26 * edge * edge,
                         -edge * (1 + .27 * wave * Math.hypot(x,z) - .14 * x), z * (1 - skirt * .4));
  }
  geo.computeVertexNormals();
  return geo;
}

function softLight() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d'), gradient = ctx.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(.42, '#ffffff65');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(canvas);
}

export function cabinet(canvas, context, id) {
  const renderer = new T.WebGLRenderer({canvas, context, alpha:true, antialias:true});
  const scene = new T.Scene();
  // Project the floor exactly onto the 300 × 300 touch plane, even with the raised camera.
  const slope = id === 'manor' ? .48 : .32, half = 150 / Math.hypot(1, slope);
  const camera = new T.OrthographicCamera(-150, 150, half, -half, 1, 900);
  camera.position.set(150, -150 - 500 * slope, 500);
  camera.lookAt(150, -150, 0);
  const sun = new T.DirectionalLight(0xffedcb, 2.25);
  sun.position.set(-240, 250, 330);
  const rim = new T.DirectionalLight(0xa5dfff, 2.55);
  rim.position.set(90, 180, -45);
  const lamp = new T.PointLight(0xffb13b, 1250, 70);
  scene.add(sun, rim, lamp, new T.HemisphereLight(0xfff8f4, 0xa19cca, 1.64));

  const enamel = new T.MeshPhongMaterial({specular:0x989298, shininess:38});
  const lit = new T.MeshBasicMaterial();
  const glow = new T.MeshBasicMaterial({map:softLight(), transparent:true, depthWrite:false});
  // A batch shares geometry and material across the whole board, including the maze walls.
  const batches = [], pose = new T.Object3D(), tint = new T.Color();
  function batch(geometry, capacity, material = enamel) {
    const mesh = new T.InstancedMesh(geometry, material, capacity);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    batches.push(mesh);
    scene.add(mesh);
    return (x, y, z, w, h, d, color, turn = 0, tilt = 0) => {
      pose.position.set(x, -y, z);
      pose.scale.set(w, h, d);
      pose.rotation.set(tilt, 0, turn, 'ZXY');
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count, pose.matrix);
      mesh.setColorAt(mesh.count++, tint.setHex(color));
    };
  }
  const box = batch(new T.BoxGeometry(), 360);
  const ball = batch(new T.SphereGeometry(1, 16, 12), 240);
  const disc = batch(new T.CylinderGeometry(1, 1, 1, 36).rotateX(Math.PI / 2), 70);
  const hoop = batch(new T.TorusGeometry(1, .1, 8, 40), 72);
  const star = batch(starShape(), 36);
  const cloak = batch(sheet(), 5);
  const bulb = batch(new T.SphereGeometry(1, 10, 8), 125, lit);
  const halo = batch(new T.PlaneGeometry(), 100, glow);
  const shade = (x,y,r) => halo(x + 1,y + 3,.1,r * 3,r * 2.5,1,0x030111);
  const shine = (x,y,z,r,color) => halo(x,y,z,r * 2,r * 2,1,color);
  const dot = (x,y,z,r,color) => bulb(x,y,z,r,r,r,color);
  const ring = (x,y,z,r,color) => hoop(x,y,z,r,r,r,color);
  function beam(x1,y1,x2,y2,z,thickness,depth,color) {
    box((x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1)+.45,thickness,depth,color,Math.atan2(y1-y2,x2-x1));
  }
  function spirit(x, y, t, royal = false, angry = false) {
    const color = royal ? 0xffb224 : angry ? 0xf4a9fc : 0x75f7dc;
    const sway = Math.sin(t * 2.7), z = 13 + 2 * sway;
    y += slope * 13;
    shade(x,y + 6,10);
    shine(x,y,1,25,royal ? 0xffb329 : angry ? 0xff4a9c : 0x25d8c7);
    cloak(x,y,z,9.6,10.6,6.4,color,.09 * sway,Math.atan(slope));
    const blink = Math.sin(t*2.1) > .985;
    for (const sign of [-1,1]) {
      ball(x+sign*9,y+2,z+2,2.7,4.8,3.2,color,sign*(1.17 + .32*sway));
      bulb(x+sign*3.6,y+.8,z+6.4,1.52,blink ? .36 : 2.2,1.2,dark,sign*(angry ? .72 : .06));
      if (!blink) dot(x+sign*3.6-.35,y+.4,z+7.5,.5,0xffffff);
      bulb(x+sign*5.7,y+3.3,z+5,1.45,.84,.8,rose);
    }
    bulb(x,y+4.1,z+6.8,1.65,1.55,1,dark);
    if (!angry) bulb(x,y+5.2,z+7.6,1,.6,.75,rose);
    if (royal) {
      box(x+.6,y-10,z,11,4,6,gold,-.17);
      for (let j=-1; j<=1; j++) {
        box(x+1+j*4,y-12+j*.7,z,3,4,3,gold,j*.45-.17);
        dot(x+1+j*5,y-14+j*.7,z+1,1.25,cream);
      }
      star(x,y-10,z+3,2.3,2.3,2.3,0xff5e34);
    }
  }

  function manor(v, wisp, t) {
    const {maze, actors, focus} = v, player = actors.find(p => p.i === focus);
    const unit = W.tile, edge = W.edge;
    function wall(x,y,horizontal) {
      const w = horizontal ? unit : 4, h = horizontal ? 4 : unit;
      box(x,y,3,w,h,6,0x11433e);
      box(x,y,6,w,h,1,0x59a18a);
      box(x,y,6.7,horizontal ? unit : 1,horizontal ? 1 : unit,.6,0xf5cf7c);
    }
    for (let row=0; row<=W.grid; row++) {
      for (let col=0; col<=W.grid; col++) {
        const x = edge + unit * col, y = edge + unit * row, i = row * W.grid + col;
        if (col < W.grid && (row === W.grid || !(maze.open[i] & 1))) wall(x+unit/2,y,true);
        if (row < W.grid && (col === W.grid || !(maze.open[i] & 8))) wall(x,y+unit/2,false);
        box(x,y,3.3,5,5,7,0x285c57);
        ball(x,y,7,2.65,2.65,2.4,brass);
        if ((row === 0 || col === W.grid || row === W.grid || col === 0) && (row + col) % 2 === 0) {
          dot(x,y,10,1.8,cream);
          shine(x,y,11,9,0xffbc54);
        }
      }
    }
    const door = W.center(maze.exit), open = player.keys === 3;
    const color = open ? mint : brass;
    shade(door.x,door.y,13);
    for (let j=0; j<2; j++) {
      const r = 12-j*2.5, face = j ? open ? 0x01795e : 0x6f2028 : color;
      disc(door.x,door.y-2,2+j*2,r,r,2,face);
      box(door.x,door.y+5,2+j*2,r*2,15,2,face);
    }
    if (open) shine(door.x,door.y,6,19,mint);
    else {
      ring(door.x,door.y+1,6,3.4,gold);
      box(door.x,door.y+6,6,9,7,2,gold);
      dot(door.x,door.y+6,7.3,1.55,dark);
    }
    maze.keys.forEach((cell,j) => {
      if (player.keys & 1 << j) return;
      const {x,y} = W.center(cell), z = 8 + 1.8*Math.sin(t*3);
      shine(x,y,1,17,0xffa222);
      hoop(x-5,y+6,z,4.8,4.8,13,gold);
      star(x + 6,y + 10,z+2,1.4+.5*Math.cos(t*4),2.5,1,cream,t);
      beam(x-1,y+3,x+8,y-4,z,2.5,2.6,gold);
      for (let k=0; k<2; k++) box(x+6+3*k,y+1-2*k,z,2.2,5,2.5,gold,.65);
      dot(x-7,y+2,z+1,1.1,cream);
    });
    if (wisp.state === 'hunting') spirit(wisp.x,wisp.y,t,false,true);
    for (const p of actors) {
      if (p.out) continue;
      const own = p.i === focus, color = own ? cream : glass[p.i % 5];
      const z = own ? 15 : 5, x = p.x, y = p.y + slope * z;
      if (own) lamp.position.set(x,-y,28 + Math.sin(t*8));
      shine(x,y,1,own ? 21 : 8,own ? 0xff9b21 : color);
      ball(x,y,z,own ? 5.3 : 3.6,own ? 6 : 4,4,color);
      if (own) {
        ring(x,y-5,z,3.8,gold);
        dot(x,y,z+3.6,3.6,0xfffa95);
        for (const side of [-1,1]) box(x+side*4.6,y,z+3,1,10,1,brass);
      }
      for (const sign of [-1,1]) box(x,y+sign*(own ? 5 : 3.6),z,own ? 12 : 8,2,7,own ? brass : 0x253238);
    }
  }

  function seance(v, items, t) {
    const {pin, actors, focus} = v;
    pin.holes.forEach(({x,y,r},i) => {
      const win = i === pin.gold, color = win ? 0xffac21 : 0x26eaff;
      shine(x,y,.1,32,color);
      disc(x,y,1,r+4,r+4,2,brass);
      disc(x,y,2.4,r+2,r+2,1.6,0x180f2d);
      ring(x,y,3,r+1,color);
      for (let j=0; j<25; j++) {
        const a = t*1.8+j*.54, d = r*(.17+.032*j);
        dot(x+d*Math.cos(a),y+d*Math.sin(a),4,.25+j*.052,j%4 ? color : cream);
      }
      shine(x,y,4,r*.82,color);
      if (win) star(x,y,5,6,6,5,cream,t*.6);
    });
    pin.bumpers.forEach(({x,y,r},i) => {
      shade(x,y,r+4);
      disc(x,y,2,r,r,4,0x833254);
      ring(x,y,4,r-1,gold);
      disc(x,y,4,r-3,r-3,3,0x532265);
      ring(x,y,6,r-5,0xd56eff);
      disc(x,y+2,7,6,6,6,cream);
      ball(x,y+2,10,6,5,2,0xffbb7f);
      for (let j=-1;j<=1;j++) ball(x+j*3.8,y+5,10,1.35,2+j%2,1.4,cream);
      const flicker = Math.sin(t*12+i);
      shine(x,y-2,13,15,0xff5c08);
      bulb(x,y-2,14,3.2,6+flicker,2.6,0xff8024,flicker*.2);
      bulb(x,y,16,1.8,3.5,2,0xfffbc0);
    });
    for (const p of actors) {
      const own = p.i === focus, color = own ? gold : glass[p.i%5];
      const x = p.x, y = p.y, z = own ? 11 : 5;
      if (own) lamp.position.set(x,-y,26);
      shade(x,y,8);
      shine(x,y,1,own ? 17 : 10,color);
      ball(x,y+slope*z,z,6.7,6.7,6,color);
      if (own) star(x,y+5,z+6,4.4,4.4,3,0x83322f,p.flying ? t*8 : 0);
      else dot(x-2,y,z+5,1.25,cream);
    }
  }

  function guestbook(v, spirits, t) {
    for (const g of spirits) {
      const {x,y,kind} = g;
      if (kind !== 'blot') {
        spirit(x,y,t+g.id,kind === 'gold');
        continue;
      }
      shine(x,y,1,19,rose);
      for (let j=0; j<10; j++) {
        const a = j*tau/10 + t*.3, r = j%3 ? 8 : 11;
        ball(x+Math.cos(a)*r,y+Math.sin(a)*r,4,3,2,3,dark,-a);
      }
      ball(x,y+2,7,9,9,7,0x150922);
      for (const sign of [-1,1]) {
        const k = x+sign*3.5;
        for (const angle of [-.75,.75]) box(k,y+3,14,5,1.5,1,0xff3366,angle);
      }
    }
  }
  const draw = {manor,seance,guestbook}[id];
  return {
    render(v, items, width) {
      if (canvas.width !== width) renderer.setSize(width,width,false);
      for (const mesh of batches) mesh.count = 0;
      draw(v, items, v.reduced ? 0 : v.t);
      for (const mesh of batches) {
        mesh.visible = mesh.count > 0;
        if (!mesh.visible) continue;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
      renderer.render(scene,camera);
    },
    dispose() {
      for (const mesh of batches) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      glow.map.dispose();
      for (const material of [glow,lit,enamel]) material.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    }
  };
}
