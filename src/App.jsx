import { useCallback, useMemo, useRef, useState } from 'react';
import {
  CircleDot, Dices, Feather, History, Sparkles, UserRound, UsersRound,
} from 'lucide-react';
import Court from './Court.jsx';
import { drawName, loadSession, parseNames, saveSession } from './pairing.js';

const sports = [
  { id: 'badminton', label: 'Cầu lông', Icon: Feather },
  { id: 'pickleball', label: 'Pickleball', Icon: CircleDot },
];

function Roster({ id, title, side, text, count, disabled, onChange, inputRef }) {
  return (
    <section className={'roster panel roster--' + side} aria-labelledby={id + '-title'}>
      <div className="mb-5 flex items-center gap-3">
        <span className="roster-icon"><UserRound size={20} aria-hidden="true" /></span>
        <div className="min-w-0">
          <label id={id + '-title'} htmlFor={id} className="block font-bold leading-tight">{title}</label>
          <p id={id + '-count'} className="muted mt-1 text-sm">{count} người</p>
        </div>
      </div>
      <textarea
        id={id}
        ref={inputRef}
        value={text}
        disabled={disabled}
        aria-describedby={id + '-count roster-help'}
        placeholder="Nhập tên…"
        spellCheck="false"
        className="roster-input"
        onChange={(event) => onChange(event.target.value)}
      />
    </section>
  );
}

function ResultHistory({ pairs }) {
  return (
    <section id="lich-su" className="history panel mt-6 scroll-mt-6" aria-labelledby="history-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="history-title" className="flex items-center gap-3 text-lg font-bold">
          <History className="accent" size={22} aria-hidden="true" />
          Lịch sử ghép cặp
        </h2>
        <span className="muted text-sm">{pairs.length} cặp</span>
      </div>
      {pairs.length > 0 ? (
        <ol className="history-grid mt-4">
          {pairs.map((pair, index) => (
            <li key={index} className="history-pair">
              <span className="pair-number" aria-label={'Cặp ' + (index + 1)}>{index + 1}</span>
              <span className="winner-man min-w-0 break-words font-semibold">{pair.man}</span>
              <span aria-hidden="true" className="muted text-sm">×</span>
              <span className="winner-woman min-w-0 break-words font-semibold">{pair.woman}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted mt-4 text-sm">Các cặp đã bốc sẽ hiện ở đây.</p>
      )}
    </section>
  );
}

export default function App() {
  const [session, setSession] = useState(loadSession);
  const [round, setRound] = useState(null);
  const [notice, setNotice] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const menInput = useRef(null);
  const womenInput = useRef(null);
  const activeRound = useRef(null);

  const men = useMemo(() => parseNames(session.men), [session.men]);
  const women = useMemo(() => parseNames(session.women), [session.women]);
  const readyCount = Math.min(men.length, women.length);
  const visibleMen = round ? round.previousMen : session.men;
  const visibleWomen = round ? round.previousWomen : session.women;
  const visibleMenCount = men.length + Number(Boolean(round));
  const visibleWomenCount = women.length + Number(Boolean(round));
  const visiblePairs = round ? session.pairs.slice(0, -1) : session.pairs;
  const latestPair = visiblePairs.at(-1);
  const finished = visiblePairs.length > 0 && (visibleMenCount === 0 || visibleWomenCount === 0);
  const showSample = !session.men.trim() && !session.women.trim() && session.pairs.length === 0;
  let courtMessage = 'Còn bốc được ' + readyCount + ' cặp';
  if (round) {
    courtMessage = 'Đang chọn một người từ mỗi danh sách…';
  } else if (!readyCount) {
    courtMessage = finished
      ? 'Đã ghép hết cặp có thể · ' + (men.length + women.length) + ' người chưa ghép'
      : 'Nhập ít nhất một người ở mỗi danh sách.';
  }

  function commit(nextSession) {
    saveSession(nextSession);
    setSession(nextSession);
  }

  function editList(side, text) {
    setNotice('');
    commit({ ...session, [side]: text });
  }

  function loadExample() {
    setNotice('');
    commit({
      ...session,
      men: 'Minh\nTuấn\nHuy\nQuang',
      women: 'Linh\nMai\nNgọc\nThảo',
    });
  }

  function drawPair() {
    if (activeRound.current) return;
    if (!readyCount) {
      const missingSide = men.length === 0 ? 'nam' : 'nữ';
      setNotice('Thêm người vào danh sách ' + missingSide + ' để bốc cặp.');
      (men.length === 0 ? menInput : womenInput).current?.focus();
      return;
    }

    setNotice('');
    setAnnouncement('');
    const man = drawName(session.men, men);
    const woman = drawName(session.women, women);
    const id = session.pairs.length + 1;
    const pair = { man: man.name, woman: woman.name, mode: session.mode };
    activeRound.current = id;
    setRound({
      id,
      pair,
      previousMen: session.men,
      previousWomen: session.women,
      revealed: 0,
    });
    commit({
      ...session,
      men: man.remaining,
      women: woman.remaining,
      pairs: [...session.pairs, pair],
    });
  }

  const reveal = useCallback((id, revealed) => {
    setRound((current) => current?.id === id ? { ...current, revealed } : current);
  }, []);

  const finishRound = useCallback((id, pair) => {
    if (activeRound.current !== id) return;
    activeRound.current = null;
    setRound(null);
    setAnnouncement('Cặp ' + id + ' gồm ' + pair.man + ' và ' + pair.woman + '.');
  }, []);

  const busy = Boolean(round);
  const phase = busy ? 'Đang bốc cặp' : finished ? 'Hết cặp' : readyCount ? 'Sẵn sàng' : 'Chờ danh sách';

  return (
    <div className="app-shell mx-auto w-full">
      <header className="site-header flex items-center justify-between gap-4">
        <a className="brand inline-flex items-center gap-3 font-extrabold" href="#">
          <span className="brand-mark"><Dices size={23} strokeWidth={2.2} aria-hidden="true" /></span>
          Bốc Cặp
        </a>
        <a href="#lich-su" className="history-link inline-flex items-center gap-2 text-sm font-semibold">
          <History size={17} aria-hidden="true" /> Lịch sử
        </a>
      </header>

      <main className="pb-12">
        <div className="heading-row">
          <div>
            <h1 className="page-title font-extrabold">Bốc cặp <span>ra sân.</span></h1>
            <p id="roster-help" className="muted mt-3">Nhập danh sách nam và nữ, mỗi người một dòng.</p>
          </div>
          <div role="group" aria-label="Chọn môn thể thao" className="sport-picker">
            {sports.map(({ id, label, Icon }) => (
              <button
                type="button"
                key={id}
                className="sport-button"
                aria-pressed={session.mode === id}
                disabled={busy}
                onClick={() => commit({ ...session, mode: id })}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="draw-grid">
          <Roster
            id="men" title="Danh sách nam" side="men" text={visibleMen} count={visibleMenCount}
            disabled={busy} onChange={(text) => editList('men', text)} inputRef={menInput}
          />
          <section className="draw-panel panel" aria-label="Sân bốc cặp">
            <div className="court-frame">
              <Court
                mode={session.mode} round={round}
                pair={latestPair?.mode === session.mode ? latestPair : null}
                onReveal={reveal} onFinish={finishRound}
              />
              <div className={'court-status' + (busy ? ' court-status--active' : '')}>
                <span aria-hidden="true" />{phase}
              </div>
            </div>
            <div className="draw-controls">
              <p className="muted status-copy text-sm">{notice || courtMessage}</p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button className="draw-button" type="button" disabled={busy} onClick={drawPair}>
                  <Sparkles size={19} aria-hidden="true" /> Bốc cặp
                </button>
                {showSample && (
                  <button className="sample-button" type="button" onClick={loadExample}>
                    <UsersRound size={17} aria-hidden="true" /> Dùng danh sách mẫu
                  </button>
                )}
              </div>
            </div>
          </section>
          <Roster
            id="women" title="Danh sách nữ" side="women" text={visibleWomen} count={visibleWomenCount}
            disabled={busy} onChange={(text) => editList('women', text)} inputRef={womenInput}
          />
        </div>

        <p className="sr-only" role="status" aria-live="polite">{announcement || notice}</p>
        <ResultHistory pairs={visiblePairs} />
      </main>
    </div>
  );
}
