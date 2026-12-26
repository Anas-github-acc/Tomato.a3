# SALEOR.md: design system + layout of https://saleor.io

Captured 2026-12-26 with headless Chromium (computed styles, DOM, CSS bundles) at 1440x900 and 390 wide. Firecrawl CLI is not installed, so it was not used.
All px values are at 1440 unless noted. `(guess)` = not measured.
Saleor's copy, logos, illustrations, videos and pirate art are theirs: use them as layout reference only and put Tomato assets in the same boxes.

Screenshots: [full](./screenshots/full.png) · [mobile 390](./screenshots/mobile-full.png) · [hero](./screenshots/01-nav-hero.png) · [logos](./screenshots/02-logos.png) · [tabs](./screenshots/03-feature-tabs.png) ([02](./screenshots/03-feature-tab-2.png), [03](./screenshots/03-feature-tab-3.png), [04](./screenshots/03-feature-tab-4.png)) · [tarot](./screenshots/04-tarot.png) ([hover](./screenshots/04-tarot-hover.png)) · [manifesto](./screenshots/05-manifesto-viewport.png) · [cloud](./screenshots/06-cloud.png) · [case studies](./screenshots/07-casestudies.png) · [community](./screenshots/08-community.png) · [code](./screenshots/09-code.png) · [api](./screenshots/10-api.png) · [made-to-measure](./screenshots/11-made-to-measure.png) · [footer](./screenshots/12-footer.png)

## 0. The look in five rules
1. Cream paper `#fffef8`, near-black ink, no brand colour blocks. Pale yellow `#fde68a` is the only accent.
2. The whole page is a **visible ruled grid**: 1320px frame, 1px hairlines between every cell. Cells have no card background, radius or shadow.
3. Geist for headings/body, Geist Mono for data, eyebrows and some paragraphs. Tight negative tracking on headings.
4. Left-aligned. Centred only in the logo strip, manifesto card and community.
5. Black-and-white engraved line illustrations; one inverted black band near the end.

## 1. Tokens

### Colors (CSS variables from their bundle)
| token | hex | use |
|---|---|---|
| cream | `#fffef8` | page + nav bg |
| dirty-cream | `#f5f4ed` | inactive tab chips, code panels, "Case study" tag |
| white | `#ffffff` | footer, manifesto card, case-study stat rows |
| black | `#161819` | ink, borders, tarot backs, dark band |
| neutral-900 | `#171717` | filled button bg |
| pure black | `#000000` | nav "Pulse" badge |
| gray-900 | `#161a1e` | headings, body text |
| gray-800 | `#1f2937` | "This is how" |
| gray-600 | `#59636d` | nav + footer links |
| gray-500 | `#6b7280` | lead paragraphs, dashed lines in code/API sections |
| dark-grey | `#4a4947` | mono labels, secondary text |
| grey | `#b1b1b1` | hero frame lines (darker than the rest) |
| light-grey | `#ebebeb` | all other grid hairlines |
| gray-200 | `#e5e7eb` | footer top border, logo cell lines |
| half-grey | `#e0dfdc` | defined, minor use |
| yellow | `#fde68a` | nav hover (50%), NEW/BETA badge, tag hover, illustration fills, chart bars |

Gradient (Vision pill): `linear-gradient(90deg,#0c4a6e 0%,#7e22ce 32%,#dc2626 58%,#f97316 78%,#fbbf24 100%)`.
No dark mode seen (footer has a `dark:bg-black` class only).

### Fonts (all Google Fonts, self-hosted by next/font on their side)
- Display + body: **Geist** (300-800), fallback `Geist, sans-serif`. Tailwind `--font-sans`.
- Mono: **Geist Mono** (300-700), fallback `ui-monospace, monospace`.
- Tarot card-back titles only: **Graduate** 400 (rendered faux-bold 700).
- Use `import { Geist, Geist_Mono, Graduate } from "next/font/google"`.

### Type scale (size / line-height / weight / tracking)
| role | value |
|---|---|
| H1 hero | Geist 56/70 700, -2.8px (-0.05em), text-wrap pretty |
| H2 section | Geist 36/45 700, -1.8px (-0.05em); code section uses 800 |
| Big stat | Geist 48/60 700, -2.4px |
| Dark-band H3 | Geist 30/40.5 700, -1.5px; line 2 white 50% |
| H3 sub-section | Geist 24/36 700, -0.6px |
| Manifesto H3 | Geist 20/30 600, -0.5px |
| Quote | Geist 18/36 500; quote mark `“` 36px 700 |
| Lead | Geist 18/27 400, -0.45px, gray-500 (`.lead`) |
| Feature paragraph | Geist 16/24 400; lead-in phrase 700 inline ("**Extensible.** Both API...") |
| Mono paragraph | Geist Mono 16/24 400, -0.4px |
| Eyebrow | Geist Mono 14/21 400, -0.35px, with 0.9em icon, gap 8 |
| Hero lead | Geist Mono 16/24 400, gray-500 |
| Nav link | Geist 14/21 400 |
| Button | Geist 14/21 500 (hero buttons 700) |
| Tab chip | number Geist Mono 14 400; label Geist 14/19.25 600 |
| Data label / value | Geist Mono 14 400 -0.35px / 18px 700 |
| Upper labels | Manifesto: Mono 12 500 +0.6px; dark band: Mono 11 500 +0.55px; stat labels: Mono 14 400, no tracking |
| Footer heading / link | Geist 14 600 uppercase / Geist 14/24 400 |
| NEW badge | Mono 8px 700 uppercase +0.2px |

### Radius, borders, shadows, spacing
- Radius: buttons + tab chips **6px**; cards, code panels, tarot **16px**; manifesto card 14px; phone mockups 35px; pills/badges full; nav link hover 16px.
- Borders: 1px solid `#ebebeb` (grid); 1px dashed `#ebebeb` (hero rails, feature tabs); 1px dashed `#6b7280` (code + API zig-zag outline); 2px solid `#161819` (active tab, outline button); 2px `#f5f4ed` (inactive tab).
- Shadows: almost none. Phones `0 25px 50px -12px rgba(0,0,0,.25)`; white button `0 1px 2px rgba(0,0,0,.05)`.
- Container: `max-width:1320px; margin-inline:auto` (their `max-w-7xl` = 1320), 16px side margin on mobile. Tailwind 4px spacing base.
- Cell padding: 32px (`p-8`), 32/40 (`p-8 px-10`), 48 (`px-12 py-14`), 56 left (`md:px-14`), hero/logo 64 (`p-16`, `pb-20`).
- No gap between sections: they butt together and share the frame. No column gaps either, 1px line divs instead.

### Grid technique
Lines are real 1px grid tracks filled with `bg-light-grey`, e.g. `grid-cols-[1px_1fr_1px_1fr_1px_1fr_1px]` (3 columns of ~439px). Hero uses 6 columns of ~219px.

### Buttons
- Primary: bg `#171717`, text `#fafafa` 95%, radius 6; h36 px16 (nav h32; hero h40, padding 16/24, 2px transparent border, 700).
- Outline (hero): transparent, 2px `#161819`, h40, px24, 700.
- On dark: white bg, black text, h40 px16, trailing arrow icon.
- Pill link ("Beyond hosting →"): white, 1px `#b1b1b1`, radius 16, padding 4/16, Mono 16; hover border `#4a4947`.
- Text link: 14px `#4a4947` "Read more →"; inline links underlined, offset 2-4px.

## 2. Sections, top to bottom (y / height at 1440)

### 2.1 Nav (y0, h79, sticky top-0 z-50, margin-bottom -80px)
```
header.sticky > div.max-w-[1320px].h-[79px].mx-auto > nav.flex.items-center.bg-cream/40 (xl; no blur)
  logo 108x22 (pl 8, mr 32) | ul links (gap 4, each px12 py4 rounded-2xl) | spacer
  | black badge h32 rounded-[6px] px16: 51x16 looping video "Pulse." + Mono 12 white "Your store's vitals, now in Saleor →"
  | "Log in" text | "Contact" primary h32 (gap 16, pr 16)
```
Links: Manifesto, Open Source, Pricing, Case studies, Blog, Docs. Below md: hamburger (36px).
Note: cream/40 over content lets text show through when scrolled (visible in tab screenshots).

### 2.2 Spacer (y0, h80): empty framed strip, `border-x light-grey`.

### 2.3 Hero (y79, h655)
```
section.relative.grid md:grid-cols-[1px_1fr_1px_1fr_1px_1fr_1px_1fr_1px_1fr_1px_1fr_1px] rows-[1px_auto_1px]  (frame lines #b1b1b1)
  svg wave pattern (absolute, -z-10)
  col 1 (~219px) left rail: border-r dashed, divide-y dashed, pt 56, cells p16 pl32, Geist Mono
  cols 2-5 content: flex col justify-end, p64 pb80
     ship canvas 160x249 right-aligned (x935 y144), overlaps upward
     Vision pill row (lg+)
     h1 (750px wide, 2 lines; mt 12 mb 32)
     lead line (660px)
     buttons, gap 16, mt ~40 (y613)
  col 6 right rail: same as left, border-l, items-end, pr32
```
Copy: H1 "You sell. We make your ecommerce platform work." Lead "Ship novel ecommerce [experiences|apps|…] ridiculously fast. ✦ This is how". Buttons "Learn more" (filled), "Try Saleor free" (outline).
Left rail: "Saleor Commerce Cloud" (18px) / "API Calls Hourly **2,038,934**", "24h peak **6,650,468**" / "Handling **1B+** requests a month" / "Transacting **400k** orders a month".
Right rail: "Open Source 23.7k [github]" / "Docs" + underlined Mono 14 500 links each with a 20px coloured line icon at right (Start w/ Saleor amber, GraphQL API violet, Composable green, Extensible orange, Open Source purple, Decomposable blue) / "Paper Storefront" with NEW badge / "Latest Releases": "8 days ago" (12 light) over **3.23.56** (14 600 underline), 3.22.78, 3.21.71.
Mobile: rails vanish; a two-column mini block (Cloud Activity / Latest releases) sits above the ship.

### 2.4 LogoStrip (y734, h255)
```
section.grid-cols-[1px_auto_1px] > div.p-16
  h3.eyebrow.text-center "Adopted by modern commerce crews worldwide"  (mb 24)
  ul xl:flex justify-between gap-32 px16 > li.opacity-80 hover:opacity-100 (grid rows 50px/auto, gap16)
      mono black logo ; tag "Case study" bg dirty-cream, 10px 500, h16, px6, rounded 4, hover yellow
```
Lush, Breitling, Zalando, PCGroup, Unicef, Discogs (tags on first, second, fourth). Mobile: 2x3 bordered cells h100.

### 2.5 FeatureTabs (y989, h700)
```
section.border-t.border-x md:grid-cols-[1fr_2fr] min-h-700
  left (439) .p-8.pt-14 border-r dashed: eyebrow(helm icon) "Take full control of your experiences";
      h2 "Built for business, / loved by merchants" pb24; ul of 4 tab chips (w-fit, p8, gap16, mb8)
  right (879): swappable panel
```
Panel 01: dashboard screenshot 879x466, `mask-image: linear-gradient(to bottom,#000 50%,transparent)`; dashed line; below `grid-cols-[1fr_1px_1fr]` p32: mono paragraph "**Not just APIs.** Together with powerful API comes a fast, extensible administration dashboard built for humans." | list (space 16) "**Batteries included.** PIM, OMS, Translations, …", "**Extensible.** Both API and Dashboard UI.", "**Efficient.** Even with huge datasets." Then an empty 3-col ruled row.
Panel 02 "Build fast, integrate freely": row "Extend Saleor with any stack:" + 5x2 grayscale tech logos (~32px); 2x2 cells px48 py56: Automation, Modelling, Delegation, Observability (yellow BETA badge).
Panel 03 "Grow without replatforming": full-width diagram SVG 1400x800 ratio; mono "From greenfield to global." | Omnichannel, Headless, B2B, Open source list.
Panel 04 "Own your stack, own your future": left mono "Own your stack." + quote (Rajesh, Breitling, pt 72); right 4 stacked rows p48 py32 with bottom hairline: Not a black box, Your data stays yours, Open standards only, No hostages.
Mobile: accordion (chip with chevron, panel expands below, max-height .4s ease-in-out).

### 2.6 TarotCards (y1689, h795)
```
section.border-x md:grid-cols-[1fr_1px_1fr_1px_1fr]
  col1 p32: eyebrow "🏴‍☠️ Great for any complex commerce"; h2 "But let's be honest — / not for everyone"; p.lead (link "open source ecommerce platform")
  row2 full span: div.flex.justify-end.gap-12(48px).px-8.py-8 > 4 cards
  img cloud art absolute left -12.5%, z-20, ~823x576, black engraved cloud + yellow sun, overlaps behind/below cards
```
Lead: "Saleor is an open source ecommerce platform for teams that want control and flexibility. More freedom, more power… and yes, a bit more responsibility and commitment. We might not be for you if:"
Cards III "You love tight coupling", IV "You love proprietary standards", V "Prefer to go alone", X CTA "But in case, you know, you do care about some of those things" + "Give us a call".
Back copy: III "Your engineers may not want to work in the programming language they're already proficient with, right? Maybe they don't care about industry standards either. And maybe they love all those obscure DSLs to be part of their job." IV "Who doesn't!? Well, we don't. Saleor is for those who prefer loose coupling, flexible service oriented architectures, high degree of independence for individual teams and developers." V "You can. We're open source. But if you want a battle-tested crew that's scaled through Black Fridays and 8-figure peaks, we're on deck. All hands, no hype."

### 2.7 Manifesto (y2484, h620)
```
section.border-x.relative
  horizontal hairline through card middle
  a.max-w-xl(576).mx-auto.rounded-[14px].border.bg-white.p-6.text-center (absolute top 40)
     span mono upper "Manifesto"; h3 20/600 "Own the future, or let platforms own you."; span 14/500 underline(stone-300) "Read the Merchants Autonomy manifesto →"
     bg layer: 5 faint radial pastel gradients (blue .11, peach .12, pink .08, mint .08, lilac .09), drift 8s
  3-col ruled background; bottom: harbour illustration 340x236 at x61 (island) + ship 200x252 at x401
```

### 2.8 ManagedService "Cloud" (y3103, ~h1150)
```
section md:grid-cols-[1px_1fr_1px_1fr_1px_1fr_1px]
  col1: div.sticky.top-32.p-8.flex-col.gap-4: 31x11 mark + mono 14/500 "Saleor Cloud"; h2 "You sell. / We do your tech."; p.lead; primary "Talk to a human"
  cols 2-3 (878, subgrid):
    2x2 cells p40, flex-row gap16: 80x80 line-art icon + 16/24 paragraph
    pill "Beyond hosting →" right aligned, straddling the hairline (-my-5, mr 16)
    h3 "Create: Projects, Sandboxes, Snapshots" (p32 px40) ; projects UI 240x160 left + snapshot rows 521x157 bleeding off right edge
    h3 "Scale: Big days should buzz, not burn" ; hairline
    3 stat cells p32 px40 pb40: HANDLING / 1B+ / REQUESTS MONTHLY · ACCEPTING / 400k / ORDERS MONTHLY · ACCEPTING / millions / OF DOLLARS (GMV) MONTHLY
```
Lead: "Our engineers join your team. The code and the data stay yours. Ship faster and scale smarter working with Saleor engineers. Spend time building advantage, not babysitting infrastructure."
Cells: "Built for scale. Enterprise-grade infrastructure with guaranteed uptime. SOC 2, GDPR, PCI-DSS compliant." / "Built for control. Total engineering and creative control. Full stack ownership. Transparent terms, no lock-in." / "Engineer-led onboarding. You don't have to figure it all out yourself. Our engineers help your team launch." / "Core team. Direct access to the people who built Saleor. When you need expertise, you get it straight from the source."

### 2.9 CaseStudies (continues cols 2-3, ~y4253-5403; left column empty, frame continues)
```
row A grid 2col: [phone video 230x500, rounded-35, shadow, bottom cropped by next row] | [a: quote block p20+16, hover bg-white/70]
   then white row divide-x 3 cells p32 px40, 18/27 text with bold lead
row B mirrored: [quote] | [phone video], then 3 stat cells
```
Quote footer right-aligned: "**Name**, Title" 14 + brand logo + bold "→". Mermaid drawing ~145x170 overlaps row A/stat seam at x930.
Lush: "We're enjoying the modularity and flexibility we can harness from Saleor to deliver on our promise of the best, freshest, handmade cosmetics." Adam Goswell, Head of Digital. Stats: 880+ stores globally available for click & collect · £690M turnover and growing across digital and in-store · Selling in 50 markets in different currencies and languages.
Breitling: "We've built and customized over 15 services tailored specifically to our needs, enabling online-to-offline and offline-to-online capabilities that seamlessly bridge our digital and in-store experiences." Rajesh Shanmugasundaram, CTO. Stats: 250+ stores · 20+ systems integrated · All global markets.

### 2.10 Community (y5403, h565)
```
3 ruled columns (439 each), only middle filled: flex-col items-center text-center gap-32 px32 py128
  h2 "Join our / open source / community" (3 lines); p.lead (ink) "With over **23.7k stars on GitHub**, Saleor is a popular open source ecommerce platform."; primary button [discord] "Join Discord"
```

### 2.11 CommerceAsCode (y5968, h1156)
```
eyebrow straddles top line: 40px dashed tick + bg-cream px12 [terminal icon] "Commerce as Code"
section md:grid-cols-[1px_1fr_1px_1fr_1px_1fr_1px]; dashed #6b7280 outline
  row A: cols 1-2 (880) pl56: h2 800 "Your commerce end-to-end / codified, versioned, and monitored."; p.lead + underlined "See how Commerce as Code works"; 3 inline paragraphs (gap 24)
         col 3: dark terminal 380x265 (#161819, 3 dots, mono 11 typing YAML), radius 8 (guess)
  row B: 3 cells px56 pt32 pb44: 327x161 light panel (dirty-cream, 1px border, radius 10 (guess)) + paragraph
  row C: grid-cols-[1fr_2fr]: text pl56 "Observability" 18/700 + paragraph + "Read more →" | chart collage 878x350 (yellow bars, tables, big numbers 1262 / 4790)
```
Row A bullets: "Faster deployments with automated CI/CD pipelines." "Modern DX for strong developer productivity." "Use AI to accelerate your development team across the entire workflow."
Row B: "Configurator. Automate configuration and all models…" (`npx @saleor/configurator@latest start`) · "Delegation. Extend Saleor's default flows through external services with synchronous webhooks." · "Dynamic Models. Adapt data structures on the fly…"

### 2.12 ComposableAPI (y7124, h821)
Zig-zag dashed outline steps across the 3 columns.
```
col1 top: h2 "Future-proof your commerce with composable API" (p32 pl56); p.lead "Integrate anything, adapt to everything. … expressive API and 160+ webhooks."
col2/col3 top: visuals 300x345 (dashboard mount-points diagram) and 390x345 (dark + light code windows overlapped)
col2: "Dashboard UI Extensions. Plug in your own UI with 45+ flexible mount points…" + "Read more →"
col3: "Control payloads. …" + "Add filters. …"
bottom row: col1 GraphQL wheel 200x200 + "Query smarter. …" | col2 "Tech agnostic. …" | col3 5x2 grayscale tech logos (32px, gap 32x24)
```

### 2.13 MadeToMeasure dark band (y7945, h398; black block at y8001, h342, full 1320)
```
div.mt-14.bg-[#161819] lg:grid-cols-[2fr_1fr]
  left p40: mono upper 11 white/50 "Commerce infrastructure, made-to-measure"; h3 30px "Live in thirty days." / "Code is yours."(white/50);
     p 15/24 white/70 "Fixed one-month window. Engineering fees rebate as credits after launch.";
     dl mono 11 upper white/60, 4px dots, gap 24: "30-day go-live" "100% rebated fees" "Cancel before go-live";
     white button "See the made-to-measure path →" + mono upper link "Book a 30-min intro" (gap 16, mt 24)
  figure border-l dashed white/20 p40: “ white/40; quote 18/36 white/90; "Ivaylo B. Gatev, CEO & Co-Founder" + white logo, right aligned
```
Quote: "You and your team have been outstanding! We really appreciate your help through the process and your willingness to include as many engineers as needed."

### 2.14 FadeOut (y8343, h128): empty 3-col grid; vertical lines `linear-gradient(to top, transparent, #ebebeb)`.

### 2.15 Footer (y8471, h598): see 3.6.

## 3. Signature treatments

### 3.1 Numbered tabs 01-04
`li.flex.items-center.gap-4.p-2.rounded-[6px].border-2.w-fit.cursor-pointer.transition`; h ~41, stacked with 8px gap.
Number: Geist Mono 14/400, left. Label: Geist 14/600.
Active: transparent bg, border `#161819`, ink `#161819`. Inactive: bg + border `#f5f4ed`, text `#4a4947`, hover text black.

### 3.2 Announcement pill (it is above the H1, NOT above the nav)
h24 full-round; 1.5px gradient ring (gradient above) > white inner pill px8 > "VISION" Mono 12/700 +0.3px uppercase with the same gradient clipped to text. Followed (gap 8) by Mono 12 underline-on-hover "Three ways to build commerce →" (arrow slides 8px on hover, .3s).
Animates in `.8s cubic-bezier(.22,1,.36,1)`: opacity 0 + blur 4px to clear. A second variant exists (hidden): 2px ink outline pill "ANNOUNCEMENT".
The thing in the nav is the black "Pulse" badge (2.1).

### 3.3 Hero data widget
Not a card: it is the two dashed rails of 2.3. Mono only; label 14 `#4a4947`, value 18/700 ink, groups split by 1px dashed, padding 16/32.
Background waves: SVG `<pattern width=64 height=20 patternTransform="rotate(-24)"><path d="M0 10 C11.6 2 20.4 2 32 10 S52.4 18 64 10" stroke="currentColor" fill="none"/>`; color `oklch(.42 .06 268)`, opacity .13, mask `linear-gradient(#000 6%,#000 16%,transparent 48%)`, md+ only.

### 3.4 Tarot cards
238x357 (280x420 x 0.85), ratio 2:3, radius 16, thin 1px black outline + rope frame drawn inside the SVG art; no shadow. 4 visible at xl, gap 48, right aligned; below 1280 it is a carousel (gap 16) with two 32px square outline prev/next buttons bottom right.
Hover flip: container perspective 1000px; `.card-inner {transition: transform .7s}`; `.card:hover .card-inner{transform:rotateY(-180deg)}`; faces absolute, backface hidden. Back: `#161819`, 2px black, p24, centred; title Graduate 24/30 white; body Mono 14/17.5 500 `#ebebeb`. CTA card does not flip (opacity .98 to 1); its face is bg `#fffdf0`-ish (guess) with 124x37 black button.

### 3.5 Chips / badges
- Tab chip: see 3.1. Case-study tag: see 2.4.
- NEW/BETA: bg `#fde68a`, full round, px8 py2, 8px 700 uppercase ink, 1px inset ring amber-200 `#fee685`.
- Feature-diagram chips (inside art): white, 1px ink, full round, Mono 11.

### 3.6 Footer
`footer.bg-white.border-t(#e5e7eb) > div.max-w-[1320px].flex.flex-wrap.gap-16(64).px-8.py-16`; 5 link columns (flex-1, min-w-fit) + badge column (ml-auto).
Headings uppercase 14/600 `#161a1e`; list mt16, 8px spacing, links 14/24 `#59636d`.
Columns: PRODUCT (Built for AI, Merchandising, Promotions, Operations, Development, Checkout API, Extensions, Headless) · RESOURCES (Made-to-Measure Commerce, Decomposable, Composable, Headless Commerce, Open Source Platform Comparison, Commerce as Code, Global Commerce, B2B, Marketplace, Case Studies & Examples, Partners) · DEVELOPERS (API Documentation, Status Page, Open source, Community: Discord, Tech Blog) · COMPARISONS (2 links, then Shopify / BigCommerce / Magento groups: 16px icon + 14/500 name, sub-links indented 22px) · COMPANY (Contact us, Careers, Blog).
Compliance: stacked, gap 16: ~48x40 black mark (PCI) / 40px black circle seal (SOC2, GDPR) + Mono 14/500 label.
Bottom row: left 14px gray-600 "Manage Cookies Settings · © Copyright 2018 - 2026 Saleor Commerce · Terms of use · Privacy policy"; right 24px gray icons GitHub, Discord, X, LinkedIn (gap 24).

## 4. Motion (from CSS)
- H1 `fade-up .6s ease-out` (opacity 0, translateY 20px), delay 100ms.
- Lead words: each `.42s cubic-bezier(.22,1,.36,1)` from translateY(4px), stagger 32ms starting 320ms. One word is a typewriter rotator (chars .12s) with blinking 1.5px caret (1.06s).
- "This is how": `<details>`; 1.2em sparkle icon (idle twinkle 2.6-3.6s), 2px gradient underline flowing 7s linear (`#0c4a6e,#7e22ce,#dc2626,#f97316,#f59e0b` mirrored, 200% wide); sparkle rotates 90deg + scale 1.12 on hover (.6s cubic-bezier(.34,1.56,.64,1)). Opens a second staggered sentence: "We migrate you off your current commerce software, build your storefront and customization with you, run it…"
- Nav link hover: bg `#fde68a` 50%.
- Manifesto gradient drift 8s; hover border gray-200.

## 5. Responsive (from 390 screenshot + classes)
md(768) turns on the multi-column grid; lg(1024) Vision pill + nav badge; xl(1280) tarot row + snapshot overlay. Mobile: single column inside 16px margins, hero rails hidden, logos 2x3, tabs become accordion, tarot carousel, stats stack with 1px horizontal lines.

## 6. Open questions / not observed
- Hero ship is a `<canvas>` (160x249): its animation logic/interaction was not inspected. Looks like a slowly rocking/rotating 3D-style ship over a black diamond shadow (guess).
- Whether tabs auto-advance; desktop panel transition timing.
- Hover states for buttons beyond class intent (primary = 90% opacity bg), dropdowns/context menu on logo, mobile menu drawer.
- "This is how" expanded layout and any scroll-linked effects were not captured.
- Terminal/code-panel radii and tarot CTA face colour are guesses.
- Live numbers (API calls, stars, releases) change between visits.
