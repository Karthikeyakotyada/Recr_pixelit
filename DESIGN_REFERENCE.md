# PixelIT Recruitments — Design Reference (Phase 0 Audit)

## Source of Truth
- **Live Production Site (Primary Design Authority)**: `https://pixelitregistrations.vercel.app/`
  - Assets audited directly: `index.html`, `/assets/index-BU2gTsS1.css`, `/assets/index-DjK64TxZ.js`, `/assets/Home-B5Vv3E2Z.js`, `/assets/Register-CiIEeRKY.js`, `/assets/VerifyStatus-Cn7Uy4_C.js`, `/assets/AdminDashboard-DfyKvzMX.js`, and `/logo.jpeg`.
- **GitHub Reference Note**: `https://github.com/KarthikeyaKotyada/hcms_hybrid` contains **ORVIXFLOW** (a Hackathon Evaluation Management System using a Spider-Man red/cyan theme), which is a different visual theme from the live PixelIT Registrations platform. Per the strict rule that **PixelIT Registrations is the single source of truth**, PixelIT Recruitments faithfully inherits the live `pixelitregistrations.vercel.app` visual identity.

---

## 1. Color Palette & Surfaces
| Token | Value | Usage |
|---|---|---|
| Base Canvas | `#030305` / `#040406` / `#09090b` | Root dark background, splash screen, scrollbar track |
| Backdrop Veil | `rgba(10, 10, 10, 0.70)` + `backdrop-blur-sm` | Over dark cosmic ambient layer |
| Glass Panel | `rgba(255, 255, 255, 0.035)` (`#ffffff09`) | Hero pills, department cards, admin panels |
| Glass Panel Border | `rgba(255, 255, 255, 0.05)` (`#ffffff0d`) & `zinc-800` | Hairline glass borders |
| Glass Panel Hover | `rgba(255, 255, 255, 0.06)` / `border-indigo-500/50` | Elevated card hover with indigo ambient glow |
| Border Gradient Glow | `linear-gradient(135deg, #ffffff40, #6366f159, #ec489926, #ffffff0d)` | Featured pills, auth card, hero highlights |
| Primary Brand Gradient | `from-indigo-600 via-purple-500 to-blue-600` | Primary glow-bordered buttons & CTAs |
| Headline Gradient | `from-indigo-300 via-purple-300 to-pink-300` | Hero highlighted phrase |
| Progress Gradient | `from-indigo-500 to-emerald-400` | Step/vacancy progress bars |
| Primary Text | `#f4f4f5` (`zinc-100`) / `#ffffff` | Headings & primary body |
| Secondary Text | `#a1a1aa` (`zinc-400`) / `#d4d4d8` (`zinc-300`) | Supporting descriptions |
| Muted Text | `#71717a` (`zinc-500`) | Footer metadata, helper hints |
| Track / Skill Accent | `text-cyan-300` on `bg-zinc-950 border-zinc-800` | Tags, skill chips, department tracks |
| Success | `emerald-950/70`, `text-emerald-300`, `border-emerald-800/50` | Applications Open, Selected |
| Warning | `amber-950/70`, `text-amber-300`, `border-amber-800/50` | Closing Soon, Waitlisted |
| Danger | `red-950/70`, `text-red-300`, `border-red-800/50`, `#f43f5e` | Closed, Not Selected, form errors |
| Info / Restricted | `indigo-500/10`, `text-indigo-300`, `border-indigo-500/20` | Section pills, Under Review, Admin badge |

## 2. Typography
- **Primary Sans / Display**: `Plus Jakarta Sans`, `Inter`, `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  - Hero `h1`: `text-4xl sm:text-6xl md:text-7xl font-black tracking-tight leading-[1.05]`
  - Section `h2`: `text-2xl sm:text-3xl font-black uppercase tracking-tight font-mono`
  - Card `h3`: `text-xl font-extrabold tracking-tight font-mono uppercase`
  - Body: `text-sm sm:text-base text-zinc-300 leading-relaxed`
- **Monospace**: `JetBrains Mono`, `Fira Code`, monospace
  - Used for section labels, uppercase headings, badges, Application Reference IDs, register numbers, buttons, form labels, and table metadata.

## 3. Logo & Branding
- Authentic circular globe logo copied from `pixelitregistrations.vercel.app/logo.jpeg` (`PIXELIT — CONNECTING TO CREATE`).
- Rendered in `w-8 h-8 rounded-full overflow-hidden border border-zinc-700/80 p-0.5 bg-zinc-900` beside bold white `PIXELIT` wordmark.
- Organization context: Kalasalingam Academy of Research and Education, Virudhunagar (`pixelitkalasalingam@gmail.com`, `+91 7032042390`).

## 4. Layout & Core Components
- **Header/Navbar**: Sticky `h-16 bg-black/50 backdrop-blur-md border-b border-white/10`. Contains logo, clean public nav links (`Home`, `About`, `Departments`, `Process`, `FAQ`, `Track`), and signature gradient-bordered `Apply Now` button. Collapses smoothly into an accessible mobile drawer below `lg`.
- **GlowButton (Primary CTA)**: Rounded-xl wrapper containing blurred + crisp `from-indigo-600 via-purple-500 to-blue-600` gradient borders with dark `bg-zinc-950/90` inner button surface.
- **Cards**: `rounded-3xl glass-panel border border-zinc-800 hover:border-indigo-500/50 transition-all shadow-xl`. Enhanced with subtle React Bits `SpotlightCard` radial hover glow.
- **Form Inputs**: `.minimal-input` (`bg-white/[0.03] border border-white/[0.12] rounded-xl text-zinc-100`), indigo focus ring (`#818cf8` border + `#6366f159` halo), `.minimal-input-error` (`#f43f5e`) with `.shake-invalid` animation, `.minimal-input-valid` (`#10b981`). Custom dark dropdown chevron for `<select>`.
- **Footer**: `border-t border-zinc-800/80 bg-transparent text-zinc-400 text-xs`. Left brand summary, right Helpdesk + social links, bottom copyright strip.
- **Background & Subtle Enhancements**:
  - Ambient radial indigo/purple/pink aurora layer (respects `prefers-reduced-motion`).
  - Subtle `24px` dot-grid texture matching the PixelIT splash screen (`rgba(255,255,255,0.06)`).
  - Controlled Framer Motion transitions (`ease: [0.16, 1, 0.3, 1]`).
- **Scrollbars**: Slim `6px` dark scrollbar (`#030305` track, `#27272a` thumb).
- **Responsive Design**: Fluid `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` containers, mobile-first grids, `min-h-[44px]` touch targets on interactive controls.
