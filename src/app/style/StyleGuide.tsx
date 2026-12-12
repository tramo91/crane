"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { Diorama } from "@/components/crane/Diorama";
import { OrigamiCrane, type CraneStage } from "@/components/crane/OrigamiCrane";
import { TicketStub } from "@/components/crane/TicketStub";
import "@/styles/styleguide.css";

/* ---- A flat arena with 12 sectors: 5 lower stands (A–E), 5 upper (F–J), 2 floor blocks. ---- */
const CX = 150, CY = 96;
const at = (rx: number, ry: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(CX + rx * Math.cos(a)).toFixed(1)} ${(CY + ry * Math.sin(a)).toFixed(1)}`;
};
/** A wedge of the horseshoe between two ellipses. Index 0 is on the left of the stage, 4 on the right. */
function wedge(i: number, inner: [number, number], outer: [number, number]) {
  const a0 = 205 - (i + 1) * 46 + 1.2, a1 = 205 - i * 46 - 1.2;
  return `M${at(outer[0], outer[1], a0)} A${outer[0]} ${outer[1]} 0 0 1 ${at(outer[0], outer[1], a1)} L${at(inner[0], inner[1], a1)} A${inner[0]} ${inner[1]} 0 0 0 ${at(inner[0], inner[1], a0)}Z`;
}
const LOW: [[number, number], [number, number]] = [[60, 74], [97, 110]];
const HIGH: [[number, number], [number, number]] = [[102, 115], [140, 152]];
const mid = (i: number, ring: typeof LOW) => {
  const a = ((205 - (i + 0.5) * 46) * Math.PI) / 180;
  const rx = (ring[0][0] + ring[1][0]) / 2, ry = (ring[0][1] + ring[1][1]) / 2;
  return { x: Math.round(CX + rx * Math.cos(a)), y: Math.round(CY + ry * Math.sin(a)) };
};

function ArenaMap({ on, sold, seats }: { on?: string; sold?: string; seats?: boolean }) {
  const cls = (id: string, extra = "") =>
    ["seatmap__sector", extra, id === on ? "is-on" : "", id === sold ? "is-sold" : ""].filter(Boolean).join(" ");
  const label = (id: string) => ["seatmap__label", id === on ? "seatmap__label--on" : "", id === sold ? "seatmap__label--sold" : ""].filter(Boolean).join(" ");
  const stands = "ABCDEFGHIJ".split("");
  return (
    <svg className="seatmap" viewBox="0 0 300 270" preserveAspectRatio="none" role="img" aria-label={`Arena map${on ? `, sector ${on} highlighted` : ""}`}>
      {stands.map((id, k) => (
        <path key={id} className={cls(id)} d={wedge(k % 5, ...(k < 5 ? LOW : HIGH))} />
      ))}
      <rect className={cls("P1", "seatmap__sector--floor")} x="112" y="50" width="76" height="46" rx="3" />
      <rect className={cls("P2", "seatmap__sector--floor")} x="112" y="104" width="76" height="40" rx="3" />
      <rect className="seatmap__stage" x="96" y="10" width="108" height="24" rx="3" />
      {seats ? null : <text className="seatmap__label seatmap__label--stage" x="150" y="22">STAGE</text>}
      {stands.map((id, k) => {
        const p = mid(k % 5, k < 5 ? LOW : HIGH);
        return <text key={id} className={label(id)} x={p.x} y={p.y}>{id}</text>;
      })}
      <text className={label("P1")} x="150" y="73">Floor A</text>
      <text className={label("P2")} x="150" y="124">Floor B</text>
      {seats ? (
        <>
          <circle className="seatmap__seat" cx="218" cy="96" r="3.2" />
          <circle className="seatmap__seat" cx="240" cy="96" r="3.2" />
        </>
      ) : null}
    </svg>
  );
}

const PARTY = ["2 adults", "+ child", "+ wheelchair"];
const PRIORITIES = ["Stage view", "Sit together", "Price", "Quick exit"];
const STAGE_NAMES = ["Flat sheet", "In half", "Square base", "Bird base", "Neck and tail", "Crane"];
const NAV: [string, string][] = [
  ["m1", "1 · Ticket"], ["m2", "2 · Wish"], ["m3", "3 · Decoder"], ["m4", "4 · Plan B"], ["m5", "5 · Reveal"],
  ["turn", "It's your turn"], ["states", "States"], ["cranes", "Crane, 6 folds"],
];

export function StyleGuide() {
  const [party, setParty] = useState<string[]>(["2 adults"]);
  const [budget, setBudget] = useState(90);
  const [order, setOrder] = useState<string[]>(["Stage view", "Sit together"]);
  const [open, setOpen] = useState(false);
  const [fold, setFold] = useState<CraneStage>(2);
  const reveal = useRef<HTMLDivElement>(null);

  // The map unfolds when it scrolls into view, the way it will when the turn arrives.
  useEffect(() => {
    const el = reveal.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOpen(true), { threshold: 0.9 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <Diorama craneStage={fold}>
      <nav className="sg-nav" aria-label="Style guide">
        {NAV.map(([id, name]) => (
          <a key={id} href={`#${id}`}>{name}</a>
        ))}
      </nav>

      <div className="phone">
        <header className="phone__bar">
          <span className="brand">Crane</span>
          <span className="phone__event">Festival Lumen · Arena Dorsale</span>
          <span className="pips" role="img" aria-label={`Your wish: fold ${fold} of 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <i key={i} className="pip" data-on={i <= fold || undefined} />
            ))}
          </span>
        </header>

        <div className="feed">
          {/* ---------- Moment 1 ---------- */}
          <h2 className="sg-cap" id="m1">Moment 1 · the tear</h2>
          <section className="sheet">
            <div className="sheet__fold" aria-hidden />
            <TicketStub event="Festival Lumen" n={4812} ahead={4811} eta={14} date="Sat 14 June" />
            <p className="say say--lead">While you wait, what would you like?</p>
          </section>

          {/* ---------- Moment 2 ---------- */}
          <h2 className="sg-cap" id="m2">Moment 2 · the wish</h2>
          <p className="wish">We&apos;re 2, max €90 each, we want a good view of the stage and to sit together</p>
          <section className="sheet">
            <div className="sheet__fold" aria-hidden />
            <p className="say say--lead">Here&apos;s what I understood. Fix what&apos;s off.</p>

            <div className="field">
              <div className="field__label">Who&apos;s coming</div>
              <div className="chips" role="group" aria-label="Who's coming">
                {PARTY.map((p, i) => (
                  <button key={p} type="button" className={i ? "chip chip--add" : "chip"} aria-pressed={party.includes(p)} onClick={() => setParty(toggle(party, p))}>
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <div className="field__label">Budget per person</div>
              <div className="range" style={{ "--fill": `${((budget - 40) / 110) * 100}%` } as CSSProperties}>
                <div className="range__value">
                  <small>up to</small>€{budget}
                </div>
                <input type="range" min={40} max={150} step={5} value={budget} onChange={(e) => setBudget(Number(e.target.value))} aria-label="Budget per person" />
                <div className="range__scale">
                  <span>€40</span>
                  <span>€150</span>
                </div>
              </div>
            </div>

            <div className="field">
              <div className="field__label">
                What matters most <span className="field__hint">tap in order</span>
              </div>
              <div className="rank" role="group" aria-label="What matters most">
                {PRIORITIES.map((p) => {
                  const k = order.indexOf(p);
                  return (
                    <button key={p} type="button" className="chip" aria-pressed={k >= 0} onClick={() => setOrder(toggle(order, p))}>
                      <span className="rank__badge">{k >= 0 ? k + 1 : null}</span>
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="actions">
              <button type="button" className="btn-primary">That&apos;s right</button>
              <button type="button" className="btn-quiet">Start over</button>
            </div>
          </section>

          {/* ---------- Moment 3 ---------- */}
          <h2 className="sg-cap" id="m3">Moment 3 · the decoder</h2>
          <p className="wish">What is Tribuna Gold?</p>
          <section className="sheet">
            <div className="sheet__fold" aria-hidden />
            <p className="say say--lead">Front stand, facing the stage.</p>
            <ArenaMap on="C" />
            <div className="field">
              <div className="field__label">
                Ticket types for you <span className="field__hint">2 × up to €90</span>
              </div>
              <table className="decoder">
                <thead>
                  <tr><th>Type</th><th>View</th><th>Each</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Parterre B</strong><small>Standing, behind the mixer</small></td>
                    <td>Fair</td>
                    <td className="decoder__price">69</td>
                  </tr>
                  <tr aria-selected="true">
                    <td><strong>Tribuna Gold</strong><small>Sector C, rows 4–12</small></td>
                    <td>Head-on</td>
                    <td className="decoder__price">89</td>
                  </tr>
                  <tr>
                    <td><strong>Tribuna Laterale</strong><small>Sector E, covered</small></td>
                    <td>From the side</td>
                    <td className="decoder__price">59</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="actions">
              <button type="button" className="btn-primary">Make Gold my plan A</button>
            </div>
          </section>

          {/* ---------- Moment 4 ---------- */}
          <h2 className="sg-cap" id="m4">Moment 4 · plan B</h2>
          <section className="sheet">
            <div className="sheet__fold" aria-hidden />
            <p className="say say--lead">Your plan, decided with a cool head.</p>
            <ol className="ladder">
              <li className="ladder__step" data-state="on">
                <span className="ladder__badge">A</span>
                <div className="ladder__body"><strong>Tribuna Gold</strong><span>2 together · up to €89 each</span></div>
                <span className="ladder__tag">first try</span>
              </li>
              <li className="ladder__step">
                <span className="ladder__badge">B</span>
                <div className="ladder__body"><strong>Tribuna Laterale</strong><span>Covered · 2 together · up to €59</span></div>
              </li>
              <li className="ladder__step">
                <span className="ladder__badge">C</span>
                <div className="ladder__body"><strong>Parterre B</strong><span>Standing · €69</span></div>
              </li>
            </ol>
            <div className="field">
              <div className="field__label">If none is left</div>
              <div className="chips" role="group" aria-label="If none is left">
                <button type="button" className="chip" aria-pressed="true">Tell me at the next drop</button>
                <button type="button" className="chip" aria-pressed="false">Separate seats are fine</button>
              </div>
            </div>
            <div className="actions">
              <button type="button" className="btn-primary">Confirm my plan</button>
            </div>
          </section>

          {/* ---------- Moment 5 ---------- */}
          <h2 className="sg-cap" id="m5">Moment 5 · the reveal</h2>
          <section className="sheet">
            <div className="sheet__fold" aria-hidden />
            <p className="say say--lead">It&apos;s your turn. Two seats, side by side.</p>
            <div className="reveal" data-open={open} ref={reveal}>
              <div className="reveal__fold">
                <div className="reveal__panel">
                  <div className="reveal__slice"><ArenaMap on="E" sold="C" seats /></div>
                  <div className="reveal__panel">
                    <div className="reveal__slice"><ArenaMap on="E" sold="C" seats /></div>
                    <div className="reveal__panel">
                      <div className="reveal__slice"><ArenaMap on="E" sold="C" seats /></div>
                    </div>
                  </div>
                </div>
                <div className="reveal__pop" aria-hidden>
                  <span className="reveal__pin reveal__pin--stage" style={{ left: "50%", top: "9%" }}>STAGE</span>
                  <span className="reveal__pin" style={{ left: "72.7%", top: "33.5%" }}>14</span>
                  <span className="reveal__pin" style={{ left: "80%", top: "33.5%" }}>15</span>
                </div>
              </div>
            </div>
            <ol className="ladder">
              <li className="ladder__step" data-state={open ? "sold" : undefined}>
                <span className="ladder__badge">A</span>
                <div className="ladder__body"><strong>Tribuna Gold</strong><span>Sector C</span></div>
                {open ? <span className="ladder__tag">sold out</span> : null}
              </li>
              <li className="ladder__step" data-state={open ? "on" : undefined}>
                <span className="ladder__badge">B</span>
                <div className="ladder__body"><strong>Sector E, row 7, seats 14–15</strong><span>Tribuna Laterale · covered · €118 total</span></div>
              </li>
            </ol>
            <div className="hold" style={{ "--left": "96%" } as CSSProperties}>
              <span className="hold__label">Seats held for you</span>
              <span className="hold__time">7:42</span>
              <span className="hold__bar" />
            </div>
            <div className="actions">
              <button type="button" className="btn-primary">Take them</button>
              <button type="button" className="btn-quiet" onClick={() => setOpen((o) => !o)}>
                {open ? "Fold the map again" : "Unfold the map"}
              </button>
            </div>
            <p className="metric">From your turn to your seats <strong>9 s</strong></p>
          </section>

          {/* ---------- Critical state ---------- */}
          <h2 className="sg-cap" id="turn">Critical state · your turn comes early</h2>
          <div className="sg-hold">
            <div className="interrupt" role="alert">
              <strong className="interrupt__title">It&apos;s your turn</strong>
              <p className="interrupt__text">Searching with what you told me so far: 2 people, up to €90, together.</p>
              <div className="field">
                <div className="field__label">What matters most</div>
                <div className="rank">
                  <button type="button" className="chip" aria-pressed="true"><span className="rank__badge">1</span>Stage view</button>
                  <button type="button" className="chip" aria-pressed="false"><span className="rank__badge" />Price</button>
                </div>
              </div>
            </div>
          </div>

          {/* ---------- Other states ---------- */}
          <h2 className="sg-cap" id="states">States · answer arriving, error, your turn</h2>
          <section className="sheet sheet--blank" aria-label="Crane is answering">
            <div className="sheet__fold" aria-hidden />
            <div className="blank-line" />
            <div className="blank-line" />
            <div className="blank-line blank-line--mid" />
            <div className="blank-line blank-line--short" />
          </section>
          <div className="oops" role="alert">
            <p>The model did not answer. Your choices are still here.</p>
            <button type="button">Try again</button>
          </div>
          <section className="sheet">
            <div className="sheet__fold" aria-hidden />
            <TicketStub event="Festival Lumen" n={4812} ahead={0} eta={0} date="Sat 14 June" />
          </section>

          {/* ---------- The crane ---------- */}
          <h2 className="sg-cap" id="cranes">The crane · six folds</h2>
          <section className="sheet">
            <div className="sheet__fold" aria-hidden />
            <p className="say say--lead">Every answer adds a fold.</p>
            <div className="sg-cranes">
              {([0, 1, 2, 3, 4, 5] as const).map((s) => (
                <figure key={s}>
                  <OrigamiCrane stage={s} size={100} tone="rose" />
                  <figcaption><b>{s}</b>{STAGE_NAMES[s]}</figcaption>
                </figure>
              ))}
            </div>
            <div className="actions">
              <button type="button" className="btn-primary" onClick={() => setFold(((fold + 1) % 6) as CraneStage)}>
                {fold === 5 ? "Start a new sheet" : "Fold once more"}
              </button>
            </div>
          </section>
        </div>

        <form className="composer" onSubmit={(e) => e.preventDefault()}>
          <input placeholder="Tell Crane what you'd like…" aria-label="Your wish" />
          <button type="submit">Fold</button>
        </form>
      </div>
    </Diorama>
  );
}
