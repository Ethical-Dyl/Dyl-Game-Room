namespace {
unsigned tile[256 * 256];

float low(float a, float b) { return a < b ? a : b; }
float high(float a, float b) { return a > b ? a : b; }
float absf(float x) { return __builtin_fabsf(x); }
float sq(float x) { return x * x; }
float mix(float a, float b, float t) { return a + (b - a) * t; }
float unit(float x) { return low(1, high(0, x)); }
float smooth(float t) { return t * t * (3 - 2 * t); }
float ramp(float x) { return smooth(unit(x)); }
float fract(float x) { return x - __builtin_floorf(x); }
float dist(float x, float step) { return absf(fract(x / step + .5f) - .5f) * step; }
unsigned rgb(float r, float g, float b, float a = 255) {
    return unsigned(unit(r / 255) * 255) | unsigned(unit(g / 255) * 255) << 8
           | unsigned(unit(b / 255) * 255) << 16 | unsigned(unit(a / 255) * 255) << 24;
}

float hash(int x, int y) {
    unsigned u = unsigned(x) * 0x9e3779b9u + unsigned(y) * 0x7f4a7c15u + 0x1b873593u;
    u = (u ^ (u >> 16)) * 0x7feb352du;
    u = (u ^ (u >> 15)) * 0x846ca68bu;
    return float(u ^ (u >> 16)) * (2.f / 4294967296.f) - 1;
}

// Powers of two keep all octaves periodic across a three-metre tile.
float noise(float x, float y, int step, int height = 0) {
    if (!height) height = step;
    x /= step;
    y /= height;
    int a = int(__builtin_floorf(x)), b = int(__builtin_floorf(y));
    float u = smooth(x - a), v = smooth(y - b);
    int X = (a + 1) & (256 / step - 1), Y = (b + 1) & (256 / height - 1);
    a &= 256 / step - 1;
    b &= 256 / height - 1;
    return mix(mix(hash(a, b), hash(X, b), u), mix(hash(a, Y), hash(X, Y), u), v);
}

// The difference between the nearest two mineral cells gives a fine fracture.
float fissure(float x, float y, int step) {
    int a = int(__builtin_floorf(x / step)), b = int(__builtin_floorf(y / step)), mask = 256 / step - 1;
    float first = 1e6f, second = first;
    for (int j = b - 1; j <= b + 1; j++)
        for (int i = a - 1; i <= a + 1; i++) {
            float dx = x - step * (i + .5f + .38f * hash(i & mask, j & mask));
            float dy = y - step * (j + .5f + .38f * hash(19 + (j & mask), i & mask));
            float d = dx * dx + dy * dy;
            second = low(second, high(first, d));
            first = low(first, d);
        }
    return __builtin_sqrtf(second) - __builtin_sqrtf(first);
}

unsigned surface(int i, int x, int y) {
    if (i == 10) {
        float d = __builtin_sqrtf(sq(x - 127.5f) + sq(y - 127.5f)) / 128;
        return rgb(255, 255, 255, 255 * sq(unit(1 - d)) * (1 - d * .5f));
    }
    float grain = hash(x, y), grit = noise(x, y, 2), fleck = noise(x, y, 4);
    float rock = noise(x, y, 16) + .46f * noise(x, y, 8) + .24f * fleck + .14f * grit;
    float cloud = noise(x + 41, y - 17, 64) + .52f * noise(x, y, 32) + .25f * rock;
    float u = x + 2.8f * rock + .7f * grit, v = y + 3.8f * noise(y, x + 19, 16) + fleck;
    float detail = 17 * cloud + 15 * rock + 11 * grit + 13 * grain;
    if (i == 0) {
        int row = int(__builtin_floorf((y + .76f * rock) / 32));
        float a = x + (.5f * fleck + rock) * 1.26f + 21 * (row & 1), b = y + .76f * rock;
        float w = dist(a, 64), h = dist(b, 32);
        float edge = low(w, h) - high(0, 3 - w - h) - .53f * grit;
        float tint = hash(int(__builtin_floorf(a / 64)) & 3, row & 7);
        float lime = detail * .74f + 15 * tint + 20 * ramp(2.8f - edge) - 97 * ramp(1.75f - edge);
        lime -= 33 * ramp((-.81f - grain - .33f * grit) * 4);
        return rgb(202 + lime, 184 + lime - 5 * tint, 156 + lime - 8 * tint);
    }
    if (i == 1) {
        float dune = y + 6 * noise(x, y, 64) + 2.4f * noise(x + 3, y, 32) + x * .25f;
        float t = fract(dune / 16);
        float sand = 17 * smooth(t) - 25 * ramp((t - .76f) * 5) + .47f * detail + 5 * grain;
        return rgb(220 + sand, 167 + sand, 100 + sand + 6 * rock);
    }
    if (i == 2 || i == 5 || i == 4) {
        float crack = fissure(u + 13 * i, v + 7 * i, 64), branches = fissure(v + 17, u, 16);
        if (i == 5) {
            float frost = 35 * ramp((.56f - absf(rock + .55f * cloud)) * 1.6f);
            float split = 73 * ramp(2.1f - crack) - 37 * ramp(3.1f - absf(crack - 1.1f) * 2);
            float ice = .53f * detail + frost + split + 29 * ramp(1.15f - branches) * ramp(.52f + cloud);
            return rgb(80 + ice * 1.35f, 160 + ice, 195 + .73f * ice);
        }
        if (i == 4) {
            float puddle = ramp((cloud + .19f * rock - .28f) * 5);
            float wet = 13 * puddle + 5 * noise(x, y, 32, 2) * puddle;
            float chips = (grain * 19 + 13 * grit + 11 * fleck) * (1 - .79f * puddle);
            float road = chips + 10 * rock - 23 * ramp(1.6f - crack) * ramp(.44f - rock);
            return rgb(40 + road, 43 + road + wet * .46f, 54 + road + wet);
        }
        float split = 1 - ramp((crack - 1.8f) * .39f);
        float ash = detail * .76f - split * 22 + 17 * ramp(2 - absf(crack - 5));
        ash -= 22 * ramp(1.48f - branches) * ramp(.65f - cloud);
        float coal = ramp(1.5f - crack) * ramp(.24f + cloud);
        return rgb(65 + ash + 136 * coal, 51 + ash + 33 * coal, 57 + ash);
    }
    if (i == 3) {
        float moss = detail + 18 * grain + 17 * fleck, fern = 24 * cloud + 10 * grit;
        return rgb(52 + moss * .65f + fern, 86 + moss, 43 + moss * .57f - fern * .63f);
    }
    if (i == 6) {
        int board = y / 32;
        float offset = 86 * hash(board, 14), joint = dist(x + offset, 256);
        float a = dist(x + offset - 73, 256), b = dist(y - 16.f + board * 3.f, 32);
        float knot = __builtin_sqrtf(a * a * .19f + b * b);
        float w = y + noise(x, y, 32, 8) * 2 + 5 * ramp((14 - knot) * .087f);
        float fibers = 20 * noise(x, w, 64, 2) + 12 * noise(x, w, 16, 1);
        fibers -= 16 * ramp(1.35f - 1.8f * dist(w * 2 + knot, 6.4f)) * ramp((18 - knot) * .085f);
        float timber = 12 * hash(board, 57) + detail * .52f + fibers - 47 * ramp((6 - knot) * .33f);
        timber -= 75 * ramp(1.75f - low(joint, dist(y + .15f * grit, 32)));
        timber += 23 * ramp(1.35f - dist(y - 2, 32));
        float nail = sq(joint - 4) + sq(dist(y, 32) - 6);
        if (nail < 3.2f) return nail < 1.5f ? rgb(129, 118, 98) : rgb(43, 32, 30);
        return rgb(152 + timber, 95 + .8f * timber, 55 + .55f * timber);
    }
    if (i == 7) {
        float a = dist(x, 128), b = dist(y, 128), border = low(a, b);
        float d = __builtin_sqrtf(a * a + b * b);
        float p = 64 - a, q = 64 - b, orbit = __builtin_sqrtf(p * p + q * q);
        float star = low(high(p, q), .7071f * (p + q));
        float line = low(absf(border - 5), absf(d - 18));
        line = low(line, low(absf(orbit - 45), absf(orbit - 42)));
        line = low(line, low(absf(star - 18), absf(orbit - 6)));
        if (orbit < 35) line = low(line, low(low(p, q), .7071f * absf(p - q)) + .47f);
        if (absf(p - q) < 2 && orbit > 41 && orbit < 49) line = 0;
        float gold = ramp(1.43f - line + .23f * grit);
        float lapis = .44f * detail + 24 * ramp(.94f - absf(cloud + rock) * 9) - 24 * ramp(1.5f - border);
        return rgb(mix(27 + lapis, 222 + detail, gold), mix(42 + lapis, 163 + detail, gold),
                   mix(88 + lapis, 69 + detail, gold));
    }
    if (i == 8) {
        float rust = detail + 9 * grain + 13 * noise(u, v, 16, 4);
        return rgb(165 + rust, 72 + rust * .77f + 14 * cloud, 42 + rust * .51f);
    }
    float chalk = 234 + .44f * detail;
    return rgb(chalk + 1, chalk, chalk - 2);
}

// Scatter fallen leaves or grit. Stamps wrap, including their edge shadows.
void scatter(int i) {
    bool leaf = i == 3, mars = i == 8;
    for (int n = 0; n < (leaf ? 45 : 235); n++) {
        int x = int(128 + 128 * hash(n, 21)), y = int(128 + 128 * hash(n, 23));
        float c = hash(n, 24), s = hash(n, 25);
        float length = __builtin_sqrtf(c * c + s * s + .0001f);
        c /= length;
        s /= length;
        float r = leaf ? 6 + 3 * hash(n, 26) : (mars ? 1.93f : 1.16f) + 1.25f * sq(hash(n, 26));
        float tint = hash(n, 20);
        int bound = int(r) + 2;
        for (int a = -bound; a <= bound; a++)
            for (int b = -bound; b <= bound; b++) {
                float u = (a * c + b * s) / r, v = (b * c - a * s) / r;
                float edge = leaf ? 1 - u * u - 2.24f * absf(v - .11f * u * u) : 1 - u * u - 1.71f * v * v;
                edge += .14f * hash(a + n, b);
                if (edge < -.27f) continue;
                unsigned& pixel = tile[((y + b) & 255) * 256 + ((x + a) & 255)];
                float shade = unit((edge + .27f) * 3);
                float value = shade * (47 * edge + 19 * hash(a, b) + 36 * tint) - 17;
                if (leaf && edge > 0) {
                    value += absf(v - .11f * u * u) < .065f ? 31 : 0;
                    pixel = rgb(133 + value, 87 + value * .64f, 28 + value * .41f);
                } else
                    pixel = rgb(float(pixel & 255) + value, float((pixel >> 8) & 255) + value,
                                float((pixel >> 16) & 255) + .84f * value);
            }
    }
}
} // namespace

extern "C" unsigned* paintTile(int i) {
    for (int y = 0; y < 256; y++)
        for (int x = 0; x < 256; x++)
            tile[y * 256 + x] = surface(i, i == 10 ? x : (x + 13) & 255, i == 10 ? y : (y + 13) & 255);
    if (i == 1 || i == 3 || i == 8) scatter(i);
    return tile;
}
