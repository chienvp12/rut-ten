import { useMemo, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Swords } from 'lucide-react';
import { createRallyMotion, paintCourt } from './court-art.js';

gsap.registerPlugin(useGSAP);

const reducedMotionRevealPause = 0.85;

export default function Court({ mode, round, pair, onRevealMan, onRevealWoman, onFinish }) {
  const canvas = useRef(null);
  const activeId = round?.id;
  const manRevealBeat = round?.manRevealBeat;
  const rallyCount = round?.rallyCount ?? pair?.rallyCount ?? 7;
  const motion = useMemo(() => createRallyMotion(mode, rallyCount), [mode, rallyCount]);
  const hasPair = Boolean(pair);

  useGSAP(() => {
    const element = canvas.current;
    const frame = { time: activeId || !hasPair ? 0 : 1 };
    const draw = () => paintCourt(element, motion, frame.time);
    const resize = () => {
      const { width, height } = element.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (!width || !height) return;
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      draw();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);

    if (activeId) {
      const timeline = gsap.timeline();
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const firstReveal = reducedMotion ? 0.01 : motion.strikes[manRevealBeat - 1].time * motion.duration;
      const secondReveal = reducedMotion
        ? firstReveal + reducedMotionRevealPause
        : motion.strikes.at(-1).time * motion.duration;
      const finishTime = reducedMotion ? secondReveal + 0.01 : motion.duration;

      if (reducedMotion) {
        frame.time = 1;
        draw();
      } else {
        timeline.to(frame, { time: 1, duration: motion.duration, ease: 'none', onUpdate: draw });
      }
      timeline.call(() => onRevealMan(activeId), [], firstReveal);
      timeline.call(() => onRevealWoman(activeId), [], secondReveal);
      timeline.call(() => onFinish(activeId), [], finishTime);
    }

    return () => observer.disconnect();
  }, {
    dependencies: [motion, activeId, manRevealBeat, hasPair, onRevealMan, onRevealWoman, onFinish],
    revertOnUpdate: true,
  });

  const visiblePair = round ? round.pair : pair;
  const showWoman = !round || round.womanRevealed;

  return (
    <>
      <canvas ref={canvas} className="court-canvas" width="1000" height="550" aria-hidden="true" />
      {visiblePair && (
        <div className="court-results" aria-hidden="true">
          <span className="court-name court-name--man">{visiblePair.man}</span>
          {showWoman && (
            <>
              <span className="court-versus"><Swords size={18} /></span>
              <span className="court-name court-name--woman">{visiblePair.woman}</span>
            </>
          )}
        </div>
      )}
    </>
  );
}
