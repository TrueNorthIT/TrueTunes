# Material 3 Expressive: verified spec for the TrueTunes Home overhaul

Status: research, 2026-12-04. Supersedes the "unverified" notes in `README.md` of branch `discovery/rk/m3-expressive`.

## Source conventions

All code citations are to the AndroidX mirror at https://github.com/androidx/androidx, branch `androidx-main`, retrieved 2026-12-04 (branch head `7833a3daad62becef68a0ab3fc83606c6aa3df27`; line numbers are for that state and can drift). Abbreviations:

- `M3/` = `compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/`
- `TOK/` = `M3/tokens/` (files are "GENERATED CODE - DO NOT MODIFY BY HAND"; generator VERSION 41.1.19 in the button-group tokens)
- Raw URL pattern: `https://raw.githubusercontent.com/androidx/androidx/androidx-main/<path>`
- `MDC/` = https://github.com/material-components/material-components-android/blob/master/docs/ (Android View library docs)
- Compose Material3 on main is `1.6.0-alpha02` (`libraryversions.toml` line 60). `1.5.0` is stable (section 6).

Marking: **VERIFIED** = read in a primary source. **UNVERIFIED** = not confirmed from a primary source, with what was found instead. m3.material.io is a JS-rendered app and a fetch returns only the page title, so no value below is claimed from it.

Provenance caveat: the Compose tokens are Google's generated export of the Material spec, the best primary source for numbers, but they are the Android implementation (dp/sp), not the spec site's text. 1 dp = 1 CSS px for our purposes.

---

## 1. Motion

### 1.1 Spring tokens (VERIFIED)

Compose `spring(dampingRatio, stiffness)` uses mass 1, so natural frequency w0 = sqrt(stiffness) rad/s.

Expressive, `TOK/ExpressiveMotionTokens.kt` lines 22-33:

| Token | Damping ratio | Stiffness |
| --- | --- | --- |
| SpringFastSpatial | 0.6 | 800 |
| SpringDefaultSpatial | 0.8 | 380 |
| SpringSlowSpatial | 0.8 | 200 |
| SpringFastEffects | 1.0 | 3800 |
| SpringDefaultEffects | 1.0 | 1600 |
| SpringSlowEffects | 1.0 | 800 |

Quote: `const val SpringFastSpatialDamping = 0.6f` / `const val SpringFastSpatialStiffness = 800.0f`.

Standard, `TOK/StandardMotionTokens.kt` lines 22-33:

| Token | Damping ratio | Stiffness |
| --- | --- | --- |
| SpringFastSpatial | 0.9 | 1400 |
| SpringDefaultSpatial | 0.9 | 700 |
| SpringSlowSpatial | 0.9 | 300 |
| SpringFastEffects | 1.0 | 3800 |
| SpringDefaultEffects | 1.0 | 1600 |
| SpringSlowEffects | 1.0 | 800 |

Effects springs are identical in both schemes. The earlier README's expressive numbers (800/0.6, 380/0.8, 200/0.8; effects 3800/1600/800 at 1.0) are **confirmed**. The standard values also match the View-system docs (`MDC/theming/Motion.md` lines 63-68: fast spatial `damping: 0.9, stiffness: 1400`, default `0.9/700`, slow `0.9/300`), which describe the standard scheme only. Do not mistake those for expressive.

Wiring: `M3/MotionScheme.kt` lines 199-235 (expressive impl: `spring<Any>(dampingRatio = ExpressiveMotionTokens.SpringDefaultSpatialDamping, stiffness = ...)`) and 136-171 (standard). Doc comments (lines 120-129): "The standard scheme is Material's basic motion scheme for utilitarian UI elements and recurring interactions. It provides a linear motion feel." and "The expressive scheme is Material's recommended motion scheme for prominent UI elements and hero interactions. It provides a visually engaging motion feel."

Defaults: plain `MaterialTheme` uses `standard()` (`M3/MaterialTheme.kt` line 179); `MaterialExpressiveTheme` uses `MotionScheme.expressive()` (line 258).

### 1.2 What each is for

Spatial versus effects (`M3/MotionScheme.kt` lines 49-51, 85-86): spatial specs are "designed to be applied to animations that may change the shape or bounds of the component"; effects specs are for animations that "do not change the shape or bounds of the component. For example, color animation."

Speed (`MDC/theming/Motion.md` lines 46-51, VERIFIED): "Small component animations like switches should use the fast spring, full screen animations or transitions should use the slow spring, and everything in between should use the default spring." Lines 70-75: for a button press, use a fast spatial spring for shape/size and a fast effects spring for colour.

What Google's own components use (VERIFIED in source):

| Use | Spring | Source |
| --- | --- | --- |
| Toggle button shape and width morph | fast spatial | `M3/ToggleButton.kt` 177, 1738 |
| Toggle button colour | default effects | `M3/ToggleButton.kt` 1746 |
| Button group child width animation | fast spatial | `M3/ButtonGroup.kt` 140 |
| Button, icon button, split button default animation (comment: intentional, "to prevent" overshoot) | default effects | `M3/Button.kt` 253-255, `M3/IconButton.kt` 1577-1579, `M3/SplitButton.kt` 697 |
| Floating toolbar expand/collapse | fast spatial; snap and fades default effects | `M3/FloatingToolbar.kt` 701, 728, 1543 |
| FAB menu item width / alpha / stagger | fast spatial / fast effects / slow effects | `M3/FloatingActionButtonMenu.kt` 219, 377-378, 473 |
| Loading indicator shape morph | custom 0.6 damping, 200 stiffness | `M3/LoadingIndicator.kt` 408 |

Web rule of thumb: anything that moves, resizes or changes radius gets a spatial spring; anything that only changes colour, opacity or elevation gets an effects spring (never overshoots).

### 1.3 Spring to CSS `linear()` (generated)

`linear()` is a fixed-duration approximation of the 0 to 1 response with zero initial velocity; it cannot carry velocity over when interrupted. Values above 1 give overshoot, so use spatial curves on properties where more than 100% is meaningful (transform, width, flex-grow, border-radius) and never on opacity or other clamped properties.

Method: analytic solution of the damped spring (mass 1, x(0) = 0, target 1, v(0) = 0). Underdamped: `x(t) = 1 - e^(-zeta w0 t) (cos(wd t) + (zeta w0 / wd) sin(wd t))`, `wd = w0 sqrt(1 - zeta^2)`. Critically damped: `x(t) = 1 - e^(-w0 t)(1 + w0 t)`. Duration = last time `|x - 1| > 0.1%`. Samples are uniform in time, using the fewest points whose linear interpolation stays within 0.2% (spatial) or 0.5% (effects, monotone) of the true curve. Check: peak 1.095 for zeta 0.6 equals `exp(-pi zeta / sqrt(1 - zeta^2))` = 1.0948.

| Scheme | Spring | Damping | Stiffness | Duration (settle to 0.1%) | Peak | Points |
| --- | --- | --- | --- | --- | --- | --- |
| expressive | spatial-fast | 0.6 | 800 | 360 ms | 1.095 | 78 |
| expressive | spatial-default | 0.8 | 380 | 435 ms | 1.015 | 64 |
| expressive | spatial-slow | 0.8 | 200 | 599 ms | 1.015 | 64 |
| both | effects-fast | 1.0 | 3800 | 150 ms | none | 42 |
| both | effects-default | 1.0 | 1600 | 231 ms | none | 42 |
| both | effects-slow | 1.0 | 800 | 327 ms | none | 42 |
| standard | spatial-fast | 0.9 | 1400 | 224 ms | 1.002 | 63 |
| standard | spatial-default | 0.9 | 700 | 317 ms | 1.002 | 63 |
| standard | spatial-slow | 0.9 | 300 | 484 ms | 1.002 | 63 |

Recommended durations are the settle times above; a shorter duration truncates the tail and changes the character. Fallback for engines without `linear()` is `cubic-bezier(0.2, 0, 0, 1)` (the emphasized/standard easing). Browser support for `linear()` is UNVERIFIED in this pass (not fetched; the earlier README says current Chromium, Firefox and Safari).

Legacy duration/easing tokens, VERIFIED (`TOK/MotionTokens.kt`): durations short1-4 = 50/100/150/200 ms, medium1-4 = 250/300/350/400, long1-4 = 450/500/550/600, extra-long1-4 = 700/800/900/1000. Easings: emphasized `cubic-bezier(0.2, 0, 0, 1)`, emphasized-accelerate `(0.3, 0, 0.8, 0.15)`, emphasized-decelerate `(0.05, 0.7, 0.1, 1)`, standard `(0.2, 0, 0, 1)`, standard-accelerate `(0.3, 0, 1, 1)`, standard-decelerate `(0, 0, 0, 1)`, legacy `(0.4, 0, 0.2, 1)`, legacy-accelerate `(0.4, 0, 1, 1)`, legacy-decelerate `(0, 0, 0.2, 1)`.

Generator (Node 18+, no dependencies; save as `scripts/spring-linear.mjs`, run `node spring-linear.mjs`):

```js
// Generates CSS linear() easings from Compose's spring(dampingRatio, stiffness) (mass = 1, v0 = 0, 0 -> 1).
// node spring-linear.mjs
const specs = {
  expressive: {
    'spatial-fast':    [0.6, 800],  'spatial-default': [0.8, 380],  'spatial-slow': [0.8, 200],
    'effects-fast':    [1.0, 3800], 'effects-default': [1.0, 1600], 'effects-slow':  [1.0, 800],
  },
  standard: {
    'spatial-fast':    [0.9, 1400], 'spatial-default': [0.9, 700],  'spatial-slow': [0.9, 300],
    'effects-fast':    [1.0, 3800], 'effects-default': [1.0, 1600], 'effects-slow':  [1.0, 800],
  },
};
const TOL = 0.001; // settle to within 0.1% of the target, and stay there
function pos(z, k, t) {                 // displacement from 0 towards 1
  const w0 = Math.sqrt(k);
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
  }
  if (z === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const s = w0 * Math.sqrt(z * z - 1), r1 = -z * w0 + s, r2 = -z * w0 - s;
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}
function settleTime(z, k) {             // last time |x-1| > TOL
  let last = 0;
  for (let t = 0; t < 5; t += 0.0005) if (Math.abs(pos(z, k, t) - 1) > TOL) last = t;
  return last + 0.0005;
}
function build(z, k, maxErr = 0.002) {
  const T = settleTime(z, k);
  for (let n = 8; n <= 200; n++) {      // fewest uniform samples whose linear interpolation stays within maxErr
    const ys = Array.from({ length: n + 1 }, (_, i) => pos(z, k, (T * i) / n));
    ys[0] = 0; ys[n] = 1;
    let err = 0, peak = 0;
    for (let j = 0; j <= 2000; j++) {
      const u = j / 2000, f = u * n, i = Math.min(Math.floor(f), n - 1);
      const v = ys[i] + (ys[i + 1] - ys[i]) * (f - i);
      err = Math.max(err, Math.abs(v - pos(z, k, u * T)));
      peak = Math.max(peak, pos(z, k, u * T));
    }
    if (err <= maxErr) return { T, n, err, peak, css: `linear(${ys.map((y) => +y.toFixed(4)).join(', ')})` };
  }
}
for (const [scheme, group] of Object.entries(specs))
  for (const [name, [z, k]] of Object.entries(group)) {
    const r = build(z, k, z >= 1 ? 0.005 : 0.002);
    console.log(`\n/* ${scheme} ${name}: damping ${z}, stiffness ${k}; settle(0.1%) ${Math.round(r.T * 1000)}ms; peak ${r.peak.toFixed(3)}; ${r.n} pts; max err ${r.err.toFixed(4)} */`);
    console.log(`--spring-${scheme}-${name}: ${r.css};`);
    console.log(`--spring-${scheme}-${name}-duration: ${Math.round(r.T * 1000)}ms;`);
  }
```

Generated output (verbatim run of the script above):

```css
/* expressive spatial-fast: damping 0.6, stiffness 800; settle(0.1%) 360ms; peak 1.095; 78 pts; max err 0.0020 */
--spring-expressive-spatial-fast: linear(0, 0.0081, 0.0305, 0.065, 0.1091, 0.1609, 0.2183, 0.2797, 0.3435, 0.4084, 0.4732, 0.5369, 0.5987, 0.6578, 0.7137, 0.766, 0.8144, 0.8587, 0.8989, 0.9348, 0.9665, 0.9941, 1.0179, 1.0379, 1.0544, 1.0677, 1.078, 1.0856, 1.0907, 1.0937, 1.0948, 1.0942, 1.0922, 1.0891, 1.085, 1.0802, 1.0748, 1.069, 1.063, 1.0568, 1.0507, 1.0446, 1.0388, 1.0331, 1.0278, 1.0228, 1.0181, 1.0139, 1.01, 1.0066, 1.0035, 1.0009, 0.9986, 0.9966, 0.995, 0.9937, 0.9927, 0.992, 0.9914, 0.9911, 0.991, 0.9911, 0.9912, 0.9915, 0.9919, 0.9923, 0.9928, 0.9934, 0.994, 0.9945, 0.9951, 0.9957, 0.9963, 0.9968, 0.9973, 0.9978, 0.9982, 0.9986, 1);
--spring-expressive-spatial-fast-duration: 360ms;

/* expressive spatial-default: damping 0.8, stiffness 380; settle(0.1%) 435ms; peak 1.015; 64 pts; max err 0.0020 */
--spring-expressive-spatial-default: linear(0, 0.0082, 0.0305, 0.0638, 0.1056, 0.1535, 0.2056, 0.2603, 0.3163, 0.3723, 0.4276, 0.4814, 0.533, 0.5822, 0.6286, 0.672, 0.7123, 0.7494, 0.7834, 0.8143, 0.8423, 0.8674, 0.8898, 0.9096, 0.9271, 0.9424, 0.9557, 0.9672, 0.977, 0.9852, 0.9922, 0.9979, 1.0026, 1.0063, 1.0092, 1.0114, 1.0131, 1.0142, 1.0148, 1.0151, 1.0151, 1.0149, 1.0145, 1.0139, 1.0132, 1.0125, 1.0117, 1.0108, 1.01, 1.0091, 1.0083, 1.0075, 1.0067, 1.006, 1.0053, 1.0047, 1.0041, 1.0035, 1.0031, 1.0026, 1.0022, 1.0018, 1.0015, 1.0012, 1);
--spring-expressive-spatial-default-duration: 435ms;

/* expressive spatial-slow: damping 0.8, stiffness 200; settle(0.1%) 599ms; peak 1.015; 64 pts; max err 0.0020 */
--spring-expressive-spatial-slow: linear(0, 0.0082, 0.0304, 0.0638, 0.1055, 0.1534, 0.2055, 0.2603, 0.3162, 0.3722, 0.4275, 0.4812, 0.5329, 0.5821, 0.6285, 0.6719, 0.7122, 0.7493, 0.7833, 0.8142, 0.8422, 0.8673, 0.8897, 0.9096, 0.9271, 0.9424, 0.9557, 0.9671, 0.9769, 0.9852, 0.9921, 0.9979, 1.0025, 1.0063, 1.0092, 1.0114, 1.013, 1.0142, 1.0148, 1.0151, 1.0151, 1.0149, 1.0145, 1.0139, 1.0132, 1.0125, 1.0117, 1.0108, 1.01, 1.0091, 1.0083, 1.0075, 1.0067, 1.006, 1.0053, 1.0047, 1.0041, 1.0036, 1.0031, 1.0026, 1.0022, 1.0018, 1.0015, 1.0012, 1);
--spring-expressive-spatial-slow-duration: 599ms;

/* expressive effects-fast: damping 1, stiffness 3800; settle(0.1%) 150ms; peak 0.999; 42 pts; max err 0.0049 */
--spring-expressive-effects-fast: linear(0, 0.021, 0.0727, 0.1422, 0.2204, 0.3013, 0.3806, 0.4558, 0.5255, 0.5889, 0.6458, 0.6963, 0.7406, 0.7793, 0.8128, 0.8417, 0.8665, 0.8876, 0.9057, 0.9209, 0.9339, 0.9448, 0.954, 0.9617, 0.9681, 0.9735, 0.978, 0.9818, 0.9849, 0.9875, 0.9897, 0.9915, 0.993, 0.9942, 0.9952, 0.9961, 0.9968, 0.9973, 0.9978, 0.9982, 0.9985, 0.9988, 1);
--spring-expressive-effects-fast-duration: 150ms;

/* expressive effects-default: damping 1, stiffness 1600; settle(0.1%) 231ms; peak 0.999; 42 pts; max err 0.0048 */
--spring-expressive-effects-default: linear(0, 0.0209, 0.0726, 0.142, 0.2202, 0.301, 0.3802, 0.4555, 0.5252, 0.5886, 0.6454, 0.6959, 0.7402, 0.7789, 0.8125, 0.8414, 0.8662, 0.8874, 0.9054, 0.9208, 0.9337, 0.9446, 0.9538, 0.9615, 0.968, 0.9734, 0.978, 0.9817, 0.9849, 0.9875, 0.9897, 0.9915, 0.993, 0.9942, 0.9952, 0.9961, 0.9968, 0.9973, 0.9978, 0.9982, 0.9985, 0.9988, 1);
--spring-expressive-effects-default-duration: 231ms;

/* expressive effects-slow: damping 1, stiffness 800; settle(0.1%) 327ms; peak 0.999; 42 pts; max err 0.0048 */
--spring-expressive-effects-slow: linear(0, 0.0209, 0.0725, 0.1419, 0.22, 0.3007, 0.38, 0.4552, 0.5249, 0.5882, 0.6451, 0.6956, 0.74, 0.7787, 0.8122, 0.8412, 0.866, 0.8872, 0.9053, 0.9206, 0.9336, 0.9445, 0.9537, 0.9615, 0.9679, 0.9734, 0.9779, 0.9817, 0.9848, 0.9875, 0.9896, 0.9914, 0.9929, 0.9942, 0.9952, 0.996, 0.9967, 0.9973, 0.9978, 0.9982, 0.9985, 0.9988, 1);
--spring-expressive-effects-slow-duration: 327ms;

/* standard spatial-fast: damping 0.9, stiffness 1400; settle(0.1%) 224ms; peak 1.002; 63 pts; max err 0.0020 */
--spring-standard-spatial-fast: linear(0, 0.0082, 0.0302, 0.0628, 0.1031, 0.149, 0.1985, 0.25, 0.3023, 0.3545, 0.4057, 0.4553, 0.503, 0.5483, 0.591, 0.6311, 0.6684, 0.703, 0.7349, 0.7642, 0.7909, 0.8153, 0.8373, 0.8572, 0.8752, 0.8912, 0.9056, 0.9184, 0.9297, 0.9397, 0.9486, 0.9563, 0.9631, 0.9691, 0.9742, 0.9787, 0.9825, 0.9858, 0.9887, 0.9911, 0.9931, 0.9948, 0.9962, 0.9974, 0.9984, 0.9992, 0.9998, 1.0003, 1.0007, 1.001, 1.0012, 1.0013, 1.0014, 1.0015, 1.0015, 1.0015, 1.0015, 1.0014, 1.0014, 1.0013, 1.0012, 1.0012, 1.0011, 1);
--spring-standard-spatial-fast-duration: 224ms;

/* standard spatial-default: damping 0.9, stiffness 700; settle(0.1%) 317ms; peak 1.002; 63 pts; max err 0.0020 */
--spring-standard-spatial-default: linear(0, 0.0082, 0.0302, 0.0628, 0.1032, 0.1492, 0.1987, 0.2502, 0.3026, 0.3548, 0.4061, 0.4557, 0.5033, 0.5487, 0.5914, 0.6315, 0.6688, 0.7034, 0.7353, 0.7646, 0.7913, 0.8156, 0.8376, 0.8575, 0.8754, 0.8915, 0.9058, 0.9186, 0.9299, 0.9399, 0.9487, 0.9565, 0.9633, 0.9692, 0.9743, 0.9788, 0.9826, 0.9859, 0.9887, 0.9911, 0.9931, 0.9948, 0.9962, 0.9974, 0.9984, 0.9992, 0.9998, 1.0003, 1.0007, 1.001, 1.0012, 1.0014, 1.0015, 1.0015, 1.0015, 1.0015, 1.0015, 1.0014, 1.0014, 1.0013, 1.0012, 1.0012, 1.0011, 1);
--spring-standard-spatial-default-duration: 317ms;

/* standard spatial-slow: damping 0.9, stiffness 300; settle(0.1%) 484ms; peak 1.002; 63 pts; max err 0.0020 */
--spring-standard-spatial-slow: linear(0, 0.0082, 0.0302, 0.0628, 0.1032, 0.149, 0.1985, 0.2501, 0.3024, 0.3546, 0.4058, 0.4555, 0.5031, 0.5484, 0.5911, 0.6312, 0.6685, 0.7031, 0.735, 0.7643, 0.791, 0.8154, 0.8374, 0.8573, 0.8752, 0.8913, 0.9056, 0.9184, 0.9298, 0.9398, 0.9486, 0.9564, 0.9632, 0.9691, 0.9743, 0.9787, 0.9826, 0.9859, 0.9887, 0.9911, 0.9931, 0.9948, 0.9962, 0.9974, 0.9984, 0.9992, 0.9998, 1.0003, 1.0007, 1.001, 1.0012, 1.0013, 1.0014, 1.0015, 1.0015, 1.0015, 1.0015, 1.0014, 1.0014, 1.0013, 1.0012, 1.0012, 1.0011, 1);
--spring-standard-spatial-slow-duration: 484ms;

/* standard effects-fast: damping 1, stiffness 3800; settle(0.1%) 150ms; peak 0.999; 42 pts; max err 0.0049 */
--spring-standard-effects-fast: linear(0, 0.021, 0.0727, 0.1422, 0.2204, 0.3013, 0.3806, 0.4558, 0.5255, 0.5889, 0.6458, 0.6963, 0.7406, 0.7793, 0.8128, 0.8417, 0.8665, 0.8876, 0.9057, 0.9209, 0.9339, 0.9448, 0.954, 0.9617, 0.9681, 0.9735, 0.978, 0.9818, 0.9849, 0.9875, 0.9897, 0.9915, 0.993, 0.9942, 0.9952, 0.9961, 0.9968, 0.9973, 0.9978, 0.9982, 0.9985, 0.9988, 1);
--spring-standard-effects-fast-duration: 150ms;

/* standard effects-default: damping 1, stiffness 1600; settle(0.1%) 231ms; peak 0.999; 42 pts; max err 0.0048 */
--spring-standard-effects-default: linear(0, 0.0209, 0.0726, 0.142, 0.2202, 0.301, 0.3802, 0.4555, 0.5252, 0.5886, 0.6454, 0.6959, 0.7402, 0.7789, 0.8125, 0.8414, 0.8662, 0.8874, 0.9054, 0.9208, 0.9337, 0.9446, 0.9538, 0.9615, 0.968, 0.9734, 0.978, 0.9817, 0.9849, 0.9875, 0.9897, 0.9915, 0.993, 0.9942, 0.9952, 0.9961, 0.9968, 0.9973, 0.9978, 0.9982, 0.9985, 0.9988, 1);
--spring-standard-effects-default-duration: 231ms;

/* standard effects-slow: damping 1, stiffness 800; settle(0.1%) 327ms; peak 0.999; 42 pts; max err 0.0048 */
--spring-standard-effects-slow: linear(0, 0.0209, 0.0725, 0.1419, 0.22, 0.3007, 0.38, 0.4552, 0.5249, 0.5882, 0.6451, 0.6956, 0.74, 0.7787, 0.8122, 0.8412, 0.866, 0.8872, 0.9053, 0.9206, 0.9336, 0.9445, 0.9537, 0.9615, 0.9679, 0.9734, 0.9779, 0.9817, 0.9848, 0.9875, 0.9896, 0.9914, 0.9929, 0.9942, 0.9952, 0.996, 0.9967, 0.9973, 0.9978, 0.9982, 0.9985, 0.9988, 1);
--spring-standard-effects-slow-duration: 327ms;
```

---

## 2. Shape

### 2.1 Corner scale (VERIFIED)

`TOK/ShapeTokens.kt` lines 28-52; same values in `MDC/theming/Shape.md` lines 58-67 and 95-102.

| Token | dp | Source quote |
| --- | --- | --- |
| none | 0 | `CornerNone = RectangleShape` |
| extra-small | 4 | `CornerExtraSmall = RoundedCornerShape(4.0.dp)` |
| small | 8 | `CornerSmall = RoundedCornerShape(8.0.dp)` |
| medium | 12 | `CornerMedium = RoundedCornerShape(12.0.dp)` |
| large | 16 | `CornerLarge = RoundedCornerShape(16.0.dp)` |
| large-increased | 20 | `CornerLargeIncreased = RoundedCornerShape(20.0.dp)` |
| extra-large | 28 | `CornerExtraLarge = RoundedCornerShape(28.0.dp)` |
| extra-large-increased | 32 | `CornerExtraLargeIncreased = RoundedCornerShape(32.0.dp)` |
| extra-extra-large | 48 | `CornerExtraExtraLarge = RoundedCornerShape(48.0.dp)` |
| full | 50% | `CornerFull = CircleShape`; `MDC/theming/Shape.md` line 67: "50%" |

Also in the token file: asymmetric helper shapes `CornerExtraSmallTop` (4,4,0,0), `CornerLargeTop` (16,16,0,0), `CornerLargeStart`/`CornerLargeEnd` (16 on two corners), `CornerExtraLargeTop` (28,28,0,0). CSS: `border-radius: min(Npx, 50%)` for sized tokens, `9999px` for full.

### 2.2 Where shape morphing happens (VERIFIED, from button tokens)

Each button size has a resting shape pair (round = full, square = a radius), a pressed shape, and a selected pair that swaps (`TOK/ButtonXSmallTokens.kt` ... `ButtonXLargeTokens.kt`):

| Size | Height | Square radius | Pressed radius | Selected (from round) | Selected (from square) |
| --- | --- | --- | --- | --- | --- |
| XSmall | 32 | medium (12) | small (8) | medium (12) | full |
| Small | 40 | medium (12) | small (8) | medium (12) | medium (12) (as in source; differs from the other sizes, possibly a token quirk) |
| Medium | 56 | large (16) | medium (12) | large (16) | full |
| Large | 96 | extra-large (28) | large (16) | extra-large (28) | full |
| XLarge | 136 | extra-large (28) | large (16) | extra-large (28) | full |

So the pattern is: a round (pill) button, when pressed, shrinks to the "pressed" radius; a toggle button swaps pill <-> square when selected. All of it is plain corner radius, animated with the fast spatial spring (1.2). Connected group radii are in 4.1. Split button radii in 4.2.

Not a CSS-only item: **MaterialShapes** (`M3/MaterialShapes.kt`, `@ExperimentalMaterial3ExpressiveApi`, line 139) are `RoundedPolygon`s from `androidx.graphics.shapes`, morphed with `Morph`. The 35 names (VERIFIED, lines 192-328): Circle, Square, Slanted, Arch, Fan, Arrow, SemiCircle, Oval, Pill, Triangle, Diamond, ClamShell, Pentagon, Gem, Sunny, VerySunny, Cookie4Sided, Cookie6Sided, Cookie7Sided, Cookie9Sided, Cookie12Sided, Ghostish, Clover4Leaf, Clover8Leaf, Burst, SoftBurst, Boom, SoftBoom, Flower, Puffy, PuffyDiamond, PixelCircle, PixelTriangle, Bun, Heart.

### 2.3 CSS versus SVG

- `border-radius` per corner (4 independent values, transitions fine): covers the whole corner scale, the pill <-> square toggle, press shrink, connected-group inner/outer corners, split-button inner corners, carousel item masks, FAB shapes. This is everything the components in section 4 need except the loading indicator.
- Needs SVG (or `clip-path: path()`): MaterialShapes polygons (cookies, bursts, flower, heart) and the loading indicator morph. Morphing requires paths with the same command structure. CSS `clip-path: shape()` interpolation is UNVERIFIED in this pass (not fetched; do not rely on it). A pragmatic approach: precompute N-point polygon outlines, interpolate in JS with a spring, write one `d` attribute per frame (only for the single loading indicator).
- A circular `border-radius` with `overflow: hidden` is enough for the avatar/circle shapes already used.

---

## 3. Type

### 3.1 Base scale (VERIFIED)

`TOK/TypeScaleTokens.kt` (lines 20-247 for base; `sp` = px at default scale) and `TOK/TypefaceTokens.kt` (font `Roboto Flex`, `FontFamily.SansSerif`; weights Normal 400, Medium 500, Semibold 600 (defined, unused in the scale), Bold 700). Tracking is in `sp` (px).

| Role | Size | Line height | Weight | Tracking |
| --- | --- | --- | --- | --- |
| Display Large | 57 | 64 | 400 | -0.25 |
| Display Medium | 45 | 52 | 400 | 0 |
| Display Small | 36 | 44 | 400 | 0 |
| Headline Large | 32 | 40 | 400 | 0 |
| Headline Medium | 28 | 36 | 400 | 0 |
| Headline Small | 24 | 32 | 400 | 0 |
| Title Large | 22 | 28 | 400 | 0 |
| Title Medium | 16 | 24 | 500 | 0.15 |
| Title Small | 14 | 20 | 500 | 0.1 |
| Body Large | 16 | 24 | 400 | 0.5 |
| Body Medium | 14 | 20 | 400 | 0.25 |
| Body Small | 12 | 16 | 400 | 0.4 |
| Label Large | 14 | 20 | 500 | 0.1 |
| Label Medium | 12 | 16 | 500 | 0.5 |
| Label Small | 11 | 16 | 500 | 0.5 |

### 3.2 Emphasized variants (VERIFIED in Compose; spec site UNVERIFIED)

`TOK/TypeScaleTokens.kt` lines 249-472, `TypographyKeyTokens` ids 15-29. Size, line height and tracking are **identical to the base**; only weight changes:

| Role | Base weight | Emphasized weight |
| --- | --- | --- |
| Display L / M / S | 400 | 500 |
| Headline L / M / S | 400 | 500 |
| Title Large | 400 | 500 |
| Title Medium / Small | 500 | 700 |
| Body L / M / S | 400 | 500 |
| Label L / M / S | 500 | 700 |

Tracking note: emphasized Display Medium/Small and Headline/Title Large show `0.sp` where base shows `0.0.sp`; no difference. Emphasized Display Large keeps -0.25.

Caveat: line 249 of the file is `// TODO update with the generated tokens once available`, so the emphasized values in Compose are hand-written placeholders pending the official generated tokens. `M3/Typography.kt` lines 39-43 says each emphasized style "defaults to the Material emphasized type scale independently of its baseline style". Whether the m3.material.io spec uses the same weights, or larger sizes for some roles, is UNVERIFIED (the page could not be read). The earlier README's description "heavier weights and larger sizes" is not supported by the Compose tokens: weights only, sizes unchanged. The font for the web spec is Roboto Flex variable (`TypefaceTokens.VariableBrand = "Roboto Flex"`); TrueTunes uses Manrope Variable, so map weights (500 -> 600, 700 -> 800 are a design decision, not a Google value).

---

## 4. Components for a Home page

Spacing tokens (`TOK/MeasurementTokens.kt`): Space25 = 2dp, Space50 = 4, Space100 = 8, Space125 = 10, Space150 = 12, Space200 = 16, Space250 = 20, Space300 = 24, Space400 = 32, Space600 = 48, Space800 = 64 (all read directly).

### 4.1 Button groups

Connected, `TOK/ConnectedButtonGroupSmallTokens.kt` lines 25-37 (only a Small token set exists; other sizes reuse the button size tokens above):

| Property | Value |
| --- | --- |
| Container shape (outer corners) | full |
| Between space | 2dp (Space25) |
| Height (small) | 40dp |
| Inner corner | small = 8dp |
| Pressed inner corner | extra-small = 4dp |
| Selected inner corner | 50% (a pill) (`SelectedInnerCornerCornerSizePercent = 50.0f`) |

`M3/ButtonGroup.kt` lines 205-250: the leading button has full start corners and inner end corners; trailing mirrors it; pressed middle buttons use 4dp on all corners; checked buttons use full. `MDC/components/ButtonGroup.md` lines 161-162: "2dp spacing, 8dp inner corners, and fully rounded outer corners". A connected group does not change widths on press; it changes corners.

Standard (spaced) group, `TOK/StandardButtonGroupSmallTokens.kt` lines 25-31 and `M3/ButtonGroup.kt` 180-188:

| Property | Value |
| --- | --- |
| Between space | 12dp (Space150) (MDC View default spacing also 12dp, `ButtonGroup.md` line 83) |
| Height (small) | 40dp |
| Pressed item width | `PressedItemWidthMultiplierPercent = 15.0f`; `ExpandedRatio = 0.15f`: "will expand the interacted child element by 15% of its width and this will be propagated to its neighbors" (neighbours compress) |
| Animation | fast spatial spring (`ButtonGroup.kt` 140) |

Button geometry (`TOK/Button*Tokens.kt`): label text type, icon size, icon-label gap, leading/trailing padding.

| Size | Height | Label type | Icon | Icon-label gap | Side padding | Outline |
| --- | --- | --- | --- | --- | --- | --- |
| XSmall | 32 | Label Large | 20 | 4 | 12 | 1 |
| Small | 40 | Label Large | 20 | 8 | 16 | 1 |
| Medium | 56 | Title Medium | 24 | 8 | 24 | 1 |
| Large | 96 | Headline Small | 32 | 12 | 48 | 2 |
| XLarge | 136 | Headline Large | 40 | 16 | 64 | 3 |

### 4.2 Split button

`TOK/SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt`. Outer shape full; gap between the two parts 2dp (Space25) for every size; the trailing (chevron) part's selected inner corner is 50%.

| Size | Height | Inner corner (rest) | Inner corner (hover / pressed) | Leading padding (lead / trail) | Trailing button padding | Chevron icon |
| --- | --- | --- | --- | --- | --- | --- |
| XSmall | 32 | 4 | 8 / 8 | 12 / 10 | 13 / 13 | 22 |
| Small | 40 | 4 | 12 / 12 | 16 / 12 | 13 / 13 | 22 |
| Medium | 56 | 4 | 12 / 12 | 24 / 24 | 15 / 15 | 26 |
| Large | 96 | 8 | 20 / 20 | 48 / 48 | 29 / 29 | 38 |
| XLarge | 136 | 12 | 20 / 20 | 64 / 64 | 43 / 43 | 50 |

(XSmall inner rest = `CornerValueExtraSmall`, hovered/pressed = `CornerValueSmall`; Large rest = `CornerValueSmall`, hovered/pressed = `CornerValueLargeIncreased`; XLarge rest = `CornerValueMedium`.) Default animation default effects spring (`SplitButton.kt` 697, 777, 889).

### 4.3 Carousel

Three composables in `M3/carousel/Carousel.kt` (no `@Experimental` annotation on them in main; `Carousel.kt` lines 107-108 multi-browse, 178-179 uncontained, 260-261 centered hero). Release notes: multi-browse and uncontained are stable in 1.5.0; centered hero stability in 1.5.0 UNVERIFIED (it is a recent addition; no experimental annotation on main).

| Property | Multi-browse | Uncontained | Hero (start-aligned / centered) |
| --- | --- | --- | --- |
| Item sizes | large + medium + small | one fixed `itemWidth`, plus a partial item at the edge | large + small (hero: one large item, start-aligned one small, centered two small) |
| Small item width | 40-56dp (`CarouselDefaults.MinSmallItemSize`/`MaxSmallItemSize`, lines 813-816); target 1/3 of the large item, clamped to that range (`Keylines.kt`) | n/a (anchor 10dp) | same 40-56dp range (params `minSmallItemWidth`, `maxSmallItemWidth`) |
| Medium item | between small and large; arrangement chooses 0 or 1 | 1 partial "medium" when space remains, min size = anchor 10dp | none (`mediumCounts = 0`) |
| Visible non-focal items | `maxNonFocalVisibleItemCount = 2` (line 141) | 0 (line 206) | 2 (line 296) |
| Fling | `singleAdvanceFlingBehavior` (Carousel.kt 113-114) | `noSnapFlingBehavior` (free scroll, line 184) | `singleAdvanceFlingBehavior` (266-267) |
| Hero constraint | | | large item at least 1.25x the small min (`Keylines.kt` hero fullscreen threshold); with `preferredItemWidth` unspecified one large item fills the viewport minus the small item(s); `MDC/components/Carousel.md` lines 198-203 (Views): large item width at most 2x its height |

Common (VERIFIED): default `ItemSpacing = 0.dp`, default `ContentPadding = 0.dp`, `AnchorSize = 10.dp` (lines 819-824). The official sample (`M3 samples CarouselSamples.kt` lines 120-133, 162-169): container height 221dp, item height 205dp, `preferredItemWidth = 186.dp`, `itemSpacing = 8.dp`, `contentPadding = horizontal 16.dp`, item shape `MaterialTheme.shapes.extraLarge` (28dp).

Masking (VERIFIED, `Carousel.kt` 68-72 and `CarouselItemScope.kt` lines 43-70): items are laid out at the large size and "clips (or masks) items depending on their scroll offset to create items which smoothly expand and collapse between the large, medium, and small sizes". `maskClip(shape)` clips to the intersection of the shape and the animated mask rect. Web equivalent: fixed-size children inside a `clip-path: inset()` / `overflow: hidden` wrapper whose width is interpolated from scroll position (scroll-driven animations or JS), with the corner radius on the wrapper.

Parallax: `Modifier.carouselParallaxScrollEffect` is `@ExperimentalMaterial3Api` (`M3/carousel/CarouselParallaxScrollEffect.kt` line 78) and remains experimental in 1.5.0 per the release notes. Numeric parallax factors: not extracted (UNVERIFIED).

### 4.4 Floating toolbar and docked toolbar

`TOK/FloatingToolbarTokens.kt`, `TOK/DockedToolbarTokens.kt`, `TOK/FloatingToolbarFabTokens.kt`:

| Property | Floating (horizontal) | Floating (vertical) | Docked |
| --- | --- | --- | --- |
| Shape | full | full | none (0) |
| Size | height 64dp | width 64dp | height 64dp |
| External margin | 16dp (Space200) | 24dp (Space300) | n/a (edge to edge) |
| Internal padding start/end | 8dp (Space100) | 8dp | 16dp (Space200) |
| Between items | 4dp (Space50) | 4dp | spacing min 4dp, max 32dp |
| Elevation | Level3 = 6dp | same | n/a |

Floating toolbar FAB: container 56x56dp (shape large = 16dp, icon 24dp), medium 80x80dp (shape large-increased = 20dp, icon 28dp), gap to toolbar 8dp. Colours: standard = secondary-container, vibrant = tertiary-container. Behaviour: expands/collapses with fast spatial spring (see 1.2). Stable per 1.5.0 release notes.

### 4.5 FAB menu

`TOK/FabMenuBaselineTokens.kt`: close button 56x56dp, full shape, icon 20dp, elevation Level3; menu items height 56dp, full shape, icon 24dp, icon-label gap 8dp, label = Title Medium, item side padding 24dp, gap between items 4dp, close-button gap 8dp, item elevation Level0. Animation: width fast spatial, alpha fast effects, stagger slow effects (`FloatingActionButtonMenu.kt` 219, 377-378). No experimental annotation in main source; the release-notes text read did not mention it (stability in 1.5.0 not confirmed from notes).

### 4.6 Loading indicator

`TOK/LoadingIndicatorTokens.kt`: active shape size 38dp, container 48x48dp, container shape full; colours primary (plain) or on-primary-container on primary-container (contained). Behaviour from `M3/LoadingIndicator.kt` (VERIFIED):

- Indeterminate sequence of 7 shapes (lines 548-556): SoftBurst, Cookie9Sided, Pentagon, Pill, Sunny, Cookie4Sided, Oval, then back to SoftBurst (circular sequence).
- Each morph: `spring(dampingRatio = 0.6f, stiffness = 200f, visibilityThreshold = 0.1f)` (line 408); a new morph starts every `MorphIntervalMillis = 650` ms (line 181).
- Global rotation: one full 360 degrees every `GlobalRotationDurationMillis = 4666` ms, linear, repeating (line 180); additionally +90 degrees (`QuarterRotation`) added to the rotation target on each morph.
- Determinate: two shapes, a circle (rotated 18 degrees = 360/20) morphing to SoftBurst as progress goes 0 to 1.
- Status: `@ExperimentalMaterial3ExpressiveApi`, still experimental in 1.5.0.

### 4.7 Wavy progress

`TOK/LinearProgressIndicatorTokens.kt`, `TOK/CircularProgressIndicatorTokens.kt`, `M3/WavyProgressIndicator.kt` (stable in 1.5.0):

| Property | Linear | Circular |
| --- | --- | --- |
| Active thickness / track thickness | 4dp / 4dp | 4dp / 4dp |
| Wave amplitude | 3dp | 1.6dp |
| Wavelength (determinate) | 40dp | 15dp |
| Wavelength (indeterminate) | 20dp | (same 15dp default) |
| Container | height 10dp (`LargeHeight`), width 240dp | 48dp (`LargeSize`; 40dp small) |
| Gap indicator to track | 4dp (Space50) | 4dp |
| Stop dot | 4dp | n/a |
| Caps | round | round |

Behaviour (VERIFIED): wave moves one wavelength per second by default (`waveSpeed = wavelength`, "Match to 1 wavelength per second", lines 130 and 203). Determinate amplitude function (lines 493-501): 0 when `progress <= 0.1` or `>= 0.95`, else 1. Amplitude changes use `tween(500ms)` (`MotionTokens.DurationLong2`, lines 504-516): increasing = standard easing `cubic-bezier(0.2, 0, 0, 1)`, decreasing = emphasized-accelerate `cubic-bezier(0.3, 0, 0.8, 0.15)`. Thick variant (`MDC/components/ProgressIndicator.md` lines 56, 106-107, 148-150): track 8dp, track corner 4dp, circular indicator size 52dp. TrueTunes' existing wavy line can keep its own amplitude; these are Google's defaults.

---

## 5. Accessibility and the research

Reduced motion:
- Compose has no built-in "swap spring" API. The wavy indicator stops moving only when the system animator scale is 0 (`WavyProgressIndicator.kt` lines 547-550: `motionDurationScale?.scaleFactor ?: 1f) > 0f`), i.e. Google's implementation follows the platform animation scale, not a separate rule.
- Recommendation (ours, NOT a Google rule, UNVERIFIED as Google guidance): under `prefers-reduced-motion: reduce`, replace every spatial spring with the effects-default curve (no overshoot, 231 ms) or an instant change for large moves, drop the carousel parallax, stop the wave and the loading indicator rotation (keep a static shape with an accessible label), and keep shape changes as the only cue only if paired with an icon/label change.
- The earlier README's "keep damping 0.8 or above for large things" is a sensible local rule; Google uses 0.6 only for the fast spatial spring on small controls (verified: fast spatial is 0.6).

Touch targets: Compose enforces a 48dp minimum interactive size (`M3/InteractiveComponentSize.kt` lines 47-54: "Reserves at least 48.dp in size"; VERIFIED). Our Finger Rule of 44px is below Google's 48dp. XSmall buttons are 32dp tall and rely on that padding. WCAG 2.2 target sizes (24px minimum AA, 44px AAA) are quoted from general knowledge, not fetched here (UNVERIFIED).

Contrast: Google states it chose to "exceed existing standards for tap target size, color contrast, and other important aspects" (design.google article below). No numeric contrast ratios were verified here, and colour is out of scope for TrueTunes.

Research (source: https://design.google/library/expressive-material-design-google-research, VERIFIED by fetch):

| Finding | Quote or figure |
| --- | --- |
| Scale | "46 separate research studies with hundreds of designs, and more than 18,000 participants from around the world" |
| Preference by age | preference "particularly strong - up to 87% - among 18-to-24-year-olds"; net-positive across all age groups |
| Findability | "Participants were able to spot key UI elements up to four times faster in the M3 Expressive designs" (eye tracking, 10 apps); the email Send button seen "four times faster" |
| Older users | 45-plus users performed "on par with their younger counterparts" |
| Tap time | "decreased by seconds" for key actions (no exact figures) |
| Accessibility | more usable for participants "with varying movement and visual abilities" |

Google's caveats (same page): not "a one-size-fits-all solution" (e.g. may be unsuitable for banking); a playlist redesign without familiar patterns hurt usability ("usability scores suffered"); removing text labels from email actions decreased usability; "When basic interaction paradigms are broken, expressive design can lead to poor usability or negative sentiment"; results were "impacted by users' lack of familiarity"; "a strong minority of users preferred calmer, less intense versions". The page gives no sample breakdowns, statistical methods or significance levels, and the research is Google's own. The earlier README's summary of these points is accurate.

---

## 6. API stability (Compose Material3, for the Android sibling)

Source: https://developer.android.com/jetpack/androidx/releases/compose-material3 (fetched; only the first ~100k of 381k characters were read, so details beyond that are UNVERIFIED) and annotation scan of `androidx-main` source.

- 1.5.0 stable released 2026-11-18 (as stated on the page). 1.4.0 date not read.
- Quote: "All components and APIs listed under New Material Design 3 Components are stable in 1.5.0, except those listed under Remaining experimental APIs."
- Stable: ButtonGroup ("Promote `ButtonGroup` APIs to stable", alpha22), SplitButton, FloatingToolbar ("Graduate Expressive `FloatingToolbar` APIs to non-experimental"), wavy progress indicators, FAB menu (no `@Experimental` annotation in main source; not named in the notes read), multi-browse and uncontained Carousel, MotionScheme (`MaterialTheme.motionScheme`; `LocalMotionScheme` deprecated).
- Still experimental (`@ExperimentalMaterial3ExpressiveApi`): `LoadingIndicator`, `ContainedLoadingIndicator`, `LoadingIndicatorDefaults`, `MaterialShapes` and its `toShape`/`toPath` extensions; `Modifier.carouselParallaxScrollEffect` (`@ExperimentalMaterial3Api`).
- The earlier README said MaterialShapes and LoadingIndicator still need an opt-in: confirmed. It listed button groups, split button, floating toolbars, FAB menu, wavy progress, `MotionScheme` as stable: confirmed from release notes and source annotations (FAB menu confirmed by source only).
- No official Material Web (CSS/JS) expressive implementation was found in this pass; checking github.com/material-components/material-web was not done (UNVERIFIED; the earlier README says maintenance mode).

---

## 7. Index of what was not verified

| Item | Status | What exists |
| --- | --- | --- |
| m3.material.io spec text (hero/multi-browse figures, emphasized type, motion page) | UNVERIFIED | Site is JS-rendered; only the title is fetchable. All numbers come from Compose tokens/source. |
| Emphasized type values beyond Compose placeholders | UNVERIFIED | Compose has a `TODO update with the generated tokens` at `TypeScaleTokens.kt` line 249. |
| Carousel parallax factors | UNVERIFIED | API experimental; not read. |
| Centered-hero carousel stable in 1.5.0 | UNVERIFIED | Unannotated on main. |
| `linear()` and `clip-path: shape()` browser support | UNVERIFIED | Not fetched. |
| Reduced-motion spring swap, WCAG target sizes | UNVERIFIED as Google guidance | Our recommendation / general knowledge. |
| Material Web expressive status | UNVERIFIED | Not checked. |
