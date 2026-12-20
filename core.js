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
  function parseYMD (s) {
    const p = String(s || '').split('-').map(Number);
    return p.length === 3 && !isNaN(p[0]) && !isNaN(p[1]) && !isNaN(p[2]) ? new Date(p[0], p[1] - 1, p[2]) : null;
  }
  function todayStart () {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  // 数据距离当前访问日期的天数：网页不是每日自动更新，页面用 visitor 的真实日期对比 meta.lastUpdated
  function dataAge () {
    const last = (DATA && DATA.meta && DATA.meta.lastUpdated) || '';
    const ld = parseYMD(last);
    if (!ld) return { stale: false, days: 0, last: last, date: null };
    const days = Math.max(0, Math.round((todayStart() - ld) / 864e5));
    return { stale: days > 0, days: days, last: last, date: ld };
  }

  function loadData (silent) {
    return fetch('data.json?t=' + Date.now(), { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(d => { DATA = d; renderCore(); if (window.XR.onData) window.XR.onData(); })
      .catch(e => { console.error(e); toast('数据加载失败：' + e.message); });
  }

  // 顶部数据时效提示条（数据过期才显示）
  function renderStale () {
    const a = dataAge();
    const bar = $('#staleBar');
    if (!bar) return;
    bar.hidden = !a.stale;
    if (a.stale) {
      $('#staleText').innerHTML = '⏳ 本页数据更新于 <b>' + fmtDateFull(a.last) + '</b>，距今 <b>' + a.days + ' 天</b>。此后的赛果、排播或活动变化可能尚未收录；「今天」按你打开页面时的日期（' + fmtDate(new Date()) + '）标注。最新情况请以节目官方发布为准。';
    }
  }

  function renderHero () {
    const m = DATA.meta, s = DATA.show, a = dataAge();
    $('#kicker').textContent = m.status + ' · ' + m.currentStage + (a.stale ? ' · 数据截至 ' + a.last.slice(5).replace('-', '/') : '');
    $('#heroSub').innerHTML = '<b>' + esc(s.name) + '</b>（' + esc(s.alias.join(' / ')) + '）· ' + esc(s.producer) + ' · ' + esc(s.schedule) + ' · ' + esc(s.platform);
    $('#footerDisclaimer').textContent = m.disclaimer;
    $('#lastUpdated').textContent = m.lastUpdated;
    const sf = $('#staleFooter');
    if (sf) sf.textContent = a.stale ? '本页数据已过期 ' + a.days + ' 天，最新动态可能尚未收录' : '数据为最新同步状态';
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
    const a = dataAge();
    const nxt = nextEvent(); const el = $('#countdown');
    if (!nxt) {
      // 数据过期且已没有未来的 upcoming：不能断言「本季已收官」
      if (a.stale) {
        $('#cdTitle').textContent = '数据待更新';
        el.innerHTML = '<div class="cd-stale">已收录的日程都已在 ' + fmtDateFull(a.last) + ' 之前结束，但本页已有 ' + a.days + ' 天未更新，不能确认节目是否收官。请以官方发布为准。</div>';
      } else {
        $('#cdTitle').textContent = '本季已收官';
        el.innerHTML = '';
      }
      return;
    }
    const diff = nxt.t - Date.now();
    const d = new Date(nxt.t);
    $('#cdTitle').textContent = nxt.u.title + ' · ' + fmtDate(d) + ' ' + weekday(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (diff <= 0) { el.innerHTML = ''; return; }
    const days = Math.floor(diff / 864e5), h = Math.floor(diff % 864e5 / 36e5), mn = Math.floor(diff % 36e5 / 6e4), s = Math.floor(diff % 6e4 / 1e3);
    el.innerHTML = [[days, '天'], [h, '时'], [mn, '分'], [s, '秒']].map(x =>
      '<div class="cd-box"><span class="cd-num">' + x[0] + '</span><span class="cd-unit">' + x[1] + '</span></div>').join('');
  }

  function renderWeek () {
    const a = dataAge();
    const now = new Date();
    const today = now.getDay();
    $('#week').innerHTML = DATA.schedule.weekCalendar.map((d, i) => {
      const dow = i + 1;
      const isToday = dow === 7 ? today === 0 : today === dow;
      const items = d.items.map(it => {
        const cls = it.type === '正片' ? 'main' : it.type === '衍生' ? 'deriv' : '';
        return '<div class="item ' + cls + '"><b>' + esc(it.title) + '</b><small>' + esc(it.time) + '</small></div>';
      }).join('');
      return '<div class="day' + (isToday ? ' today' : '') + '"><div class="dname">' + esc(d.day) + (isToday ? ' · 今天' : '') + '</div>' + items + '</div>';
    }).join('');
    const wn = $('#weekNote');
    if (wn) {
      wn.hidden = false;
      wn.textContent = '「今天」按你打开页面的日期（' + fmtDate(now) + ' ' + weekday(now) + '）高亮；上面的节目是每周固定排期，数据更新至 ' + a.last + '。' +
        (a.stale ? '本页已 ' + a.days + ' 天未更新，临时改档/加更请以官方为准。' : '');
    }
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
    const a = dataAge();
    const rn = $('#raceNote');
    if (rn) {
      rn.hidden = !a.stale;
      if (a.stale) rn.textContent = '⚠ 以下赛程与晋级状态为 ' + a.last + ' 的数据快照（已 ' + a.days + ' 天未更新）；若已有新一期播出，本站尚未录入，请以官方为准。';
    }
    const aired = DATA.episodes.filter(e => e.type === '正片' && e.status !== 'upcoming').length;
    $('#progressFill').style.width = Math.round(aired / DATA.meta.totalEpisodes * 100) + '%';
    $('#stages').innerHTML = DATA.show.rules.map(r => {
      const st = r.status === 'done' ? '已完成' : r.status === 'now' ? '进行中' : '待官宣';
      return '<div class="stage ' + r.status + '"><span class="sstat ' + r.status + '">' + st + '</span><div class="sname">' + esc(r.name) + '</div><div class="seps">' + esc(r.episodes) + '</div><div class="sdesc">' + esc(r.desc) + '</div></div>';
    }).join('');

    const eps = DATA.episodes;
    const today0 = todayStart();
    eps.forEach(e => {
      const dates = (e.airDates && e.airDates.length) ? e.airDates : (e.airDate ? [e.airDate] : []);
      const lastStr = dates.length ? dates[dates.length - 1] : '';
      const lastDate = parseYMD(lastStr);
      e._lastAir = lastStr;
      e._overdue = e.status === 'upcoming' && !!lastDate && lastDate < today0;
    });
    const firstAired = eps.findIndex(e => e.status !== 'upcoming' && e.works && e.works.length);
    const def = firstAired > -1 ? firstAired : 0;
    $('#epTabs').innerHTML = eps.map((e, i) =>
      '<button class="ep-tab' + (i === def ? ' active' : '') + (e._overdue ? ' overdue' : (e.status === 'upcoming' ? ' upcoming' : '')) + '" data-i="' + i + '">' + esc(e.title) + (e._overdue ? ' · 待更新' : '') + '</button>').join('');
    $('#epPanels').innerHTML = eps.map((e, i) => {
      let inner = '<div class="ep-summary">' + esc(e.summary) + '</div>';
      if (e.works && e.works.length) {
        const max = Math.max.apply(null, e.works.map(w => w.votes || 0));
        inner += '<div class="card" style="padding:0;overflow:hidden"><div style="overflow-x:auto"><table class="works-table"><thead><tr><th>#</th><th>作品</th><th>小队 / 成员</th><th>票数</th><th>结果</th><th>备注</th></tr></thead><tbody>' +
          e.works.map(w => '<tr><td class="rank">' + (w.rank || '-') + '</td><td class="title">' + esc(w.title) + '</td><td><span class="team">' + esc(w.team) + '</span><br><span class="note">' + esc(w.members) + '</span></td><td><span class="votes">' + (w.votes ? w.votes.toLocaleString() : '—') + '</span><div class="vote-bar"><i style="width:' + (w.votes / max * 100) + '%"></i></div></td><td>' + resultTag(w.result) + '</td><td class="note">' + esc(w.note) + '</td></tr>').join('') +
          '</tbody></table></div></div>';
      } else if (e._overdue) {
        inner += '<div class="ep-overdue">该期应已于 ' + fmtDateFull(e._lastAir) + ' 播出，但本站数据尚未更新到这一期（数据截至 ' + esc(a.last) + '）。最新赛果请以节目官方发布为准。</div>';
      } else {
        inner += '<div class="card"><p style="color:var(--ink-muted)">' + (e.status === 'upcoming' ? '尚未播出，赛果将在播出后更新。' : '本期无竞演内容。') + '</p></div>';
      }
      const air = e.airDates ? e.airDates.map(fmtDateFull).join('、') : fmtDateFull(e.airDate);
      return '<div class="ep-panel' + (i === def ? ' active' : '') + '" data-i="' + i + '"><div style="color:var(--ink-dim);font-size:13px;margin-bottom:12px">播出：' + air + (e.stage ? ' · ' + esc(e.stage) : '') + '</div>' + inner + '</div>';
    }).join('');
  }

  function renderCore () {
    renderStale(); renderHero(); renderCountdown(); renderWeek(); renderRace();
  }

  window.XR = { $, esc, pad, toast, fmtDate, fmtDateFull, weekday, at, parseYMD, todayStart, dataAge, loadData, get: () => DATA, renderCore, renderCountdown, resultTag };
})();
