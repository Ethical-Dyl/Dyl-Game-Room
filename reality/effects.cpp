extern "C" const char* waterFragment() {
    return R"GLSL(

varying vec3 point;
uniform float t;
uniform vec3 tint, mist;
void main() {
  vec2 p=point.xz;
  vec3 eye=normalize(cameraPosition-point);
  float wave=sin(2.*p.x+1.5*t)+sin(1.3*p.y+t)+.3*sin(5.*p.y-3.*t);
  float ripple=sin(13.*p.y+wave*2.+t*2.)+.45*cos(28.*p.y-4.*t-2.*wave);
  float gleam=pow(max(0.,ripple*.69),4.);
  vec3 light=mix(tint,mist,.6*pow(1.-eye.y,4.));
  light+=gleam*(mist+.26)*(.25+exp(-.05*p.x*p.x));
  gl_FragColor=vec4(mix(light,mist,smoothstep(12.,41.,length(point-cameraPosition))),1.);
  #include <colorspace_fragment>
}
)GLSL";
}

extern "C" const char* portalFragment() {
    return R"GLSL(

uniform sampler2D image;
uniform float travel;
uniform vec2 resolution;
uniform float clock;
uniform bool lost;
varying vec2 v;
void main() {
  vec2 p=(v-.5)*vec2(1.,2.8);
  float r=length(p), a=atan(p.y,p.x);
  if (lost) {
    float vortex=sin(a*7.+8.*log(r+.04)+clock*6.)*.25+.45;
    float ring=exp(-13.*abs(r-.25-.035*vortex));
    gl_FragColor=vec4(vec3(1.,.065,.025)*(ring+vortex*.42*smoothstep(.2,.4,r)),1.);
  } else {
    vec2 uv=.5+(v-.5)*vec2(min(1.,.43*resolution.y/resolution.x),1.);
    uv=mix(uv,gl_FragCoord.xy/resolution,smoothstep(.72,1.,travel));
    float d=min(v.y*2.8,.5-length(vec2(p.x,max(0.,p.y-.9))));
    vec3 light=vec3(1.,.84,.58)*exp(-16.*max(0.,d))*(.78+.16*sin(clock*4.));
    gl_FragColor=vec4(texture2D(image,uv).rgb+light*(1.-travel),1.);
  }
  #include <colorspace_fragment>
}
)GLSL";
}

