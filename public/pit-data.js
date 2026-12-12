'use strict';
const PitData = {
  title:'Pit Party', course:'Peppermint Circuit', laps:2,
  hook:'Drift through Peppermint Circuit with the family, or race 19 computer drivers across five grids.',
  centerline(points) {
    const n=points.length;
    return points.map(([x,z],i)=>{
      const a=points[(i+n-1)%n],b=points[(i+1)%n],yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
      return {x,z,yaw,rx:Math.cos(yaw),rz:-Math.sin(yaw)};
    });
  },
  grids:['Holly','Cocoa','Ribbon','Mistletoe','Tinsel'],
  colors:['#db384e','#32a885','#dfa623','#508fe2'],
  karts:{
    standard:{name:'Pit Standard',note:'Balanced handling',bias:{}},
    cruiser:{name:'Slag Cruiser',note:'High top speed',bias:{topSpeed:1.1,weight:1.12,accel:.9,handling:.92}},
    drifter:{name:'Kerf Drifter',note:'Quick drift boosts',bias:{miniTurbo:1.14,handling:1.06,topSpeed:.98,traction:.95}}
  },
  items:{boost:'Boost',triple:'Triple boost',slick:'Oil slick',wrench:'Wrench',volt:'Lightning'}
};
if (typeof module !== 'undefined' && module.exports) module.exports = PitData;
else window.PitData = PitData;
