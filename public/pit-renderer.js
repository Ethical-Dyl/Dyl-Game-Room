'use strict';
window.PitRenderer = (() => {
  const vertex = `
    attribute vec3 point, normal, tint, surface;
    uniform vec3 camera, origin, lens;
    uniform vec2 heading, turn;
    uniform float motion;
    varying vec3 color, uv, ray, norm;
    vec3 rotateY(vec3 v, vec2 a) {
      return vec3(v.x*a.y+v.z*a.x, v.y, v.z*a.y-v.x*a.x);
    }
    void main() {
      ray = origin + rotateY(point,turn) - camera;
      if (surface.x>9.5) {
        ray+=vec3(sin(point.z+motion*.523599)*.45,-motion,0.);
        ray=mod(ray+vec3(20.,6.,20.),vec3(40.,12.,40.))-vec3(20.,6.,20.);
      }
      vec3 p = rotateY(ray,vec2(-heading.x,heading.y));
      if(surface.x>9.5)p.xy+=(surface.yz-.5)*(.04+.042*fract(point.x));
      gl_Position = vec4(p.x*lens.x,p.y*lens.y+p.z*lens.z,p.z*1.004-0.601,p.z);
      norm = rotateY(normal,turn);
      color = tint;
      uv = surface;
      if(surface.x==9.)uv.y+=motion;
    }`;
  const fragment = `
    precision highp float;
    varying vec3 color, uv, ray, norm;
    void main() {
      if(uv.x>9.5) {
        float opacity=(1.-smoothstep(.1,.5,length(uv.yz-.5)))*smoothstep(1.,4.,length(ray));
        gl_FragColor=vec4(1.,1.,1.,opacity*.76);
        return;
      }
      vec3 n = normalize(norm), eye = normalize(-ray);
      float m = uv.x, u = uv.y, v = uv.z, alpha = 1.0;
      float dist = length(ray);
      vec3 base=color, cream=vec3(1.0,.975,.91);
      // Keep trackside objects between the kart and its chase camera out of the shot.
      if(dist < 5.2 && ray.y > -2.45) discard;
      if (m > .5 && m < 1.5) {
        float x=abs(u);
        float grain=fract(52.982 * fract(dot(floor(uv.yz*23.),vec2(.06711,.00584))));
        base += (grain-.5)*.052 * (1.-smoothstep(7.,38.,dist));
        base += .062*sin(u*.58+1.7)+.024*cos(v*.35);
        base -= .048*(1.-smoothstep(.0,.48,abs(abs(x-3.)-1.)));
        if(x>6.23 || (x<.102 && mod(v,6.)<2.8))base = vec3(.94,.98,1.);
        if(x>5.76 && x<5.89)base=vec3(.35,.91,1.);
      } else if (m > 1.5 && m < 2.5) {
        float stripe=fract(u*2.+v*.86);
        base=mix(base,cream,smoothstep(.45,.51,stripe));
        if(stripe>.77 && stripe<.84) base=vec3(1.,.34,.43);
      } else if (m > 3.5 && m < 4.5) {
        if(mod(floor(u*1.25)+floor(v*1.25),2.)<1.)base=cream;
      } else if (m > 4.5 && m < 5.5) {
        float r=length(uv.yz);
        float p=sin(atan(v,u)*8.+r*11.);
        base=mix(base,cream,smoothstep(-.09,.09,p));
        if(r>.96)base=color;
      } else if(m>5.5 && m<6.5) {
        alpha=.61*(1.-smoothstep(.34,1.,length(uv.yz*2.-1.)));
      } else if(m>8.5) {
        base+=.085*step(.86,fract(u*18.+abs(v-.5)*2.));
      }
      vec3 sun=normalize(vec3(-.56,.88,-.36));
      float lit=max(dot(n,sun),0.);
      float shine=pow(max(0.,dot(n,normalize(eye+sun))),32.);
      float rim=pow(max(0.,1.-abs(dot(eye,n))),3.);
      vec3 c=base*(vec3(.65,.67,.825)+vec3(.52,.455,.31)*lit+.064*n.y);
      if((m>7.5 && m<8.5) || (m>1.5 && m<2.5) || (m>4.5 && m<5.5)) {
        c+=vec3(1.,.96,.86)*shine*.63+vec3(.55,.85,1.)*rim*.32;
      }
      if(m>2.5 && m<3.5)c=mix(base,cream,.31+shine*.6);
      if(m>.5 && m<1.5)c+=vec3(.24,.43,.59)*rim*.53;
      c=mix(c,vec3(.724,.874,.996),smoothstep(25.,128.,dist));
      gl_FragColor=vec4(c,alpha);
    }`;

  function setup(gl,course) {
    const program=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,source); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader); gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const attrs=['point','normal','tint','surface'].map(name=>gl.getAttribLocation(program,name));
    for(const a of attrs) gl.enableVertexAttribArray(a);
    const [camera,heading,lens,origin,turn]=['camera','heading','lens','origin','turn'].map(n=>gl.getUniformLocation(program,n));
    const motion=gl.getUniformLocation(program,'motion'),roll=new Map();
    const meshes=new Map();
    function upload(name,points) {
      const buffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
      meshes.set(name,{buffer,count:points.length/12});
    }
    upload('track',PitModels.circuit(course));
    for(const name of ['present','shade','slick','bolt','jet','charge','snow'])upload(name,PitModels.prop(name));
    function draw(key,x=0,y=0,z=0,yaw=0) {
      const {buffer,count}=meshes.get(key);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      attrs.forEach((a,i)=>gl.vertexAttribPointer(a,3,gl.FLOAT,false,48,i*12));
      gl.uniform3f(origin,x,y,z);
      gl.uniform2f(turn,Math.sin(yaw),Math.cos(yaw));
      gl.drawArrays(gl.TRIANGLES,0,count);
    }
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let yaw=0,target,last=0,boost=0;
    return function frame(grid,karts,driver,people,time) {
      const me=karts.find(k=>k.id===driver), canvas=gl.canvas;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h||!me||gl.isContextLost())return;
      const pixels=Math.min(devicePixelRatio,2,Math.sqrt(1650000/(w*h)));
      if(canvas.width!==Math.round(w*pixels)||canvas.height!==Math.round(h*pixels)){
        canvas.width=Math.round(w*pixels); canvas.height=Math.round(h*pixels);
        gl.viewport(0,0,canvas.width,canvas.height);
      }
      const dt=Math.min(100,time-last);last=time;
      if(target!==driver||reduce.matches){yaw=me.h;target=driver;}
      const diff=Math.atan2(Math.sin(me.h-yaw),Math.cos(me.h-yaw));
      yaw+=diff*(1-Math.exp(-dt/90));
      const sx=Math.sin(yaw),cz=Math.cos(yaw);
      const focal=Math.min(w*1.02,h*.99);
      boost+=((me.boost&&!reduce.matches?1:0)-boost)*(1-Math.exp(-dt/130));
      const f=focal*(1-boost*.105);
      const back=Math.min(8.1,Math.max(6.5,8.25*focal/h)), height=3.72;
      const horizon=.31;
      canvas.style.backgroundPositionX=(50+Math.sin(yaw)*47)+'%';
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(camera,me.x-sx*back,height,me.z-cz*back);
      gl.uniform2f(heading,sx,cz);
      gl.uniform3f(lens,2*f/w,2*f/h,1-2*horizon);
      draw('track');
      grid.slicks.forEach(([x,z])=>draw('slick',x,0,z));
      grid.shots.forEach(([x,z])=>draw('bolt',x,.66,z,time*.013));
      course.boxes.forEach(([x,z],i)=>{
        if(grid.boxes[i])draw('present',x,1.08+.17*Math.sin(time*.004+i),z,time*.0018+i);
      });
      for(const k of karts) {
        const p=people.get(k.id),key=p.slot+p.kart;
        if(!meshes.has(key))upload(key,PitModels.kart(p.slot,p.kart));
        const phase=((roll.get(k.id)||0)+dt*k.speed/2800)%1;
        roll.set(k.id,phase);
        gl.uniform1f(motion,phase);
        const angle=k.h+(k.spin&&!reduce.matches?time*.012:0);
        draw(key,k.x,0,k.z,angle);
        if(k.boost||k.drift)draw(k.boost?'jet':'charge',k.x,.043*Math.sin(time*.04),k.z,angle);
      }
      gl.enable(gl.BLEND);gl.depthMask(false);
      for(const k of karts)draw('shade',k.x,0,k.z,k.h);
      if(!reduce.matches){
        gl.uniform1f(motion,(time*.0013)%12);
        draw('snow');
      }
      gl.depthMask(true);gl.disable(gl.BLEND);
    };
  }

  function create(canvas,course,geo) {
    const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
    if(!gl)return (...args)=>PitPaint.chase(canvas,course,geo,...args);
    let frame=setup(gl,course);
    canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{frame=setup(gl,course);});
    return (...args)=>frame(...args);
  }
  return {create};
})();
