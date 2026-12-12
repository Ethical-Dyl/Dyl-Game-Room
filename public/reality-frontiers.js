export function frontiers(i, k) {
  const {box, ball, rock, rod, ring, group, glow, random} = k;
  const {sin, cos, PI} = Math, sides = [-1,1], motion = [];
  const pick = colors => colors[Math.floor(random()*colors.length)];

  function shore(colors, size = 1) {
    for (const s of sides) for (let n=0; n<64; n++) {
      const z = 4 - random()*23, r = (.09 + random()**2*.65)*size;
      const x = (4.04 + r + random()*2.8 - Math.min(z,0)*.19)*s;
      rock(x,.09*r,z, r*1.3,r*(.34+random()),r, pick(colors),random(),random(),random());
    }
  }
  function arch(x, y, z, radius, color, broken = false) {
    for (let j=-8; j<=8; j++) {
      if (broken && j>=-3 && j<=-1) continue;
      const a = PI*j/17;
      box(x+radius*sin(a), y+radius*cos(a), z, radius*.19, radius*(j ? .21 : .34),
        radius*(j ? .29 : .38),color,0,0,-a);
    }
  }
  function pillar(x, y, z, h, r, stone, broken = false) {
    box(x,y+.18*r,z,3.2*r,.48*r,3.2*r,stone);
    rod(x,y,z,x,y+.86*r,z,1.46*r,stone,1.13*r);
    rod(x,y+.6*r,z,x,y+h,z,r,stone,.84*r);
    for (let n=0; n<12; n++) {
      const u = cos(n*PI/6)*r, v = sin(n*PI/6)*r;
      rod(x+u,y+.78*r,z+v,x+.83*u,y+h,z+.83*v,.12*r,stone,.09*r);
    }
    for (const offset of [.82,1.05]) ring(x,y+offset*r,z,1.09*r,.09*r,stone,PI/2);
    if (broken) {
      for (let j=0; j<6; j++) rock(x+(random()-.5)*r,y+h,z+(random()-.5)*r,.56*r,.55*r,.49*r,stone,j);
      return;
    }
    rod(x,y+h-r,z,x,y+h,z,.84*r,stone,1.47*r);
    box(x,y+h,z,3.1*r,.41*r,3.1*r,stone);
    for (const s of sides) {
      ring(x+s*r,y+h-.41*r,z+1.1*r,.37*r,.12*r,stone);
      ball(x+s*r,y+h-.41*r,z+1.1*r,.17*r,.17*r,.16*r,0xc68b52);
    }
  }

  if (i === 0) {
    const marble = 0xefd3bb, rose = 0xc89589;
    shore([0x664261,0x986282,0xc28287,0x513750]);
    arch(0,5.9,-15,5.1,marble,true);
    for (const s of sides) {
      pillar(5.1*s,0,-15,5.9,.66,marble);
      pillar(5.45*s,0,-.85,s<0?6.8:4.75,.56,marble,s>0);
      pillar(4.56*s,0,1.75,s<0?1.35:2.16,.42,rose,true);
      for (let j=0; j<37; j++) {
        const a = j*2.4, x = s*4.56+.64*cos(a), z = 1.75+.64*sin(a);
        rock(x,.31+.1*sin(a*3),z,.12,.31,.12,0x47605c,.67*cos(a),a,.69*sin(a));
        if (j%3) ball(x,.56+.08*sin(a),z,.083,.09,.09,pick([0xff9b91,0xf5699f,0xb25082]));
      }
      for (let j=0; j<3; j++) {
        const x = s*(6.1+j*1.45), z = -4.3-j*2.85;
        pillar(x,0,z,6.7,.42,marble);
        box(x,6.97,z,1.52,.63,3.52,rose,0,-s*.47);
        box(x,7.33,z,1.72,.19,3.56,marble,0,-s*.47);
        for (let d=-2; d<=2; d++) box(x-.67*s,6.96,z+d*.5,.2,.44,.23,marble,0,-s*.47);
      }
      // Hanging clusters of wisteria, anchored at the entablature.
      for (let n=0; n<2; n++) {
        const vine = group(s*(5.58+1.3*n),7.33,-3-2.8*n,()=>{
          for (let j=0; j<4; j++) {
            const x = (j-1.5)*.36, h = .73+random()*2.15;
            rod(x,0,0,x-.19*s,-h,.12,.026,0x453555,.009);
            for (let b=0; b<9; b++) {
              const end = b/9;
              rock(x-.19*s*end+.09*cos(b*3),-h*end,.16,.15,.2,.13,
                end<.4 ? 0x315559 : pick([0xff7bb4,0xc45199,0x943d8c]),.4,b,.43*sin(b*3));
            }
          }
        });
        motion.push(t=>{ vine.rotation.z = .09*sin(t*1.2+n+s); });
      }
    }
    const planet = group(-6.8,8.84,-13,()=>{
      ball(0,0,0,2.76,2.7,2.76,0xad6382);
      for (let b=-8; b<=8; b++) {
        const y = b*.25;
        ring(0,y,0,2.74*Math.sqrt(1-y*y/7.3),b%3 ? .048 : .103,
          pick([0xe69485,0xb85b88,0x7e558d,0xffb67f]),PI/2);
      }
      for (const r of [3.55,3.76,4.03,4.17,4.31,4.84])
        ring(0,0,0,r,r===4.84 ? .034 : .074,r===4.17?'#ffcf8d':0xffceae,1.45);
    });
    planet.scale.setScalar(.84);
    const moon = group(0,0,-17,()=>rock(0,0,0,.36,.36,.36,0xffdeb2));
    motion.push(t=>{
      planet.rotation.z = .32+.1*sin(t*.32);
      planet.position.y = 8.84+.49*sin(t*.41);
      moon.position.set(-6.8+5*cos(t*.46),planet.position.y+1.67*cos(t*.46),-13+5*sin(t*.46));
    });
    const island = group(9,6.2,-13,()=>{
      rock(0,0,0,2.9,.52,1.76,rose);
      for (let j=0; j<16; j++) {
        const x = (random()-.5)*4;
        rod(x,0,0,x-.2,-.9-random()*2,.2,.65,0x724161,.02);
      }
      for (const s of sides) pillar(s*1.23,.3,0,2.23,.19,marble);
      box(0,2.68,0,3.29,.32,.76,marble);
    });
    motion.push(t=>{ island.position.y = 6.2+.47*sin(t*.55); island.rotation.y = .15*t; });
    for (let j=0; j<9; j++) {
      const h = 2.7+random()*5.4, r = .16+random()*.32;
      const fragment = group((random()-.5)*12,h,-7-random()*6,()=>{
        box(0,0,0,1.42*r,r,r,rose);
        rock(r,0,0,.46*r,.45*r,.49*r,marble);
      });
      motion.push(t=>{ fragment.position.y = h+.5*sin(t+j); fragment.rotation.set(t*.19,j,t*.28); });
    }
  }

  if (i === 2) {
    shore([0x241424,0x3e1926,0x181423]);
    const lava = '#ff701b';
    for (const s of sides) {
      for (let j=0; j<38; j++) {
        const z = 2-random()*20, x = s*(4.7+random()*3-z*.26), h = .5+random()*6;
        rod(x,-.2,z,x+s*.46,h,z,.7,0x2d1824,.06);
        rod(x-.17*s,.07,z+.48,x+s*.46,h*.87,z,.038,lava,.008);
      }
      let x = 4.2*s;
      for (let j=0; j<24; j++) {
        const next = (4+random()*.84)*s;
        rod(x,.035,3-j*.67,next,.035,2.33-j*.67,.06,lava);
        x = next;
      }
    }
    for (let j=0; j<31; j++) {
      const a = j*2*PI/31, x = cos(a), z = sin(a);
      const h = 5.7+.38*sin(9*a);
      rod(x*6.8,0,-16+z*6.8,1.4*x,h,-16+1.4*z,1.39,0x3b1d29,.48);
      if (j%2) {
        rod(x*8.1,.33,-16+z*8.1,x*4.9,3.82,-16+z*4.9,.18,lava,.082);
        rod(x*4.9,3.82,-16+z*4.9,x*1.93,h,-16+z*1.93,.082,lava,.13);
        rod(x*1.93,h,-16+z*1.93,0,5.88,-16,.13,'#ffd450');
      }
      for (let b=0;b<4;b++) {
        const r = 2.32+b*1.52;
        rock(r*x,5.8-b*1.52,-16+z*r,.63,.33,.5,0x331a21,a,b);
      }
    }
    glow(0,6,-15,8,'#ff5510');
    for (let j=0; j<14; j++) {
      const ember = group(0,0,-16,()=>{
        rock(0,0,0,.13,.21,.14,lava);
        for (let b=1;b<5;b++) rock(0,-b*.16,0,.06,.08,.06,'#ffb23b');
      });
      motion.push(t=>{
        const f = (j*.137+t*.31)%1;
        ember.position.set(cos(j*2.4)*f*8,5.9+f*(14+j*.49-24*f),-16+f*8);
        ember.rotation.z = -Math.atan2(8*cos(j*2.4),14+j*.49-48*f);
      });
    }
  }

  if (i === 3) {
    for (let j=0; j<5; j++) {
      const s = j%2 ? 1 : -1;
      const island = group(j===4?0:s*(6.26+j*.89),j===4?7:1.84+.68*j,-1-j*4,()=>{
        rock(0,0,0,2.37,.64,1.74,0x956e92);
        rock(0,.3,0,2.49,.41,1.81,0x9bb45b);
        for (let b=0;b<14;b++) {
          const x = (random()-.5)*3.6;
          rod(x,0,0,x*.83,-1-random()*1.84,.19,.58,0xaa8098,.01);
        }
        if (j%2) {
          for (const d of sides) pillar(d,.6,0,2.21,.19,0xffe6bc);
          arch(0,2.81,0,1,0xffe6bc);
        } else {
          rod(0,.5,0,.47,2.71,.15,.24,0x704053,.11);
          for (let b=0;b<6;b++) {
            const x = 1.45*sin(b*2.4), y = 2.75+.58*cos(b*2);
            rod(.28,1.74,0,x,y,0,.095,0x704053,.025);
            for (let d=0; d<7; d++) ball(x+random()*.83-.4,y+random()*.55,random()-.5,
              .73,.42,.68,pick([0xffacc0,0xffc9ca,0xe77c97]));
          }
        }
        for (let b=0; b<8; b++) {
          const x = -.47+b*.11;
          rod(x,.55,1.55,x-.08,-5-j,1.85,.07,b%3?'#d6eff9':'#fffaef',.023);
        }
      });
      const mist = group(island.position.x,0,island.position.z+1.8,()=>{
        for (let b=0;b<40;b++) rock(random()-.5,random()*2,random()*.25,.033,.18,.03,'#f3fffa');
      });
      const base = island.position.y;
      for (let b=0;b<9;b++) ball(island.position.x+random()-.5,.22,island.position.z+1.75+random()*.26,
        .54,.36+random()*.3,.51,0xf0eafc);
      motion.push(t=>{
        island.position.y = base+.25*sin(t*.87+j);
        mist.position.y = island.position.y-2-((t*3+j)%2);
      });
    }
    for (let n=0;n<98;n++) ball((random()-.5)*32,-.12+random()*.4,-2.2-random()*17,
      1.42,.29+random()*.61,1.28,pick([0xffe2dd,0xd9bdde,0xffcbc3]));
  }

  if (i === 9) {
    const basalt = [0x281e32,0x463246,0x65545e];
    shore(basalt,1.42);
    const disk = group(0,8.7,-14,()=>{
      ball(0,0,0,2.82,2.82,2.82,'#04020b');
      ring(0,0,0,2.89,.074,'#ffde84');
      ring(0,0,0,3.04,.019,'#ff8043');
      for (let b=0;b<19;b++) ring(0,0,0,2.6+b*.21,.024+random()*.04,
        pick(['#ff8a32','#ffce78','#dd4925']),1.37);
      for (let b=0;b<120;b++) {
        const a = random()*PI*2, r = 3+random()*5;
        rock(cos(a)*r,sin(a)*r*.2,sin(a)*r,.087,.04,.15,'#ffae61');
      }
    });
    motion.push(t=>{ disk.rotation.z = .23+.18*sin(t*.48); disk.rotation.x = .11*cos(t*.6); });
    for (let b=0;b<14;b++) {
      const r = .21+random()*.8, distance = b%2?8:11;
      const cluster = group(0,0,0,()=>{
        rock(0,0,0,r,r*.7,r*.96,pick(basalt));
        for (let j=0;j<13;j++) rock((random()-.5)*r*3,(random()-.5)*r,(random()-.5)*r*2,
          r*.25,r*.24,r*.22,pick(basalt));
      });
      motion.push(t=>{
        const a = t*(.19+.08*(b%2))+b*2.4;
        cluster.position.set(distance*cos(a),6.6+2.9*cos(a)+2*sin(a),-14+distance*sin(a));
        cluster.rotation.set(t*.61,b+t*.32,t*.16);
      });
    }
  }

  if (i===11 || i===21) {
    const ice = i===21, tint = ice ? [0xb5d5ff,0x91b1ee,0xe9ffff] : [0x813fd3,0xa25ac7,0x60339c];
    const edge = ice ? '#a3efff' : '#efacff';
    shore(tint);
    for (const s of sides) for (let b=0;b<35;b++) {
      const z = 2-random()*19, x = s*(4.6+random()*2.8-.25*z), h = .6+random()**2*5.4;
      const r = h*.143, u = s*h*(random()-.42)*.46;
      rod(x,-.2,z,x+u,h*.74,z,r,pick(tint),r*.91);
      rod(x+u,h*.74,z,x+u*1.4,h,z,r*.91,pick(tint),.006);
      rod(x,0,z+r,x+u,h*.74,z+r*.92,.012,edge);
      rod(x+u,h*.74,z+r*.92,x+u*1.4,h,z,.014,edge,.002);
    }
    if (!ice) {
      for (let n=0; n<4; n++) {
        const lightning = group(0,0,-12,()=>{
          let x = 0;
          for (let j=0; j<14; j++) {
            const nx = (n%2?1:-1)*j*.51+2*random()-1;
            rod(x,12-j*.8,0,nx,11.2-j*.8,0,.051,'#fff8ff',.03);
            rod(x,12-j*.8,0,x-1.6*random(),10-j*.8,0,.026,edge,.001);
            x = nx;
          }
          glow(x,1.6,0,5,edge);
        });
        motion.push(t=>{ lightning.visible = (t+n*1.64)%6.56 < .19; });
      }
      for (let j=0;j<11;j++) {
        const gem = group(0,0,-10,()=>{
          for (const s of sides) rod(0,0,0,0,1.48*s,0,.52,0xb977e8,.01);
          ring(0,0,0,.65,.024,edge,1.27);
        });
        motion.push(t=>{
          const a = j*2.4+t*.41;
          gem.position.set(5.96*sin(a),6.41+1.66*sin(a*2),-14+4*cos(a));
          gem.rotation.set(t+j,t*.66,a);
        });
      }
    }
  }

  if (i === 12) {
    const candy = [0xff4262,0xffb535,0x09cacc,0xfc86d0,0xfaf2d4];
    for (const s of sides) {
      for (let n=0;n<4;n++) {
        const x = (5.51+n*1.24)*s, z = 1-n*4.8, h = 1.21+n*1.26;
        rod(x,0,z,x,h,z,1.46,0xb95640);
        for (let b=0;b<4;b++) rod(x,h*(b+.65)/4,z,x,h*(b+.89)/4,z,1.48,0xffce8f);
        ball(x,h,z,1.61,.38,1.62,0xffeada);
        for (let b=0;b<17;b++) {
          const u = x+cos(.37*b)*1.42, v = z+sin(.37*b)*1.42;
          ball(u,h-.12,v,.24,.2+random()*.64,.22,0xffeada);
          box(x+cos(.37*b),h+.31,z+sin(.37*b),.056,.081,.26,pick(candy),0,b);
        }
        ball(x,h+.69,z,.47,.46,.47,0xf52347);
        rod(x,h+.99,z,x+.32,h+1.76,z,.04,0x477932);
        const u = x-s*1.26;
        for (let j=0;j<24;j++) {
          const point = m=> m<=12 ? [u,m*.35,z] :
            [u+.85*s*(1-cos((m-12)*PI/12)),4.2+.85*sin((m-12)*PI/12),z];
          rod(...point(j),...point(j+1),.24,j%2?0xfc2747:0xfff3e1);
        }
      }
      for (let b=0;b<30;b++) ball(s*(4.2+random()*2.1),.2,2-random()*14,
        .34,.5,.34,pick(candy));
    }
    for (let b=0;b<3;b++) {
      const x = 4.3*(b-1), h = b===1?7.5:5.7;
      rod(x,0,-14,x,h,-14,.14,0xffe5bd);
      const lolly = group(x,h,-14,()=>{
        ball(0,0,0,1.85,1.85,.22,0xff3658);
        for (let j=0;j<79;j++) {
          const a = Math.sqrt(j+1)*2.5, r = a*.077;
          ball(r*cos(a),r*sin(a),.16,.2,.144,.13,0xffecbe);
        }
      });
      motion.push(t=>{ lolly.rotation.z = t*(b===1?1:-1); });
    }
  }

  if (i === 15) {
    const wood = 0x2b3644, mist = 0x65afbf, ghost = '#87fffe';
    for (const s of sides) {
      for (let j=0;j<15;j++) {
        const x = s*(4.75+.14*j), z = 3-j*.71;
        box(x,.38,z,1.93,.19,.68,wood,0,-s*.2,.07*sin(j));
        if (j%3) continue;
        rod(x-s*.74,0,z,x-s*.74,1.28,z,.12,wood);
        for (let b=0;b<3;b++) ring(x-s*.74,1.08+b*.062,z,.14,.034,0xa27459,PI/2);
        box(x-s*.74,1.46,z,.19,.31,.19,ghost);
        glow(x-s*.74,1.46,z,1.4,ghost);
      }
    }
    for (let b=0;b<3;b++) {
      const ship = group(0,0,b ? -21 : -11,()=>{
        for (let n=-6;n<=6;n++) {
          const y = .025*n*n;
          box(n*.61,y,0,.65,1.68,2.5-n*n*.05,wood);
          box(n*.61,y+.8,0,.65,.08,2.53-n*n*.05,ghost);
          for (const s of sides) ball(n*.61,y+.32,s*(1.25-n*n*.025),.09,.11,.11,ghost);
        }
        rod(2.8,1.27,0,5.78,2.5,0,.103,mist,.036);
        for (let n=-1;n<=1;n++) {
          const x = n*2.46, h = 7.75-Math.abs(n)*1.43;
          rod(x,.56,0,x,h,0,.122,wood,.056);
          rod(x,h,0,x+(n===1?3:-1.44),1.47,0,.023,mist);
          for (let j=0;j<3;j++) {
            const y = h-.56-j*1.48;
            rod(x-1.23,y,0,x+1.23,y,0,.063,wood);
            for (let d=-4;d<=4;d++) {
              const length = 1.44-random()*.34;
              box(x+d*.262,y-length*.5,.42-d*d*.018,.266,length,.058,mist,.16,d*.12);
            }
          }
          glow(x,h-.19,0,1.4,ghost);
          box(x+.61,h-.24,0,1.22,.34,.05,0x293d55,.2,0,.16);
        }
      });
      motion.push(t=>{
        ship.position.x = (b ? (b===1?1:-1)*10.2 : 0)+2.4*sin(t*.22+b);
        ship.position.y = .66+.32*sin(t*1.08+b);
        ship.rotation.set(.07*cos(t+b),.31*sin(t*.26+b),.066*sin(t*.91+b));
      });
    }
  }

  if (i===21) {
    const ice = 0xbdf3ff, spine = 0x5286ca, wings = [];
    const dragon = group(0,7,-13,()=>{
      ball(0,0,0,1.67,.61,.65,spine);
      ball(.42,-.24,0,1.14,.45,.57,ice);
      for (let n=0;n<15;n++) {
        const x = -1.1-n*.29, y = -.55*sin(n*.37), r = .42-n*.026;
        ball(x,y,0,.37,r,r,spine);
        rod(x,y+r*.72,0,x-.25,y+r*1.8,0,r*.35,ice,.003);
      }
      for (let j=0;j<8;j++) {
        const x = 1.1+j*.18, y = 1.4*(1-cos(j*.32))*.56;
        ball(x,y,0,.44,.45-j*.019,.37,spine);
        rod(x,y+.24,0,x-.37,y+.78,0,.119,ice,.01);
      }
      rock(2.57,1.31,0,.75,.52,.52,ice);
      rock(3.12,1.12,0,.62,.25,.38,spine);
      for (const s of sides) {
        rod(2.49,1.58,s*.22,1.7,2.37,s*.53,.17,ice,.001);
        ball(2.82,1.4,s*.41,.103,.074,.08,'#00ebff');
        wings.push(group(.14,.21,s*.43,()=>{
          rod(.57,0,0,1.09,.56,s*2.32,.16,spine,.088);
          rod(1.09,.56,s*2.32,-.92,.26,s*5.31,.094,ice,.005);
          for (let j=0;j<18;j++) {
            const f = j/17, x = f<.4 ? .51+f*1.41 : 1.06-3.2*(f-.4);
            const y = .54*sin(f*2.61), z = s*f*5.2;
            const width = .1+(1-f)*2.8-.45*Math.abs(sin(f*PI*4));
            rock(x-width*.5,y-.11,z,width*.62,.11,.4,j%4?ice:spine,0,0,.1);
            if (!(j%4)) rod(x,y+.03,z,x-width,y-.22,z,.098,spine,.02);
          }
        }));
      }
    });
    motion.push(t=>{
      dragon.position.set(4.28*sin(.41*t),5.77+.64*sin(t*1.34),-13+3.6*cos(.41*t));
      dragon.rotation.set(0,t*.41,-.1+.13*sin(t*1.22));
      wings.forEach((wing,b)=>{ wing.rotation.x = sides[b]*(.71*sin(t*3)-.31); });
    });
  }

  if (i===26) {
    const shell = 0xe8cfba, glass = 0x203e5c, steel = 0x7e6b60;
    shore([0x9f4127,0xeb7b41,0xb85c36]);
    for (const s of sides) {
      for (let b=0;b<3;b++) {
        const x = s*(7.2+b*.82), z = -3-b*6;
        ball(x,0,z,3.06,3.06,3.06,shell);
        for (let j=0;j<8;j++) {
          const a = j*PI/8;
          ring(x,0,z,3.08,.048,steel,0,a);
          box(x+sin(2*a)*2.78,1.14,z+cos(2*a)*2.78,1.24,.46,.24,glass,-.31,2*a);
        }
        for (const h of [.51,1.49,2.47]) ring(x,h,z,Math.sqrt(9.56-h*h),.064,steel,PI/2);
        rod(x,2.93,z,x,3.84,z,.16,steel);
        const dish = group(x,3.83,z,()=>{
          ball(0,0,0,1.19,.21,1.19,shell);
          for (const d of sides) rod(d,0,0,0,.77,0,.035,steel);
          ball(0,.77,0,.104,.107,.104,'#ff4928');
        });
        motion.push(t=>{ dish.rotation.set(.72,t*.47+b,.27,'YXZ'); });
        if (b===0) {
          rod(x,1,z,x,1,1,.95,steel);
          for (let n=0;n<6;n++) ring(x,1,n*.47-1.1,.94,.06,shell);
          box(x,1,1.34,1.14,1.87,.19,glass);
        }
      }
      for (let b=0;b<5;b++) {
        const x = s*(4.66+b*.38), z = 2.8-b*3.49;
        rod(x,0,z,x,1.18,z,.084,steel);
        box(x,1.18,z,1.5,.12,1.84,glass,0,0,s*.42);
        for (let d=-3;d<=3;d++)
          box(x,1.26,z+d*.29,1.56,.024,.022,shell,0,0,s*.42);
      }
    }
    for (let b=0;b<3;b++) {
      const craft = group(0,0,-10-b*4,()=>{
        ball(0,0,0,.94,.52,.68,shell);
        ball(0,0,.48,.74,.24,.32,glass);
        for (const s of sides) {
          box(s*1.18,0,0,1.04,.16,.49,steel);
          rod(s*1.62,-.4,0,s*1.62,.42,0,.33,shell,.28);
          ring(s*1.62,-.39,0,.29,.061,'#63f2ff',PI/2);
          glow(s*1.62,-.48,0,1.4,'#56edff');
        }
      });
      motion.push(t=>{
        craft.position.set(8.1*cos(t*.53+b*2),5.7+b*.57+.43*sin(t*2+b),-11+3*sin(t*.53+b*2));
        craft.rotation.z = .19*cos(t*.53+b*2);
      });
    }
  }

  if (i===30) {
    const paper = 0xf6ecdc, ink = 0x26272b;
    shore([0x353338,0xf4eede,0xaaa9a1]);
    for (const s of sides) {
      for (let j=0;j<5;j++) {
        const z = 1-4*j, x = s*(5.34+j*.35);
        box(x,3.3,z,.98,6.6,.87,paper);
        for (let n=0;n<12;n++) box(x,1+n*.39,z+.45,.97,.03,.02,ink,0,0,.41);
        for (let n=0;n<13;n++) {
          const a = n*PI/12;
          box(x,6.46+1.99*sin(a),z-2+1.99*cos(a),1.16,.5,.59,paper,-a);
        }
      }
      const stairs = group(s*4,2.8,-12,()=>{
        for (let j=0;j<34;j++) {
          box(s*(j-17)*.36,j*.21,0,.37,.22,1.47,paper);
          box(s*(j-17)*.36,j*.21+.112,0,.38,.044,1.48,ink);
        }
      });
      motion.push(t=>{ stairs.rotation.y = t*.23; stairs.position.y = 2.8+s*.71*cos(t*.46); });
    }
    for (let b=0;b<14;b++) {
      const page = group(0,0,0,()=>{
        box(0,0,0,.76,.99,.013,paper);
        for (let d=0;d<7;d++) box(-.04,-.3+d*.1,0,.43+random()*.17,.024,.024,ink);
      });
      motion.push(t=>{
        const a = b*2.4+t*.62;
        page.position.set(4.66*cos(a),1.1+(b*.71+t*.86)%8,-9+4.78*sin(a));
        page.rotation.set(a,t+b,a*.41);
      });
    }
  }

  if (i===32) {
    const bark = 0x190d15, ash = 0x52434a;
    shore([0x28101c,0x3f2931,0x130b15]);
    for (const s of sides) {
      for (let n=0;n<6;n++) {
        const x = s*(5.17+n*.97), z = 1.5-n*3.8, h = 5.5+random()*4.7;
        let px = x;
        for (let b=0;b<6;b++) {
          const nx = x+s*.55*sin(b*2.14+n), y = b*h/6, r = .51-.074*b;
          rod(px,y,z,nx,y+h/6,z,r,bark,r-.067);
          const d = (b%2?-s:s), u = s*Math.max(4.48,s*(px+d*(random()+.96)));
          rod(px,y,z,u,y+.64,z+.3,r*.48,bark,.05);
          rod(u,y+.64,z+.3,u+d*.31,y+1.26,z,.055,bark,.001);
          rod(u,y+.64,z+.3,u+d*.62,y+.49,z+.58,.053,bark,.001);
          px = nx;
        }
        for (let j=0;j<4;j++) rod(x,.84,z,x+.74*cos(j*1.75),0,z+1.35*sin(j*1.75),.25,bark,.046);
      }
      for (let n=0;n<12;n++) {
        const x = s*(4.32+random()*2+n*.22), z = 2-n*1.41, h = .7+random()*1.26;
        box(x,.15,z,1,.33,.68,ash);
        const tilt = random()*.3-.15;
        if (n%2) {
          box(x,h*.5,z,.19,h,.18,ash,0,0,tilt);
          box(x,h*.7,z,h*.59,.18,.19,ash,0,0,tilt);
        } else {
          box(x,h*.5,z,.72,h,.24,ash,0,0,tilt);
          ball(x-h*.5*tilt,h,z,.36,.29,.12,ash);
          for (let j=0;j<3;j++) box(x,.51*h+j*.12,z+.131,.37,.046,.03,bark);
        }
      }
      for (let b=0;b<7;b++) {
        const pair = group(0,.96+random()*1.81,-.64-b*1.91,()=>{
          for (const d of sides) {
            ball(d*.16,0,0,.076,.041,.048,'#ff340f',0,0,d*.28);
            glow(d*.16,0,.04,.84,'#ff240d');
          }
        });
        motion.push(t=>{
          pair.scale.y = Math.min(1,Math.abs(sin(t*(.72+b*.108)+b))*12);
          pair.position.x = s*(4.33+b*.82+.28*sin(t*.53+b));
        });
      }
    }
  }

  return t=>{ for (const move of motion) move(t); };
}
