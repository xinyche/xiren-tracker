(function () {
  const { $, esc, toast, fmtDate, fmtDateFull, weekday, pad, get } = window.XR;
  let teamFilter = 'all';
  let derivTab = 'shows';

  function renderTeams () {
    const DATA = get();
    const counts = {};
    DATA.teams.forEach(t => { counts[t.status] = (counts[t.status] || 0) + 1; });
    const filters = [['all', '全部 ' + DATA.teams.length], ['晋级', '在赛 ' + (counts['晋级'] || 0)], ['复活', '复活 ' + (counts['复活'] || 0)], ['淘汰', '已淘汰 ' + (counts['淘汰'] || 0)]];
    $('#teamFilters').innerHTML = filters.map(f =>
      '<button class="filter' + (teamFilter === f[0] ? ' active' : '') + '" data-f="' + f[0] + '">' + f[1] + '</button>').join('');
    const list = DATA.teams.filter(t => teamFilter === 'all' || t.status === teamFilter);
    $('#teamGrid').innerHTML = list.map(t => {
      const cls = t.status === '晋级' ? 'in' : t.status === '复活' ? 'back' : 'out';
      const lbl = t.status === '晋级' ? '在赛' : t.status === '复活' ? '复活' : '已淘汰';
      return '<div class="card team-card ' + cls + '"><span class="status ' + cls + '">' + lbl + '</span>' +
        (t.tag ? '<span class="tag">' + esc(t.tag) + '</span>' : '') +
        '<h3>' + esc(t.name) + '</h3><div class="members">' + esc(t.members) + '</div>' +
        '<div class="work">首赛段作品：《' + esc(t.work) + '》</div>' +
        '<div class="votes">' + t.votes.toLocaleString() + ' <small style="font-size:12px;color:var(--ink-dim)">票</small></div></div>';
    }).join('');
    $('#groupGrid').innerHTML = DATA.groups.map(g =>
      '<div class="card"><span class="tag blue">' + esc(g.tag) + '</span><h3>' + esc(g.name) + '</h3><p style="color:var(--ink);margin:6px 0">' + esc(g.members) + '</p><p>' + esc(g.desc) + '</p><div class="meta" style="color:var(--gold)">' + esc(g.verdict) + '</div></div>').join('');
    $('#supportDesc').textContent = DATA.supportGroup.desc;
    $('#supportMembers').innerHTML = DATA.supportGroup.members.map(n => '<span class="tag">' + esc(n) + '</span>').join('');
  }

  function renderDeriv () {
    const d = get().derivatives;
    const tabs = [['shows', '衍生综艺'], ['dramas', '衍生剧集 / 影视'], ['galas', '晚会与综艺']];
    $('#derivTabs').innerHTML = tabs.map(t =>
      '<button class="sub-tab' + (derivTab === t[0] ? ' active' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>').join('');
    const card = (title, meta, desc) =>
      '<div class="card"><h3>' + esc(title) + '</h3><div class="meta">' + meta + '</div><p style="margin-top:8px">' + esc(desc || '') + '</p></div>';
    $('#derivPanels').innerHTML = tabs.map(t => {
      let inner = '';
      if (t[0] === 'shows') inner = d.shows.map(s => card(s.title, esc(s.day) + ' ' + esc(s.time) + ' · ' + fmtDateFull(s.since) + '起', s.desc)).join('');
      if (t[0] === 'dramas') inner = d.dramas.map(x => card(x.title, '<span class="tag">' + esc(x.type) + '</span> ' + esc(x.platform) + (x.date ? ' · ' + esc(x.date) : '') + '<br>主演：' + esc(x.cast), x.note)).join('');
      if (t[0] === 'galas') inner = d.galas.map(x => card(x.title, esc(x.date), x.note)).join('');
      return '<div class="sub-panel grid' + (derivTab === t[0] ? ' active g3' : '') + '" data-t="' + t[0] + '">' + inner + '</div>';
    }).join('');
  }

  function renderMerch () {
    const m = get().merchandise; const f = m.flagship; const age = window.XR.dataAge();
    const salePassed = f.saleStart && new Date(f.saleStart).getTime() <= Date.now();
    const saleStale = salePassed && age.stale && age.date && age.date < window.XR.parseYMD(f.saleStart.slice(0, 10));
    $('#flagStatus').textContent = saleStale ? f.status + '（状态截至 ' + age.last + '）' : f.status;
    $('#flagTitle').textContent = f.title;
    $('#flagDesc').textContent = f.desc;
    $('#flagFollow').textContent = f.follow;
    $('#flagFamily').innerHTML = f.family.map(n => '<span class="member">' + esc(n) + '</span>').join('');
    $('#merchItems').innerHTML = (m.items && m.items.length)
      ? m.items.map(i => '<div class="card"><span class="tag red">' + esc(i.status) + '</span><h3>' + esc(i.title) + '</h3><p>' + esc(i.note) + '</p><div class="meta">来源：' + esc(i.source) + '</div></div>').join('')
      : '<p style="color:var(--ink-dim);font-size:14px">暂无官方发布的在售周边。</p>';
    const mn = $('#merchNote');
    if (mn) mn.textContent = m.note || '';
    const gEl = $('#merchGifts');
    if (gEl) {
      const gs = m.gifts || [];
      gEl.hidden = !gs.length;
      if (gs.length) {
        $('#merchGiftList').innerHTML = gs.map(g =>
          '<div class="gift-row"><span class="tag">' + esc(g.threshold) + '</span><span>' + esc(g.gift) + '</span></div>').join('');
      }
    }
    $('#collabs').innerHTML = m.collabs.map(c =>
      '<div class="card"><span class="tag">' + esc(c.season) + '</span><h3>' + esc(c.brand) + '</h3><p>' + esc(c.note) + '</p></div>').join('');
  }

  function renderSaleCd () {
    const f = get().merchandise.flagship;
    const lbl = $('#saleCdLbl');
    const big = $('#saleCd');
    const sub = $('#saleDate');
    const fmtAt = d => fmtDate(d) + ' ' + weekday(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    const tick = (t) => {
      const diff = t - Date.now();
      const days = Math.floor(diff / 864e5), h = Math.floor(diff % 864e5 / 36e5), mn = Math.floor(diff % 36e5 / 6e4), s = Math.floor(diff % 6e4 / 1e3);
      return days + '天 ' + h + '时 ' + mn + '分 ' + s + '秒';
    };
    if (!f.saleStart) return;

    const saleT = new Date(f.saleStart).getTime();
    const age = window.XR.dataAge();
    const saleDay = new Date(saleT); const saleDay0 = new Date(saleDay.getFullYear(), saleDay.getMonth(), saleDay.getDate());

    // 阶段 1：首轮发售尚未开始
    if (saleT > Date.now()) {
      lbl.textContent = '距首轮发售';
      big.textContent = tick(saleT);
      sub.textContent = fmtAt(saleDay) + ' 开售 · 售完即止';
      return;
    }

    // 首轮已开售。若数据日期早于开售日，说明本站还没确认实际开售情况
    const saleUnconfirmed = age.stale && age.date && age.date < saleDay0;
    if (saleUnconfirmed) {
      lbl.textContent = '距发售';
      big.textContent = '已到开售时间';
      sub.textContent = fmtAt(saleDay) + ' 开售 · 数据停在 ' + age.last + '，实际是否开售请以官方为准';
      return;
    }

    // 阶段 2：预售中 / 预售倒计时
    if (f.presaleStart) {
      const psT = new Date(f.presaleStart).getTime();
      const psEnd = f.presaleEnd ? new Date(f.presaleEnd).getTime() : null;
      if (psT > Date.now()) {
        lbl.textContent = '距预售开启';
        big.textContent = tick(psT);
        sub.textContent = '首轮已于 ' + fmtAt(saleDay) + ' 开售 · 限时不限量预售 ' + fmtAt(new Date(psT)) + ' 开启';
        return;
      }
      if (psEnd) {
        if (psEnd > Date.now()) {
          lbl.textContent = '距预售结束';
          big.textContent = tick(psEnd);
          sub.textContent = '限时不限量预售进行中 · ' + fmtDate(new Date(psEnd)) + ' 23:59 结束';
          return;
        }
        lbl.textContent = '预售';
        big.textContent = '已结束';
        sub.textContent = '首轮 ' + fmtAt(saleDay) + ' 开售 · 预售已于 ' + fmtDate(new Date(psEnd)) + ' 结束';
        return;
      }
    }

    // 没有预售信息：保持原来的「已开售」
    lbl.textContent = '发售';
    big.textContent = '已开售';
    sub.textContent = fmtAt(saleDay) + ' 开售';
  }

  function renderNews () {
    const DATA = get();
    $('#timeline').innerHTML = DATA.news.map(n =>
      '<div class="titem"><div class="tdate">' + esc(n.date) + ' <span class="tag" style="margin-left:6px">' + esc(n.tag) + '</span></div><h4>' + esc(n.title) + '</h4><p>' + esc(n.desc) + '</p><div class="src">来源：' + esc(n.source) + '</div></div>').join('');
    const now = Date.now();
    const age = window.XR.dataAge();
    const ups = (DATA.upcoming || []).map(u => ({ u, t: new Date(u.date).getTime() })).filter(x => x.t > now).sort((a, b) => a.t - b.t);
    $('#upcoming').innerHTML = ups.map(x => {
      const d = new Date(x.t);
      const days = Math.ceil((x.t - now) / 864e5);
      return '<div class="card"><span class="tag ' + (x.u.type === '正片' ? 'red' : x.u.type === '周边' ? '' : 'blue') + '">' + esc(x.u.type) + '</span><h3>' + esc(x.u.title) + '</h3><p>' + esc(x.u.desc) + '</p><div class="meta">' + fmtDate(d) + ' ' + weekday(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' · ' + (days <= 0 ? '今天' : days + ' 天后') + '</div></div>';
    }).join('') || '<p style="color:var(--ink-dim);font-size:13px">' + (age.stale
      ? '已收录的日程都已结束，而本页数据仍停留在 ' + fmtDateFull(age.last) + '（已 ' + age.days + ' 天未更新），暂无法给出新的「即将到来」安排。请以官方发布为准。'
      : '暂无') + '</p>';

    // 更新日志（由每周六定时任务写入 meta.changelog）
    const log = (DATA.meta && DATA.meta.changelog) || [];
    const el = $('#changelog');
    if (el) {
      el.innerHTML = log.length
        ? log.slice(0, 5).map(c =>
          '<div class="card" style="padding:14px 16px"><div style="font-size:12px;color:var(--ink-dim)">' + esc(c.date) + '</div><div style="font-weight:700;margin:2px 0 6px">' + esc(c.summary) + '</div>' +
          (c.items && c.items.length ? '<ul style="list-style:none;font-size:13px;color:var(--ink-muted)">' + c.items.map(x => '<li>· ' + esc(x) + '</li>').join('') + '</ul>' : '') + '</div>').join('')
        : '<p style="color:var(--ink-dim);font-size:13px">尚无更新记录。每周六 13:00 自动同步。</p>';
    }
  }

  function renderOffline () {
    const DATA = get();
    const st = s => s === '进行中' ? 'green' : s === '待录制' ? '' : 'dim';
    $('#offlineGrid').innerHTML = DATA.offline.map(o =>
      '<div class="card"><span class="tag ' + st(o.status) + '">' + esc(o.status) + '</span><h3>' + esc(o.title) + '</h3><p>' + esc(o.desc) + '</p>' +
      (o.how ? '<p style="margin-top:8px;color:var(--ink)">报名方式：' + esc(o.how) + '</p>' : '') +
      (o.warn ? '<p style="margin-top:6px;color:#ff8a8f;font-size:13px">⚠ ' + esc(o.warn) + '</p>' : '') +
      '<div class="meta">' + esc(o.period) + ' · ' + esc(o.location) + '</div></div>').join('');
    $('#onlineGrid').innerHTML = DATA.onlineActivities.map(o =>
      '<div class="card"><span class="tag purple">' + esc(o.platform) + '</span><h3>' + esc(o.title) + '</h3><p>' + esc(o.desc) + '</p><div class="meta">' + esc(o.date) + '</div></div>').join('');
  }

  function renderHall () {
    const DATA = get();
    $('#hallGrid').innerHTML = DATA.hallOfFame.map(h =>
      '<div class="season"><div class="season-head"><h3>' + esc(h.season) + '</h3><span class="tag">' + esc(h.period) + '</span><span class="tag dim">' + esc(h.schedule) + '</span></div>' +
      '<div class="champion"><div class="lbl">冠军喜团</div><div class="name">' + esc(h.champion) + '</div><div class="mem">' + esc(h.championMembers) + '</div></div>' +
      '<dl><dt>最佳小队 TOP5</dt><dd><ol style="padding-left:20px">' + h.top5.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></dd>' +
      '<dt>其他荣誉</dt><dd><ul>' + h.honors.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></dd>' +
      '<dt>出圈作品</dt><dd>' + esc(h.hits) + '</dd><dt>奖项</dt><dd>' + esc(h.awards) + '</dd>' +
      '<dt>观众代表</dt><dd style="font-size:13px;color:var(--ink-muted)">' + esc(h.hosts) + '</dd></dl></div>').join('');
    $('#sources').innerHTML = DATA.sources.map(s => s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name) + '</a>' : esc(s.name)).join(' · ');
  }

  function bind () {
    $('#epTabs').addEventListener('click', e => {
      const b = e.target.closest('.ep-tab'); if (!b) return;
      document.querySelectorAll('.ep-tab').forEach(x => x.classList.toggle('active', x === b));
      document.querySelectorAll('.ep-panel').forEach(p => p.classList.toggle('active', p.dataset.i === b.dataset.i));
    });
    $('#teamFilters').addEventListener('click', e => {
      const b = e.target.closest('.filter'); if (!b) return;
      teamFilter = b.dataset.f; renderTeams();
    });
    $('#derivTabs').addEventListener('click', e => {
      const b = e.target.closest('.sub-tab'); if (!b) return;
      derivTab = b.dataset.t; renderDeriv();
    });
    // 导航高亮
    const links = document.querySelectorAll('#navLinks a');
    const secs = Array.from(links).map(a => document.querySelector(a.getAttribute('href')));
    window.addEventListener('scroll', () => {
      const y = window.scrollY + 120; let cur = -1;
      secs.forEach((s, i) => { if (s && s.offsetTop <= y) cur = i; });
      links.forEach((a, i) => a.classList.toggle('active', i === cur));
    }, { passive: true });
  }

  function renderRest () {
    renderTeams(); renderDeriv(); renderMerch(); renderSaleCd(); renderNews(); renderOffline(); renderHall();
  }

  window.XR.renderRest = renderRest;
  window.XR.renderTimers = () => { window.XR.renderCountdown(); renderSaleCd(); };

  document.addEventListener('DOMContentLoaded', () => {
    bind();
    window.XR.onData = () => { renderRest(); window.XR.renderTimers(); };
    window.XR.loadData(true);
    setInterval(window.XR.renderTimers, 1000);
  });
})();
