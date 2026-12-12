#include "draw.h"

namespace {
constexpr float pi = 3.14159265f, spring = 2.77f, dial = 1.985f;
constexpr unsigned brass = 0x2e39438, gilt = 0x2ffcd68, bronze = 0x2904c27;
constexpr unsigned marble = 0x381d39, glint = 0x1fff0a4;

void star(float x, float y, float z, float r) {
    ball(x,y,z,r,.18f*r,.009f,glint);
    ball(x,y,z,.16f*r,1.4f*r,.009f,glint);
    box(x,y,z,.49f*r,.49f*r,.019f,glint,0,0,pi/4);
}

void border(float r, float y, float z, float tube, unsigned color, int segments) {
    float x0 = r, y0 = y;
    for (int n=1; n<=segments; n++) {
        const float a = n*pi/segments, x1 = r*cos(a), y1 = y+r*sin(a);
        rod(x0,y0,z,x1,y1,z,tube,color);
        x0 = x1;
        y0 = y1;
    }
}

void frame(int sign, unsigned light, unsigned enamel) {
    for (int n=0; n<3; n++) {
        const float y = .055f+n*.112f, w = 1.964f-n*.132f, d = 1.04f-n*.18f;
        box(0,y,0,w,.11f,d,marble);
        box(0,y+.046f,0,w+.012f,.019f,d+.019f,gilt);
        box(0,y-.034f,d*.5f,w,.012f,.014f,bronze);
    }
    for (int s=-1; s<=1; s+=2) {
        const float x = s*.70f;
        box(x,1.56f,-.17f,.348f,2.43f,.36f,marble);
        box(x,1.66f,.019f,.168f,2.22f,.037f,enamel);
        box(x,1.60f,.044f,.022f,2.30f,.012f,light);
        for (int j=-1; j<=1; j+=2) {
            const float u = x+j*.108f;
            rod(u,.48f,.03f,u,spring,.03f,.049f,brass);
            box(u,1.62f,.08f,.015f,2.25f,.01f,gilt);
            rod(u,.46f,.05f,u,.75f,.05f,.077f,gilt,.05f);
            rod(u,2.53f,.05f,u,spring,.05f,.05f,gilt,.080f);
        }
        box(.536f*s,1.56f,.016f,.024f,2.43f,.035f,light);
        const float foot = s*.75f;
        box(foot,.39f,-.09f,.42f,.45f,.57f,marble);
        box(foot,.605f,-.09f,.44f,.046f,.58f,brass);
        box(foot,.65f,-.093f,.386f,.047f,.52f,gilt);
        box(s*.723f,spring,-.104f,.393f,.077f,.49f,gilt);
        box(s*.723f,2.69f,-.092f,.372f,.05f,.46f,brass);
        box(foot,.474f,.198f,.122f,.122f,.024f,brass,0,0,pi/4);
        box(foot,.474f,.212f,.071f,.071f,.019f,light,0,0,pi/4);
        for (int n=0; n<3; n++) {
            const float u = s*(.887f-n*.037f), h = 1.28f+.335f*n;
            box(u,(h+.61f)/2,.064f,.04f,h-.61f,.08f,n%2 ? bronze : brass);
            rod(u,h,.064f,u-.074f*s,h+.145f,.064f,.035f,gilt,.006f);
        }
    }

    // Radial masonry courses, edged with a continuous light inside the arch.
    for (int n=0; n<19; n++) {
        const float a = (n+.5f)*pi/19, x = cos(a), y = sin(a);
        box(.698f*x,spring+.698f*y,n%2 ? -.172f : -.169f,.344f,.145f,.37f,n%2 ? bronze : brass,0,0,a);
        box(.698f*x,spring+.698f*y,.023f,.116f,.128f,.045f,enamel,0,0,a);
        box(.698f*x,spring+.698f*y,.051f,.053f,.053f,.02f,n%2 ? gilt : light,0,0,a+pi/4);
    }
    border(.541f,spring,.032f,.015f,light,24);
    border(.6f,spring,.034f,.044f,gilt,20);
    border(.808f,spring,.031f,.045f,gilt,22);

    // Recess the fan ribs behind a cut gem at the keystone.
    for (int n=-3; n<=3; n++) {
        const int j = n<0 ? -n : n;
        const float h = 3.919f-.08f*j;
        rod(n*.049f,3.42f,.088f,n*.105f,h,.088f,.031f,n%2 ? brass : gilt,.07f);
        rod(n*.049f,3.42f,.131f,n*.105f,h,.156f,.007f,gilt,.013f);
    }
    box(0,3.477f,.136f,.169f,.169f,.084f,bronze,0,0,pi/4);
    box(0,3.477f,.185f,.126f,.126f,.04f,gilt,0,0,pi/4);
    box(0,3.477f,.213f,.087f,.087f,.032f,light,0,0,pi/4);
    star(0,3.477f,.236f,.037f);

    for (int n=0; n<2; n++) {
        const float y = .87f+n*1.5f, x = sign*.521f;
        rod(x,y-.124f,.013f,x,y+.124f,.013f,.038f,brass);
        for (int j=-1; j<=1; j++)
            rod(x,y+j*.12f-.014f,.013f,x,y+j*.12f+.014f,.013f,.046f,gilt);
    }
}

void emblem(bool sun, unsigned light, unsigned shadow) {
    ring(0,dial,.063f,.41f,.017f,gilt);
    ring(0,dial,.071f,.374f,.006f,light);
    for (int n=0; n<24; n++) {
        const float a = n*pi/12, x = cos(a), y = sin(a);
        ball(.41f*x,dial+.41f*y,.078f,.013f,.013f,.01f,n%2 ? bronze : glint);
    }
    if (sun) {
        for (int n=0; n<12; n++) {
            const float a = n*pi/6, x = cos(a), y = sin(a);
            const float r = n%2 ? .321f : .395f;
            rod(.172f*x,dial+.172f*y,.096f,r*x,dial+r*y,.096f,.047f,0x1ff9940,.002f);
            rod(.178f*x,dial+.178f*y,.14f,r*x,dial+r*y,.098f,.017f,glint,.001f);
        }
        ball(0,dial,.116f,.184f,.184f,.077f,light);
        ball(0,dial,.149f,.158f,.158f,.058f,0x1ffb641);
        ball(0,dial,.178f,.116f,.116f,.038f,glint);
        ring(0,dial,.121f,.189f,.017f,gilt);
    } else {
        // An off-centre eclipse cuts the cyan crescent from its silver rim.
        ball(0,dial,.103f,.317f,.317f,.036f,0x1beffff);
        ball(0,dial,.117f,.299f,.299f,.031f,light);
        ball(-.103f,dial+.051f,.153f,.255f,.255f,.022f,shadow);
        star(-.119f,dial+.055f,.181f,.078f);
        star(.022f,dial+.177f,.177f,.032f);
    }
}

// The inside faces the camera during the swing. Keep the compass relief
// shallow enough to pass in front of the destination at z = -.11.
void reverse(int sign, unsigned light, unsigned enamel, unsigned shadow) {
    arch(.479f,.41f,spring,-.065f,.008f,gilt);
    arch(.451f,.455f,spring,-.071f,.007f,shadow);
    arch(.407f,.511f,spring,-.077f,.007f,enamel);
    for (int s=-1; s<=1; s+=2) {
        box(s*.43f,1.618f,-.077f,.016f,2.29f,.01f,light);
        for (int j=1; j<=3; j++) {
            const float x = s*j*.122f;
            rod(x,.525f,-.085f,x,2.94f-.059f*j,-.085f,.011f,brass);
            rod(0,2.43f,-.087f,x,3.17f-.087f*j,-.087f,.014f,gilt);
            rod(0,1.216f,-.087f,x,.523f,-.087f,.014f,gilt);
        }
        const float y = dial+.496f*s;
        box(0,y,-.097f,.119f,.119f,.007f,gilt,0,0,pi/4);
        box(0,y,-.102f,.069f,.069f,.004f,light,0,0,pi/4);
    }
    ball(0,dial,-.091f,.389f,.389f,.009f,shadow);
    ring(0,dial,-.093f,.369f,.013f,gilt);
    ring(0,dial,-.099f,.308f,.006f,light);
    for (int n=0; n<8; n++) {
        const float a = n*pi/4, x = cos(a), y = sin(a);
        const float r = n%2 ? .108f : .177f;
        ball(r*x,dial+r*y,-.101f,r,.037f,.003f,n%2 ? gilt : glint,0,0,a);
    }
    box(0,dial,-.103f,.124f,.124f,.003f,light,0,0,pi/4);
    box(0,dial,-.106f,.058f,.058f,.002f,glint,0,0,pi/4);
    const float handle = -sign*.364f;
    box(handle,1.398f,-.093f,.092f,.221f,.011f,bronze);
    ball(handle,1.422f,-.098f,.068f,.068f,.009f,gilt);
}

void leaf(int sign, unsigned light, unsigned enamel, unsigned shadow) {
    arch(.517f,.353f,spring,-.032f,.064f,shadow);
    reverse(sign,light,enamel,shadow);
    arch(.488f,.398f,spring,.002f,.018f,brass);
    arch(.462f,.44f,spring,.014f,.014f,shadow);
    arch(.443f,.474f,spring,.025f,.018f,enamel);
    for (int n=-3; n<=3; n++) {
        const float a = n*pi/8, x = .423f*sin(a);
        rod(x,.483f,.036f,x,spring+.423f*cos(a),.036f,.008f,n%2 ? bronze : brass);
    }
    for (int s=-1; s<=1; s+=2) {
        for (int j=1; j<=3; j++) {
            const float x = s*j*.092f;
            rod(x,.835f,.052f,x,1.58f-.18f*j,.052f,.021f,brass,.011f);
            rod(0,spring-.18f,.046f,x,spring+.397f-.037f*j,.046f,.008f,gilt,.019f);
        }
        rod(0,.492f,.057f,.408f*s,.967f,.057f,.025f,brass,.01f);
        rod(.33f*s,1.05f,.047f,.43f*s,1.21f,.047f,.01f,gilt);
        rod(.33f*s,1.05f,.047f,.33f*s,.483f,.047f,.01f,gilt);
    }
    border(.329f,.492f,.053f,.016f,gilt,14);
    rod(0,.494f,.068f,0,1.57f,.068f,.038f,gilt,.009f);
    box(0,.83f,.097f,.094f,.094f,.02f,light,0,0,pi/4);
    star(-.234f*sign,2.689f,.071f,.058f);
    star(.24f*sign,1.314f,.063f,.053f);
    star(.335f*sign,2.47f,.066f,.023f);
    emblem(sign<0,light,shadow);

    const float handle = -sign*.369f;
    box(handle,1.372f,.069f,.116f,.308f,.045f,brass);
    for (int j=-1; j<=1; j+=2)
        box(handle,1.372f+j*.14f,.072f,.082f,.082f,.042f,gilt,0,0,pi/4);
    ball(handle,1.29f,.094f,.026f,.026f,.012f,shadow);
    box(handle,1.257f,.096f,.017f,.044f,.011f,shadow);
    rod(handle,1.422f,.088f,handle,1.422f,.21f,.053f,bronze,.032f);
    ball(handle,1.422f,.208f,.069f,.069f,.053f,gilt);
    ball(handle-.018f,1.45f,.256f,.016f,.012f,.006f,glint);
}
}

extern "C" void drawDoor(int sign) {
    const bool sun = sign<0;
    const unsigned light = sun ? 0x1ff5262 : 0x136eaff;
    const unsigned enamel = sun ? 0x941838 : 0x0a5178;
    const unsigned shadow = sun ? 0x4c0e29 : 0x091935;
    layer(0);
    frame(sign,light,enamel);
    layer(1);
    leaf(sign,light,enamel,shadow);
}
