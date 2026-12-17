import { useEffect, useRef, useState } from 'react';

const playbackThreshold = 0.75;

export function ReelCard({ reel, feedRef, endpoint }) {
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const visible = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [endorsements, setEndorsements] = useState(reel.endorsements);
  const [endorsed, setEndorsed] = useState(reel.endorsed);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [mediaError, setMediaError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const observer = new IntersectionObserver(([entry]) => {
      const inView = entry.isIntersecting && entry.intersectionRatio >= playbackThreshold;
      if (inView === visible.current) return;
      visible.current = inView;

      if (inView) void video.play().catch(() => {});
      else video.pause();
    }, { root: feedRef.current, threshold: playbackThreshold });

    observer.observe(cardRef.current);
    return () => {
      observer.disconnect();
      visible.current = false;
      video.pause();
    };
  }, [feedRef]);

  async function endorse() {
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(`${endpoint}/${reel._id}/endorse`, { method: 'PATCH' });
      if (!response.ok && response.status !== 409) throw new Error('Unable to endorse reel.');
      const updated = await response.json();
      if (typeof updated.endorsements === 'number') setEndorsements(updated.endorsements);
      setEndorsed(updated.endorsed);
    } catch {
      setError('Không gửi được lượt ủng hộ.');
    } finally {
      setSubmitting(false);
    }
  }

  function togglePlayback() {
    const video = videoRef.current;
    if (video.paused && visible.current) void video.play().catch(() => {});
    else video.pause();
  }

  const { fps, verticalRecoilDeg, syncOffsetMs } = reel.telemetry;
  const telemetry = `${fps} FPS · VIDEO THỬ NGHIỆM`;
  return (
    <article className="reel" ref={cardRef} aria-label={reel.title}>
      <video
        ref={videoRef}
        src={reel.videoUrl}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => { setMediaError(true); setPlaying(false); }}
      />
      <div className="reel-details">
        <div className="marquee" aria-label={telemetry}>
          <div className="marquee-track" aria-hidden="true">
            <span>{telemetry}</span><span>{telemetry}</span>
          </div>
        </div>
                <h2>{reel.title}</h2>
        <p>{reel.playerTags.join(' · ')} | {reel.stage}</p>
        <dl className="telemetry" aria-label="Thông số mô phỏng">
          <div><dt>FPS</dt><dd>{fps}</dd></div>
          <div><dt>Độ giật dọc</dt><dd>{verticalRecoilDeg}°</dd></div>
          <div><dt>Lệch đồng bộ</dt><dd>{syncOffsetMs} ms</dd></div>
        </dl>
        {mediaError && <p role="status">Không tải được video.</p>}
        {error && <p role="status">{error}</p>}
        <div className="actions">
          <button type="button" aria-label="Phát video" aria-pressed={playing} onClick={togglePlayback} disabled={mediaError}>
            {playing ? 'Tạm dừng' : 'Phát'}
          </button>
          <button type="button" onClick={endorse} disabled={submitting || endorsed} aria-pressed={endorsed}>
            {endorsed ? 'Đã ký' : 'Ủng hộ'} <span aria-live="polite">{endorsements}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
