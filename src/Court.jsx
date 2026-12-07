import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Swords } from 'lucide-react';
import { paintCourt, sportsMotion } from './court-art.js';

gsap.registerPlugin(useGSAP);

export default function Court({ mode, round, pair, onReveal, onFinish }) {
  const canvas = useRef(null);
  const activeId = round?.id;
  const hasPair = Boolean(pair);

  useGSAP(() => {
    const element = canvas.current;
    const motion = sportsMotion[mode];
    const frame = { time: activeId || !hasPair ? 0 : 1 };
    const draw = () => paintCourt(element, mode, frame.time);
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
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        frame.time = 1;
        draw();
        timeline.call(() => onFinish(activeId, round.pair, round.number), [], 0.01);
      } else {
        timeline.to(frame, { time: 1, duration: motion.duration, ease: 'none', onUpdate: draw });
        timeline.call(() => onReveal(activeId, 1), [], motion.duration * motion.firstReveal);
        timeline.call(() => onReveal(activeId, 2), [], motion.duration * motion.secondReveal);
        timeline.call(() => onFinish(activeId, round.pair, round.number), [], motion.duration + 0.35);
      }
    }

    return () => observer.disconnect();
  }, { dependencies: [mode, activeId, hasPair, onReveal, onFinish], revertOnUpdate: true });

  const visiblePair = round ? round.pair : pair;
  const revealed = round ? round.revealed : visiblePair ? 2 : 0;

  return (
    <>
      <canvas ref={canvas} className="court-canvas" width="1000" height="550" aria-hidden="true" />
      {visiblePair && (
        <div className="court-results" aria-hidden="true">
          <span className={'court-name court-name--man' + (revealed >= 1 ? ' is-revealed' : '')}>
            {revealed >= 1 ? visiblePair.man : '…'}
          </span>
          <span className={'court-versus' + (revealed === 2 ? ' is-revealed' : '')}>
            <Swords size={18} />
          </span>
          <span className={'court-name court-name--woman' + (revealed === 2 ? ' is-revealed' : '')}>
            {revealed >= 2 ? visiblePair.woman : '…'}
          </span>
        </div>
      )}
    </>
  );
}
