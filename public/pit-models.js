'use strict';
// Geometry is built once per meeting, in the simulation's metres, with +Z forward.
window.PitModels = (() => {
  const tau = 2 * Math.PI, {sin, cos} = Math;
  const white = 0xfff6e8, red = 0xf11943, mint = 0x0aa99f, gold = 0xffbc39, dark = 0x22213e;
  const plain=0,road=1,candy=2,light=3,check=4,swirl=5,shadow=6,paint=8,tire=9,flake=10;

  // Position, normal, tint, material and local UVs. Bake scenery into a single draw.
  function mesh() {
    let data = new Float32Array(12288), length = 0, ox=0, oz=0, cs=1, sn=0;
    function origin(x,z,yaw) { ox=x; oz=z; cs=cos(yaw); sn=sin(yaw); }
    function vertex(p,c,m) {
      if(length===data.length) {
        const next = new Float32Array(data.length*2); next.set(data); data=next;
      }
      data[length++]=ox+cs*p[0]+sn*p[2]; data[length++]=p[1]; data[length++]=oz+cs*p[2]-sn*p[0];
      data[length++]=cs*p[3]+sn*p[5]; data[length++]=p[4]; data[length++]=cs*p[5]-sn*p[3];
      data[length++]=(c>>16)/255; data[length++]=((c>>8)&255)/255; data[length++]=(c&255)/255;
      data[length++]=m; data[length++]=p[6]; data[length++]=p[7];
    }
    function quad(a,b,c,d,tint,m=plain) {
      for(const v of [a,b,c,c,d,a]) vertex(v,tint,m);
    }
    function flat(points,n,tint,m=plain,u=1,v=1) {
      quad(...points.map((p,i)=>[...p,...n,i===1||i===2?u:0,i>1?v:0]),tint,m);
    }
    function box(x,y,z,w,h,d,tint,m=plain) {
      const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,f=z-d/2,r=z+d/2;
      for(const side of [-1,1]){
        const X=side===1?b:a,Y=side===1?t:l,Z=side===1?r:f;
        flat([[a,l,Z],[b,l,Z],[b,t,Z],[a,t,Z]],[0,0,side],tint,m,w,h);
        flat([[a,Y,f],[b,Y,f],[b,Y,r],[a,Y,r]],[0,side,0],tint,m,w,d);
        flat([[X,l,f],[X,l,r],[X,t,r],[X,t,f]],[side,0,0],tint,m,d,h);
      }
    }
    function surface(cols,rows,point,tint,m) {
      let previous;
      for(let j=0;j<=rows;j++) {
        const row=[];
        for(let i=0;i<=cols;i++) {
          row.push(point(i/cols,j/rows));
          if(i&&j)quad(previous[i-1],previous[i],row[i],row[i-1],tint,m);
        }
        previous=row;
      }
    }
    function ball(x,y,z,w,h,d,tint,m=plain,cols=12) {
      surface(cols,cols/2,(u,v)=>{
        const a=u*tau,b=(v-.5)*Math.PI,nx=sin(a)*cos(b),ny=sin(b),nz=cos(a)*cos(b);
        return [x+nx*w,y+ny*h,z+nz*d,nx/w,ny/h,nz/d,nx,ny];
      },tint,m);
    }
    function cone(x,y,z,r,top,h,tint,m=plain) {
      surface(10,1,(u,v)=>{
        const a=u*tau,w=r+(top-r)*v;
        return [x+sin(a)*w,y+h*v,z+cos(a)*w,sin(a),(r-top)/h,cos(a),u,h*v];
      },tint,m);
    }
    function shade(x,z,w,d) {
      flat([[x-w,.024,z-d],[x+w,.024,z-d],[x+w,.024,z+d],[x-w,.024,z+d]],[0,1,0],0x15153f,shadow);
    }
    return {origin,quad,flat,box,ball,cone,shade,surface,finish:()=>data.subarray(0,length)};
  }

  function circuit(course) {
    const {points,width,length}=course,n=points.length,half=width/2;
    const model=mesh(), {origin,quad,flat,box,ball,cone,surface}=model;
    const line=PitData.centerline(points);
    flat([[-260,-.06,-260],[260,-.06,-260],[260,-.06,260],[-260,-.06,260]],[0,1,0],0xc5ddf4);
    for(let i=0;i<n;i++) {
      const a=line[i],b=line[(i+1)%n];
      function strip(x,y,X,Y,color,m=plain,side=0) {
        function point(p,j,l,h) {
          return [p.x+p.rx*l,h,p.z+p.rz*l,p.rx*side,side?0:1,p.rz*side,side?h:l,j*length/n];
        }
        quad(point(a,i,x,y),point(a,i,X,Y),point(b,i+1,X,Y),point(b,i+1,x,y),color,m);
      }
      strip(-half,0,half,0,0x506088,road);
      for(const s of [-1,1]) {
        strip(s*half,0,s*(half+.85),.09,i%2?white:red);
        strip(s*(half+.85),.09,s*(half+course.railOffset),.02,0xbde7fa);
        const edge=s*(half+course.railOffset);
        strip(edge,.18,edge,.88,i%4<2?red:white,plain,-s);
        strip(edge,.88,edge+s*.68,1,white);
        strip(edge,.04,edge,.18,0x442448,plain,-s);
      }
    }
    function tree(x,z,h) {
      ball(x,.01,z,h*.42,.06,h*.35,0xacbfe8,plain,8);
      cone(x,0,z,h*.06,h*.045,h*.33,0x8b4442);
      for(let j=0;j<3;j++) {
        const r=h*(.31-j*.052),y=h*(.12+.21*j),height=h*(.47-j*.01);
        cone(x,y,z,r,.03,height,j===1?0x008981:0x086174);
        cone(x,y+h*.074,z,r*.97,.025,height*.89,0xe8fbff);
      }
    }
    function cane(s,h) {
      const radius=.42, bend=1.32;
      cone(0,0,0,radius,radius,h,red,candy);
      surface(10,14,(u,v)=>{
        const a=tau*u,b=v*Math.PI;
        const nx=sin(a)*cos(b),ny=sin(a)*sin(b),nz=cos(a);
        return [s*(bend*(1-cos(b))+nx*radius),h+bend*sin(b)+ny*radius,nz*radius,s*nx,ny,nz,u,h+b*bend];
      },red,candy);
      ball(s*2*bend,h,0,radius,radius,radius,red,plain,8);
    }
    function house(h,i) {
      const w=h*.65;
      box(0,h*.37,0,w*2,h*.74,w*1.4,i%2?0xbc5844:0x1a92a2);
      for(const s of [-1,1]) {
        flat([[0,h*1.18,-w*.82],[0,h*1.18,w*.82],[s*w*1.18,h*.71,w*.82],[s*w*1.18,h*.71,-w*.82]],[s*.62,1,0],0xfffcf8);
        flat([[-w,h*.73,s*w*.7],[w,h*.73,s*w*.7],[0,h*1.18,s*w*.7],[0,h*1.18,s*w*.7]],[0,0,s],0xae493e);
        box(0,h*.73,s*w*.71,w*2,.35,.3,white);
        for(const x of [-.59,0,.59]){
          box(x*w,h*.4,s*w*.71,w*.33,h*.3,.27,0xffba40,light);
          box(x*w,h*.4,s*w*.71,.17,h*.31,.32,0x642f41);
        }
      }
      box(w*.52,h*.96,0,w*.24,h*.51,w*.22,0x803247);
      box(w*.52,h*1.21,0,w*.29,.5,w*.28,white);
    }
    const clear=(x,z,gap)=>points.every(([a,b])=>(a-x)**2+(b-z)**2>gap**2);
    for(const [x,z,h] of course.trees)tree(x,z,h*7.8);
    for(let i=0;i<n;i++){
      const {x,z,yaw,rx,rz}=line[i];
      for(const s of [-1,1]) {
        const anchor=(distance,turn=0)=>origin(x+rx*s*distance,z+rz*s*distance,yaw+turn);
        if(i%2===0) {
          anchor(9.63);
          cone(0,.8,0,.15,.13,.65,dark);
          ball(0,1.54,0,.24,.24,.24,i%4?0xffb625:0x76fcff,light,6);
        }
        if(i%6===2) {
          anchor(11.4);
          if(i%12===2)cane(-s,5.5+sin(i));
          else {
            cone(0,0,0,.19,.18,5.6,white);
            ball(0,5.9,0,1.9,1.9,.48,i%24===8?red:mint,swirl,16);
          }
        }
        if(i%4===0) {
          const ahead=line[(i+3)%n],turn=rx*ahead.rz-rz*ahead.rx;
          if(turn*s>.28){
            anchor(9.69,s*.64);
            box(0,2.16,0,3.8,1.74,.28,dark);
            for(const dx of [-1.22,-.12,.98])for(const dy of [-.64,.64])
              flat([[dx,2.16+dy,-.16],[dx+s*.55,2.16+dy,-.16],[dx,2.16,-.16],[dx-s*.55,2.16,-.16]],[0,0,-1],gold,light);
          }
        }
        if(i%3)continue;
        const d=20+6*(1+sin(i*16+s)),X=x+rx*s*d,Z=z+rz*s*d;
        // Keep the inside of hairpins clear when the course folds back on itself.
        // The largest roof extends 9.4 units from its anchor. Allow for bends between samples.
        if(!clear(X,Z,i%15===0 ? half+course.railOffset+10 : 17))continue;
        anchor(d,s*1.13);
        if(i%15===0)house(7+3*cos(i),i);
        else tree(0,0,8+4*sin(i*5+s));
        if(i%9===0 && clear(X,Z,22))ball(0,-2,0,11,5,11,0xe4efff,plain,10);
      }
      if(i%24===6){
        origin(x,z,yaw);
        for(const s of [-1,1])cone(9.61*s,0,0,.17,.17,7.6,red,candy);
        const wire=t=>6+.017*t*t;
        for(let t=-10;t<10;t++){
          flat([[t,wire(t),0],[t+1,wire(t+1),0],[t+1,wire(t+1)+.07,0],[t,wire(t)+.07,0]],[0,0,-1],dark);
          if(t>-10)ball(t,wire(t)-.15,0,.15,.24,.15,[red,gold,mint,white][(t+12)%4],light,6);
        }
      }
    }
    const start=line[0];
    origin(start.x,start.z,start.yaw);
    flat([[-half,.015,0],[half,.015,0],[half,.015,1.6],[-half,.015,1.6]],[0,1,0],dark,check,width,1.6);
    for(const s of [-1,1]) {
      cone(9.6*s,0,0,.65,.65,7.6,red,candy);
      ball(9.6*s,7.94,0,.83,.83,.83,gold);
    }
    box(0,7.18,0,19.6,1.98,.64,gold);
    box(0,7.18,0,19.2,1.6,.72,dark,check);
    ball(0,7.2,0,1.9,1.9,.98,red,swirl,20);
    return model.finish();
  }

  function kart(slot,type) {
    const model=mesh(),{box,ball,surface}=model;
    const coat=parseInt(PitData.colors[slot].slice(1),16);
    const w=type==='cruiser'?1.06:.96;
    for(const s of [-1,1])for(const z of [-.91,.83]) {
      const r=z<0?.45:.38,x=s*w;
      surface(20,6,(u,v)=>{
        const a=tau*u,b=tau*v,h=.31+.14*cos(b);
        return [x+.24*sin(b),r+h*cos(a),z+h*sin(a),sin(b),cos(a)*cos(b),sin(a)*cos(b),u,v];
      },0x232039,tire);
      ball(x+s*.15,r,z,.115,.28,.28,gold);
      ball(x+s*.24,r,z,.06,.145,.145,dark,plain,8);
    }
    box(0,.32,0,w*1.72,.21,2.64,dark);
    ball(0,.6,.07,w*1.04,.42,1.49,coat,paint,20);
    ball(0,.72,.65,.22,.33,.91,white);
    box(0,.54,-1.29,1.64,.42,.18,dark);
    box(0,.37,-1.4,1.55,.09,.14,gold);
    for(const s of [-1,1]) {
      ball(s*.63,.63,-1.42,.139,.113,.08,0xff362e,light,8);
      box(s*.47,.93,-1,.085,.45,.14,dark);
      ball(s*.31,.48,-1.5,.16,.16,.22,0xffe3a2);
      ball(s*.31,.48,-1.56,.12,.12,.21,dark);
      ball(s*.48,1.04,.27,.23,.21,.36,coat);
    }
    const span=type==='drifter'?1.29:1.02;
    box(0,1.13,-1.16,span*2,.14,.46,coat,paint);
    box(0,1.14,-1.16,.36,.14,.48,white);
    for(const s of [-1,1])box(s*span,1.15,-1.16,.085,.28,.55,gold);
    // A bundled-up reindeer in a striped winter cap.
    ball(0,1.06,0,.52,.52,.44,coat,paint);
    ball(0,1.34,0,.52,.16,.45,white);
    ball(0,1.77,.02,.59,.54,.55,0xcf8041);
    for(const s of [-1,1]){
      ball(s*.57,1.83,.01,.245,.16,.12,0x9b4829);
      ball(s*.57,1.84,.10,.155,.105,.07,0xffac91);
      ball(s*.47,2.28,.06,.076,.37,.084,0x6f3626,plain,8);
      ball(s*.605,2.4,.08,.19,.07,.07,0x6f3626,plain,8);
      ball(s*.75,2.49,.08,.065,.15,.065,0x6f3626,plain,8);
      ball(s*.23,1.82,.514,.076,.094,.052,dark,plain,8);
    }
    ball(0,1.62,.56,.16,.14,.13,red);
    ball(0,2.075,0,.58,.41,.55,coat,paint,18);
    ball(0,1.997,0,.633,.127,.609,white,plain,18);
    ball(0,2.274,0,.531,.06,.498,white,plain,18);
    ball(0,2.54,0,.185,.185,.185,white);
    return model.finish();
  }

  function prop(kind) {
    const model=mesh(),{box,ball,shade}=model;
    if(kind==='present'){
      box(0,0,0,1.18,1.18,1.18,red,paint);
      for(const s of [-1,1]) {
        box(0,0,s*.59,.2,1.19,.017,gold);
        box(s*.59,0,0,.017,1.19,.2,gold);
        ball(.22*s,.71,0,.26,.16,.14,gold,plain,8);
      }
      box(0,.35,0,1.235,.16,1.235,gold);
    }else if(kind==='snow'){
      // The shader wraps this volume around the camera as it moves.
      for(let i=0;i<720;i++) {
        const center=[(i*19.781)%40,(i*1.331)%12,(i*5.491)%40];
        model.flat([center,center,center,center],[0,0,-1],white,flake);
      }
    }else if(kind==='shade')shade(.1,.1,1.82,2.32);
    else if(kind==='slick')ball(0,.035,0,1.25,.035,1,dark);
    else if(kind==='bolt')box(0,0,0,.8,.32,.28,gold,light);
    else for(const s of [-1,1]) {
      ball(s*.31,.48,-1.96,.135,.14,.4,kind==='jet'?0x24eefc:gold,light,8);
      ball(s*.31,.48,-1.94,.10,.10,.72,white,light,8);
    }
    return model.finish();
  }
  return {circuit,kart,prop};
})();
