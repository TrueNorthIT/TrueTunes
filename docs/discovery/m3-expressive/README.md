# Material 3 Expressive for TrueTunes: discovery

Status: discovery, no code changed. Mock-ups are in [`mockups/`](mockups/) (open the HTML files directly; each has a Before | After toggle).

## Summary

Material 3 Expressive (M3E) is Google's 2025 extension of Material 3. It is mostly a motion, shape and emphasis system, not a new colour scheme, and most of what is useful to us is not colour.

**Recommendation:** adopt the motion (springs) and shape (morphing, mixed corners) ideas, a small set of components (connected button group, split button, FAB menu, hero carousel), and an emphasized type step. Do not adopt the colour system, dynamic colour or Google's component library. TrueTunes' colour comes from the artwork, and DESIGN.md's No Violet, Quiet Wall and Shadows Belong to Prints rules stay as they are.

Two things to know first. There is no official M3E for the web: Material Web is in maintenance mode, so we would build it ourselves in CSS from the published tokens. And TrueTunes already has some of it: a wavy progress line, full-pill buttons, circular avatars.

## What M3 Expressive is

Google says it rests on 46 studies with more than 18,000 participants. The tactics it names are colour, shape, size, motion and containment, used to draw attention to key actions and group related things.

Findings Google reports:

- Expressive designs were preferred in every age group, most strongly by 18 to 24 year olds.
- In eye tracking across 10 apps, people found key UI elements up to four times faster. Users over 45 found them about as fast as younger users.
- Larger targets and high-contrast containment helped people with different movement and vision.

Google's own caveats matter for us: a strong minority preferred calmer designs, familiarity affected results, and breaking established patterns hurt (a playlist built around free-form album art scored worse, and removing text labels hurt). Its principles are: start from user need, put function before flourish, respect established patterns, follow accessibility standards, test.

The parts:

| Area | What changed |
| --- | --- |
| Motion | Spring physics replaces fixed easing. Two kinds: spatial springs (position, size, shape; may overshoot) and effects springs (colour, opacity; no overshoot). Three speeds each. |
| Shape | A library of 35 shapes, shape morphing between them, and corner values that differ within one component (for example a pressed button rounding). |
| Type | Emphasized styles: heavier weights and larger sizes for headlines and key actions. Same scale, more contrast. |
| Colour | Richer tonal palettes with clearer primary, secondary and tertiary roles, still driven by dynamic colour. |
| Components | About 15 new or refreshed: button groups, split buttons, toggle buttons, FAB menu, floating toolbar, loading indicator, wavy progress, carousels (hero, multi-browse), expressive list items. |

Spring values, as published in the Compose motion scheme and reproduced by community ports (we have not verified them against Google's source): spatial fast 800 stiffness / 0.6 damping, default 380 / 0.8, slow 200 / 0.8; effects use damping 1.0 with stiffness 3800, 1600 and 800.

## Availability: web versus Android

**Android (Compose).** `androidx.compose.material3` 1.5.0 carries M3E. As of the sources we found, `MaterialExpressiveTheme`, `MotionScheme`, `ButtonGroup`, `SplitButton`, toggle buttons, floating toolbars, the FAB menu, wavy progress and expressive list items are stable, while `MaterialShapes` (morphing) and `LoadingIndicator` still need an opt-in. This is third-party reporting on the release; check the release notes before relying on it.

**Web.** No official library. Material Web (`@material/web`) says it is in maintenance mode and does not mention Expressive. A few community ports exist (spring-based web components); we have not assessed their quality and would not take a dependency on one. Practically, the web gets: published token values (springs, shape sizes, type), and our own CSS. Two browser features help: `linear()` easing (used in the mock-ups to turn a spring into a CSS curve, supported in current Chromium, Firefox and Safari) and animating `border-radius`. True path morphing between arbitrary shapes (Compose's `Morph`) has no CSS equivalent; corner-radius morphing covers most of what we would want.

## Fit with the After-Hours Gallery

| Idea | Fit | Why |
| --- | --- | --- |
| Spring motion | Good | We use one `--ease`; springs would replace it for state changes. Keep `transform` and `opacity` for ambient motion. |
| Shape scale and morphing | Good, in moderation | Already generous radii. Pressed and toggled states morphing is new; it respects the One Tint Rule because it adds no colour. |
| Connected button group, split button | Good | Transport (previous, play, next) is a natural group. "Add" with "Play next" and "Add to end" is a natural split. Both only add, so the Shared Queue Rule holds. |
| Wavy progress | Already shipped | Ours is subtler. The mock-up tries a taller wave with a handle and stop dot; a smaller change would be only the handle. |
| FAB menu | Mixed | Useful on the phone Queue page for adding. Clashes on desktop, where hover-revealed + buttons are the pattern, and it adds a floating shadow-casting item over content (floating surfaces may cast shadows under the current rules, so this is allowed, but it is a new one). |
| Hero carousel | Good for Home shelves | Fits image cards with a scrim and white caption. Needs care: the Finger Rule and swipe conflict with the page's own scroll. |
| Floating toolbar | Mixed | A detached tab bar suits the phone, but the current dock is one frosted sheet by design (nothing sharp between mini player and tabs). The mock-up keeps labels because tabs are labelled by rule. |
| Emphasized type | Good | Manrope Variable already has 700 to 800. Display is already 800; extending to titles and the greeting is a token change. The Sentence Case rule is untouched. |
| M3 colour roles, dynamic colour | Clash | A second chrome hue and tonal containers would break the One Tint, Artwork Carries Colour and Quiet Wall rules. Skip. |
| Large buttons and containers everywhere | Clash | DESIGN.md wants relaxed but not oversized chrome; keep content rows and cards flat (Shadows Belong to Prints). |
| Loading indicator (morphing shape) | Optional | We use skeletons at exact content size to avoid shifts; keep them. Use the indicator only for button-level waits. |

Where it would help most:

- **Now playing and transport** (Mock-up 1): the biggest payoff. The play button changing shape between playing and paused is a clear second cue besides the icon.
- **Queue rows** (Mock-up 2): press and select morphing, segmented rows on the phone. On desktop, keep rows flat and only morph the add button.
- **Home shelves and phone shell** (Mock-up 3): hero carousel for Jump back in, emphasized titles.
- **Search, leaderboard, Queuedle, mini player:** little. Queuedle could use spring feedback on a right or wrong answer (with the tick and cross already required). The mini player is tiny and opaque; leave it.

## Tokens it would mean

- Motion: add `--spring-fast`, `--spring-default`, `--spring-slow` (spatial) and `--fx-*` (effects), each a duration plus a `linear()` curve, generated once. Keep `--dur`/`--ease` for hover and focus feedback.
- Shape: add a small scale for interactive shapes (`--r-btn-inner` 8px, `--r-btn-press`, `--r-squircle`) next to the existing `--r-*`. Stylelint already forbids raw radii, so everything must be a token.
- Type: add an emphasized weight (800) role for headline and title, and a bolder label.
- Colour: none.

## Android consistency

The Android sibling app can use the Compose APIs directly, which makes the two apps converge on the same motion and shape language without sharing code. Compose has springs and morphing natively; the web only approximates them. Key risk: Compose's M3E defaults bring in Material colour roles, so the Android theme would need the same navy-tint, artwork-derived colour override. Decide who owns the shared values (a single token table in this repo is simplest).

## Accessibility and performance

- Reduced motion: springs become instant (the mock-ups do this) and the wave is flat. Morphs must still be readable as a state change without motion.
- Shape is never the only cue (Not By Colour Alone extends to Not By Shape Alone): pair the morphed play button with its icon and label.
- Targets stay at 44px or more (Finger Rule). Expressive "size" cues should not push text under 13px.
- Overshoot can make small things look jittery for vestibular-sensitive users beyond `prefers-reduced-motion`; keep damping at 0.8 or above for anything large.
- Performance: `border-radius` and `flex-grow` transitions trigger paint or layout, unlike `transform` and `opacity`. Fine for single buttons, risky for a long virtual queue list. Do not animate radius on every row; do it on the pressed row only. The wave in the mock-up uses canvas for convenience; the app's version should stay compositor-only. Measure with `scripts/perf-trace.mjs`.

## Recommended approach and phases

| Phase | What | Effort |
| --- | --- | --- |
| 0. Decide | Review mock-ups with the team and Android owner; agree the token table and what is out of scope. | 0.5 day |
| 1. Foundations | Spring and shape tokens, a spring generator at build time, reduced-motion handling, DESIGN.md and Stylelint updates, designSync test. No visible change. | 2 days |
| 2. Transport | Connected button group, play/pause shape, toggle morph, in `common/` with stories (including reduced motion). Desktop and phone. | 3 days |
| 3. Add actions | Split button for Add, phone Queue FAB menu, row press morph on the phone only. | 3 days |
| 4. Home and type | Emphasized type roles, hero carousel for Jump back in, phone toolbar (if the team wants it after phase 2 feedback). | 4 to 5 days |
| 5. Review | Perf trace, accessibility checks, story tests, Android parity pass. | 2 days |

Total roughly 3 weeks of one developer. Each phase ships on its own and can stop at any point.

## Open questions

- Is the phone toolbar worth breaking the single frosted dock? It is the biggest change in look and the least tied to a user problem.
- Should desktop get the shape morphing at all, or phone only?
- Does the Android app move to Compose 1.5.0 now, and who owns the shared token table?
- Do we want playful overshoot in an office jukebox, or only the calm springs (damping 0.8 and above)? The mock-ups use Google's 0.6 for fast spatial springs; it is noticeable.
- Does the Wrapped overlay (already exempt and loud) want any of this? Probably not.

## Mock-ups

All three use invented data, system fonts, no network, and TrueTunes' real token values copied from `global.css`. They honour `prefers-reduced-motion`. Screenshots are in [`mockups/shots/`](mockups/shots/). The URL parameter `?mode=before` or `?mode=after` sets the starting view.

1. [Now playing and transport](mockups/01-now-playing.html): connected button group, shape-morphing play and toggles, split button, wavy progress with handle.
2. [Queue and add actions](mockups/02-queue.html): segmented list, press and select morphing, FAB menu.
3. [Phone Home](mockups/03-phone-home.html): emphasized type, hero carousel, floating toolbar with sliding indicator.

## Sources

- Start building with Material 3 Expressive: https://m3.material.io/blog/building-with-m3-expressive (the page renders with JavaScript, so we could not read it directly; its figures come from the Google Design article and press coverage below)
- Google Design, Expressive Design: Google's UX research: https://design.google/library/expressive-material-design-google-research
- Android Developers, Material Design 3 in Compose: https://developer.android.com/develop/ui/compose/designsystems/material3
- Material Web (maintenance mode): https://github.com/material-components/material-web
- Android Authority, Material 3 Expressive deep dive: https://www.androidauthority.com/google-material-3-expressive-features-changes-availability-supported-devices-3556392/
- AppMama, Material 3 Expressive in Jetpack Compose (API status, 1.5.0): https://appmama.app/blog/material-3-expressive
- Spring token values: community web ports, for example https://github.com/LanHuangJG/m3e (unverified against Google's source)
