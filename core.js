(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const DAYS_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  let DATA = null;

  function toast (msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function fmtDate (d) { return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function fmtDateFull (s) { return s ? s.replace(/^(\d{4})-0?(\d+)-0?(\d+)$/, '$1年$2月$3日') : ''; }
  function weekday (d) { return DAYS_CN[d.getDay()]; }
  function at (s, h, m) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], h || 12, m || 0); }

  function loadData (silent) {
    const btn = $('#refreshBtn2');
    if (btn) btn.disabled = true;
    return fetch('data.json?t=' + Date.now(), { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(d => { DATA = d; renderCore(); if (window.XR.onData) window.XR.onData(); if (!silent) toast('数据已刷新 · ' + d.meta.lastUpdated); })
      .catch(e => { console.error(e); if (!silent) toast('加载失败：' + e.message + '（请通过本地服务器打开）'); })
      .finally(() => { if (btn) btn.disabled = false; });
  }

  function renderHero () {
    const m = DATA.meta, s = DATA.show;
    $('#kicker').textContent = m.status + ' · ' + m.currentStage;
    $('#heroSub').innerHTML = '<b>' + esc(s.name) + '</b>（' + esc(s.alias.join(' / ')) + '）· ' + esc(s.producer) + ' · ' + esc(s.schedule) + ' · ' + esc(s.platform);
    $('#footerDisclaimer').textContent = m.disclaimer;
    $('#lastUpdated').textContent = m.lastUpdated;
    const aired = DATA.episodes.filter(e => e.type === '正片' && e.status !== 'upcoming').length;
    const alive = DATA.teams.filter(t => t.status !== '淘汰').length;
    const items = [
      { v: aired + '<small>/ ' + m.totalEpisodes + ' 期</small>', k: '正片已播' },
      { v: alive + '<small>支</small>', k: '在赛小队' },
      { v: s.heat.value, k: s.heat.label },
      { v: s.heat.booking.replace('突破 ', ''), k: '开播前预约' }
    ];
    $('#stats').innerHTML = items.map(i => '<div class="stat"><div class="v">' + i.v + '</div><div class="k">' + esc(i.k) + '</div></div>').join('');
  }

  function nextEvent () {
    const now = Date.now(); let best = null;
    (DATA.upcoming || []).forEach(u => {
      const t = new Date(u.date).getTime();
      if (t > now && (!best || t < best.t)) best = { t, u };
    });
    return best;
  }

  function renderCountdown () {
    const nxt = nextEvent(); const el = $('#countdown');
    if (!nxt) { $('#cdTitle').textContent = '本季已收官'; el.innerHTML = ''; return; }
    const diff = nxt.t - Date.now();
    const d = new Date(nxt.t);
    $('#cdTitle').textContent = nxt.u.title + ' · ' + fmtDate(d) + ' ' + weekday(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (diff <= 0) { el.innerHTML = ''; return; }
    const days = Math.floor(diff / 864e5), h = Math.floor(diff % 864e5 / 36e5), mn = Math.floor(diff % 36e5 / 6e4), s = Math.floor(diff % 6e4 / 1e3);
    el.innerHTML = [[days, '天'], [h, '时'], [mn, '分'], [s, '秒']].map(x =>
      '<div class="cd-box"><span class="cd-num">' + x[0] + '</span><span class="cd-unit">' + x[1] + '</span></div>').join('');
  }

  function renderWeek () {
    const today = new Date().getDay();
    $('#week').innerHTML = DATA.schedule.weekCalendar.map((d, i) => {
      const dow = i + 1;
      const isToday = dow === 7 ? today === 0 : today === dow;
      const items = d.items.map(it => {
        const cls = it.type === '正片' ? 'main' : it.type === '衍生' ? 'deriv' : '';
        return '<div class="item ' + cls + '"><b>' + esc(it.title) + '</b><small>' + esc(it.time) + '</small></div>';
      }).join('');
      return '<div class="day' + (isToday ? ' today' : '') + '"><div class="dname">' + esc(d.day) + (isToday ? ' · 今天' : '') + '</div>' + items + '</div>';
    }).join('');
    $('#weeklyShows').innerHTML = DATA.schedule.weeklyShows.map(s =>
      '<div class="card"><span class="tag ' + (s.type === '正片' ? 'red' : s.type === '衍生' ? 'blue' : 'dim') + '">' + esc(s.type) + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.desc) + '</p><div class="meta">' + esc(s.day) + ' ' + esc(s.time) + ' · ' + esc(s.since) + '起</div></div>').join('');
    $('#membership').innerHTML = DATA.schedule.membership.map(mm =>
      '<p style="margin-top:6px"><span class="tag">' + esc(mm.level) + '</span>' + esc(mm.perk) + '</p>').join('');
  }

  function resultTag (r) {
    if (!r) return '';
    if (r.indexOf('五花') > -1) return '<span class="tag red">五花 晋级</span>';
    if (r.indexOf('淘汰') > -1) return '<span class="tag dim">淘汰</span>';
    if (r.indexOf('复活') > -1) return '<span class="tag purple">复活</span>';
    if (r.indexOf('压线') > -1) return '<span class="tag">压线晋级</span>';
    return '<span class="tag green">晋级</span>';
  }

  function renderRace () {
    const aired = DATA.episodes.filter(e => e.type === '正片' && e.status !== 'upcoming').length;
    $('#progressFill').style.width = Math.round(aired / DATA.meta.totalEpisodes * 100) + '%';
    $('#stages').innerHTML = DATA.show.rules.map(r => {
      const st = r.status === 'done' ? '已完成' : r.status === 'now' ? '进行中' : '待官宣';
      return '<div class="stage ' + r.status + '"><span class="sstat ' + r.status + '">' + st + '</span><div class="sname">' + esc(r.name) + '</div><div class="seps">' + esc(r.episodes) + '</div><div class="sdesc">' + esc(r.desc) + '</div></div>';
    }).join('');

    const eps = DATA.episodes;
    const firstAired = eps.findIndex(e => e.status !== 'upcoming' && e.works && e.works.length);
    const def = firstAired > -1 ? firstAired : 0;
    $('#epTabs').innerHTML = eps.map((e, i) =>
      '<button class="ep-tab' + (i === def ? ' active' : '') + (e.status === 'upcoming' ? ' upcoming' : '') + '" data-i="' + i + '">' + esc(e.title) + '</button>').join('');
    $('#epPanels').innerHTML = eps.map((e, i) => {
      let inner = '<div class="ep-summary">' + esc(e.summary) + '</div>';
      if (e.works && e.works.length) {
        const max = Math.max.apply(null, e.works.map(w => w.votes || 0));
        inner += '<div class="card" style="padding:0;overflow:hidden"><div style="overflow-x:auto"><table class="works-table"><thead><tr><th>#</th><th>作品</th><th>小队 / 成员</th><th>票数</th><th>结果</th><th>备注</th></tr></thead><tbody>' +
          e.works.map(w => '<tr><td class="rank">' + (w.rank || '-') + '</td><td class="title">' + esc(w.title) + '</td><td><span class="team">' + esc(w.team) + '</span><br><span class="note">' + esc(w.members) + '</span></td><td><span class="votes">' + (w.votes ? w.votes.toLocaleString() : '—') + '</span><div class="vote-bar"><i style="width:' + (w.votes / max * 100) + '%"></i></div></td><td>' + resultTag(w.result) + '</td><td class="note">' + esc(w.note) + '</td></tr>').join('') +
          '</tbody></table></div></div>';
      } else {
        inner += '<div class="card"><p style="color:var(--ink-muted)">' + (e.status === 'upcoming' ? '尚未播出，赛果将在播出后更新。' : '本期无竞演内容。') + '</p></div>';
      }
      const air = e.airDates ? e.airDates.map(fmtDateFull).join('、') : fmtDateFull(e.airDate);
      return '<div class="ep-panel' + (i === def ? ' active' : '') + '" data-i="' + i + '"><div style="color:var(--ink-dim);font-size:13px;margin-bottom:12px">播出：' + air + (e.stage ? ' · ' + esc(e.stage) : '') + '</div>' + inner + '</div>';
    }).join('');
  }

  function renderCore () {
    renderHero(); renderCountdown(); renderWeek(); renderRace();
  }

  window.XR = { $, esc, pad, toast, fmtDate, fmtDateFull, weekday, at, loadData, get: () => DATA, renderCore, renderCountdown, resultTag };
})();
