import * as T from './vendor/three/three.module.min.js';
import {surfaces} from './reality-floor.js';
import {createWorld} from './reality-world.js';
import {archShape,primitives} from './reality-props.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

async function loadRenderer(env) {
  const imports = {env:{sinf:Math.sin,cosf:Math.cos,fminf:Math.min,fmaxf:Math.max,...env}};
  const core = window.GameDemo ? (await import('./reality-static.js')).instantiate(imports) :
    (await WebAssembly.instantiateStreaming(fetch('/reality.wasm'),imports)).instance.exports;
  const bytes = new Uint8Array(core.memory.buffer);
  const shader = ptr => new TextDecoder().decode(bytes.subarray(ptr,bytes.indexOf(0,ptr)));
  return {...core,sky:shader(core.skyFragment()),water:shader(core.waterFragment()),
    portal:shader(core.portalFragment())};
}

function makeGate(pair,sign,core,kit,layers) {
  const group = new T.Group(), hinge = new T.Group(), panel = new T.Group();
  pair.add(group);
  group.add(hinge);
  hinge.position.set(sign*.52,0,.008);
  panel.position.x = -sign*.52;
  hinge.add(panel);
  layers[0] = group;
  layers[1] = panel;
  core.drawDoor(sign);
  const color = sign<0 ? 0xff426e : 0x29eaff;
  kit.target(panel);
  kit.glow(0,1.985,.24,1.65,color);
  const light = new T.PointLight(color,1.2,4);
  light.position.set(0,.7,1.04);
  group.add(light);
  const windowShape = new T.ShapeGeometry(archShape(.525,.345,2.77),24);
  const {position,uv} = windowShape.attributes;
  for (let i=0; i<position.count; i++)
    uv.setXY(i,(position.getX(i)+.525)/1.05,(position.getY(i)-.345)/2.95);
  const portal = new T.ShaderMaterial({
    uniforms:{image:{value:null},clock:{value:0},lost:{value:false},
      travel:{value:0},resolution:{value:new T.Vector2()}},
    vertexShader:`
      varying vec2 v;
      void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:core.portal
  });
  const opening = new T.Mesh(windowShape,portal);
  opening.position.z = -.11;
  group.add(opening);
  return {group,hinge,opening,portal,light,side:sign < 0 ? 'left' : 'right'};
}

export async function createStage() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2',{antialias:true,alpha:true});
  if (!context) return;
  const pair = new T.Group(), crown = new T.Group(), layers = [];
  const materials = {};
  const kit = primitives(pair,materials);
  const core = await loadRenderer({...kit,layer:n => kit.target(layers[n]),gate,view});
  Object.assign(materials,surfaces(core));
  const gates = [-1,1].map(sign => makeGate(pair,sign,core,kit,layers));
  kit.target(crown);
  core.crown();
  kit.flush();
  const renderer = new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const camera = new T.PerspectiveCamera(45,1,.04,100);
  const windowCamera = new T.PerspectiveCamera(55,1,.1,100);
  const destination = new T.WebGLRenderTarget(512,512);
  for (const gate of gates) gate.portal.uniforms.image.value = destination.texture;
  canvas.id = 'stage';
  canvas.setAttribute('aria-hidden','true');
  document.getElementById('atmosphere').before(canvas);
  const main = document.querySelector('main');
  let state, spread, since, frame, active = false, current, next;
  let drag, suppressClick = false, pointer = 0, pan = 0, tilt = 0, lean = 0;
  function redraw() {
    if (active && reduced.matches) render(performance.now());
  }
  function layout() {
    if (!active) return;
    const rect = document.querySelector('.left .frame,.crown').getBoundingClientRect();
    const w = canvas.clientWidth, h = canvas.clientHeight, scale = rect.height/(crown.visible ? 2.35 : 4);
    spread = crown.visible ? 2 : (w/2 - rect.left - rect.width/2)/scale;
    const pixels = Math.min(devicePixelRatio,2,Math.sqrt(1550000/(w*h)));
    if (canvas.width !== Math.round(w*pixels) || canvas.height !== Math.round(h*pixels)) {
      renderer.setSize(Math.round(w*pixels),Math.round(h*pixels),false);
      destination.setSize(Math.round(580*w/h),580);
    }
    for (const gate of gates) gate.portal.uniforms.resolution.value.set(canvas.width,canvas.height);
    camera.fov = 360/Math.PI * Math.atan(h/(18*scale));
    camera.setViewOffset(w,h,0,h/2 - rect.top - scrollY - scale*(crown.visible ? 1.13 : 2.15),w,h);
    windowCamera.aspect = w/h;
    windowCamera.updateProjectionMatrix();
    redraw();
  }
  const observer = new ResizeObserver(layout);
  observer.observe(document.body);
  addEventListener('resize',layout);

  // A drag orbits the two thresholds, while an unmoved tap still picks a door.
  main.addEventListener('pointerdown',event => {
    suppressClick = false;
    if (!active || crown.visible || state.phase==='reveal' || !event.isPrimary || event.button!==0 ||
        event.target.closest('section,a')) return;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  addEventListener('pointermove',event => {
    if (!active || !event.isPrimary) return;
    if (!drag) {
      if (!reduced.matches && event.pointerType==='mouse') pointer = (event.clientX/innerWidth-.5)*.32;
      return;
    }
    const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
    if (!suppressClick && Math.hypot(dx,dy)<8) return;
    suppressClick = true;
    document.documentElement.classList.add('looking');
    pointer = T.MathUtils.clamp(dx/innerWidth*1.7,-.68,.68);
    tilt = T.MathUtils.clamp(dy/innerHeight*5,-1.3,1.65);
    if (reduced.matches) { pan=pointer; lean=tilt; redraw(); }
  });
  function release(event) {
    if (event.pointerId!==drag?.id) return;
    document.documentElement.classList.remove('looking');
    drag = null;
    pointer = tilt = 0;
    if (active && reduced.matches) { pan=lean=0; redraw(); }
  }
  addEventListener('pointerup',release);
  addEventListener('pointercancel',release);
  addEventListener('blur',() => { if (drag) release({pointerId:drag.id}); });
  main.addEventListener('click',event => {
    if (suppressClick && event.detail) {
      event.preventDefault();
      event.stopPropagation();
    }
    suppressClick = false;
  },true);

  // C++ issues one pose per gate and draws the portal pass before the main view.
  let time = 0, last = 0;
  function gate(n,x,yaw,swing,power,travel) {
    const {group,hinge,light,opening,portal,side} = gates[n];
    const down = state.result?.collapsed[side];
    group.position.x = x;
    group.rotation.y = yaw;
    hinge.rotation.y = swing;
    light.color.setHex(down ? 0xff1200 : n ? 0x29eaff : 0xff426e);
    light.intensity = power;
    opening.visible = state.phase==='reveal';
    portal.uniforms.lost.value = !!down;
    portal.uniforms.clock.value = time;
    portal.uniforms.travel.value = travel;
    if (!n) document.documentElement.classList.toggle('traveling',travel>.025);
  }
  function view(preview,x,y,z,tx,ty,tz) {
    const world = preview ? next : current;
    const lens = preview ? windowCamera : camera;
    lens.position.set(x,y,z);
    lens.lookAt(tx,ty,tz);
    world.update(time,spread);
    renderer.setRenderTarget(preview ? destination : null);
    renderer.render(world.scene,lens);
  }
  function render(now) {
    const motion = !reduced.matches;
    time = motion ? now/1000 : 0;
    const reveal = state.phase==='reveal', elapsed = (now-since)/1000;
    const remaining = (state.end-state.start)/1000-elapsed;
    const choice = state.me?.choice, result = state.result;
    const advance = reveal && !result.retry && !state.winner && !result.out.includes(state.me?.id);
    const target = choice || (reveal && (result.collapsed.left ? 'right' : 'left'));
    const mix = motion ? 1-Math.exp(-Math.max(0,now-last)/93) : 1;
    last = now;
    pan += (pointer-pan)*mix;
    lean += (tilt-lean)*mix;
    if (crown.visible) {
      crown.rotation.set(.14,time*.72,Math.sin(time)*.05);
      crown.position.y = 1.05+.055*Math.sin(time*2);
    }
    core.drawFrame(time,elapsed,remaining,spread,pan,lean,target ? target==='left' ? -1 : 1 : 0,
      state.phase==='choose',reveal,reveal && !!next,advance,motion,current.watcher);
    if (motion) frame = requestAnimationFrame(render);
  }
  function update(s) {
    cancelAnimationFrame(frame);
    state = s;
    crown.visible = s.phase==='done';
    pair.visible = !crown.visible;
    active = !!document.querySelector('.gates,.crown') && !context.isContextLost();
    canvas.hidden = !active;
    document.documentElement.classList.toggle('rendered',active);
    document.documentElement.classList.remove('traveling');
    if (drag && s.phase!=='choose') release({pointerId:drag.id});
    const level = crown.visible ? 1 : s.level;
    if (!active || current?.level!==level) {
      pair.removeFromParent();
      crown.removeFromParent();
      current?.dispose();
      current = active ? next?.level===level ? next : createWorld(level,materials,core) : null;
      if (next && next!==current) next.dispose();
      next = null;
      current?.scene.add(pair,crown);
    }
    if (!active) return;
    since = performance.now() - (s.now-s.start);
    if (s.phase==='reveal' && !next && !(s.result.collapsed.left && s.result.collapsed.right))
      next = createWorld(level+1,materials,core);
    layout();
    if (!reduced.matches) render(performance.now());
  }
  canvas.addEventListener('webglcontextlost',event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    document.documentElement.classList.remove('rendered','traveling');
    canvas.hidden=true;
    active=false;
  });
  reduced.addEventListener('change',() => { if (state) update(state); });
  canvas.addEventListener('webglcontextrestored',() => { if (state) update(state); });
  return {update};
}
