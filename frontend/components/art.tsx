import type { ReactNode } from 'react';
import type { Icon } from '@/lib/api';

// All drawings of the site. Each fruit and picture is a list of painted shapes.
type Shape = { d: string; fill: string } | { d: string; stroke: string; width: number; dash?: string };

const Shapes = ({ of }: { of: Shape[] }) =>
  of.map((shape) =>
    'fill' in shape ? (
      <path key={shape.d} d={shape.d} fill={shape.fill} />
    ) : (
      <path key={shape.d} d={shape.d} fill="none" stroke={shape.stroke} strokeWidth={shape.width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={shape.dash} />
    ),
  );

const INK = '#2B2A3A';
const STEM = '#8A6A55';
const LEAF: Shape[] = [
  { d: 'M51 19C55 5 72 -3 90 3C86 17 69 26 51 19Z', fill: '#A8C69B' },
  { d: 'M54 17C63 13 73 9 82 6', stroke: '#7FA374', width: 1.8 },
];
const PEACH = 'M49 21C60 10 93 15 94 50C95 77 73 93 51 93C28 94 6 78 6 51C6 17 37 9 49 21Z';

const FRUIT = {
  peach: [
    { d: PEACH, fill: '#F7BFA2' },
    { d: 'M94 50C95 77 73 93 51 93C41 93 31 90 23 84C48 86 76 72 78 21C88 27 94 37 94 50Z', fill: '#EF9C87' },
    { d: 'M49 21C38 36 35 57 43 77', stroke: '#D9795F', width: 2.6 },
    { d: 'M49 21C48 16 48 13 46 9', stroke: STEM, width: 3.4 },
    ...LEAF,
  ],
  palePeach: [
    { d: PEACH, fill: '#F9CBA9' },
    { d: 'M6 51C6 17 37 9 49 21C33 30 20 48 27 86C14 79 6 66 6 51Z', fill: '#F1A68F' },
    { d: 'M49 21C59 35 63 55 56 78', stroke: '#DB8066', width: 2.6 },
    { d: 'M49 21C49 16 50 12 53 8', stroke: STEM, width: 3.4 },
  ],
  halfPeach: [
    { d: PEACH, fill: '#EF9C87' },
    { d: 'M50 25C61 16 88 21 88 51C88 74 70 87 50 87C31 87 12 74 12 51C12 22 40 15 50 25Z', fill: '#FBE2B4' },
    { d: 'M50 36C63 38 67 51 63 62C60 71 54 75 49 74C39 72 34 61 37 50C39 42 43 36 50 36Z', fill: '#BC7A5C' },
    { d: 'M49 43C44 51 45 60 50 67M56 45C53 51 54 57 57 62', stroke: '#985A41', width: 2.2 },
  ],
  plum: [
    { d: 'M51 14C75 13 87 34 85 57C83 80 67 93 50 93C31 93 16 78 15 55C14 32 28 15 51 14Z', fill: '#A5B1DC' },
    { d: 'M85 57C83 80 67 93 50 93C40 93 31 89 25 81C50 87 73 66 70 20C81 28 86 42 85 57Z', fill: '#8291C6' },
    { d: 'M51 14C40 31 37 60 46 86', stroke: '#6474AF', width: 2.6 },
    { d: 'M26 40C24 47 24 54 26 61', stroke: '#D3DAF1', width: 4 },
    { d: 'M51 14C50 9 52 4 57 0', stroke: STEM, width: 3.4 },
  ],
  violetPlum: [
    { d: 'M49 15C74 12 88 35 86 58C84 79 68 92 50 92C32 92 16 80 15 57C14 33 27 17 49 15Z', fill: '#B9B3DF' },
    { d: 'M15 57C14 33 27 17 49 15C35 30 28 56 41 91C26 88 16 75 15 57Z', fill: '#9A92CB' },
    { d: 'M49 15C62 33 65 61 56 87', stroke: '#776EB0', width: 2.6 },
    { d: 'M49 15C48 10 47 6 43 2', stroke: STEM, width: 3.4 },
    ...LEAF,
  ],
} satisfies Record<string, Shape[]>;

type FruitKind = keyof typeof FRUIT;
type FruitProps = { kind: FruitKind; x: number; y: number; size: number; turn?: number; shadow?: string };

export function Fruit({ kind, x, y, size, turn = 0, shadow }: FruitProps) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size / 100}) translate(-50 -50)`}>
      {shadow && <path d="M20 90C36 80 92 78 108 86C114 96 86 106 60 105C36 105 14 100 20 90Z" fill={shadow} transform={`rotate(${-turn} 50 50)`} />}
      <Shapes of={FRUIT[kind]} />
    </g>
  );
}

export function Brand() {
  return (
    <span className="brand">
      <svg width="46" height="28" viewBox="0 0 46 28" aria-hidden="true">
        <Fruit kind="plum" x={32} y={15} size={25} turn={10} />
        <Fruit kind="peach" x={14} y={15} size={25} turn={-6} />
      </svg>
      ML პროექტი
    </span>
  );
}

const Scene = ({ label, align, children }: { label: string; align: 'YMid' | 'YMax'; children: ReactNode }) => (
  <svg viewBox="0 0 720 800" preserveAspectRatio={`xMid${align} slice`} role="img" aria-label={label}>
    {children}
  </svg>
);

// Sorting fruit: one plum ended up on the wrong side, because models make mistakes too.
const TABLE: [FruitKind, number, number, number, number][] = [
  ['plum', 96, 118, 118, -12], ['violetPlum', 262, 72, 104, 18], ['plum', 420, 150, 126, 8], ['violetPlum', 150, 292, 122, -20],
  ['plum', 318, 270, 106, 28], ['violetPlum', 40, 430, 112, 6], ['plum', 214, 452, 120, -8], ['plum', 586, 46, 100, -18],
  ['peach', 640, 268, 146, 8], ['halfPeach', 520, 420, 140, -14], ['palePeach', 668, 474, 132, 16], ['peach', 360, 610, 144, -10],
  ['palePeach', 540, 640, 126, -22], ['peach', 690, 690, 140, 14], ['halfPeach', 196, 730, 136, 20], ['palePeach', 410, 778, 122, 6],
  ['peach', 18, 760, 124, -6], ['plum', 556, 744, 92, 24],
];

export function SortingScene() {
  return (
    <Scene align="YMid" label="ნახატი: ხაზი ქლიავებს ატმებისგან ყოფს, ერთი ქლიავი კი ატმების მხარეს მოხვდა">
      {TABLE.map(([kind, x, y, size, turn]) => (
        <Fruit key={`${x}-${y}`} kind={kind} x={x} y={y} size={size} turn={turn} shadow="#EAD998" />
      ))}
      <Shapes of={[{ d: 'M-10 628C64 612 108 566 178 556C262 545 318 520 372 452C424 386 446 318 506 250C560 188 640 166 734 122', stroke: INK, width: 3, dash: '14 11' }]} />
    </Scene>
  );
}

// Labelled examples, then one the model has to name itself.
const EXAMPLES: [FruitKind, string, number][] = [
  ['peach', 'ატამი', -6], ['plum', 'ქლიავი', 8], ['palePeach', 'ატამი', 10],
  ['violetPlum', 'ქლიავი', -10], ['halfPeach', 'ატამი', 4], ['plum', 'ქლიავი', -14],
  ['peach', 'ატამი', 12], ['violetPlum', 'ქლიავი', 6], ['palePeach', '?', -8],
];

export function LearningScene() {
  return (
    <Scene align="YMax" label="ნახატი: წარწერიანი ატმები და ქლიავები, ბოლო ხილს წარწერის ნაცვლად კითხვის ნიშანი აქვს">
      {EXAMPLES.map(([kind, name, turn], i) => {
        const x = 150 + (i % 3) * 210;
        const y = 150 + Math.floor(i / 3) * 232;
        return (
          <g key={i}>
            <Fruit kind={kind} x={x} y={y} size={138} turn={turn} shadow="#C3D8C3" />
            <text className="serif" x={x} y={y + 114} fontSize={name === '?' ? 40 : 23} fill={INK} textAnchor="middle">{name}</text>
          </g>
        );
      })}
      <Shapes of={[{ d: 'M478 535C520 512 628 514 654 538C680 566 676 716 648 738C616 756 510 754 484 732C462 706 460 566 486 530', stroke: '#C4593C', width: 3.5 }]} />
    </Scene>
  );
}

const PENCIL: Shape[] = [
  { d: 'M80 28L87 32L66 70L58 76L59 66Z', fill: '#F3CF72' },
  { d: 'M59 66L66 70L58 76Z', fill: INK },
  { d: 'M80 28L87 32L90 26C89 22 85 21 83 23Z', fill: '#EF9C87' },
];
export const Pencil = ({ transform }: { transform: string }) => <g transform={transform}><Shapes of={PENCIL} /></g>;

const PICTURES: Record<Icon, { ground: string; shapes: Shape[] }> = {
  notebook: {
    ground: '#F7DDDA',
    shapes: [
      { d: 'M26 24L70 18L78 80L33 87Z', fill: '#FFFFFF' },
      { d: 'M26 24L36 22.6L43 85.4L33 87Z', fill: '#A5B1DC' },
      { d: 'M47 36L65 33.6M48.5 47L66.5 44.6M50 58L62 56.3', stroke: '#8D889B', width: 2.6 },
      ...PENCIL,
    ],
  },
  house: {
    ground: '#DBEADB',
    shapes: [
      { d: 'M0 82C22 74 70 76 104 83V104H0Z', fill: '#B6CFAE' },
      { d: 'M28 46L76 44L78 86L29 86Z', fill: '#FFF6DE' },
      { d: 'M66 24L73 24L73 40L66 36Z', fill: '#C77560' },
      { d: 'M20 49L50 20L85 46L77 50L51 30L28 52Z', fill: '#E58F78' },
      { d: 'M46 62L60 61.5L61 86L46.5 86Z', fill: '#8291C6' },
      { d: 'M33.5 55L42 54.6L42.3 64L33.8 64.3ZM65 54L73 53.7L73.3 63L65.3 63.3Z', fill: '#A5B1DC' },
    ],
  },
  weather: {
    ground: '#DEE7F5',
    shapes: [
      { d: 'M66 20C80 19 89 30 88 42C87 55 77 63 65 62C52 61 44 52 45 40C46 28 55 21 66 20Z', fill: '#F5D27A' },
      { d: 'M22 74C12 73 10 58 23 56C24 42 44 38 50 50C60 43 74 50 71 61C82 61 82 75 71 75Z', fill: '#FFFFFF' },
      { d: 'M32 83L28 92M48 83L44 92M64 83L60 92', stroke: '#8291C6', width: 3.4 },
    ],
  },
  sheet: {
    ground: '#F8EBBB',
    shapes: [
      { d: 'M22 20L64 16L82 32L87 84L28 90Z', fill: '#FFFFFF' },
      { d: 'M64 16L66 34L82 32Z', fill: '#EADCA2' },
      { d: 'M34 46L75 42M35.5 58L77 54M37 70L78 66M49 40L54 77M63 38L68 75', stroke: '#B8B3C2', width: 2.2 },
    ],
  },
};

export function Picture({ name, size = 104 }: { name: Icon; size?: number }) {
  const { ground, shapes } = PICTURES[name] ?? PICTURES.sheet;
  return (
    <svg className="picture" width={size} height={size} viewBox="0 0 104 104" style={{ background: ground }} aria-hidden="true">
      <Shapes of={shapes} />
    </svg>
  );
}

export function SheetWithPeach() {
  return (
    <svg width="92" height="84" viewBox="0 0 92 84" aria-hidden="true">
      <Shapes of={[
        { d: 'M12 10L58 5L76 22L82 74L19 81Z', fill: '#FFFFFF' },
        { d: 'M58 5L60 24L76 22Z', fill: '#EADCA2' },
        { d: 'M24 36L68 31M25.5 48L70 43M27 60L71 55M39 29L45 66M54 27L59 64', stroke: '#B8B3C2', width: 2 },
      ]} />
      <Fruit kind="peach" x={74} y={66} size={32} turn={10} />
    </svg>
  );
}

export function WhichFruit() {
  return (
    <svg width="150" height="56" viewBox="0 0 150 56" aria-hidden="true">
      <Fruit kind="peach" x={26} y={29} size={48} turn={-6} />
      <Fruit kind="plum" x={76} y={29} size={48} turn={8} />
      <text x="124" y="44" fontSize="42" fill={INK} textAnchor="middle">?</text>
    </svg>
  );
}
