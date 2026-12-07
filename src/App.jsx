import { useCallback, useMemo, useRef, useState } from 'react';
import {
  CircleDot, Dices, Feather, History, RotateCcw, Sparkles, UserRound, UsersRound,
} from 'lucide-react';
import Court from './Court.jsx';
import { drawName, loadSession, parseNames, randomIndex, saveSession } from './pairing.js';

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

function ResultHistory({ pairs, sport, busy, confirming, onRequestReset, onCancelReset, onReset }) {
  return (
    <section id="lich-su" className="history panel mt-6 scroll-mt-6" aria-labelledby="history-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="history-title" className="flex items-center gap-3 text-lg font-bold">
          <History className="accent" size={22} aria-hidden="true" />
          Lịch sử ghép cặp
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="history-sport">{sport.label}</span>
          <span className="muted text-sm">{pairs.length} cặp</span>
          <button
            type="button"
            className="history-reset"
            disabled={busy || pairs.length === 0}
            aria-expanded={confirming}
            onClick={onRequestReset}
          >
            <RotateCcw size={16} aria-hidden="true" /> Đặt lại lịch sử
          </button>
        </div>
      </div>
      {confirming && (
        <div className="history-confirm mt-4 flex flex-wrap items-center justify-between gap-3" role="group" aria-label="Xác nhận đặt lại lịch sử">
          <p className="text-sm">Xóa toàn bộ cặp đã bốc của {sport.label}?</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="history-reset" onClick={onCancelReset}>Hủy</button>
            <button type="button" className="history-reset history-reset--confirm" onClick={onReset}>Xóa lịch sử</button>
          </div>
        </div>
      )}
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
        <p className="muted mt-4 text-sm">Chưa có cặp nào ở môn {sport.label}.</p>
      )}
    </section>
  );
}

export default function App() {
  const [session, setSession] = useState(loadSession);
  const [round, setRound] = useState(null);
  const [notice, setNotice] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const menInput = useRef(null);
  const womenInput = useRef(null);
  const activeRound = useRef(null);
  const roundSerial = useRef(0);

  const roster = round?.previousRoster ?? session;
  const men = useMemo(() => parseNames(roster.men), [roster.men]);
  const women = useMemo(() => parseNames(roster.women), [roster.women]);
  const readyCount = Math.min(men.length, women.length);
  const sport = sports.find(({ id }) => id === session.mode);
  const visiblePairs = round?.pair ? session.pairs.slice(0, -1) : session.pairs;
  const sportPairs = visiblePairs.filter((pair) => pair.mode === sport.id);
  const latestPair = sportPairs.at(-1);
  const busy = round !== null;
  const finished = visiblePairs.length > 0 && readyCount === 0;
  const showSample = !session.men.trim() && !session.women.trim() && session.pairs.length === 0;
  let courtMessage = 'Còn bốc được ' + readyCount + ' cặp';
  if (busy) {
    courtMessage = 'Đang chờ tên nam…';
    if (round.pair) {
      courtMessage = round.womanRevealed ? 'Đang hoàn tất lượt bốc…' : 'Đang chờ tên nữ…';
    }
  } else if (!readyCount) {
    courtMessage = finished
      ? 'Đã ghép hết cặp có thể · ' + (men.length + women.length) + ' người chưa ghép'
      : 'Nhập ít nhất một người ở mỗi danh sách.';
  }

  const commit = useCallback((nextSession) => {
    saveSession(nextSession);
    setSession(nextSession);
  }, []);

  function editList(side, text) {
    setNotice('');
    commit({ ...session, [side]: text });
  }

  function selectSport(mode) {
    setConfirmReset(false);
    commit({ ...session, mode });
  }

  function resetHistory() {
    if (activeRound.current) return;
    const pairs = session.pairs.filter((pair) => pair.mode !== sport.id);
    commit({ ...session, pairs });
    setConfirmReset(false);
    setAnnouncement('Đã xóa lịch sử ' + sport.label + '.');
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
    setConfirmReset(false);
    const id = ++roundSerial.current;
    const rallyCount = 7 + randomIndex(6);
    const manRevealBeat = 1 + randomIndex(rallyCount - 1);
    activeRound.current = { id, rallyCount, session, men, women, number: sportPairs.length + 1 };
    setRound({ id, rallyCount, manRevealBeat });
  }

  const revealMan = useCallback((id) => {
    const pending = activeRound.current;
    if (pending?.id !== id || pending.pair) return;

    const drawSession = pending.session;
    const man = drawName(drawSession.men, pending.men);
    const woman = drawName(drawSession.women, pending.women);
    const pair = {
      man: man.name,
      woman: woman.name,
      mode: drawSession.mode,
      rallyCount: pending.rallyCount,
    };

    activeRound.current = { ...pending, pair };
    commit({
      ...drawSession,
      men: man.remaining,
      women: woman.remaining,
      pairs: [...drawSession.pairs, pair],
    });
    setRound((current) => current?.id === id ? {
      ...current,
      pair,
      previousRoster: { men: drawSession.men, women: drawSession.women },
    } : current);
    setAnnouncement('Tên nam được bốc là ' + pair.man + '.');
  }, [commit]);

  const revealWoman = useCallback((id) => {
    const pending = activeRound.current;
    if (pending?.id !== id || !pending.pair) return;

    setRound((current) => current?.id === id ? { ...current, womanRevealed: true } : current);
    setAnnouncement('Cặp ' + pending.number + ' gồm ' + pending.pair.man + ' và ' + pending.pair.woman + '.');
  }, []);

  const finishRound = useCallback((id) => {
    if (activeRound.current?.id !== id) return;

    activeRound.current = null;
    setRound(null);
  }, []);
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
                onClick={() => selectSport(id)}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="draw-grid">
          <Roster
            id="men" title="Danh sách nam" side="men" text={roster.men} count={men.length}
            disabled={busy} onChange={(text) => editList('men', text)} inputRef={menInput}
          />
          <section className="draw-panel panel" aria-label="Sân bốc cặp">
            <div className="court-frame">
              <Court
                mode={session.mode} round={round} pair={latestPair ?? null}
                onRevealMan={revealMan} onRevealWoman={revealWoman} onFinish={finishRound}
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
            id="women" title="Danh sách nữ" side="women" text={roster.women} count={women.length}
            disabled={busy} onChange={(text) => editList('women', text)} inputRef={womenInput}
          />
        </div>

        <p className="sr-only" role="status" aria-live="polite">{announcement || notice}</p>
        <ResultHistory
          pairs={sportPairs} sport={sport} busy={busy} confirming={confirmReset}
          onRequestReset={() => setConfirmReset(true)}
          onCancelReset={() => setConfirmReset(false)}
          onReset={resetHistory}
        />
      </main>
    </div>
  );
}
