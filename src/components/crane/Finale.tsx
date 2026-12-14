import { KamiCrane } from "./KamiCrane";

export type Booked = { seats: string; name: string; total?: number; count?: number; ref?: string | null; elapsed?: number | null };

/**
 * The ending: we are outside the crane again. It re-forms from its facets, flies a loop and tucks
 * itself into the Festival Lumen ticket; the confirmation settles underneath. All of the motion is
 * one CSS timeline (globals.css, "Finale"); still = no motion, final state at once.
 */
export function Finale({ booked, still }: { booked: Booked; still?: boolean }) {
  const count = booked.count || 2;
  return (
    <section className="finale" data-still={still || undefined} aria-label="Your booking">
      <div className="finale__air" aria-hidden />
      <div className="sleeve">
        <svg className="finale__trail" aria-hidden>
          <path d="M-150 -40 C-190 -150 -120 -250 -86 -252 C-30 -330 60 -330 76 -292 C96 -240 40 -200 14 -150" />
        </svg>
        <div className="sleeve__shadow" aria-hidden />
        <div className="sleeve__back" aria-hidden />
        <div className="finale__crane" aria-hidden>
          <KamiCrane />
        </div>
        <div className="sleeve__front">
          <p className="sleeve__band">
            <b>Festival Lumen</b>
            <span>Admit {count}</span>
          </p>
          <p className="sleeve__when">Arena Dorsale · Sat 14 June</p>
          <p className="sleeve__name">{booked.name}</p>
          <p className="sleeve__seats">{booked.seats}</p>
          <span className="sleeve__count" aria-hidden>
            ×{count}
          </span>
        </div>
      </div>
      <div className="finale__text" role="status">
        <h2>They&apos;re yours.</h2>
        <p className="finale__facts">
          <span>
            <b>€{Math.round(Number(booked.total) || 0)}</b> in all
          </span>
          <span>
            Booking ref <b>{booked.ref ?? "…"}</b>
          </span>
        </p>
        <p className="finale__wish">Your wish stays saved for the next drop.</p>
        {booked.elapsed ? (
          <p className="metric metric--bar">
            From your turn to your seats <strong>{booked.elapsed} s</strong>
          </p>
        ) : null}
        <p className="finale__small">Demo: no payment taken.</p>
      </div>
      <div className="finale__rest" aria-hidden />
    </section>
  );
}
