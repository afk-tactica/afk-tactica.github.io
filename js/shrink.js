/* 知り合いに見せる動画を、この端末の中で小さくする。速めに流しながら幅360の絵に描き直し、音は入れず、MP4 に詰める。
   戦いの部分が分かっていれば、そこだけを切り出す（前後のチャットや通知を送らないため）。外の部品は使わない。 */
'use strict';
const SMALLMAX = 6e6, SMALLW = 360;   // 送れる大きさの上限は server/Code.gs の MAXFILM と同じ
/* 受け取る側の対応が広い H.264 を先に試す */
async function smallCodec(w, h, bitrate) {
  for (const codec of ['avc1.42001f', 'avc1.42e01f', 'avc1.4d001f', 'vp09.00.31.08']) { const c = { codec, width: w, height: h, bitrate, framerate: 30, latencyMode: 'realtime', ...(codec[0] === 'a' && { avc: { format: 'avc' } }) }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch { /* 次を試す */ } }
  return null;
}
const canShrink = () => typeof VideoEncoder === 'function' && typeof VideoFrame === 'function' && 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
/* a から b 秒までを小さくする。できなければ null。on は進み具合（0〜1）を受け取り、やめるときは投げる */
async function shrinkFilm(file, a, b, on) {
  if (!canShrink()) return null;
  const url = URL.createObjectURL(file), el = document.createElement('video'), nap = n => new Promise(r => setTimeout(r, n)); let enc = null;
  const wait = (name, go) => new Promise((ok, ng) => { const t = setTimeout(() => ng(new Error('slow')), 8000); el['on' + name] = () => { clearTimeout(t); ok(); }; el.onerror = () => { clearTimeout(t); ng(new Error('bad')); }; go(); });
  try {
    Object.assign(el, { muted: true, playsInline: true, preload: 'auto' }); await wait('loadeddata', () => { el.src = url; el.load(); });
    const d = el.duration; if (!Number.isFinite(d) || !el.videoWidth) return null; b = Math.min(b || d, d); a = Math.max(0, Math.min(a || 0, b - 1));
    const w = Math.min(SMALLW, el.videoWidth) & ~1, h = Math.round(w * el.videoHeight / el.videoWidth / 2) * 2, rate = Math.round(Math.min(600e3, SMALLMAX * .85 * 8 / (b - a))), conf = await smallCodec(w, h, rate); if (!conf) return null;
    const out = []; let desc = null, fail = null, n = 0, last = -1, key = -9;
    enc = new VideoEncoder({ output: (c, m) => { const x = new Uint8Array(c.byteLength); c.copyTo(x); out.push({ x, t: c.timestamp, key: c.type === 'key' }); if (m?.decoderConfig?.description) { const q = m.decoderConfig.description; desc = new Uint8Array(ArrayBuffer.isView(q) ? q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) : q.slice(0)); } }, error: e => { fail = e; } }); enc.configure(conf);
    const cv = canvasOf(w, h), g = cv.getContext('2d'), put = t => {
      if (t < a - .02 || t - last < .03 || enc.encodeQueueSize > 12) return; g.drawImage(el, 0, 0, w, h); const f = new VideoFrame(cv, { timestamp: Math.round((t - a) * 1e6) }), k = t - key > 2; enc.encode(f, { keyFrame: k }); f.close(); if (k) key = t; last = t; n++;
    };
    await wait('seeked', () => { el.currentTime = a || .001; }); put(a); let live = true, at = performance.now();
    const next = (_, x) => { if (!live) return; at = performance.now(); if (x.mediaTime - last > .09 && last >= a && n > 3 && el.playbackRate > 1) el.playbackRate = Math.max(1, el.playbackRate / 1.3); if (x.mediaTime < b) put(x.mediaTime); el.requestVideoFrameCallback(next); };
    el.playbackRate = 2; el.requestVideoFrameCallback(next); await el.play();
    try { while (!el.ended && el.currentTime < b) { await nap(80); on((el.currentTime - a) / (b - a) * .97); if (fail) return null; if (document.hidden) at = performance.now(); else if (performance.now() - at > 5000) return null; else if (el.paused && !el.ended) await el.play(); } } finally { live = false; el.pause(); }
    await enc.flush(); if (fail || out.length < (b - a) * 4) return null;
    const blob = new Blob(mp4Of(out, { w, h, codec: conf.codec, desc }), { type: 'video/mp4' }); return blob.size <= SMALLMAX ? { blob, d: b - a } : null;
  } catch (e) { if (e.message === 'closed') throw e; return null; } finally { try { enc?.close(); } catch { /* もう閉じている */ } el.removeAttribute('src'); el.load(); URL.revokeObjectURL(url); }
}
/* 映像だけの MP4 を組み立てる。前に見出し（moov）、後ろに中身（mdat）を置く。s は { x: 中身, t: 始まりのマイクロ秒, key } の並び */
function mp4Of(s, { w, h, codec, desc }) {
  const TS = 30000, tx = new TextEncoder(), u8 = (...l) => Uint8Array.from(l), u16 = (...l) => u8(...l.flatMap(v => [v >> 8 & 255, v & 255])), u32 = (...l) => u8(...l.flatMap(v => [v / 2 ** 24 & 255, v >> 16 & 255, v >> 8 & 255, v & 255]));
  const join = l => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of l) { o.set(x, p); p += x.length; } return o; }, box = (name, ...l) => { const b = join(l); return join([u32(b.length + 8), tx.encode(name), b]); }, full = (name, v, f, ...l) => box(name, u32(v * 2 ** 24 + f), ...l), zero = n => new Uint8Array(n);
  const t = s.map(x => Math.round(x.t * TS / 1e6)), len = t.map((v, i) => i + 1 < t.length ? Math.max(1, t[i + 1] - v) : Math.round(TS / 24)), all = len.reduce((a, v) => a + v, 0), runs = []; for (const v of len) { const r = runs.at(-1); if (r && r[1] === v) r[0]++; else runs.push([1, v]); }
  const turn = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824), avc = codec[0] === 'a';
  const entry = box(avc ? 'avc1' : 'vp09', zero(6), u16(1), zero(16), u16(w, h), u32(72 * 65536, 72 * 65536, 0), u16(1), zero(32), u16(24, 65535), avc ? box('avcC', desc) : full('vpcC', 1, 0, u8(0, 31, 8 << 4 | 1 << 1, 1, 1, 1), u16(0)));
  const ftyp = box('ftyp', tx.encode('isom'), u32(512), tx.encode('isomiso2mp41'), avc ? tx.encode('avc1') : zero(0)), head = at => box('moov',
    full('mvhd', 0, 0, u32(0, 0, TS, all, 65536), u16(256, 0), zero(8), turn, zero(24), u32(2)),
    box('trak', full('tkhd', 0, 3, u32(0, 0, 1, 0, all), zero(8), u16(0, 0, 0, 0), turn, u32(w * 65536, h * 65536)),
      box('mdia', full('mdhd', 0, 0, u32(0, 0, TS, all), u16(0x55c4, 0)), full('hdlr', 0, 0, u32(0), tx.encode('vide'), zero(12), tx.encode('Video\0')),
        box('minf', full('vmhd', 0, 1, zero(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          box('stbl', full('stsd', 0, 0, u32(1), entry), full('stts', 0, 0, u32(runs.length, ...runs.flat())), full('stss', 0, 0, u32(s.filter(x => x.key).length, ...s.flatMap((x, i) => x.key ? [i + 1] : []))),
            full('stsc', 0, 0, u32(1, 1, s.length, 1)), full('stsz', 0, 0, u32(0, s.length, ...s.map(x => x.x.length))), full('stco', 0, 0, u32(1, at)))))));
  const size = ftyp.length + head(0).length, body = s.reduce((n, x) => n + x.x.length, 0); return [ftyp, head(size + 8), u32(body + 8), tx.encode('mdat'), ...s.map(x => x.x)];
}
