import { useEffect, useState } from 'react';

interface SparkSpec {
  dx: string;
  dy: string;
  bg: string;
  sz: string;
  br: string;
  rot: string;
  delay: string;
}

const CELEBRATION_SPARKS: SparkSpec[] = [
  { dx: '-185px', dy: '-145px', bg: '#10B981', sz: '8px', br: '2px', rot: '140deg', delay: '0ms' },
  { dx: '-145px', dy: '-190px', bg: '#3B82F6', sz: '7px', br: '9999px', rot: '-90deg', delay: '20ms' },
  { dx: '-95px', dy: '-210px', bg: '#60A5FA', sz: '9px', br: '2px', rot: '180deg', delay: '40ms' },
  { dx: '-45px', dy: '-225px', bg: '#F8FAFC', sz: '6px', br: '9999px', rot: '-65deg', delay: '10ms' },
  { dx: '0px', dy: '-235px', bg: '#34D399', sz: '8px', br: '2px', rot: '120deg', delay: '30ms' },
  { dx: '52px', dy: '-220px', bg: '#3B82F6', sz: '7px', br: '9999px', rot: '210deg', delay: '15ms' },
  { dx: '105px', dy: '-205px', bg: '#10B981', sz: '9px', br: '2px', rot: '-150deg', delay: '35ms' },
  { dx: '152px', dy: '-175px', bg: '#F59E0B', sz: '7px', br: '9999px', rot: '95deg', delay: '25ms' },
  { dx: '195px', dy: '-130px', bg: '#38BDF8', sz: '8px', br: '2px', rot: '-130deg', delay: '45ms' },
  { dx: '-220px', dy: '-75px', bg: '#38BDF8', sz: '7px', br: '9999px', rot: '160deg', delay: '50ms' },
  { dx: '-170px', dy: '-90px', bg: '#F59E0B', sz: '6px', br: '2px', rot: '-110deg', delay: '10ms' },
  { dx: '-115px', dy: '-130px', bg: '#34D399', sz: '7px', br: '9999px', rot: '70deg', delay: '55ms' },
  { dx: '-60px', dy: '-145px', bg: '#818CF8', sz: '8px', br: '2px', rot: '-190deg', delay: '20ms' },
  { dx: '30px', dy: '-150px', bg: '#F8FAFC', sz: '6px', br: '9999px', rot: '130deg', delay: '40ms' },
  { dx: '85px', dy: '-125px', bg: '#818CF8', sz: '8px', br: '2px', rot: '-85deg', delay: '15ms' },
  { dx: '140px', dy: '-95px', bg: '#10B981', sz: '7px', br: '9999px', rot: '200deg', delay: '30ms' },
  { dx: '215px', dy: '-60px', bg: '#60A5FA', sz: '8px', br: '2px', rot: '-140deg', delay: '50ms' },
  { dx: '-135px', dy: '-25px', bg: '#10B981', sz: '6px', br: '9999px', rot: '90deg', delay: '60ms' },
  { dx: '130px', dy: '-20px', bg: '#34D399', sz: '7px', br: '2px', rot: '-75deg', delay: '60ms' },
  { dx: '-50px', dy: '-75px', bg: '#F59E0B', sz: '6px', br: '2px', rot: '145deg', delay: '25ms' },
  { dx: '45px', dy: '-80px', bg: '#38BDF8', sz: '6px', br: '9999px', rot: '-120deg', delay: '35ms' },
  { dx: '0px', dy: '-110px', bg: '#10B981', sz: '8px', br: '2px', rot: '175deg', delay: '10ms' },
];

interface CelebrationBurstProps {
  burstKey: number;
}

export function CelebrationBurst({ burstKey }: CelebrationBurstProps) {
  const [activeKey, setActiveKey] = useState<number | null>(null);

  useEffect(() => {
    if (burstKey <= 0) return;
    setActiveKey(burstKey);
    const timer = window.setTimeout(() => {
      setActiveKey((current) => (current === burstKey ? null : current));
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [burstKey]);

  if (activeKey === null) return null;

  return (
    <div
      key={activeKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden flex items-center justify-center"
    >
      <div className="relative w-0 h-0 translate-y-8">
        {CELEBRATION_SPARKS.map((s, idx) => (
          <span
            key={idx}
            className="celebration-spark"
            style={
              {
                '--dx': s.dx,
                '--dy': s.dy,
                '--bg': s.bg,
                '--sz': s.sz,
                '--br': s.br,
                '--rot': s.rot,
                '--delay': s.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
