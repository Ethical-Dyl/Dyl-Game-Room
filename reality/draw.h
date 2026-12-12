#pragma once

// Browser bindings batch primitives into Three.js instanced draws.
// Colors are 0xRRGGBB, with 1 in the high byte for light and 2 for metal.
extern "C" {
void layer(int index);
void box(float x, float y, float z, float w, float h, float d, unsigned color,
         float rx=0, float ry=0, float rz=0);
void ball(float x, float y, float z, float w, float h, float d, unsigned color,
          float rx=0, float ry=0, float rz=0);
void ring(float x, float y, float z, float radius, float tube, unsigned color,
          float rx=0, float ry=0, float rz=0);
void rod(float x, float y, float z, float X, float Y, float Z, float radius,
         unsigned color, float end=-1);
void arch(float halfWidth, float base, float spring, float zCenter, float depth, unsigned color);
}
inline float sin(float x) { return __builtin_sinf(x); }
inline float cos(float x) { return __builtin_cosf(x); }
