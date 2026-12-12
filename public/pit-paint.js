'use strict';
window.PitPaint = (function(){
  const colors=PitData.colors, mix=(a,b,t)=>a+(b-a)*t;
  function polygon(ctx,points,color) {
    if(points.length<3) return;
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
    ctx.closePath();ctx.fill();
  }
  function ellipse(ctx,x,y,w,h,color) {
    ctx.beginPath();ctx.ellipse(x,y,Math.max(.2,w),Math.max(.2,h),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function size(canvas) {
    const w=Math.max(1,Math.round(canvas.clientWidth)),h=Math.max(1,Math.round(canvas.clientHeight));
    const ratio=Math.min(window.devicePixelRatio||1,1.7);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)) {
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    const ctx=canvas.getContext('2d');ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    return {ctx,w,h};
  }
  function geometry(course) {
    const lane=(p,n)=>{
      const dx=n[0]-p[0],dz=n[1]-p[1],len=Math.hypot(dx,dz);
      return {x:p[0],z:p[1],rx:dz/len,rz:-dx/len};
    };
    const line=course.points.map((p,i)=>lane(p,course.points[(i+1)%course.points.length]));
    const side=(p,width)=>[p.x+p.rx*width,0,p.z+p.rz*width];
    const half=course.width/2;
    const strips=line.map((p,i)=>{
      const n=line[(i+1)%line.length], band=(l,r)=>[side(p,l),side(n,l),side(n,r),side(p,r)];
      return {x:(p.x+n.x)/2,z:(p.z+n.z)/2,road:band(-half,half),left:band(-half-.7,-half),
        right:band(half,half+.7),middle:band(-.09,.09),i};
    });
    const finish=Array.from({length:16},(_,i)=>{
      const col=i%8,row=i>>3,pt=(x,d)=>[line[0].x+line[0].rx*x-line[0].rz*d,.015,line[0].z+line[0].rz*x+line[0].rx*d];
      const x=(col/8-.5)*course.width,dx=course.width/8;
      return {p:[pt(x,row*.75),pt(x+dx,row*.75),pt(x+dx,(row+1)*.75),pt(x,(row+1)*.75)],color:(col+row)%2?'#263d40':'#fff3d7'};
    });
    const mints=line.flatMap((p,i)=>i%6?[]:[-1,1].map(s=>({kind:'mint',x:p.x+s*11*p.rx,z:p.z+s*11*p.rz})));
    return {line,strips,finish,mints};
  }
  function chase(canvas,course,geo,grid,karts,driver,people,time) {
    const me=karts.find(k=>k.id===driver);if(!me)return;
    const {ctx,w,h}=size(canvas),sin=Math.sin(me.h),cos=Math.cos(me.h);
    const cx=me.x-sin*8.6,cz=me.z-cos*8.6,camY=4.0,f=Math.min(w*.82,h*.95),horizon=h*.32;
    function view([x,y,z]) {const dx=x-cx,dz=z-cz;return [dx*cos-dz*sin,y-camY,dx*sin+dz*cos];}
    const screen=v=>[w/2+f*v[0]/v[2],horizon-f*v[1]/v[2]];
    function face(points,color) {
      const raw=points.map(view),out=[];
      for(let i=0;i<raw.length;i++){
        const a=raw[i],b=raw[(i+1)%raw.length];
        if(a[2]>=.85)out.push(a);
        if((a[2]>=.85)!==(b[2]>=.85)){
          const t=(.85-a[2])/(b[2]-a[2]);out.push([mix(a[0],b[0],t),mix(a[1],b[1],t),.85]);
        }
      }
      polygon(ctx,out.map(screen),color);
    }
    function sprite(x,y,z) {
      const p=view([x,y,z]);if(p[2]<1.1||p[2]>200)return null;
      const [sx,sy]=screen(p);return {x:sx,y:sy,s:f/p[2],depth:p[2]};
    }
    canvas.style.backgroundPositionX=(50+Math.sin(me.h)*47)+'%';
    ctx.clearRect(0,0,w,h);
    const land=ctx.createLinearGradient(0,horizon,0,h);land.addColorStop(0,'#b6d9f9');land.addColorStop(.4,'#d4ebff');land.addColorStop(1,'#fbf6ff');
    ctx.fillStyle=land;ctx.fillRect(0,horizon,w,h-horizon);
    const depth=o=>(o.x-cx)*sin+(o.z-cz)*cos;
    const strips=geo.strips.map(s=>({s,d:depth(s)})).filter(o=>o.d>-8&&o.d<190).sort((a,b)=>b.d-a.d);
    for(const {s}of strips){
      const curb=s.i%4<2?'#d7464a':'#fff3d9';
      face(s.road,s.i%8<4?'#4b5e89':'#51638f');face(s.left,curb);face(s.right,curb);
      if(s.i%5===0)face(s.middle,'#c8cbb0');
      if(s.i===0)for(const t of geo.finish)face(t.p,t.color);
    }
    function kart(k,slot) {
      const ks=Math.sin(k.h),kc=Math.cos(k.h);
      const pos=(x,y,z)=>[k.x+kc*x+ks*z,y,k.z-ks*x+kc*z];
      const ground=sprite(k.x,.03,k.z);if(!ground)return;
      ellipse(ctx,ground.x,ground.y,ground.s*1.28,ground.s*.32,'#25383a65');
      const model=people.get(k.id).kart,parts=[];
      function box(x,y,z,wx,wy,wz,base,top,side) {
        const p=[[-wx,-wz],[wx,-wz],[wx,wz],[-wx,wz]].map(([a,b])=>pos(x+a,y,z+b));
        const lid=p.map(v=>[v[0],v[1]+wy,v[2]]);
        const add=(ps,color)=>parts.push({ps,color,depth:ps.reduce((a,v)=>a+view(v)[2]/ps.length,0)});
        add(lid,top);
        for(let i=0;i<4;i++){const n=(i+1)%4;add([p[i],p[n],lid[n],lid[i]],i%2?side:base);}
      }
      for(const a of [-.83,.83])for(const b of [-1,.85])box(a,.04,b,.2,.53,.35,'#243135','#434846','#1a262b');
      box(0,.27,0,model==='cruiser'?.97:.78,.38,1.32,colors[slot],colors[slot],'#33494c');
      box(0,.65,.68,.57,.22,.55,colors[slot],'#f8e9c4',colors[slot]);
      box(0,.62,-1,.61,.32,.3,'#304044','#59625c','#344549');
      box(0,.95,-1.28,model==='drifter'?1.14:.92,.11,.23,'#344145',colors[slot],'#d9be8e');
      parts.sort((a,b)=>b.depth-a.depth);for(const p of parts)face(p.ps,p.color);
      const helm=sprite(k.x,1.21,k.z);
      if(helm){
        const radius=helm.s*.48;
        ellipse(ctx,helm.x,helm.y,radius,radius*1.03,'#ead8a1');
        ellipse(ctx,helm.x,helm.y-radius*.1,radius*.89,radius*.79,slot%2?'#f9cd65':'#f7f0d8');
        ellipse(ctx,helm.x,helm.y+radius*.12,radius*.84,radius*.19,'#455457');
        ellipse(ctx,helm.x-radius*.27,helm.y-radius*.4,radius*.22,radius*.12,'#fff9e2');
      }
      if(k.boost||k.drift){
        const spark=sprite(...pos(0,.27,-1.7));if(spark)ellipse(ctx,spark.x,spark.y,spark.s*.45,spark.s*(.2+Math.abs(Math.sin(time/60))*.36),k.boost?'#70eff3':'#efbf58');
      }
      if(k.id!==driver && ground.depth<47){
        const label=people.get(k.id).name.replace(' · CPU','');
        ctx.font=`bold ${Math.max(10,Math.min(15,ground.s*.8))}px system-ui`;ctx.textAlign='center';
        ctx.lineWidth=3;ctx.strokeStyle='#183737';ctx.strokeText(label,ground.x,ground.y-2.05*ground.s);
        ctx.fillStyle='#fff3d5';ctx.fillText(label,ground.x,ground.y-2.05*ground.s);
      }
    }
    const objects=[...geo.mints];
    course.trees.forEach(([x,z,scale])=>objects.push({x,z,kind:'fir',scale}));
    course.boxes.forEach(([x,z],i)=>{if(grid.boxes?.[i])objects.push({x,z,kind:'gift'});});
    for(const [x,z]of grid.slicks||[])objects.push({x,z,kind:'slick'});
    for(const [x,z]of grid.shots||[])objects.push({x,z,kind:'shot'});
    karts.forEach(k=>objects.push({x:k.x,z:k.z,kind:'kart',k}));
    for(const o of objects.map(o=>({...o,d:depth(o)})).filter(o=>o.d>1.1&&o.d<185).sort((a,b)=>b.d-a.d)){
      const b=sprite(o.x,0,o.z);if(!b||b.x<-100||b.x>w+100)continue;
      const {x,y}=b,s=b.s;
      if(o.kind==='kart'){kart(o.k,people.get(o.k.id).slot);continue;}
      if(o.kind==='mint'){
        const cy=y-5*s;
        ctx.fillStyle='#fff6e2';ctx.fillRect(x-.18*s,cy,.36*s,5*s);
        ellipse(ctx,x,cy,1.85*s,1.85*s,'#fff6e2');
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          ctx.beginPath();ctx.moveTo(x,cy);
          ctx.arc(x,cy,s*1.85,a,a+.39);ctx.quadraticCurveTo(x+s*Math.cos(a+1.15),cy+s*Math.sin(a+1.15),x,cy);
          ctx.fillStyle='#ec2242';ctx.fill();
        }
      } else if(o.kind==='fir'){
        const ht=o.scale*s*5;ctx.fillStyle='#795b43';ctx.fillRect(x-ht*.036,y-ht*.33,ht*.072,ht*.33);
        for(let i=0;i<3;i++){
          const base=y-ht*(.14+i*.2),width=ht*(.26-i*.055),top=base-ht*(.51-i*.06);
          polygon(ctx,[[x,top],[x+width,base],[x-width,base]],i===1?'#346759':'#28554d');
          polygon(ctx,[[x,top],[x+width*.60,top+(base-top)*.62],[x-width*.52,top+(base-top)*.55]],'#d4e6d7');
        }
      } else if(o.kind==='gift'){
        const cy=y-s*(1.15+.12*Math.sin(time/230+o.x)),a=s*.57;
        polygon(ctx,[[x-a,cy-a],[x+a,cy-a],[x+a,cy+a],[x-a,cy+a]],'#ba414c');
        ctx.fillStyle='#f9d279';ctx.fillRect(x-a*.15,cy-a,a*.3,a*2);ctx.fillRect(x-a,cy-a*.12,a*2,a*.25);
        ellipse(ctx,x-a*.25,cy-a*1.15,a*.34,a*.18,'#f6df97');ellipse(ctx,x+a*.25,cy-a*1.15,a*.34,a*.18,'#f6df97');
      } else ellipse(ctx,x,y-(o.kind==='shot'?s*.55:0),s*(o.kind==='shot'?.4:1),s*.27,o.kind==='shot'?'#efb344':'#333345');
    }
  }
  function map(canvas,course,karts,people,driver) {
    const {ctx,w,h}=size(canvas),xs=course.points.map(p=>p[0]),zs=course.points.map(p=>p[1]);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
    const scale=Math.min((w-28)/(maxX-minX),(h-26)/(maxZ-minZ));
    const project=(x,z)=>[w/2+(x-(maxX+minX)/2)*scale,h/2-(z-(maxZ+minZ)/2)*scale];
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#0b1c38b8';ctx.fillRect(0,0,w,h);ctx.lineJoin='round';
    ctx.beginPath();course.points.forEach(([x,z],i)=>{const p=project(x,z);if(i)ctx.lineTo(...p);else ctx.moveTo(...p);});ctx.closePath();
    ctx.lineWidth=Math.max(6,course.width*scale+3);ctx.strokeStyle='#b9eaff';ctx.stroke();
    ctx.lineWidth=Math.max(4,course.width*scale);ctx.strokeStyle='#406497';ctx.stroke();
    const [fx,fy]=project(...course.points[0]);ctx.fillStyle='#fff5d8';ctx.fillRect(fx-2,fy-6,4,12);
    [...karts].sort((a,b)=>Number(a.id===driver)-Number(b.id===driver)).forEach(k=>{
      const p=people.get(k.id),[x,y]=project(k.x,k.z);
      if(k.id===driver)ellipse(ctx,x,y,10,10,'#ffdf60');
      ellipse(ctx,x,y,7,7,'#fbf1d2');ellipse(ctx,x,y,5.7,5.7,colors[p.slot]);
      ctx.font='bold 8px system-ui';ctx.fillStyle='#14282b';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(p.slot+1),x,y);
    });
    ctx.textBaseline='alphabetic';
  }
  return {geometry,chase,map};
})();
