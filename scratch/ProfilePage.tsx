// ProfilePage.tsx — React + lucide-react. Styling is plain CSS (injected below), so NO Tailwind is required.
// Fonts (Inter + Playfair Display) load automatically from Google Fonts.

import { useRef, useState } from "react";
import { Award, Scissors, Heart, Globe, ShoppingBag, Star, Users, Package,
  ShieldCheck, Activity, MapPin, Play, Pause, Volume2, MessageCircle } from "lucide-react";

/* ───────────── 1. DATA MODEL ─────────────
   Every role uses the SAME shape. A section renders only if its data exists,
   so artisan / customer / user / admin pages differ by data, not by code. */

export type Role = "artisan" | "customer" | "user" | "admin";
type IconKey = keyof typeof ICONS;

export interface Profile {
  id: string;
  role: Role;
  badge: string;                 // "MEET YOUR MAKER"
  eyebrow: string;               // "MKENYA ASILI ARTISAN"
  name: string;
  location?: string;
  heroImage: string;
  stats: { icon: IconKey; value: string; label: string }[];
  highlight?: { icon: IconKey; label: string; text: string };   // "Craft specialisation"
  quote?: { heading: string; text: string; author: string };    // "In their own words"
  video?: { title: string; subtitle: string; src: string; poster?: string; community?: string; duration?: string; caption?: string };
  list?: { title: string; items: string[] };                    // "Traditional techniques"
  impact?: { title: string; intro: string; bullets: string[]; cta: { label: string; to: string } };
}

const ICONS = { award: Award, scissors: Scissors, heart: Heart, globe: Globe, bag: ShoppingBag,
  star: Star, users: Users, package: Package, shield: ShieldCheck, activity: Activity };

/* ───────────── 2. SAMPLE DATA (replace with your API / DB rows) ───────────── */

export const PROFILES: Profile[] = [
  {
    id: "MB001", role: "artisan", badge: "MEET YOUR MAKER", eyebrow: "MKENYA ASILI ARTISAN",
    name: "Naisula Sankei", location: "Kajiado County, Rift Valley, Kenya",
    heroImage: "/img/naisula.jpg",
    stats: [
      { icon: "award", value: "23", label: "YEARS" },
      { icon: "scissors", value: "500+", label: "PIECES" },
      { icon: "heart", value: "25", label: "COUNTRIES" },
    ],
    highlight: { icon: "scissors", label: "CRAFT SPECIALISATION", text: "Maasai Ceremonial Beadwork & Warrior Adornments" },
    quote: {
      heading: "IN THEIR OWN WORDS",
      text: "I learned beadwork from my grandmother when I was seven years old. Each bracelet I create carries the wisdom of generations. Through this work, I support my three children's education and keep our traditions alive for future generations.",
      author: "Naisula Sankei",
    },
    video: { title: "Meet Your Maker", subtitle: "45-second artisan story", src: "/video/naisula.mp4", poster: "/img/naisula.jpg", community: "Maasai Community", duration: "0:45",
      caption: "Naisula Sankei shares the tradition of Maasai ceremonial beadwork & warrior adornments and what it means to their community. · Swahili with English subtitles (coming soon)" },
    list: { title: "Traditional Techniques", items: [
      "Traditional wire-strung seed beading", "Maasai geometric pattern sequencing",
      "Multi-strand tension weaving", "Natural dye preparation"] },
    impact: { title: "Your Purchase Matters",
      intro: "By choosing this bracelet, you directly support Naisula Sankei and the Maasai Community.",
      bullets: ["Funds education for artisan families", "Preserves traditional beadwork techniques",
        "Creates sustainable rural income", "Shares Kenyan culture with the world"],
      cta: { label: "See your impact", to: "/impact" } },
  },
  {
    id: "SB002", role: "artisan", badge: "MEET YOUR MAKER", eyebrow: "MKENYA ASILI ARTISAN",
    name: "Lpetun Lekutwa", location: "Samburu County, Kenya", heroImage: "/img/lpetun.jpg",
    stats: [{ icon: "award", value: "18", label: "YEARS" }, { icon: "scissors", value: "300+", label: "PIECES" }, { icon: "heart", value: "14", label: "COUNTRIES" }],
    highlight: { icon: "scissors", label: "CRAFT SPECIALISATION", text: "Samburu Landscape Beadwork & Pastoral Adornments" },
    quote: { heading: "IN THEIR OWN WORDS", author: "Lpetun Lekutwa",
      text: "Growing up in the northern desert, I watched the sun paint the sky each morning with magnificent colours. I translate these moments into beadwork, creating pieces that carry the spirit of our ancestral lands. My craft provides for my family and preserves our Samburu heritage." },
    video: { title: "Meet Your Maker", subtitle: "45-second artisan story", src: "/video/lpetun.mp4", poster: "/img/lpetun.jpg", community: "Samburu Community", duration: "0:45" },
    list: { title: "Traditional Techniques", items: ["Samburu flat-weave collar technique", "Gradient colour transition beading", "Layered strand suspension", "Cattle-hide backing preparation"] },
    impact: { title: "Your Purchase Matters", intro: "By choosing this bracelet, you directly support Lpetun Lekutwa and the Samburu Community.",
      bullets: ["Funds education for artisan families", "Preserves traditional beadwork techniques", "Creates sustainable rural income", "Shares Kenyan culture with the world"],
      cta: { label: "See your impact", to: "/impact" } },
  },
  {
    id: "C100", role: "customer", badge: "MEMBER", eyebrow: "MKENYA ASILI CUSTOMER",
    name: "Amina Otieno", location: "Nairobi, Kenya", heroImage: "/img/amina.jpg",
    stats: [{ icon: "bag", value: "12", label: "ORDERS" }, { icon: "users", value: "7", label: "ARTISANS" }, { icon: "star", value: "2,400", label: "POINTS" }],
    highlight: { icon: "heart", label: "FAVOURITE CRAFT", text: "Maasai Beaded Bracelets" },
    list: { title: "Recent Orders", items: ["Maasai Warrior Bracelet — Naisula", "Samburu Collar — Lpetun", "Kiondo Basket — Wanjiru"] },
    impact: { title: "Your Impact", intro: "Your purchases have supported 7 artisan families.",
      bullets: ["3 children's school fees funded", "12 craft techniques preserved", "5 communities supported"],
      cta: { label: "View rewards", to: "/rewards" } },
  },
  {
    id: "A001", role: "admin", badge: "ADMIN", eyebrow: "MKENYA ASILI TEAM",
    name: "Wanjiku Kamau", location: "Head Office, Nairobi", heroImage: "/img/admin.jpg",
    stats: [{ icon: "package", value: "48", label: "PENDING" }, { icon: "users", value: "126", label: "ARTISANS" }, { icon: "activity", value: "99%", label: "UPTIME" }],
    highlight: { icon: "shield", label: "ACCESS LEVEL", text: "Super Admin — full platform access" },
    list: { title: "Admin Tasks", items: ["Approve new artisan profiles", "Review flagged orders", "Publish artisan story videos", "Export monthly impact report"] },
  },
];

/* ───────────── 3. STYLES (plain CSS — no Tailwind needed) ───────────── */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:ital,wght@0,500;0,600;1,400&display=swap');
.mk{--maroon:#7B1325;--amber:#F59E0B;--cream:#FFFBEB;background:var(--cream);min-height:100vh;font-family:Inter,system-ui,sans-serif;color:#1f2937;padding-bottom:96px}
.mk *{box-sizing:border-box}
.mk .serif{font-family:'Playfair Display',Georgia,serif}
.mk-wrap{max-width:440px;margin:0 auto}
.mk-switch{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;background:#111827;padding:8px}
.mk-switch button{border:0;border-radius:999px;padding:5px 12px;font-size:12px;background:transparent;color:rgba(255,255,255,.7);cursor:pointer;text-transform:capitalize}
.mk-switch button.on{background:#fff;color:#111827}
.mk-head{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.96);border-bottom:1px solid #eee;padding:12px 0;text-align:center}
.mk-back{position:absolute;left:16px;top:50%;transform:translateY(-50%);border:0;background:none;color:var(--maroon);font-size:13px;cursor:pointer}
.mk-brand{font-size:17px;font-weight:600;color:var(--maroon);line-height:1.1}
.mk-tag{font-size:9px;letter-spacing:.2em;color:#B45309}
.mk-hero{position:relative;height:420px;overflow:hidden;background:linear-gradient(135deg,#7B1325,#B45309)}
.mk-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mk-badge{position:absolute;left:12px;top:12px;background:var(--amber);color:#fff;font-size:10px;font-weight:600;letter-spacing:.08em;padding:4px 12px;border-radius:999px}
.mk-heroText{position:absolute;left:0;right:0;bottom:0;padding:64px 16px 56px;color:#fff;background:linear-gradient(to top,rgba(0,0,0,.8),transparent)}
.mk-eyebrow{font-size:10px;font-weight:600;letter-spacing:.2em;color:var(--amber);margin:0}
.mk-name{font-size:30px;line-height:1.15;margin:4px 0 0;font-weight:500}
.mk-loc{display:flex;align-items:center;gap:4px;font-size:12px;margin:6px 0 0;color:rgba(255,255,255,.92)}
.mk-body{padding:0 12px;display:flex;flex-direction:column;gap:16px}
.mk-stats{margin-top:-44px;position:relative;z-index:2;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:0 12px}
.mk-stat{background:#fff;border-radius:16px;box-shadow:0 4px 14px rgba(0,0,0,.08);padding:20px 4px;display:flex;flex-direction:column;align-items:center}
.mk-stat b{font-size:22px;margin-top:12px;color:var(--maroon);font-weight:600}
.mk-stat span{font-size:10px;letter-spacing:.14em;color:#9ca3af;margin-top:8px}
.mk-hl{display:flex;gap:12px;align-items:center;background:#FEFCE8;border:1px solid #FEF3C7;border-radius:16px;padding:12px}
.mk-hlIcon{width:32px;height:32px;border-radius:8px;background:#FDE68A;display:grid;place-items:center;flex:none}
.mk-hl small{display:block;font-size:10px;font-weight:600;letter-spacing:.08em;color:#B45309}
.mk-hl p{margin:2px 0 0;font-size:14px;font-weight:500;color:#111827}
.mk-card{background:#fff;border-radius:16px;box-shadow:0 2px 10px rgba(0,0,0,.05);padding:20px}
.mk-label{font-size:10px;letter-spacing:.14em;color:#9ca3af;margin:0 0 12px}
.mk-quote{margin:0;border-left:4px solid var(--amber);padding-left:12px;font-size:15px;font-style:italic;line-height:1.6;color:#374151}
.mk-author{margin:16px 0 0;font-size:12px;font-weight:500;color:var(--maroon)}
.mk-vhead{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.mk-vicon{width:24px;height:24px;border-radius:50%;background:#FFE4E6;display:grid;place-items:center}
.mk-vhead h2{margin:0;font-size:18px;line-height:1;color:var(--maroon);font-weight:500}
.mk-vhead p{margin:2px 0 0;font-size:10px;color:#9ca3af}
.mk-video{position:relative;width:100%;aspect-ratio:4/3;border-radius:16px;overflow:hidden;background:linear-gradient(135deg,#3b0d14,#7a3a12)}
.mk-video img,.mk-video video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mk-wash{position:absolute;inset:0;background:rgba(0,0,0,.55)}
.mk-vtitle{position:absolute;left:0;right:0;top:16px;text-align:center;color:#fff}
.mk-vtitle i{font-style:normal;display:block;font-size:9px;font-weight:600;letter-spacing:.2em;color:var(--amber)}
.mk-vtitle b{display:block;margin-top:4px;font-size:14px}
.mk-vtitle span{font-size:10px;color:rgba(255,255,255,.7)}
.mk-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border:0;background:none;color:#fff;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer}
.mk-play .c{width:64px;height:64px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.mk-play em{font-style:normal;font-size:11px;font-weight:500}
.mk-live{position:absolute;left:12px;top:12px;background:#dc2626;color:#fff;font-size:9px;font-weight:600;padding:2px 8px;border-radius:999px}
.mk-bar{position:absolute;left:0;right:0;bottom:0;padding:32px 12px 8px;color:#fff;background:linear-gradient(to top,rgba(0,0,0,.8),transparent)}
.mk-prog{height:4px;border-radius:4px;background:rgba(255,255,255,.3);margin-bottom:8px}
.mk-prog div{height:4px;border-radius:4px;background:var(--amber)}
.mk-ctl{display:flex;align-items:center;gap:8px;font-size:11px}
.mk-ctl button{border:0;background:none;color:#fff;cursor:pointer;display:flex;padding:0}
.mk-ctl .r{margin-left:auto;font-size:9px;letter-spacing:.14em;color:rgba(255,255,255,.6)}
.mk-cap{margin:8px 0 0;font-size:10px;line-height:1.4;color:#9ca3af}
.mk-card h2{margin:0 0 16px;font-size:18px;font-weight:500;color:var(--maroon)}
.mk-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.mk-list li{display:flex;align-items:center;gap:12px;font-size:14px;color:#374151}
.mk-list li span{width:24px;height:24px;border-radius:50%;background:var(--maroon);color:#fff;font-size:11px;display:grid;place-items:center;flex:none}
.mk-impact{border-radius:16px;padding:24px;color:#fff;background:linear-gradient(135deg,#7B1325,#6B2A14)}
.mk-impact h2{margin:0 0 16px;font-size:20px;font-weight:500}
.mk-impact p{margin:0 0 16px;font-size:14px;color:rgba(255,255,255,.85)}
.mk-impact ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:12px}
.mk-impact li{display:flex;align-items:center;gap:8px}
.mk-impact li:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--amber);flex:none}
.mk-impact a{display:inline-block;margin-top:24px;background:#fff;color:var(--maroon);font-size:12px;font-weight:600;padding:8px 20px;border-radius:8px;text-decoration:none}
`;

/* ───────────── 4. SECTIONS ───────────── */

function Hero({ p }: { p: Profile }) {
  return (
    <div className="mk-hero">
      <img src={p.heroImage} alt={p.name} onError={(e) => { e.currentTarget.style.display = "none"; }} />
      <span className="mk-badge">{p.badge}</span>
      <div className="mk-heroText">
        <p className="mk-eyebrow">{p.eyebrow}</p>
        <h1 className="mk-name serif">{p.name}</h1>
        {p.location && <p className="mk-loc"><MapPin size={12} color="#F59E0B" />{p.location}</p>}
      </div>
    </div>
  );
}

function Stats({ items }: { items: Profile["stats"] }) {
  return (
    <div className="mk-stats">
      {items.map(({ icon, value, label }) => {
        const Icon = ICONS[icon];
        return (
          <div key={label} className="mk-stat">
            <Icon size={16} color="#F59E0B" />
            <b className="serif">{value}</b>
            <span>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function Highlight({ h }: { h: NonNullable<Profile["highlight"]> }) {
  const Icon = ICONS[h.icon];
  return (
    <div className="mk-hl">
      <span className="mk-hlIcon"><Icon size={16} color="#F59E0B" /></span>
      <div><small>{h.label}</small><p>{h.text}</p></div>
    </div>
  );
}

function Quote({ q }: { q: NonNullable<Profile["quote"]> }) {
  return (
    <div className="mk-card">
      <p className="mk-label">{q.heading}</p>
      <blockquote className="mk-quote serif">“{q.text}”</blockquote>
      <p className="mk-author">— {q.author}</p>
    </div>
  );
}

function VideoCard({ v, name }: { v: NonNullable<Profile["video"]>; name: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false); // false = poster state with big play button
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [muted, setMuted] = useState(false);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const total = dur ? fmt(dur) : v.duration ?? "0:45";
  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) { setStarted(true); el.play().catch(() => {}); } else el.pause();
  };
  return (
    <section>
      <div className="mk-vhead">
        <span className="mk-vicon"><MessageCircle size={12} color="#f43f5e" /></span>
        <div><h2 className="serif">{v.title}</h2><p>{v.subtitle}</p></div>
      </div>

      <div className="mk-video">
        {v.poster && <img src={v.poster} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
        <video ref={ref} src={v.src} playsInline muted={muted} onClick={toggle}
          style={{ opacity: started ? 1 : 0 }}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setStarted(false)}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />

        {!started && (
          <>
            <div className="mk-wash" />
            <div className="mk-vtitle">
              <i>MEET YOUR MAKER</i><b>{name}</b>{v.community && <span>{v.community}</span>}
            </div>
            <button className="mk-play" onClick={toggle} aria-label={`Play video, ${total}`}>
              <span className="c"><Play size={26} fill="#7B1325" color="#7B1325" style={{ marginLeft: 3 }} /></span>
              <em>Play · {total}</em>
            </button>
          </>
        )}

        {playing && <span className="mk-live">● PLAYING</span>}

        <div className="mk-bar">
          <div className="mk-prog"><div style={{ width: `${dur ? (t / dur) * 100 : 0}%` }} /></div>
          <div className="mk-ctl">
            <button onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>
            <span>{fmt(t)} / {total}</span>
            <span className="r">{playing ? "TAP TO PAUSE" : "ARTISAN STORY"}</span>
            <button onClick={() => setMuted(!muted)} aria-label={muted ? "Unmute" : "Mute"}><Volume2 size={14} /></button>
          </div>
        </div>
      </div>
      {v.caption && <p className="mk-cap">{v.caption}</p>}
    </section>
  );
}

function NumberedList({ l }: { l: NonNullable<Profile["list"]> }) {
  return (
    <div className="mk-card">
      <h2 className="serif">{l.title}</h2>
      <ol className="mk-list">
        {l.items.map((it, i) => <li key={it}><span>{i + 1}</span>{it}</li>)}
      </ol>
    </div>
  );
}

function Impact({ i }: { i: NonNullable<Profile["impact"]> }) {
  return (
    <div className="mk-impact">
      <h2 className="serif">{i.title}</h2>
      <p>{i.intro}</p>
      <ul>{i.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
      <a href={i.cta.to}>{i.cta.label}</a>
    </div>
  );
}

/* ───────────── 5. THE PAGE ───────────── */

export function ProfileView({ profile }: { profile?: Profile }) {
  if (!profile) return <p style={{ padding: 24, textAlign: "center", color: "#6b7280" }}>Profile not found</p>;
  return (
    <div className="mk">
      <style>{CSS}</style>
      <header className="mk-head">
        <button className="mk-back" onClick={() => history.back()}>← Back</button>
        <div className="mk-brand serif">Mkenya Asili</div>
        <div className="mk-tag">CARRY THE CULTURE</div>
      </header>
      <div className="mk-wrap">
        <Hero p={profile} />
        <Stats items={profile.stats} />
        <div className="mk-body" style={{ marginTop: 16 }}>
          {profile.highlight && <Highlight h={profile.highlight} />}
          {profile.quote && <Quote q={profile.quote} />}
          {profile.video && <VideoCard v={profile.video} name={profile.name} />}
          {profile.list && <NumberedList l={profile.list} />}
          {profile.impact && <Impact i={profile.impact} />}
        </div>
      </div>
    </div>
  );
}

/* Default export: works with no props and shows a role switcher for previewing.
   In your real app render <ProfileView profile={...} /> from a route (see bottom). */
export default function ProfilePage({ profile }: { profile?: Profile }) {
  const [id, setId] = useState(profile?.id ?? PROFILES[0].id);
  const current = profile ?? PROFILES.find((p) => p.id === id);
  return (
    <div>
      {!profile && (
        <div className="mk-switch">
          <style>{CSS}</style>
          {PROFILES.map((p) => (
            <button key={p.id} className={id === p.id ? "on" : ""} onClick={() => setId(p.id)}>
              {p.role} · {p.name.split(" ")[0]}
            </button>
          ))}
        </div>
      )}
      <ProfileView profile={current} />
    </div>
  );
}

/* ───────────── 6. ROUTING EXAMPLE (react-router) ─────────────
   <Route path="/:role/:id" element={<ProfileRoute />} />

   function ProfileRoute() {
     const { id } = useParams();
     const profile = PROFILES.find((p) => p.id === id);   // or fetch(`/api/profiles/${id}`)
     return <ProfileView profile={profile} />;
   }
*/
