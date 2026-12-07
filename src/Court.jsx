import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Swords } from 'lucide-react';
import { paintCourt, rallyStrikes, sportsMotion } from './court-art.js';

gsap.registerPlugin(useGSAP);

export default function Court({ mode, activeId, pair, onFinish }) {
  const canvas = useRef(null);
  const [progress, setProgress] = useState(null);
  const motion = sportsMotion[mode];
  const strikes = rallyStrikes(motion);
  const hasPair = Boolean(pair);

  useGSAP(() => {
    const element = canvas.current;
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
        timeline.call(() => onFinish(activeId), [], 0.01);
      } else {
        timeline.to(frame, { time: 1, duration: motion.duration, ease: 'none', onUpdate: draw });
        rallyStrikes(motion).forEach(({ time }, index) => {
          timeline.call(() => setProgress({ id: activeId, count: index + 1 }), [], motion.duration * time);
        });
        timeline.call(() => onFinish(activeId), [], motion.duration);
      }
    }

    return () => observer.disconnect();
  }, { dependencies: [mode, activeId, hasPair, onFinish], revertOnUpdate: true });

  const hitCount = progress?.id === activeId ? progress.count : 0;

  return (
    <>
      <canvas ref={canvas} className="court-canvas" width="1000" height="550" aria-hidden="true" />
      {activeId && (
        <div className="rally-progress" aria-hidden="true">
          <span>Nhịp {hitCount}/{strikes.length}</span>
          <span className="rally-marks">
            {strikes.map(({ time }, index) => (
              <span key={time} className={'rally-mark' + (index < hitCount ? ' rally-mark--filled' : '')} />
            ))}
          </span>
        </div>
      )}
      {!activeId && pair && (
        <div className="court-results" aria-hidden="true">
          <span className="court-name court-name--man">{pair.man}</span>
          <span className="court-versus"><Swords size={18} /></span>
          <span className="court-name court-name--woman">{pair.woman}</span>
        </div>
      )}
    </>
  );
}
