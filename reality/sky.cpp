// Colors are sRGB, from the zenith down to the cloud bank and its lit edge.
extern "C" void skyPalette(int index, float* values) {
    static constexpr unsigned colors[][3] = {
        {0x130b3a, 0xef619c, 0xffc563}, // Saturn's Shore
        {0x039cb3, 0x082a69, 0x78fff1},
        {0x2e091d, 0xb31c19, 0xff9e17},
        {0x7379de, 0xfbb5c0, 0xffed94},
        {0x081135, 0x2e437e, 0x8effcb},
        {0x090929, 0x672784, 0xfa56b6},
        {0x3e2b88, 0xf98d49, 0xffec8e},
        {0x121957, 0x5699dd, 0x91fff4},
        {0x26165c, 0xec565b, 0xffda8d},
        {0x05051b, 0x362235, 0xffa751},
        {0x121044, 0x654684, 0xffbe50},
        {0x210b46, 0x6125ae, 0xe8bfff},
        {0x9133a2, 0xff86ab, 0xffedc1},
        {0x050c44, 0xc73b89, 0xffb766},
        {0x0f687a, 0xffd75d, 0xffffaa},
        {0x050d21, 0x195166, 0xbdeeff},
        {0x290f41, 0x833d54, 0xffb455},
        {0x094d8d, 0x43bed4, 0xf4fff4},
        {0x080727, 0x484175, 0xfec18c},
        {0x120e23, 0x9471a9, 0xf9e6df},
        {0x2373b6, 0x96d2eb, 0xffef94},
        {0x051343, 0x2f65b4, 0x64ffdc},
        {0x150d35, 0x543778, 0xffcc66},
        {0x3c224b, 0xe66281, 0xffd794},
        {0x010e15, 0x034e52, 0x44ffe0},
        {0x090b47, 0xa0278d, 0xff9972},
        {0x572033, 0xdc6038, 0xffda96},
        {0x240e61, 0xbb449d, 0x8dfafe},
        {0x060a29, 0x492650, 0xff9432},
        {0x058abe, 0x6ff0f0, 0xffdeaa},
        {0x222025, 0xaba9a5, 0xfffae8},
        {0x0b0c48, 0x7c3b9c, 0xffcbef},
        {0x05010d, 0xa51724, 0xff4c21}
    };
    for (int j = 0; j < 9; ++j) {
        unsigned rgb = colors[index][j / 3];
        values[j] = float((rgb >> (16 - (j % 3) * 8)) & 255) / 255.f;
    }
}

extern "C" const char* skyFragment() {
    return R"GLSL(
uniform int world;
uniform float clock, shift;
uniform vec3 zenith, twilight, sunlight, mist;
uniform mat4 projectionMatrix;
varying vec3 direction;

float hashSky(vec2 p) {
  vec3 u = fract(p.xyx * vec3(.1031,.103,.0973));
  u += dot(u,u.yzx+33.33);
  return fract((u.x+u.y)*u.z);
}

float wisp(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hashSky(i),hashSky(i+vec2(1,0)),f.x),
             mix(hashSky(i+vec2(0,1)),hashSky(i+1.),f.x),f.y);
}

// Rotating between octaves avoids axis-aligned clouds around the horizon.
float cloud(vec2 p) {
  mat2 wind = mat2(1.63,1.25,-1.25,1.63);
  float c = .54*wisp(p);
  p = wind*p + 17.;
  c += .27*wisp(p);
  p = wind*p - 9.;
  return c + .13*wisp(p) + .06*wisp(wind*p);
}

float stars(vec2 p) {
  vec2 cell = floor(p);
  float h = hashSky(cell);
  vec2 d = abs(fract(p)-.19-.62*fract(vec2(29.,71.)*h));
  float size = .046+.045*fract(h*43.);
  float light = 1.-smoothstep(.0,size,length(d));
  if (h>.985) light += .65*exp(-14.*min(d.x,d.y)-9.*max(d.x,d.y));
  return light*smoothstep(.64,.98,h)*(.74+.26*sin(h*160.+clock*2.));
}

float bell(float x) { return exp(-x*x); }

vec3 watcher(vec2 sky, float smoke) {
  float narrow = smoothstep(.92,1.72,projectionMatrix[0][0]/projectionMatrix[1][1]);
  vec2 center = vec2(.009*sin(clock*.7),mix(.196,.327,narrow)+.006*sin(clock*1.4));
  vec2 p = (sky-center)/mix(vec2(.368,.314),vec2(.316,.267),narrow);
  p *= 1.+.036*sin(clock*.97);
  float ash = cloud(p*5.6);
  float grain = wisp(p*154.);
  float veins = cloud(p*vec2(11.,6.));
  vec2 q = vec2(abs(p.x),p.y) + .05*(ash-.5);
  float flame = cloud(p*vec2(8.,3.)-vec2(smoke,clock*.35));
  vec3 heat = mix(vec3(.09,.004,.029),vec3(.89,.088,.024),smoothstep(.27,.88,.42*smoke+.73*flame));
  float border = .96-.43*smoothstep(.02,1.,-q.y);
  float shape = length(vec2(q.x/border,q.y*.92));
  vec3 backdrop = heat*(.16+.88*bell((shape-1.12)*2.1));
  if (shape>1.3) return backdrop;

  // Carved cheeks, brow, and a long narrow bridge emerging from darkness.
  float cheek = bell((q.x-.52)*5.)*bell((q.y+.102)*9.);
  float brow = bell((q.y-.24-.54*q.x)*10.)*bell((q.x-.39)*3.);
  float bridge = bell(q.x*10.)*bell((q.y-.04)*3.6);
  float mask = (.31+.48*ash+.1*grain)*(1.-smoothstep(.26,1.12,shape));
  mask += .4*cheek+.41*brow+.61*bridge;
  mask *= (.49+.51*smoothstep(-.8,.24,p.y))*(1.-smoothstep(.32,.87,p.y));
  mask *= .94-.22*p.x;
  float nose = length(vec2((q.x-.074)*19.,(q.y+.123-.33*q.x)*31.));
  mask *= .12+.88*smoothstep(.2,1.45,nose);
  mask += .18*bell((nose-1.38)*3.)+.19*bell(q.x*11.)*bell((q.y+.057)*27.);

  // Splits run down the porcelain rather than scrolling with the clouds.
  float cut = min(abs(ash-.55),abs(veins-.44)+.04*smoothstep(.37,.51,ash));
  mask *= 1.-.77*(1.-smoothstep(.002,.02,cut))*smoothstep(.17,.58,shape);
  vec3 face = vec3(1.,.86,.79)*mask + vec3(.53,.043,.021)*bell((shape-.88)*9.)*ash;

  // The pupils drift together, then briefly vanish behind the lids.
  float u = (q.x-.402)/.372;
  float v = (q.y-.231-.108*u-.04*u*u)/.232;
  float blink = bell((mod(clock,6.72)-4.65)*10.);
  float eye = length(vec2(u,v*(1.+8.*blink)));
  float hollow = eye+.32*(ash-.5)+.14*(veins-.5);
  face *= .025+.975*smoothstep(.77,1.46,hollow);
  face *= 1.-.55*bell((hollow-1.24)*18.)-.27*bell((hollow-1.43)*24.);
  face += vec3(.61,.079,.015)*bell((hollow-.96)*14.)*.19;
  vec2 gaze = vec2(.049*sin(clock*.8)+.028*sin(clock*1.47),.017*sin(clock*1.04));
  vec2 iris = vec2(abs(p.x-gaze.x)-.396,p.y-.23-gaze.y);
  float r = length(iris);
  face += (1.-blink)*(vec3(1.,.103,.014)*(.39*exp(-r*26.)+.59*bell((r-.031)*159.))
       + vec3(1.,.86,.61)*bell(r*52.) + vec3(.96)*bell(length(iris+vec2(.005,-.009))*109.));

  // A double row of uneven pointed teeth follows the arc of the grin.
  float side = q.x/.72;
  float grin = q.y+.383-.32*side*side;
  float openJaw = .165+.027*sin(clock*1.96);
  float gap = openJaw*(1.-smoothstep(.1,1.,side));
  float lips = abs(grin)-gap;
  face *= .024+.976*smoothstep(-.01,.087,lips);
  if (side<1. && lips<.013) {
    float row = p.x*15.9 + grin*p.x*4. + .26*veins + (grin>0. ? .05 : .5);
    float lengthFactor = .78+.89*hashSky(vec2(floor(row),sign(grin)));
    float depth = max(0.,-lips)/max(.002,gap*lengthFactor);
    float taper = .47-.35*sqrt(depth)-.127*depth;
    float crown = 1.-smoothstep(taper-.047,taper+.02,abs(fract(row)-.5));
    float tooth = crown*smoothstep(-.012,.023,-lips)*(.47+.47*ash+.16*grain);
    face += vec3(1.,.78,.59)*tooth*(.23+.69*smoothstep(.0,.58,depth));
  }
  return mix(face,backdrop,smoothstep(.81,1.25,shape+.23*(smoke-.5)));
}

vec3 ocean(vec2 p) {
  vec2 v = p*vec2(9.,14.);
  float caustic = wisp(v+vec2(.28*clock,0.)) + wisp(v*1.7-vec2(0.,.39*clock));
  float ray = p.x*1.6/(1.62-p.y);
  float beams = wisp(vec2(ray*21.,clock*.17))+.25*wisp(vec2(ray*82.,clock*.34));
  vec3 c = mix(twilight,zenith,smoothstep(-.08,.48,p.y));
  c += sunlight*(.47*beams*beams+.48*bell((caustic-1.)*6.))*smoothstep(.01,.62,p.y);
  return c+vec3(.61,.89,1.)*stars(p*42.)*.62;
}

vec3 firmament(vec2 p) {
  float seed = float(world)*3.81;
  vec2 wind = vec2(clock*.041+seed,seed);
  float height = smoothstep(.018,.49,p.y);
  float misty = cloud(p*vec2(3.2,10.4)+wind);
  if (world==32) return watcher(p,misty);
  if (world==1) return ocean(p);
  vec3 c = mix(twilight,zenith,height);
  if (world==0) c = mix(c,vec3(1.,.54,.23),.71*bell((p.y-.088)*10.));
  float cloudTop = cloud(p*vec2(9.,29.) + vec2(misty+seed-clock*.065,misty*1.8+seed));
  float band = .69*misty+.49*cloudTop;
  float night = 1.-smoothstep(.27,.68,zenith.g);
  float opacity = smoothstep(.51,.76,band);
  vec3 shade = mix(zenith,twilight,.56);
  vec3 rim = mix(sunlight,vec3(1.),.32);
  vec3 vapor = mix(rim,shade,smoothstep(.51,.86,band));
  c = mix(c,vapor,opacity*(.69-.4*night)*(.94-height*.38));
  c += rim*bell((band-.56)*22.)*.135*(1.-height);

  if (world==0 || world==9 || world==10 || world==13 || world==18 || world==22 || world==31) {
    float lane = p.y-.31-p.x*.21 + .18*(misty-.5);
    vec3 nebula = mix(vec3(.26,.26,1.),sunlight,cloudTop);
    c += nebula*bell(lane*10.)*cloudTop*.55;
    c += vec3(.94,.7,1.)*bell((lane-.058)*35.)*misty*.23;
    c += vec3(1.,.78,.74)*stars(p*201.)*bell(lane*12.);
  }
  if (world==7 || world==13 || world==17 || world==21 || world==23 || world==31) {
    float x = p.x + .12*p.y;
    float curtain = p.y-.26-.093*sin(x*6.+clock*.41)-.054*sin(x*17.-clock*.6);
    float streaks = .35+.75*wisp(vec2(104.*x,clock*.4));
    vec3 ribbons = mix(vec3(.09,.84,.73),vec3(.81,.21,1.),.5+.5*sin(13.*x+clock*.84));
    c += ribbons*streaks*exp(-abs(curtain)*10.)*smoothstep(-.034,.05,curtain);
  }
  if (world==24) {
    vec2 grid = vec2(p.x,log(max(.013,p.y))*.32+clock*.065)*24.;
    vec2 d = abs(fract(grid)-.5);
    c += sunlight*.39*(1.-smoothstep(.015,.054,min(d.x,d.y)));
    c += sunlight*step(.87,hashSky(floor(grid)))*.14;
  }
  c += night*(stars(p*56.)+.49*stars(p*138.))*smoothstep(.02,.32,p.y)*mix(rim,vec3(1.),.74);

  if (world!=9 && world!=11 && world!=24) {
    bool moon = world==4 || world==7 || world==8 || world==13 || world==15 || world==18 || world==21 || world==28 || world==30;
    float radius = world==2 ? .163 : moon ? .078 : .048;
    vec2 center = vec2(.18*sin(seed),world==2 ? .267 : moon ? .248 : .102);
    vec2 body = p-center;
    float d = length(body)/radius;
    vec3 surface = mix(vec3(1.),sunlight,.38);
    if (moon) surface *= .73+.31*wisp(body*102.)+.28*cloudTop;
    if (world==2) surface = mix(vec3(1.,.17,.015),vec3(1.,.91,.28),smoothstep(.24,.77,cloud(body*19.+wind)));
    c += sunlight*(.63*exp(-abs(d-1.)*2.8)+.36*exp(-d*.61));
    c = mix(c,surface,(1.-smoothstep(.972,1.025,d))*(1.-.38*opacity));
  }

  // Distant silhouettes meet the real terrain at the fog color.
  float ridge = .026+.105*wisp(vec2(p.x*7.4+seed,8.))+.033*wisp(vec2(p.x*32.,seed));
  vec3 rock = mix(zenith,twilight,.64);
  if (world==0 || world==3 || world==9 || world==15 || world==29) ridge *= .36;
  c = mix(c,rock,(1.-smoothstep(ridge-.008,ridge,p.y))*.61);
  return c;
}

void main() {
  vec3 ray = normalize(direction);
  vec2 p = vec2(atan(ray.x,-ray.z),asin(clamp(ray.y,-1.,1.)));
  vec3 c = p.y < -.025 ? vec3(0.) : max(firmament(p),vec3(0.));
  c *= c;
  vec3 axis = vec3(.57735);
  c = c*cos(shift)+cross(axis,c)*sin(shift)+axis*dot(axis,c)*(1.-cos(shift));
  gl_FragColor = vec4(mix(mist,max(c,vec3(0.)),smoothstep(-.025,.08,p.y)),1.);
  #include <colorspace_fragment>
}
)GLSL";
}
