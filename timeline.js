/* 자세 타임라인 — 하루 중 언제 거북목이었는지를 시간축 위에 그린다.
 * 기존의 텍스트 목록("오후 7:45:59 부터 22초 동안 거북목")은 한눈에 들어오지
 * 않아 그래프로 대체했다. 바른 자세/거북목을 두 줄로 나누면 바코드처럼 보여서,
 * 한 줄 띠 위에 색으로 이어 붙인다. 범례는 그래프 안 오른쪽 위에 둔다. */
const PostureTimeline = (function () {
  const COLOR = { bad: '#C4703A', good: '#6A9A5B' };
  const LABEL = { bad: '거북목', good: '바른 자세' };
  const INK = '#5B6957', LINE = '#E2E0D5', TRACK = '#EFF2E6';
  const FONT = "13px 'Gowun Batang', 'Nanum Myeongjo', serif";

  /* 분 버킷을 연속 구간(run)으로 합친다. 측정되지 않은 분은 빈칸으로 남는다. */
  function toRuns(minutes) {
    const idx = Object.keys(minutes || {}).map(Number).filter(function (n) {
      return !isNaN(n) && minutes[n] && minutes[n].t > 0;
    }).sort(function (a, b) { return a - b; });

    if (!idx.length) return { runs: [], from: 0, to: 0 };

    const runs = [];
    idx.forEach(function (m) {
      const cell = minutes[m];
      const kind = cell.b > cell.t / 2 ? 'bad' : 'good';
      const last = runs[runs.length - 1];
      if (last && last.kind === kind && last.end === m) last.end = m + 1;
      else runs.push({ kind: kind, start: m, end: m + 1 });
    });

    return { runs: runs, from: idx[0], to: idx[idx.length - 1] + 1 };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
    ctx.fill();
  }

  /* 반환값: 그릴 기록이 있었는지 */
  function draw(canvas, minutes) {
    const data = toRuns(minutes);
    if (!data.runs.length) return false;

    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 600;
    const cssH = 112;

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = cssH + 'px';

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.font = FONT;
    ctx.textBaseline = 'middle';

    const padX = 4, legendY = 10, bandY = 34, bandH = 36;

    /* 범례: 오른쪽 위 */
    let x = cssW - padX;
    ctx.textAlign = 'right';
    ['good', 'bad'].forEach(function (k) {
      ctx.fillStyle = INK;
      ctx.fillText(LABEL[k], x, legendY);
      x -= ctx.measureText(LABEL[k]).width + 6;
      ctx.fillStyle = COLOR[k];
      roundRect(ctx, x - 10, legendY - 5, 10, 10, 3);
      x -= 10 + 16;
    });

    /* 축 범위는 측정 구간을 시간 단위로 올림·내림해서 잡는다. */
    const start = Math.floor(data.from / 60) * 60;
    const end = Math.max(Math.ceil(data.to / 60) * 60, start + 60);
    const span = end - start;
    const plotW = cssW - padX * 2;
    const xOf = function (m) { return padX + (m - start) / span * plotW; };

    /* 측정하지 않은 시간은 옅은 바탕으로 남겨 '빈 구간'으로 읽히게 한다. */
    ctx.fillStyle = TRACK;
    roundRect(ctx, padX, bandY, plotW, bandH, 6);

    /* 같은 띠 위에 이어 붙인다. 이웃 구간 사이에 틈이 생기지 않게 모서리는 각지게. */
    data.runs.forEach(function (r) {
      const x0 = xOf(r.start);
      const w = Math.max(xOf(r.end) - x0, 1.5);
      ctx.fillStyle = COLOR[r.kind];
      ctx.fillRect(x0, bandY, w, bandH);
    });

    const hours = span / 60;
    const maxLabels = Math.max(2, Math.floor(plotW / 48));
    let step = 1;
    while (hours / step > maxLabels) step++;

    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.fillStyle = INK;
    for (let h = start; h <= end; h += 60 * step) {
      const px = Math.round(xOf(h)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(px, bandY + bandH + 2);
      ctx.lineTo(px, bandY + bandH + 7);
      ctx.stroke();
      ctx.textAlign = h === start ? 'left' : (h === end ? 'right' : 'center');
      ctx.fillText(((h / 60) % 24) + '시', px, cssH - 12);
    }
    return true;
  }

  return { draw: draw };
})();
