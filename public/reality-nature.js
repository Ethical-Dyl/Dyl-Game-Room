const {sin,cos,PI} = Math;
const sides = [-1,1], tau = PI*2;

export function nature(i,k) {
  const {ball,box,rock,rod,ring,group,random,glow} = k;
  const range = (a,b) => a + (b-a)*random();
  const motion = [];
  // The banks widen into the distance, with low pebbles extending onto the path.
  function banks(stone,leaf) {
    for (const side of sides) for (let n=0;n<22;n++) {
      const z = 3.6-n*.91, x = side*(4.96+Math.max(0,-z)*.29+random()*1.64);
      const r = range(.35,1.25);
      rock(x,.03,z,r,.53*r,.93*r,stone,.1,n,.12);
      for (let l=-1;l<=1;l++)
        ball(x,.47*r,z,.09*r,r*range(.36,.94),.11*r,leaf,l*.32,n,l*.57);
      rock(x-side*1.6,.025,z,.23*r,.1*r,.14*r,stone,0,n);
    }
  }
  function fish(scale) {
    const underwater = i===1;
    const shoal = group(0,0,-5,()=>{
      for (let n=0;n<9;n++) {
        const x = range(-2.6,2.6), h = underwater ? random()*1.4 : 0, z = range(-1,1);
        ball(x,h,z,.27,.12,.08,n%3 ? 0xffaa36 : 0xff7157);
        ball(x-.27,h,z,.076,.125,.033,0xffbb57,0,0,-.18);
        ball(x+.14,h+.03,z+.068,.025,.025,.018,0x112033);
      }
    });
    shoal.scale.setScalar(scale);
    motion.push(t=>{
      const a = t*.31;
      const y = underwater ? 4.6+.36*sin(2*a) : -.117+.043*sin(t*3);
      shoal.position.set(7*sin(a),y,-7+2.9*cos(a));
      shoal.rotation.y = Math.atan2(2.9*sin(a),7*cos(a));
      shoal.rotation.z = .08*cos(t*4);
    });
  }
  if (i===1 || i===29) {
    const reef = i===1;
    banks(reef ? 0x19476b : 0xc2857a,reef ? 0x1aacae : 0x54c9af);
    for (const side of sides) for (let n=0;n<8;n++) {
      const z = 2-n*2.9, x = side*(4.8+random()+.53*n), h = range(1.4,3);
      rod(x,0,z,x,h,z,.13,0xb2447a,.065);
      for (let b=0;b<5;b++) {
        const y = h*(.22+b*.145), dx = (b%2 ? 1 : -1)*range(.25,.69);
        rod(x,y,z,x+dx,y+.34,z,.079,0xff7d78,.05);
        rod(x+dx,y+.34,z,x+dx,y+.71,z,.061,0xfb9294,.018);
        ball(x+dx,y+.71,z,.048,.072,.048,'#ffdeb0');
      }
    }
    if (reef) {
      for (const side of sides) for (let n=0;n<5;n++) {
        const x = side*(4+n*2.34), z = -17+range(-3,3), h = range(3,10);
        rod(x,0,z,x,h,z,1.35,0x125879,.88);
        ball(x,h,z,1.03,1.23,1.03,0x31a5c2);
        ring(x,h,z,1.04,.06,'#68fff3',PI/2);
        for (let j=0;j<3;j++) ball(x,h-.9-1.24*j,z+.91+.065*j,.18,.39,.13,'#b7fff3');
      }
      for (let n=0;n<7;n++) {
        const s = n ? range(.44,1.38) : 2.24, x = n ? (n%2 ? -1 : 1)*range(4.9,11) : 0;
        const y = n ? range(2.3,6.3) : 8.4;
        const jelly = group(x,y,n ? -n*2.3 : -12,()=>{
          ball(0,.37,0,1,.74,1,0x63ceff);
          ball(0,.05,0,.84,.39,.84,'#df96ff');
          ring(0,.06,0,.92,.037,'#adffff',PI/2);
          glow(0,.06,.32,3.7,'#80dfff');
          for (let f=0;f<7;f++) {
            const a = f*tau/7, h = range(.28,.59);
            let q = .76*cos(a);
            for (let m=0;m<4;m++) {
              const u = .67*cos(a)+.22*sin(m*1.9+a);
              rod(q,-m*h,.58*sin(a),u,-(m+1)*h,.58*sin(a),.024,f%2 ? '#ffbbfa' : '#7dfafa',.012);
              q = u;
            }
          }
        });
        motion.push(t=>{
          const pulse = sin(t*1.8+n);
          jelly.scale.set(s*(1-.09*pulse),s*(1+.12*pulse),s*(1-.09*pulse));
          jelly.position.y = y+.4*sin(t*.7+n);
          jelly.rotation.y = n+t*.35;
        });
      }
    } else {
      for (const [x,z,s] of [[0,-14,3.4],[-5,-2,1.28],[5,1,.82],[7,-9,1.85]]) {
        for (const sign of sides) for (let n=-6;n<=6;n++) {
          const a = n*.206, r = s*(1-.18*Math.abs(a));
          const dx = sin(a)*r, dy = cos(a)*r;
          const tint = n%2 ? 0xffe4cb : 0xffb3bc;
          if (sign>0) ball(x+dx,.2+dy,z-.43*dy,.32*r,1.04*r,.19*r,tint,-.34,0,-a);
          else ball(x+dx,.21,z+dy,.32*r,.17*r,1.04*r,tint,0,a);
        }
        ball(x,.74*s,z+.61*s,.65*s,.65*s,.65*s,0xffedff);
        glow(x,1.02*s,z+1.16*s,1.9*s,'#ffeec7');
      }
    }
    fish(1.28);
  }
  if (i===13) {
    for (const side of sides) for (let n=0;n<12;n++) {
      const x = side*(6.5+n*.77), y = range(-2,1.4), z = 3-2*n;
      for (let c=0;c<7;c++)
        ball(x+side*range(0,4),y+random(),z+range(-1,1),range(1.3,2.42),range(.6,1.9),2.4,c%2 ? 0xffae91 : 0xffdba8);
    }
    let tail;
    const whale = group(0,8.2,-12,()=>{
      const blue = 0x185a9d;
      ball(0,0,0,3.42,1.18,1.2,blue);
      ball(.48,-.54,0,2.84,.72,1.11,0x9fddea);
      for (let n=-4;n<=4;n++)
        ball(.9,-.98+.025*n*n,.2*n,1.49,.066,.049,0x55b2cc,0,0,.12);
      for (const sign of sides) {
        ball(1.89,-.24,sign*.99,.117,.12,.05,0x051b36);
        ball(.25,-1.02,sign*1.83,.5,.17,1.81,blue,sign*.39,-sign*.61);
        for (let j=0;j<32;j++) {
          const x = range(-2.88,2.91), y = range(.04,.59);
          const z = 1.2*Math.sqrt(Math.max(.01,1-(x/3.42)**2-(y/1.18)**2));
          ball(x,y,z*sign,.056,.036,.036,'#9be8fa');
        }
      }
      tail = group(-2.15,.04,0,()=>{
        rod(0,0,0,-2.55,.38,0,.83,blue,.25);
        for (const sign of sides)
          ball(-2.81,.39,sign*.97,.56,.13,1.41,blue,0,-sign*.41);
      });
    });
    motion.push(t=>{
      whale.position.set(6.3*sin(t*.19),8.2+.83*sin(t*.52),-12+4*cos(t*.19));
      whale.rotation.y = Math.atan2(4*sin(t*.19),6.3*cos(t*.19));
      whale.rotation.z = .095*cos(t*.52);
      tail.rotation.z = .32*sin(t*1.55);
    });
    for (let n=0;n<5;n++) {
      const wings = [];
      const bird = group(0,0,0,()=>{
        ball(0,0,0,.091,.086,.31,0xffe9dc);
        for (const s of sides) wings.push(group(0,0,0,()=>{
          ball(.25*s,0,0,.32,.04,.12,0xfff6d2);
          ball(.61*s,-.061,-.04,.23,.03,.092,0x3f2b43,0,.33*s,-.32*s);
        }));
      });
      motion.push(t=>{
        const a = .31*t+n*.22;
        bird.position.set(9*cos(a),4.6+.41*sin(t+n),-9+4*sin(a)-Math.abs(3-n));
        bird.rotation.y = Math.atan2(-9*sin(a),4*cos(a));
        wings[0].rotation.z = .44*sin(5*t+n);
        wings[1].rotation.z = -wings[0].rotation.z;
      });
    }
  }
  if (i===4 || i===8 || i===14 || i===31) {
    const maple = i===8, night = i===4, cosmic = i===31;
    const bark = cosmic ? 0xffe1f5 : night ? 0x271743 : 0x4a2928;
    const foliage = cosmic ? 0xc2a6ff : maple ? 0xd82a24 : night ? 0x146680 : 0x2b8745;
    banks(bark,foliage);
    function tree(x,z,h) {
      const bend = h*range(-.13,.13);
      rod(x,0,z,x+bend,h*.56,z,.1*h,bark,.051*h);
      for (let n=0;n<5;n++) {
        const dx = h*cos(n*2.4), dz = h*sin(n*2.4);
        const u = x+bend+.4*dx, y = h*range(.79,1.11), v = z+.35*dz;
        rod(x,.18*h,z,x+.22*dx,0,z+.21*dz,h*.065,bark,.04);
        rod(x+bend,h*.55,z,u-.14*dx,y*.82,v,h*.051,bark,h*.02);
        rod(u-.14*dx,y*.82,v,u,y,v,h*.022,bark,.045);
        for (let b=-1;b<=1;b++)
          rock(u+h*.12*b,y+.055*h*cos(n+b),v+h*.09*b,h*.22,h*.119,h*.23,
            b===1 && maple ? 0xff6917 : foliage,.14,n+b);
        if (i===14 || night) rod(u,y,v,u-.1,y-h*.36,v,.044,foliage,.014);
      }
    }
    if (cosmic) {
      tree(0,-17,13);
      for (const side of sides) tree(side*6.72,-4.3,5.4);
      for (let n=0;n<23;n++) {
        const a = n*2.4, x = 6.3*cos(a), z = -17+sin(a)*5.1;
        rod(0,7,-17,.7*x,9,z,.22,0xf6ccff,.11);
        rod(.7*x,9,z,x,12+sin(n),z,.11,'#fff8ff',.02);
        for (let j=0;j<7;j++) {
          const u = x+range(-1.3,1.3), y = 13+range(-1.1,1.3)+sin(n);
          rod(x,12+sin(n),z,u,y,z,.041,'#fff4ff',.01);
          ball(u,y,z,.11,.093,.098,'#fdf1ff');
        }
        if (n%3===0) glow(x,12,z,3,'#ebbdff');
      }
      for (let n=0;n<4;n++) {
        const ribbon = group(0,3+n*1.85,-17,()=>{
          for (let m=1;m<23;m++) {
            const a = m*.125, r = 3+n;
            ball(r*cos(a),a*.39,r*sin(a),.024*m/5,.024*m/5,.024*m/5,'#ffe7bb');
          }
        });
        motion.push(t=>{ ribbon.rotation.y = .4*t+n*1.5; });
      }
    } else for (const side of sides) for (let n=0;n<4;n++)
      tree(side*(6.15+n*2.36),-6.4-n*5.8,range(5,10)+n);
    if (night) {
      for (let n=0;n<11;n++) {
        const s = n ? range(.41,1.74) : 2.65;
        const x = n ? (n%2 ? -1 : 1)*(4.17+1.38*s+random()) : -.76, z = n ? 4-n*1.64 : -13;
        const cap = n%2 ? 0xb030ce : 0x0eace6, lit = n%2 ? '#ff8efa' : '#6bffff';
        rod(x,0,z,x+.15*s,2.54*s,z,.36*s,0x7a7ed3,.2*s);
        ball(x,2.72*s,z,1.45*s,.84*s,1.45*s,cap);
        ball(x,2.43*s,z,1.37*s,.34*s,1.37*s,lit);
        glow(x,2.15*s,z+.2*s,4*s,lit);
        for (let j=0;j<9;j++) {
          const a = j*2.4, r = s*(j%2 ? 1.29 : .94);
          ball(x+r*cos(a),(j%2 ? 3.09 : 3.36)*s,z+r*sin(a),.15*s,.083*s,.15*s,lit);
        }
      }
    }
    if (maple) {
      for (const side of sides) for (let n=0;n<6;n++) {
        const x = side*(4.48+.045*n), z = 2-n*3.5;
        rod(x,0,z,x,1.15,z,.21,0x534341,.12);
        box(x,1.11,z,.82,.14,.82,0x7d675a);
        box(x,1.48,z,.44,.62,.44,'#ffd88a');
        for (const dx of sides) for (const dz of sides)
          box(x+dx*.26,1.49,z+dz*.26,.081,.72,.081,0x392332);
        rod(x,1.83,z,x,2.19,z,.72,0x433348,.11);
        ball(x,2.23,z,.113,.144,.113,0x655054);
        glow(x,1.5,z+.24,1.64,'#ff9d36');
      }
      for (let n=0;n<83;n++) {
        const x = range(-4.4,4.4), z = range(-7,3.86);
        rock(x,.044,z,.147,.018,.066,n%2 ? 0xc83014 : 0xff9a18,.14,n);
      }
      for (let n=0;n<4;n++) {
        const z = -6-n*4.2;
        for (const side of sides) {
          rod(side*3,0,z,side*2.85,6.8,z,.23,0xd92b15);
          rod(side*3,0,z,side*2.98,.85,z,.26,0x24243d);
          box(side*3.74,7.07,z,1.72,.27,.73,0x1e2330,0,0,side*.15);
        }
        box(0,5.72,z,7.7,.26,.36,0xe73312);
        box(0,6.7,z,8.23,.45,.54,0xdb3018);
        box(0,6.94,z,6.1,.27,.74,0x1e2330);
        box(0,6.2,z,.65,1,.46,0xc48838);
      }
    }
    if (i===14) {
      for (const side of sides) for (let n=0;n<9;n++) {
        const x = side*(5.82+random()*1.6), z = 3-n*2.41;
        for (let j=-3;j<=3;j++)
          ball(x,.95+cos(j),z+sin(j)*.46,.25,1.27,.159,0x3d9b49,.37,j*.61,j*.44);
      }
      for (let n=0;n<9;n++) {
        const w = 15-n*1.14;
        box(0,n+.42,-19,w,.97,w,0x7f8560);
        box(0,n+.94,-19,w+.13,.16,w+.13,0x476a44);
        for (let j=0;j<4;j++)
          box(0,n+j*.25,-10.84-n*.57-j*.143,3.2,.3,1.8,0xb3a27a);
      }
      box(0,10.38,-19,5.2,2.8,4.8,0x988767);
      box(0,11.92,-19,6,.5,5.51,0x3e5f3b);
      box(0,10.2,-16.55,1.6,2.56,.15,0x24202d);
      for (const side of sides) for (let n=0;n<5;n++) {
        const x = side*(4.2+random()), z = 2-n*2.6, h = range(.5,3.9);
        box(x,h*.5,z,.87,h,.87,0x7b7953);
        box(x,h,z,1.13,.37,1.13,0x334f32);
        box(x,h-.53,z,.66,.33,.96,'#dce565');
      }
    }
  }
  if (i===17 || i===23) {
    const lotus = i===23;
    banks(lotus ? 0x166447 : 0x485282,lotus ? 0x56a167 : 0x40bad0);
    for (const side of sides) for (let n=0;n<7;n++) {
      const x = side*(4.9+random()+n*.31), z = 2-n*2.31, s = range(.48,1.17);
      ball(x,-.097,z,s,.049,s*.77,lotus ? 0x4d8f46 : 0x469395);
      if (lotus) {
        for (let j=0;j<18;j++) {
          const a = j*tau/9 + (j%2)*.41, r = s*(j%2 ? .28 : .51);
          ball(x+r*cos(a),.45*s-.1,z-r*sin(a),.21*s,.65*s,.163*s,
            j%2 ? 0xffb2de : 0xe24293,0,a,j%2 ? -.4 : -1);
        }
        ball(x,.85*s-.1,z,.2*s,.15*s,.2*s,'#ffdb69');
      } else for (let j=0;j<6;j++) {
        const u = x+range(-.66,.66), v = z+random(), h = range(.46,1.6);
        rod(u,0,v,u+.17,h,v,.025,0x458473);
        ball(u+.19,h,v,.056,.169,.056,0x8a4a68,0,0,-.15);
      }
    }
    if (lotus) {
      for (let tower=-2;tower<=2;tower++) {
        const x = tower*3.3, z = -18+Math.abs(tower)*2, h = 9-Math.abs(tower)*1.7;
        rod(x,0,z,x,h,z,1.85,0xffb079,1.28);
        for (let n=0;n<3;n++) {
          rod(x,h-1.94*n,z,x,h+1.2-1.94*n,z,2.24,0xac406a,.83);
          ring(x,h-1.94*n,z,2.21,.079,'#ffd588',PI/2);
          for (let j=-2;j<=2;j++) ball(x+j*.51,h-.8-1.94*n,z+1.37-.1*j*j,.127,.49,.162,'#ffedbb');
        }
        rod(x,h,z,x,h+3,z,.57,0xffd675,.03);
      }
      fish(1.14);
    } else {
      for (let n=0;n<16;n++) {
        const x = n ? range(-9,9) : 0, y = n ? range(1.1,6.5) : 8.3;
        const r = n ? range(.18,1.36) : 2.8;
        const bubble = group(x,y,n ? range(-12,-2.5) : -12,()=>{
          ring(0,0,0,r,r*.012,'#eafaff');
          for (let j=0;j<13;j++) {
            const a = j<7 ? 1.64+j*.16 : 4.67+(j-7)*.17;
            const u = r*(j<7 ? .89 : .95);
            ball(u*cos(a),u*sin(a),r*.37,r*.092,r*(j<7 ? .035 : .018),.021,
              j<7 ? '#a4f5ff' : '#ffb5d9',0,0,a+PI/2);
          }
          ball(-r*.51,r*.52,r*.69,r*.093,r*.061,r*.042,'#fff8ed');
          glow(-r*.51,r*.52,r*.7,r*.97,'#fadfff');
        });
        motion.push(t=>{
          bubble.position.y = y+.54*sin(t*.6+n);
          bubble.position.x = x+.64*sin(t*.41+n*2);
          bubble.rotation.z = .16*cos(t*.63+n);
        });
      }
    }
  }
  if (i===20) {
    for (const side of sides) for (let n=0;n<14;n++) {
      const z = 3-n*1.49, x = side*(4.78+n*.32+random()*2);
      const h = range(1.39,3.12)+n*.14, r = h*.26;
      rod(x,0,z,x,h,z,.063,0x50852b);
      for (let j=0;j<4;j++) {
        const sign = j%2 ? -1 : 1;
        ball(x+.46*sign,h*(.17+j*.158),z,.62,.11,.19,0x639b27,.22,j*.46,sign*.47);
      }
      for (let p=0;p<14;p++) {
        const a = p*tau/14, d = r*.7;
        ball(x+d*cos(a),h+d*sin(a),z,.44*r,.174*r,.079*r,p%2 ? 0xffce13 : 0xff9116,.08,0,a);
      }
      ball(x,h,z+.036,r*.47,r*.47,r*.166,0x803918);
      for (let j=0;j<4;j++)
        ball(x+range(-.23,.23)*r,h+range(-.23,.23)*r,z+r*.17,.045,.04,.032,0x421e18);
    }
    rod(0,0,-17,0,7,-17,2.6,0xf6d69c,1.67);
    rod(0,7,-17,0,9,-17,2.4,0xa44128,.03);
    const sails = group(0,6.85,-14.9,()=>{
      for (let j=0;j<4;j++) {
        const a = j*PI/2;
        rod(0,0,0,4*cos(a),4*sin(a),0,.092,0x724122);
        box(2.63*cos(a),2.63*sin(a),.02,2.8,.76,.095,0xfff1cc,0,0,a);
        for (let b=0;b<6;b++)
          box((1.31+b*.49)*cos(a),(1.31+b*.49)*sin(a),.1,.065,.85,.08,0x6c4121,0,0,a);
      }
      ball(0,0,0,.32,.32,.32,0xa3412d);
    });
    motion.push(t=>{ sails.rotation.z = t*.43; });
  }
  if (i===28) {
    for (const side of sides) for (let n=0;n<16;n++) {
      const z = 4-n*1.52, x = side*range(4.6,7.4), drift = range(-1.15,1.15);
      const green = n%2 ? 0x398052 : 0x184d43;
      rod(x,0,z,x+drift,13,z,.185,green,.094);
      for (let j=1;j<8;j++) {
        const h = j*1.32, u = x+drift*h/13;
        rod(u,h,z,u,h+.085,z,.215-.011*h,0x92a64d);
        if (j%3===0) for (let l=-2;l<=2;l++)
          ball(u-.42*side,h+.15*l,z+.15*l,.61,.052,.105,green,0,l*.26,l*.4);
      }
    }
    for (let n=0;n<16;n++) {
      const side = n%2 ? -1 : 1, z = 2-Math.floor(n/2)*2.52;
      const x = n<6 ? side*4.43 : range(-4,4), h = n<6 ? range(2.4,4.5) : range(3.4,9.4);
      const lamp = group(x,h,z,()=>{
        ball(0,0,0,.48,.65,.48,'#fa5427');
        for (const s of sides) {
          rod(0,s*.55,0,0,s*.65,0,.29,0x54172c);
          ring(0,s*.43,0,.36,.024,'#ffcf50',PI/2);
        }
        rod(0,-.64,0,0,-1.03,0,.025,0xd53628,.071);
        glow(0,0,.4,2.42,'#ff8c28');
      });
      motion.push(t=>{
        lamp.position.y = h+.42*sin(t*.92+n);
        lamp.rotation.z = .12*sin(t*1.39+n);
      });
    }
  }
  if ([4,8,14,20].includes(i)) {
    const bee = i===20;
    for (let n=0;n<5;n++) {
      const wings = [];
      const insect = group(0,0,0,()=>{
        ball(0,0,0,.062,.047,.137,bee ? 0xffad09 : 0x272438);
        for (const side of sides) {
          if (bee) ball(0,0,.044*side,.066,.052,.024,0x241e30);
          wings.push(group(0,.03,0,()=>{
            ball(side*.11,0,.04,.133,.018,.078,bee ? 0xffffff : '#94f7ff',0,-side*.44);
            if (!bee) ball(side*.084,0,-.061,.08,.018,.075,'#da92ff');
          }));
        }
      });
      insect.scale.setScalar(1.3);
      motion.push(t=>{
        const a = t*.58+n*tau/5;
        insect.position.set(5.9*cos(a),2.74+1.55*sin(2*a)+.2*sin(t*7+n),-4.36+1.82*sin(a));
        insect.rotation.y = -a;
        wings[0].rotation.z = .85*sin(t*26+n);
        wings[1].rotation.z = -wings[0].rotation.z;
      });
    }
  }
  return t=>{ for (const move of motion) move(t); };
}
