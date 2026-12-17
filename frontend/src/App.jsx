import { useEffect, useRef, useState } from 'react';
import { ReelCard } from './ReelCard.jsx';

const endpoint = '/api/v2/reels';

export function App() {
  const feedRef = useRef(null);
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [player, setPlayer] = useState('');
  const [stage, setStage] = useState('');
  const filtered = items.filter((item) =>
    (!player || item.playerTags.includes(player)) && (!stage || item.stage === stage));

  useEffect(() => {
    const controller = new AbortController();

    fetch(endpoint, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load reels.');
        return response.json();
      })
      .then((reels) => {
        setItems(reels);
        setStatus('ready');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setStatus('error');
      });

    return () => controller.abort();
  }, [attempt]);

  function move(event) {
    if (event.target !== feedRef.current) return;
    const direction = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    feedRef.current.scrollBy({ top: direction * feedRef.current.clientHeight });
  }

  return (
    <main className="layout">
      <header className="sidebar">
                <h1>Telemetry Reels</h1>
        <p>Clip và thông số mô phỏng.</p>
        <a href="https://www.pubg.com/ko/news/11155?category=notice">Thông báo PUBG · 23/09/2026</a>
        <div className="filters">
          <fieldset>
            <legend>Tuyển thủ</legend>
            {['', 'Himass', 'TanVuu'].map((name) => (
              <button key={name} type="button" aria-pressed={player === name} onClick={() => setPlayer(name)}>{name || 'Tất cả'}</button>
            ))}
          </fieldset>
          <label>Giai đoạn
            <select value={stage} onChange={(event) => setStage(event.target.value)}>
              <option value="">Tất cả</option><option>Vòng bảng</option><option>Rà soát</option>
            </select>
          </label>
        </div>
        <p>Cuộn hoặc dùng ↑ ↓ để chuyển video.</p>
      </header>
      {status === 'ready' && filtered.length > 0 ? (
        <section className="feed" aria-label="Danh sách video" tabIndex={0} ref={feedRef} onKeyDown={move}>
          {filtered.map((reel) => <ReelCard key={reel._id} reel={reel} feedRef={feedRef} endpoint={endpoint} />)}
        </section>
      ) : (
        <section className="empty" aria-live="polite">
          {status === 'loading' && <p>Đang tải video…</p>}
          {status === 'ready' && <p>Không có clip khớp bộ lọc.</p>}
          {status === 'error' && <>
            <p>Không tải được video.</p>
            <button onClick={() => { setStatus('loading'); setAttempt(attempt + 1); }}>Thử lại</button>
          </>}
        </section>
      )}
    </main>
  );
}
