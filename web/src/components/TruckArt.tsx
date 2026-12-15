import { useId } from 'react';

// Decorative fleet illustration. The colour is not a vehicle attribute.
export function TruckArt({ color = '#ff6411' }: { color?: string }) {
  const id = useId();
  const fill = (name: string) => 'url(#' + id + name + ')';
  return (
    <svg aria-hidden="true" viewBox="0 0 720 266" className="truck-art" style={{ color }}>
      <defs>
        <linearGradient id={id + 'cab'} x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".5" stopColor="#e7eaed" />
          <stop offset=".65" stopColor="#fff" />
          <stop offset="1" stopColor="#adb3b9" />
        </linearGradient>
        <linearGradient id={id + 'steel'} x2="0" y2="1">
          {['#767f84', '#fafafa', '#afb7bb', '#5d666b', '#32383c'].map((c, i) => (
            <stop key={i} offset={i / 4} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={id + 'glass'} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#0a1217" />
          <stop offset=".5" stopColor="#405259" />
          <stop offset="1" stopColor="#101c21" />
        </linearGradient>
        <linearGradient id={id + 'shade'} x2="0" y2="1">
          <stop stopOpacity=".2" />
          <stop offset=".12" stopOpacity="0" />
          <stop offset=".88" stopOpacity=".04" />
          <stop offset="1" stopOpacity=".26" />
        </linearGradient>
        <pattern id={id + 'ribs'} width="17" height="150" patternUnits="userSpaceOnUse">
          <path d="M0 0h3v150H0" fill="#000" opacity=".13" />
          <path d="M4 0h2v150H4" fill="white" opacity=".17" />
          <path d="M15 0h2v150h-2" opacity=".06" />
        </pattern>
        <radialGradient id={id + 'ground'}>
          <stop stopOpacity=".44" />
          <stop offset="1" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="357" cy="243" rx="355" ry="17" fill={fill('ground')} />
      <path fill="#24282a" d="M26 169H694V197H321V218H35Z" />
      <path
        d="M122 62h33v130h-33zM294 188h18v42h-18zM283 229h40v5h-40zM668 193h27v38h-12z"
        fill="#34383b"
      />
      <rect x="167" y="17" width="530" height="158" rx="3" fill="currentColor" />
      <rect x="176" y="26" width="512" height="139" fill={fill('ribs')} />
      <rect x="168" y="18" width="528" height="156" fill={fill('shade')} />
      {[173, 690].map((x) => (
        <g key={x}>
          <rect x={x} y="21" width="5" height="4" rx="1" />
          <rect x={x} y="166" width="5" height="4" rx="1" />
        </g>
      ))}
      <path d="M170 178H695" stroke="#bbb" strokeWidth="4" />
      <path d="M175 178H696" stroke="#ad3518" strokeWidth="3" strokeDasharray="19 20" />
      <path d="M318 201H514M318 221H514" stroke="#92989d" strokeWidth="8" />
      <path d="M338 193V227M496 193V227" stroke="#51565b" strokeWidth="4" />
      <rect x="363" y="194" width="104" height="37" rx="4" fill={fill('cab')} />
      <rect x="111" y="185" width="86" height="42" rx="9" fill={fill('steel')} />
      <path d="M126 186V227M183 186V227" stroke="#30383d" strokeWidth="5" />
      <path
        d="M14 207V122Q14 114 21 94L39 44Q47 22 82 18H139L145 61V173H107L88 200Z"
        fill={fill('cab')}
        stroke="#929ba2"
      />
      <path d="M40 48Q51 27 86 24H130L132 48Z" fill="#22292d" />
      <path d="M37 59H144M40 64H142M102 64V171" stroke="#a6a9ab" fill="none" />
      <path d="M21 106L38 65H47L34 107Z" fill="#162229" />
      <path d="M45 110L56 72H94V120L70 116Z" fill={fill('glass')} stroke="#161d20" strokeWidth="4" />
      <path d="M52 108L61 77H83Z" fill="#fff" opacity=".17" />
      <path d="M40 116L41 158H84L98 170V66H53Z" fill="none" stroke="#9ea5a9" />
      <path d="M84 127h10" stroke="#353b3f" strokeWidth="4" />
      <path d="M60 73H40L35 98" fill="none" stroke="#13181b" strokeWidth="4" />
      <rect x="28" y="80" width="12" height="34" rx="4" fill="#26292a" />
      <path d="M14 130H29V177H14Z" fill="#26292a" />
      <path d="M14 137H29M14 149H29M14 161H29" stroke="#969c9e" strokeWidth="2" />
      <path d="M11 182H49L39 230H10Z" fill={fill('cab')} stroke="#757a80" />
      <path d="M14 193H34L30 204H14Z" fill="#ffb046" />
      {[73, 246, 554, 604, 654].map((x, i) => (
        <g
          key={x}
          transform={
            'translate(' + x + ' ' + (i < 2 ? 211 : 219) + ') scale(' + (i < 2 ? 1 : 0.76) + ')'
          }
        >
          <path
            d="M-37 10Q-39 -39 0 -39Q39 -39 37 10"
            fill="#202224"
            stroke="#4d5356"
            strokeWidth="5"
          />
          <circle r="32" fill="#141618" stroke="#292b2e" strokeWidth="3" />
          <circle r="23" stroke="#060609" strokeWidth="3" fill={fill('steel')} />
          <circle r="17" fill="#565b61" />
          <circle r="13" stroke="#e0e2e3" strokeDasharray="4 4" strokeWidth="5" fill="#878e91" />
          <circle r="8" fill={fill('steel')} />
        </g>
      ))}
    </svg>
  );
}
