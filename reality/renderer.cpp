#include "draw.h"

extern "C" {
// Draw callbacks use the same device and depth buffer for the entire scene.
void gate(int index, float x, float yaw, float swing, float power, float travel);
void view(int destination, float x, float y, float z, float tx, float ty, float tz);
void skyPalette(int index, float* out);
}

static float smooth(float x, float lo, float hi) {
    float t = __builtin_fminf(1.f, __builtin_fmaxf(0.f, (x-lo)/(hi-lo)));
    return t*t*(3-2*t);
}

// Draw the destination first so both opening doors sample the same moving world.
extern "C" void drawFrame(float time, float elapsed, float remaining, float spread,
                          float pan, float tilt, int choice, int entering, int reveal,
                          int destination, int advance, int motion, int watcher) {
    float travel = advance && motion ? 1-smooth(remaining,.06f,1.55f) : 0;
    float arrive = entering && motion ? 1-smooth(elapsed,0,1.85f) : 0;
    float idle = motion ? sin(time*.55f)*(watcher ? .025f : .115f) : 0;
    float bob = motion ? sin(time*1.22f)*.07f : 0;
    float swing = !reveal ? 0 : !motion ? 1 : smooth(elapsed,.09f,1.06f);
    for (int n=0; n<2; n++) {
        int sign = n*2-1;
        float power = (sign==choice || (!choice && sign*pan>.13f)) ? 5.5f : 2.4f;
        gate(n, sign*spread, -sign*.14f, sign*swing*1.93f,
             power+.35f*sin(time*2.2f+sign)+swing*2, travel);
    }
    if (destination) {
        float approach = smooth(travel,.47f,1);
        float angle = (idle+.26f)*approach;
        view(1, sin(angle)*13.3f, 2.1f+(.43f+bob)*approach, cos(angle)*(8+5.3f*approach),
             0, 2.6f-.75f*approach, -6*(1-approach));
    }
    float distance = (9+arrive*4.3f)*(1-travel);
    float angle = (pan+idle+arrive*(watcher ? .05f : .26f))*(1-travel);
    float x = choice*spread;
    float y = 1.85f+(tilt+bob+arrive*.68f)*(1-travel);
    view(0, sin(angle)*distance+x*smooth(travel,0,.86f), y, cos(angle)*distance,
         x*travel,1.85f,-travel);
}

// Indexed in the same order as the world scripts. Colors are sRGB.
struct Landscape { unsigned tile, haze, sun, sea=0; };
static constexpr Landscape worlds[] = {

  {0,0xe997a3,0xffc495,0x673d99}, {1,0x137899,0x8dfaff}, {2,0xca4832,0xff652b,0xce280d},
  {0,0xffc6b2,0xffebc1}, {3,0x1b566a,0x9ffcf4}, {4,0x473281,0xfb58d8},
  {1,0xffb96a,0xffdf98}, {5,0x65afda,0x9ffff7}, {3,0xae5051,0xffaa71},
  {2,0x734440,0xffb454}, {7,0x595074,0xffce80}, {2,0x6f52aa,0xc6aaff,0x503092},
  {0,0xff99bf,0xffc2d0}, {6,0xd7a7bb,0xffcbad}, {3,0x457570,0xffefa5},
  {6,0x28778b,0x89eeff,0x174558}, {6,0x774031,0xffb662}, {5,0xb691ba,0xffddea,0x6386a9},
  {6,0x604c85,0xddacff}, {4,0x99595b,0xffabab}, {3,0x8dbabc,0xffefae},
  {5,0x829ec1,0xb7eaff}, {7,0xde9055,0xffca72}, {6,0xb67598,0xffceca,0x466079},
  {4,0x13716a,0x68ffee}, {6,0x764684,0xffaa92}, {8,0xb96145,0xff9e66},
  {7,0xca7983,0xffdbc0}, {3,0x304c4d,0xffac64}, {1,0x63a7b9,0xffe5ca,0x2889ac},
  {0,0xb6b7bc,0xf0eeec}, {3,0x785784,0xffd596}, {2,0x690c15,0xff4f37}
};

extern "C" const Landscape* landscape(int index) { return &worlds[index]; }

extern "C" float* skyColors(int index) {
    static float colors[9];
    skyPalette(index, colors);
    return colors;
}

// Keep both approaches level and vary the terrain past the thresholds.
extern "C" float* terrain(int index, int columns, int rows) {
    static float heights[141*121];
    const auto& world = worlds[index];
    bool flat = world.tile==0 || world.tile==4 || world.tile==6 || world.tile==7;
    for (int j=0; j<=rows; j++) {
        float z = -53+72.f*j/rows;
        for (int i=0; i<=columns; i++) {
            float x = 88.f*i/columns-44;
            float margin = __builtin_fmaxf(0.f,__builtin_fmaxf(__builtin_fabsf(x)-3.7f,-z-1.8f));
            float h = .32f*sin(2*x+.6f*z)*cos(z*.8f)+.36f*cos(.72f*x+z*.4f)+.09f*sin(8*x+z);
            heights[j*(columns+1)+i] = world.sea ? __builtin_fminf(0.f,1.1f+h-margin*.85f) :
                flat ? 0 : __builtin_fminf(margin*.25f,2.6f)*h;
        }
    }
    return heights;
}

static float fract(float x) { return x-__builtin_floorf(x); }

extern "C" float* weather(float time, int count, int rain, int snow, int fall) {
    static float particles[660*6];
    float* p = particles;
    for (int n=0; n<count; n++) {
        float phase = fract(n*.137f+time*(rain ? .82f : snow ? .12f : .042f)*(1+n%6*.13f));
        float x = fract(n*(3.79f/23))*23-11.5f+(rain ? phase*1.5f : sin(n+time*.88f)*.62f);
        float y = (fall ? 1-phase : phase)*10, z = fract(n*(7.237f/26))*26-19;
        *p++=x; *p++=y; *p++=z;
        if (rain) { *p++=x-.042f; *p++=y+.28f; *p++=z; }
    }
    return particles;
}

extern "C" void crown() {
    constexpr unsigned gold=0x2fbbc50, rim=0x2ffea9d;
    constexpr float step=3.14159265f/8;
    for (int n=0; n<16; n++) {
        const float a=n*step, x=sin(a), z=cos(a);
        box(x,.26f,z,.411f,.46f,.1f,gold,0,a);
        ball(x*1.06f,.25f,z*1.06f,.13f,.156f,.054f,rim,0,a);
        ball(x*1.08f,.25f,z*1.08f,.095f,.126f,.071f,n%2 ? 0x206bbde : 0x2d3135c,0,a);
        const float top = n%2 ? .91f : 1.46f;
        for (int side=-1; side<=1; side+=2) {
            float b=a+side*step*.86f;
            rod(sin(b),.46f,cos(b),x*1.19f,top,z*1.19f,.085f,gold,.04f);
        }
        rod(x,.47f,z,x*1.19f,top,z*1.19f,.105f,gold,.025f);
        ball(x*1.19f,top,z*1.19f,.098f,.098f,.098f,rim);
        if (!(n%2)) ball(x*1.23f,top,z*1.23f,.067f,.067f,.067f,0x1fff0af);
    }
    for (float y=.03f;y<=.5f;y+=.43f) ring(0,y,0,1.04f,.052f,rim,1.5708f);
}
