'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const binary = fs.readFileSync(path.join(__dirname,'../public/reality.wasm'));

function renderer() {
  const views = [], gates = [], layers = [];
  let layer;
  function primitive(...args) {
    assert.ok(args.every(Number.isFinite));
    layers[layer]++;
  }
  const env = {
    sinf:Math.sin,cosf:Math.cos,fmaxf:Math.max,fminf:Math.min,
    gate:(...pose) => gates.push(pose),view:(...pose) => views.push(pose),
    layer:n => { layer=n; layers[n]=0; },
    box:primitive,arch:primitive,ball:primitive,rod:primitive,ring:primitive
  };
  const core = new WebAssembly.Instance(new WebAssembly.Module(binary),{env}).exports;
  return {core,views,gates,layers};
}

test('both C++ doors have separate frames and hinges and open in opposite directions', () => {
  const {core,views,gates,layers} = renderer();
  for (const sign of [-1,1]) {
    core.drawDoor(sign);
    assert.ok(layers[0]>0 && layers[1]>0);
    gates.length = views.length = 0;
    core.drawFrame(2,3.8,0,2,0,0,sign,0,1,1,1,1,0);
    assert.ok(gates[0][3]<0 && gates[1][3]>0);
    assert.deepEqual(views.map(p=>p[0]),[1,0]); // live destination before main view
    assert.equal(views[1][1],sign*2);
    assert.equal(views[1][3],0);
  }
});

test('reduced motion and failed crossings keep the camera outside the doors', () => {
  for (const [motion,advance] of [[0,1],[1,0]]) {
    const {core,views,gates} = renderer();
    core.drawFrame(0,3.8,0,2,0,0,-1,0,1,0,advance,motion,0);
    assert.equal(views.length,1);
    assert.equal(views[0][3],9);
    assert.equal(gates[0][5],0);
  }
});

test('all 33 worlds have a distinct sky and level ground below both steps', () => {
  const {core} = renderer(), skies = new Set();
  for (let i=0; i<33; i++) {
    const palette = new Float32Array(core.memory.buffer,core.skyColors(i),9);
    assert.ok(palette.every(v=>v>=0 && v<=1));
    skies.add(palette.join());
    const height = new Float32Array(core.memory.buffer,core.terrain(i,140,120),141*121);
    assert.ok(height.every(Number.isFinite));
    for (let row=87;row<=89;row++) for (let col=65;col<=75;col++)
      assert.equal(Math.abs(height[row*141+col]),0);
  }
  assert.equal(skies.size,33);
});
