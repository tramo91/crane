/**
 * The paper crane, folded from the same papers as the facets (theme.css: --crane-*).
 * Flat SVG facets, one light from the upper left. The near wing is its own group so it can beat.
 */
export function KamiCrane({ className }: { className?: string }) {
  return (
    <svg className={className ? `kcrane ${className}` : "kcrane"} viewBox="0 0 360 280" role="img" aria-label="Paper crane">
      <g className="kcrane__cut" transform="translate(8,11)">
        <polygon points="176,162 246,18 236,162" />
        <polygon points="34,70 122,140 150,184" />
        <polygon points="208,146 306,58 346,92 312,82 246,182" />
        <polygon points="118,166 238,166 180,222" />
        <polygon points="138,164 128,8 222,164" />
      </g>
      {/* far wing */}
      <g className="kcrane__far-in"><g className="kcrane__far">
        <polygon className="kc-far" points="176,162 246,18 208,162" />
        <polygon className="kc-far-shade" points="208,162 246,18 236,162" />
      </g></g>
      {/* tail */}
      <g className="kcrane__tail">
      <polygon className="kc-tail" points="34,70 122,140 138,166" />
      <polygon className="kc-tail-shade" points="34,70 138,166 150,184" />
      </g>
      {/* neck and head */}
      <g className="kcrane__neck">
      <polygon className="kc-neck" points="208,146 306,58 228,168" />
      <polygon className="kc-neck-shade" points="228,168 306,58 246,182" />
      <polygon className="kc-head" points="306,58 346,92 312,82" />
      <polygon className="kc-head-shade" points="306,58 312,82 299,71" />
      </g>
      {/* body */}
      <g className="kcrane__body">
      <polygon className="kc-body" points="118,166 180,188 180,222" />
      <polygon className="kc-body-shade" points="180,188 238,166 180,222" />
      <polygon className="kc-wing-rev" points="118,166 238,166 180,188" />
      </g>
      {/* near wing */}
      <g className="kcrane__near-in"><g className="kcrane__near">
        <polygon className="kc-wing-light" points="138,165 128,8 168,165" />
        <polygon className="kc-wing" points="168,165 128,8 198,165" />
        <polygon className="kc-wing-shade" points="198,165 128,8 222,165" />
      </g></g>
    </svg>
  );
}
