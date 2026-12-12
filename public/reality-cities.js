const {PI, sin, cos} = Math;
const sides = [-1, 1], brass = 0xd99a44, iron = 0x292139, gold = '#ffdb7b';

export function cities(i, k) {
  const {box, ball, rock, rod, ring, group, glow, random} = k;
  const motion = [];
  function radial(count, draw) {
    for (let n=0; n<count; n++) {
      const a = n*2*PI/count;
      draw(cos(a), sin(a), a, n);
    }
  }
  function festoon(z, width, height, sag, colors) {
    for (let n=-12; n<12; n++) {
      const x = n*width/12, y = height + sag*(n/12)**2;
      rod(x,y,z,x+width/12,height+sag*((n+1)/12)**2,z,.022,iron);
      if (colors) rock(x,y-.09,z,.065,.105,.065,colors[(n+12)%colors.length]);
    }
  }

  if (i === 5) {
    const pink = '#ff3bb3', blue = '#52eeff', navy = 0x13172f;
    for (const s of sides) {
      const light = s < 0 ? pink : blue;
      for (let n=0; n<7; n++) {
        const z = -3-n*3.8, x = s*(6.7+random()*6), h = 7+random()*12;
        box(x,h/2,z,3.7,h,3.4,navy);
        box(x,h+.6,z,2.3,1.3,2,0x37325c);
        rod(x,h,z,x,h+3,z,.07,iron,.025);
        ball(x,h+3,z,.12,.12,.12,pink);
        box(x-1.86*s,h/2,z,.04,h,.14,light);
        for (let j=0; j<18; j++) {
          const y = (j+.5)*h/18;
          box(x,y,z+1.71,random()*2.7+.35,.13,.025,random()<.55 ? 0x493956 : light);
          box(x-1.86*s,y,z+.65,.025,.13,1.65,random()<.55 ? 0x493956 : blue);
        }
      }
      // Double halo around a projecting rooftop landing pad.
      for (const radius of [2.2,2.45]) ring(s*6,4.6,-4,radius,.046,light,PI/2);
      box(s*5,.45,-3,2,.9,13,navy);
      for (let n=0; n<6; n++) {
        const z = 3-n*2.4;
        box(s*4.1,1,z,.3,2,.31,iron);
        box(s*4.1,1.77,z,.31,.24,.32,light);
      }
      box(s*4.1,1.47,-3,.08,.13,13,0x7c88a8);
      for (const y of [2.05,4.08]) box(s*5.83,y,-.46,2.3,.12,.17,0x344068);
      box(s*4.97,3.1,-.43,1.28,2.04,.29,0x30224e);
      for (const d of sides) box(s*4.97+d*.56,3.1,-.263,.028,1.92,.023,light);
      ring(s*4.97,3.38,-.26,.38,.035,light);
      for (let j=0; j<3; j++) box(s*4.97,2.51+.17*j,-.26,.72-.14*j,.045,.035,light);
      for (let j=0; j<15; j++) box(s*3.69,.024,3-j*.48,.052,.024,.28,light);
      glow(s*4.2,4.65,-4,3,light);
    }
    for (const y of [4.12,4.46,4.85]) festoon(-6,7,y,1.35);
    for (let n=0; n<6; n++) {
      const s = n%2 ? 1 : -1, h = 2.7+n*1.15;
      const cab = group(0,h,-8-n*2,()=>{
        box(0,0,0,2.3,.34,.94,0x463050);
        box(-s*.1,.27,0,1.26,.27,.78,0x285682);
        box(0,-.15,.48,2.25,.04,.03,pink);
        box(-s*2.2,0,.31,2.3,.045,.04,blue);
        ball(s*1.12,0,.32,.09,.09,.09,'#ffffff');
        glow(s*1.13,0,.33,.85,blue);
      });
      motion.push(t => {
        cab.position.x = s*((t*(5+.46*n)+n*17+17)%42-21);
        cab.position.y = h+.16*sin(t*2+n);
      });
    }
  }

  if (i === 6) {
    const sand = 0xc68247, clay = 0x925330;
    for (const s of sides) {
      for (let n=0; n<5; n++) {
        const x = s*(4.65+n*.9), z = 2-n*5, h = 2+n*1.65;
        for (let j=0; j<3; j++) box(x,j*.19+.095,z,1.75-.3*j,.19,1.75-.3*j,clay);
        box(x,h/2,z,.86,h,.86,sand);
        for (const y of [h-.25,h-.5,.64]) box(x,y,z,1,.11,1,brass);
        for (let y=1.1; y<h-.65; y+=.57) {
          box(x,y,z+.432,.21,.21,.04,clay,0,0,PI/4);
          box(x,y,z+.46,.09,.09,.03,gold,0,0,PI/4);
        }
        for (let j=0; j<6; j++) box(x,h+j*.13,z,.95-j*.16,.15,.95-j*.16,brass);
        for (let j=0; j<8; j++) {
          const size = random()*.54;
          rock(x+s*(random()-.21),.14,z+random()*2,size,.08+size,size*.8,j%2 ? sand : clay,0,j);
        }
      }
      for (let n=0; n<7; n++) rock(s*(10+random()*7),0,-8-n*3,6,1+random()*3,6,sand,0,n);
    }
    const temple = group(0,3,-15,()=>{
      for (let j=1; j<=26; j++) {
        const w = j*.405;
        box(0,j*.28,0,w,.284,w,j%6 ? sand : brass);
        if (j%6===0) box(0,j*.28-.12,0,w+.025,.031,w+.025,gold);
      }
      for (const s of sides) for (const d of sides)
        rod(0,.08,0,s*5.3,7.37,d*5.3,.052,gold);
      rock(0,0,0,.38,.62,.38,gold);
      glow(0,0,0,3,gold);
    });
    const belt = group(0,5,-15,()=>{
      radial(28,(x,z,a,n) => {
        const r = 6+random()*1.7, w = .15+random()*.48;
        box(x*r,sin(a*3)*1.2,z*r,w,w,w,n%5 ? clay : gold,a,a,n);
      });
    });
    motion.push(t => {
      temple.rotation.y = .58+t*.11;
      temple.position.y = 3.35+sin(t)*.36;
      belt.rotation.y = -.24*t;
    });
  }

  if (i === 7 || i === 27) {
    const ice = i===7, frame = ice ? 0x76b3db : 0x573054, trim = ice ? '#b5fbff' : gold;
    // Pointed vaults meet at the crown. Each half is a 60-degree arc.
    for (let n=0; n<5; n++) {
      const z = -2-n*5, w = 4.8+n*.26;
      for (const s of sides) {
        const x = w*s;
        rod(x,0,z,x,4,z,.45,frame,.29);
        for (const y of [.25,.54,3.76,4]) rod(x,y-.1,z,x,y+.1,z,.53,ice ? 0xd4efff : brass);
        for (let j=1; j<=10; j++) {
          const a = j*PI/30, b = (j-1)*PI/30;
          const x1 = x*(2*cos(b)-1), x2 = x*(2*cos(a)-1);
          const y1 = 4+w*1.54*sin(b), y2 = 4+w*1.54*sin(a);
          rod(x1,y1,z,x2,y2,z,.24,frame);
          rod(x1,y1,z+.242,x2,y2,z+.242,.041,trim);
        }
        if (ice) {
          rod(x,4,z,x,9+n,z,.54,0xb2edff,0);
          for (let j=0; j<14; j++) {
            const r = .14+random()*.48, offset = random()*3;
            rock(x+s*random(),r*1.12,z+offset,r,.36+random()*2.5,r,j%2 ? frame : 0xb2edff,0,0,s*(random()-.5)*.64);
          }
        } else {
          for (let j=0; j<6; j++) {
            const shade = ['#703499','#144692','#ad3971','#da6738','#602998','#238cb8'][j];
            box(x+s*.15,3.77,z-j*.81,.15,7.5,.77,shade);
            rod(x,1,z-j*.81,x,6.4,z-j*.81,.055,brass);
          }
        }
      }
    }
    const glass = ['#fa7678','#ffbb53','#9f69ff','#52bfff'];
    const rose = group(0,6.1,-19,()=>{
      const rays = ice ? 6 : 16;
      radial(rays,(x,y,a,n)=>{
        rod(0,0,0,x*4.7,y*4.7,0,.09,trim);
        if (ice) {
          for (const s of sides) for (const d of [2.3,3.3])
            rod(x*d,y*d,0,x*(d+.77)+s*y*.79,y*(d+.77)-s*x*.79,0,.085,trim);
          rock(x*4.75,y*4.75,0,.39,.56,.27,0x95dbff,0,0,a-PI/2);
        } else {
          for (let j=0;j<3;j++) {
            const r = 1.3+j*1.47;
            ball(x*r,y*r,0,.85,r*.185,.17,glass[(n+j)%4],0,0,a);
            ball(x*r,y*r,.17,.62,r*.08,.09,glass[(n+j+1)%4],0,0,a);
          }
        }
      });
      for (const r of [.59,2.1,3.54,5.04]) ring(0,0,.1,r,.07,trim);
      ball(0,0,0,.53,.53,.45,trim);
      glow(0,0,.51,3,trim);
    });
    motion.push(t => { rose.rotation.z = t*(ice ? .12 : .055); });
    for (let n=0; n<10; n++) {
      const h = random()*4+1;
      const jewel = group(0,h,0,()=>{
        rock(0,0,0,.12,.37,.12,ice ? 0x8debff : glass[n%4]);
        ring(0,0,0,.25,.017,trim,1.1);
      });
      motion.push(t => {
        jewel.position.set(cos(t*.33+n*2.4)*4,h+.6*sin(n+t),-8+sin(t*.33+n*2.4)*3.6);
        jewel.rotation.y = t+n;
      });
    }
  }

  if (i === 10) {
    const bronze = 0x946039;
    // Adjacent gears share tooth pitch and turn at matching tangential speeds.
    function gear(x,y,z,teeth,speed) {
      const r = teeth*.115;
      const wheel = group(x,y,z,()=>{
        ring(0,0,0,r-.15,.18,brass);
        ring(0,0,.18,r-.24,.038,gold);
        radial(teeth,(u,v,a) => box(u*r,v*r,0,.47,.33,.36,brass,0,0,a));
        radial(8,(u,v) => {
          rod(0,0,0,u*(r-.2),v*(r-.2),0,.145,bronze,.1);
          ball(u*(r-.17),v*(r-.17),.16,.086,.086,.06,gold);
        });
        rod(0,0,-.54,0,0,.48,.54,bronze);
        ring(0,0,.48,.36,.045,brass);
      });
      motion.push(t => { wheel.rotation.z = (speed*t+(speed<0 ? PI : 0))/teeth; });
    }
    for (const s of sides) {
      gear(s*5.8,2.4,-3,20,s*5);
      gear(s*5.8,6.31,-3,14,-s*5);
      gear(s*7.2,3.9,-12,34,-s*3);
      gear(s*5.36,1.17,1.4,10,-s*4);
      for (let j=0; j<3; j++) {
        const x = s*(4+j*.61), z = -6+j;
        rod(x,1,z,x,13,z,.048,brass);
        rod(x,.41,z,x,1.8+j,z,.22,bronze);
        ring(x,1.68+j,z,.22,.043,gold,PI/2);
      }
    }
    const z = -16;
    for (const r of [3.98,4.2,5.1,5.32]) ring(0,6,z,r,.094,brass);
    radial(60,(x,y,a,n) => box(x*4.67,6+y*4.67,z,n%5 ? .32 : .7,n%5 ? .056 : .22,.22,n%5 ? brass : gold,0,0,a));
    for (const length of [2.86,4.2]) {
      const hand = group(0,6,z+.45,()=>{
        rod(0,-.65,0,0,length,0,.16,gold,.035);
        rock(0,length*.75,0,.27,.61,.13,brass);
      });
      motion.push(t => { hand.rotation.z = length>3 ? -.10472*t : .96-t*.00873; });
    }
    const pendulum = group(0,6,z-.44,()=>{
      rod(0,0,0,0,-4.43,0,.087,brass);
      ball(0,-4.46,0,.76,.76,.25,brass);
      ring(0,-4.46,.17,.56,.04,gold);
    });
    ball(0,6,z+.65,.43,.43,.28,brass);
    motion.push(t => { pendulum.rotation.z = .51*sin(PI*t); });
  }

  if (i === 16) {
    const wood = 0x5c2d29, books = [0x882c31,0x93472d,0x71363c,0x353146,0x296469,0xbf6a30];
    for (const s of sides) {
      const x = s*5.2;
      for (let n=0; n<5; n++) {
        const z = 1-n*4.5;
        box(x+s*.35,4.6,z,.24,9.2,4.5,wood);
        box(x,4.6,z+2.15,1.17,9.2,.33,wood);
        rod(x-s*.61,0,z+2.15,x-s*.61,9.2,z+2.15,.095,brass);
        for (let j=0; j<8; j++) {
          const y = j*1.13+.14;
          box(x,y,z,1.08,.16,4.5,wood);
          box(x-s*.56,y,z,.05,.055,4.5,brass);
          for (let b=0; b<8; b++) {
            const h = random()*.31+.64;
            box(x-s*.1,y+.08+h/2,z+(b-3.5)*.49,.75,h,.46,books[Math.floor(random()*books.length)]);
          }
        }
      }
      for (const z of [-1,-1.95]) rod(3.85*s,0,z,4.56*s,4.92,z,.061,wood);
      for (let j=1; j<=12; j++) rod(s*(3.85+j*.057),j*.4,-1,s*(3.85+j*.057),j*.4,-1.95,.048,brass);
      for (const z of [1,-6,-13]) {
        rod(s*4,0,z,s*4,1.42,z,.053,brass);
        for (const a of [-1,0,1]) {
          const x = s*4+.22*a;
          rod(s*4,1.16,z,x,1.45,z,.03,brass);
          rod(x,1.45,z,x,1.81,z,.068,0xfff0ca);
          ball(x,1.92,z,.04,.115,.04,'#ffed8a');
        }
        glow(s*4,1.92,z,1.35,gold);
      }
    }
    for (let n=0; n<5; n++) {
      const pages = [];
      const book = group(0,0,0,()=>{
        for (const s of sides) pages.push(group(0,0,0,()=>{
          box(s*.36,0,0,.72,.046,.89,books[n]);
          box(s*.35,.064,0,.69,.106,.84,0xeec585);
          box(s*.32,.115,0,.63,.015,.83,'#ffdc92');
        }));
      });
      motion.push(t => {
        const a = n*2.52+t*.43;
        book.position.set(3.45*cos(a),4.55+1.48*sin(a*2),-7.6+5*sin(a));
        book.rotation.set(.22,.5*cos(a),-.32*sin(a));
        pages.forEach((p,j) => { p.rotation.z = sides[j]*(.41+.39*sin(t*3.7+n)); });
      });
    }
  }

  if (i === 18) {
    const brick = 0x554260, red = 0x852f3b;
    // Masonry viaduct, running rails and a steam locomotive with lit coaches.
    box(0,5,-11,50,.57,2.4,brick);
    for (const s of sides) box(0,5.34,-11+s*.68,50,.11,.12,iron);
    for (let j=-4; j<=4; j++) {
      const x = j*5.4;
      box(x+2.7,2.5,-11,.96,5,2.2,brick);
      for (let n=0; n<15; n++) {
        const a = (n+.5)*PI/15;
        box(x+2.64*cos(a),2+2.64*sin(a),-11,1.18,.735,2.18, n%2 ? brick : 0x665674,0,0,a);
      }
    }
    const train = group(0,5.4,-11,()=>{
      for (let j=0; j<5; j++) {
        const x = j*6.3;
        box(x,.63,0,6.22,.36,1.51,iron);
        for (const d of [-2.13,-1.22,1.22,2.13]) {
          rod(x+d,.425,-.78,x+d,.425,.78,.43,iron);
          ring(x+d,.425,.795,.34,.044,brass);
        }
        if (j===0) continue;
        box(x,1.56,0,5.9,1.54,1.38,red);
        box(x,2.4,0,6.1,.19,1.62,iron);
        box(x,1.11,.7,5.88,.064,.05,brass);
        for (let w=-3; w<=3; w++) box(x+w*.78,1.77,.7,.55,.74,.046,gold);
      }
      rod(-2.9,1.42,0,1.52,1.42,0,.73,iron);
      for (let j=-2; j<=1; j++) ring(j-.43,1.42,0,.74,.064,brass,0,PI/2);
      box(2.12,1.66,0,1.68,1.92,1.6,red);
      box(2.12,2.64,0,1.91,.15,1.85,iron);
      box(2.12,2.05,.82,1,.72,.06,gold);
      rod(-2.21,2,0,-2.21,2.94,0,.18,iron,.44);
      ball(-2.94,1.51,0,.17,.34,.34,'#fff99a');
      glow(-3.1,1.51,.5,2,gold);
      for (let n=0; n<8; n++) {
        const cloud = group(0,0,0,()=>{
          ball(0,0,0,.87,.66,.56,0xc4b3d4);
          ball(.5,.3,0,.64,.5,.54,0xbfa2d9);
        });
        motion.push(t => {
          const age = (t*.6+n/8)%1;
          cloud.position.set(-2.21+age*9,3+3.25*Math.sqrt(age),0);
          cloud.scale.setScalar(.13+sin(PI*age)*1.02);
        });
      }
    });
    motion.push(t => { train.position.x = 24-(t*8+26)%74; });
    for (const s of sides) {
      const x = s*4.42;
      rod(x,0,1,x,3.7,1,.105,iron,.055);
      rod(x,3.22,1,x,3.81,1,.18,gold,.32);
      rod(x,3.8,1,x,4.18,1,.41,iron,0);
      for (const d of sides) rod(x+.16*d,3.22,1.12,x+.26*d,3.8,1.18,.027,iron);
      ring(x,3.21,1,.19,.044,brass,PI/2);
      ball(x,4.19,1,.075,.12,.075,brass);
      glow(x,3.52,1,1.68,gold);
      for (let j=0; j<3; j++) {
        const z = 2+j*.12, y=.24+j*.42, w=1.34-j*.1;
        box(x,y,z,w,.41,.76,j%2 ? brick : red);
        box(x,y+.064,z,w+.02,.03,.79,iron);
        for (const d of sides) {
          box(x+d*.35,y,z,.07,.43,.8,brass);
          box(x+d*.115,y+.04,z+.42,.046,.085,.081,brass);
          for (const h of sides) box(x+d*(w/2-.04),y+.166*h,z+.35,.1,.09,.089,brass);
        }
        box(x,y+.04,z+.47,.26,.05,.04,iron);
      }
    }
  }

  if (i === 19) {
    const ivory = 0xffe8bc, ebony = 0x272339;
    for (let x=-8; x<=8; x++) for (let n=-2; n<12; n++)
      box(x*1.52,.009,-n*1.52,1.51,.05,1.51,(x+n)%2 ? ebony : ivory);
    box(0,.025,3.87,25.86,.05,.15,brass);
    function piece(x,z,size,color,kind) {
      const h = (kind==='king' ? 3.22 : kind==='rook' ? 2.15 : 1.34)*size;
      rod(x,0,z,x,.24*size,z,.69*size,color,.56*size);
      rod(x,.22*size,z,x,h-.25*size,z,.52*size,color,.24*size);
      for (const y of [.27*size,h-.28*size,h-.12*size]) ring(x,y,z,.39*size,.095*size,color,PI/2);
      if (kind==='king') {
        rod(x,h-.18*size,z,x,h+.47*size,z,.31*size,color,.54*size);
        box(x,h+.86*size,z,.16*size,.86*size,.17*size,color);
        box(x,h+.99*size,z,.56*size,.15*size,.17*size,color);
      } else if (kind==='rook') {
        rod(x,h-.27*size,z,x,h+.22*size,z,.46*size,color,.61*size);
        radial(6,(u,v,a) => box(x+.48*u*size,h+.32*size,z+.48*v*size,.22*size,.25*size,.29*size,color,0,-a));
      } else ball(x,h+.15*size,z,.4*size,.4*size,.4*size,color);
    }
    for (const s of sides) {
      const color = s<0 ? ivory : ebony;
      for (let n=0; n<6; n++) {
        const tall = n===2 || n===4;
        piece(s*(tall ? 6.08 : 4.56),1.52-n*3.04,tall ? 2.12 : 1.25,color,n===4 ? 'king' : n===2 ? 'rook' : 'pawn');
      }
      for (let n=0; n<4; n++) {
        const pawn = group(0,.04,0,() => piece(0,0,1,color,'pawn'));
        motion.push(t => {
          const phase = (t*.33+n*.25+(s<0 ? .5 : 0))%2;
          const hop = Math.min(1, (phase<1 ? phase : 2-phase)*3.25);
          pawn.position.set(s*1.52*(2-hop),.04+sin(hop*PI)*.91,-3.04*(1+n)+s*.76);
        });
      }
    }
  }

  if (i === 22) {
    const copper = 0xad6430;
    for (const s of sides) {
      for (let n=0; n<9; n++) {
        const x = s*(6.3+random()*3), z = -3*n, height = 4+random()*9;
        for (let j=0; j<5; j++) {
          const w = 2.6-.47*j, h = height+j*1.33;
          box(x,h/2,z,w,h,w,j%2 ? brass : copper);
          box(x,h,z,w+.04,.068,w+.04,gold);
          box(x-s*w/2,h/2,z+w*.36,.065,h,.055,gold);
        }
        rod(x,height+5,z,x,height+7,z,.15,brass,0);
        for (let j=-2; j<=2; j++) {
          const h=5.4-Math.abs(j)*.92;
          box(x+.41*j,h/2,z+1.32,.32,h,.17,0x6b3729);
          box(x+.41*j,h/2,z+1.42,.057,h,.03,gold);
          box(x+.41*j,h,z+1.42,.22,.22,.04,gold,0,0,PI/4);
        }
        for (const y of [.19,1.01,1.19,5.85]) box(x,y,z,2.75,.1,2.75,brass);
      }
      for (let n=0; n<10; n++) {
        const x = s*4.12, z = 3-n*2.4;
        box(x,.64,z,.44,1.28,.43,copper);
        for (const y of [.14,1.21]) box(x,y,z,.57,.135,.57,brass);
        box(x,.72,z+.23,.12,.12,.035,gold,0,0,PI/4);
        rod(x,1.22,z,x,1.63,z,.15,brass,.33);
        ball(x,1.69,z,.22,.22,.22,gold);
        if (n<4) glow(x,1.76,z,1.12,gold);
      }
    }
    for (let j=-9; j<=9; j++) {
      const h = 11-.74*Math.abs(j);
      box(j*.76,h/2,-16,.74,h,1.4,brass);
      box(j*.76,h/2,-15.26,.086,h,.11,gold);
      box(j*.76,h,-16,.49,1.07,.9,copper,0,0,PI/4);
    }
    for (const r of [2.2,2.37,2.6]) ring(0,2.3,-14,r,.095,brass);
    const sun = group(0,2.3,-14,()=>{
      radial(36,(x,y,a,n)=>{
        const r = n%2 ? 1.3 : 2.03;
        rod(x*.77,y*.77,0,x*r,y*r,0,.087,gold,.012);
      });
      ball(0,0,0,.84,.84,.35,gold);
      glow(0,0,.5,4,gold);
    });
    motion.push(t => { sun.rotation.z = t*.15; });
    const ship = group(0,7.2,-8,()=>{
      ball(0,0,0,2.09,.81,.81,brass);
      for (const x of [-1.35,-.77,0,.77,1.35]) ring(x,0,0,.81*Math.sqrt(1-(x/2.09)**2),.028,iron,0,PI/2);
      box(0,-.93,0,1.17,.33,.6,copper);
      for (const x of [-.39,-.13,.13,.39]) box(x,-.93,.31,.16,.17,.055,gold);
      for (const s of sides) box(-1.86,s*.44,0,.87,.65,.11,copper,0,0,-s*.54);
    });
    motion.push(t => {
      const a = t*.19;
      ship.position.set(sin(a)*11,6.6+.45*sin(3*a),-12+5.7*cos(a));
      ship.rotation.y = Math.atan2(5.7*sin(a),11*cos(a));
    });
  }

  if (i === 24) {
    const cyan = '#38efe6', dark = 0x16313c;
    for (const s of sides) {
      for (let n=0; n<8; n++) {
        const x = s*(5.8+random()*1.3), z = 1-n*3.45, h = 5+random()*9;
        box(x,h/2,z,2.73,h,2.9,dark);
        for (let j=0; j<13; j++) {
          const y = h*(j+.5)/13;
          box(x-s*1.38,y,z,.055,h/16,2.68,0x050f20);
          box(x-s*1.43,y,z+.87,.055,.081,.52,random()<.75 ? cyan : gold);
          box(x,y,z+1.46,1.96,.094,.044,0x306672);
        }
        box(x-s*1.39,h/2,z+1.43,.063,h,.063,cyan);
      }
      for (let j=0; j<8; j++) {
        const x = s*(.32+j*.49), z = -5+j*.63;
        rod(x,.035,3.9,x,.035,z,.024,cyan);
        rod(x,.035,z,x-s*.79,.035,z-.79,.024,cyan);
        rod(x-s*.79,.035,z-.79,x-s*.79,.035,-11,.024,cyan);
        ring(x,.035,3.9,.115,.033,cyan,PI/2);
      }
    }
    const core = group(0,5,-12,()=>{
      box(0,0,0,4.6,4.6,.61,dark);
      for (const d of sides) {
        for (let n=-8; n<=8; n++) {
          box(n*.23,2.58*d,0,.08,.62,.14,gold);
          box(2.58*d,n*.23,0,.62,.08,.14,gold);
        }
        for (const r of [1.75,2.13]) {
          box(0,d*r,.32,r*2,.07,.05,cyan);
          box(d*r,0,.32,.07,r*2,.05,cyan);
        }
      }
      for (const r of [.49,.8,1.34]) ring(0,0,.35,r,.045,cyan);
      rock(0,0,.43,.42,.42,.42,'#d1ffff');
      glow(0,0,.71,2.52,cyan);
    });
    motion.push(t => {
      core.rotation.set(.23*sin(t),.52*sin(t*.63),PI/4+t*.17);
      core.position.y = 5.06+.34*cos(t);
    });
    for (let n=0; n<12; n++) {
      const pulse = group(0,0,0,()=>{
        box(0,0,0,.14,.14,.68,'#affff7');
        glow(0,0,.24,.76,cyan);
      });
      motion.push(t => {
        const z = (t*3.9+n*6.2)%14-11, j = Math.floor(n/2);
        const x = .32+j*.49+Math.max(-.79,Math.min(0,z+5-j*.63));
        pulse.position.set((n%2 ? 1 : -1)*x,.096,z);
      });
    }
  }

  if (i === 25) {
    const colors = [gold,'#ff657e','#ffb0c0','#a693ff'], red = 0xbe284e;
    for (const s of sides) {
      for (let n=0; n<3; n++) {
        const x = s*(6.81+n*1.84), z = -1-6*n;
        for (let j=0; j<18; j++) {
          const a = j*PI/9, u = cos(a), v = sin(a);
          rod(x+2.44*u,0,z+2.44*v,x+2.44*u,2.98,z+2.44*v,.064,brass);
          rod(x+2.62*u,2.9,z+2.62*v,x,5.54,z,.56,j%2 ? 0xffcd9b : red,.031);
          rock(x+2.72*u,2.42,z+2.72*v,.1,.13,.1,gold);
        }
        rod(x,5.46,z,x,6.46,z,.065,brass);
        box(x+.43,6.17,z,.86,.43,.04,red);
        box(x,.48,z+1.48,3.41,.96,.7,red);
        box(x,.97,z+1.48,3.58,.11,.81,brass);
        for (let j=-4; j<=4; j++) {
          box(x+j*.37,.46,z+1.84,.17,.89,.03,0xffc78a);
          rock(x+j*.37,.89,z+1.91,.058,.058,.058,gold);
        }
        if (n===0) for (let j=-1; j<=1; j++) {
          const cx = x+j*.91, fur = [0xf2a944,0xdd5a8b,0x6c94d9][j+1];
          ball(cx,1.31,z+1.51,.24,.29,.21,fur);
          ball(cx,1.69,z+1.51,.29,.25,.23,fur);
          ball(cx,1.64,z+1.74,.087,.071,.04,iron);
          for (const d of sides) {
            ball(cx+.19*d,1.87,z+1.5,.104,.1,.063,fur);
            ball(cx+.12*d,1.74,z+1.719,.027,.036,.022,iron);
            ball(cx+.17*d,1.11,z+1.65,.14,.099,.145,fur);
          }
        }
      }
    }
    for (const z of [-3,-9]) festoon(z,7,4.63,1.96,colors);
    for (const s of sides) rod(3.79*s,0,-17,0,6.2,-16,.22,brass);
    const wheel = group(0,6.2,-16,()=>{
      for (const r of [1,4.99,5.46]) ring(0,0,0,r,.094,gold);
      radial(12,(x,y,a,n)=>{
        rod(0,0,0,x*5.59,y*5.59,0,.064,colors[n%4]);
        for (let j=0; j<4; j++) {
          const b = a+j*PI/24;
          rock(5.22*cos(b),5.22*sin(b),0,.115,.115,.115,colors[j]);
        }
        const car = group(x*5.46,y*5.46,.1,()=>{
          box(0,-.78,0,1.28,.54,.85,red);
          box(0,-.46,0,1.37,.105,.89,gold);
          for (const d of sides) rod(0,0,0,d*.57,-.48,0,.043,brass);
          ball(0,-.74,.44,.13,.13,.09,gold);
        });
        motion.push(t => { car.rotation.z = -.21*t+.058*sin(t*2+n); });
      });
      ball(0,0,0,.7,.7,.36,gold);
      glow(0,0,.51,3.4,gold);
    });
    motion.push(t => { wheel.rotation.z = t*.21; });
    for (let j=0; j<4; j++) {
      const burst = group((j%2 ? 1 : -1)*(6+j*1.5),8,-17-j,()=>{
        radial(24,(x,y,a,n) => {
          const r = n%2 ? 2.12 : 3.59;
          rod(x*r,y*r,sin(a*7),x*r*.71,y*r*.71,sin(a*7)*.71,.064,colors[j],.014);
        });
      });
      motion.push(t => {
        const age = (t*.33+j*.25)%1;
        burst.scale.setScalar(age<.74 ? Math.sqrt(.001+age) : .001);
        burst.position.y = 9+j*.6-3*age*age;
      });
    }
  }

  if (motion.length) return t => { for (const move of motion) move(t); };
}
