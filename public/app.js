(() => {
  'use strict';

  // =========================================================
  // MLBB RANK & PRICING ENGINE
  // =========================================================
  const RANK_TIERS = [
    { id: 'warrior', name: 'Dũng Sĩ', minStar: 0, maxStar: 9, totalStars: 9, pricePerStar: 4000, color: '#a87d52', accent: '#e0b384', isMythic: false },
    { id: 'elite', name: 'Tinh Anh', minStar: 0, maxStar: 12, totalStars: 12, pricePerStar: 4000, color: '#94a3b8', accent: '#e2e8f0', isMythic: false },
    { id: 'master', name: 'Cao Thủ', minStar: 0, maxStar: 16, totalStars: 16, pricePerStar: 5000, color: '#f59e0b', accent: '#fde68a', isMythic: false },
    { id: 'grandmaster', name: 'Đại Cao Thủ', minStar: 0, maxStar: 25, totalStars: 25, pricePerStar: 6000, color: '#38bdf8', accent: '#bae6fd', isMythic: false },
    { id: 'epic', name: 'Sử Thi', minStar: 0, maxStar: 25, totalStars: 25, pricePerStar: 8000, color: '#10b981', accent: '#6ee7b7', isMythic: false },
    { id: 'legend', name: 'Huyền Thoại', minStar: 0, maxStar: 25, totalStars: 25, pricePerStar: 12000, color: '#f97316', accent: '#fed7aa', isMythic: false },
    { id: 'mythic', name: 'Thần Thoại', isMythic: true, minStar: 0, maxStar: 24, pricePerStar: 20000, color: '#c084fc', accent: '#f3e8ff' },
    { id: 'honor', name: 'Bách Chiến Thần Thoại', isMythic: true, minStar: 25, maxStar: 49, pricePerStar: 32000, color: '#38bdf8', accent: '#e0f2fe' },
    { id: 'glory', name: 'Vinh Quang Thần Thoại', isMythic: true, minStar: 50, maxStar: 99, pricePerStar: 48000, color: '#f5b942', accent: '#fef08a' },
    { id: 'immortal', name: 'Chí Tôn Thần Thoại', isMythic: true, minStar: 100, maxStar: 250, pricePerStar: 65000, color: '#f43f5e', accent: '#fecdd3' }
  ];

  const STAR_BRACKET_PRICES = {
    epic: { label: 'Sử Thi', price: 8000 },
    legend: { label: 'Huyền Thoại', price: 12000 },
    mythic: { label: 'Thần Thoại (1–24 Sao)', price: 20000 },
    honor: { label: 'Bách Chiến Thần Thoại (25–49 Sao)', price: 32000 },
    glory: { label: 'Vinh Quang Thần Thoại (50–99 Sao)', price: 48000 },
    immortal: { label: 'Chí Tôn Thần Thoại (100+ Sao)', price: 65000 }
  };

  const MMR_PACKAGES = {
    500: { points: 500, label: '+500 MMR', price: 200000, eta: '10 - 16 giờ' },
    1000: { points: 1000, label: '+1.000 MMR (Top Huyện)', price: 380000, eta: '18 - 28 giờ' },
    1500: { points: 1500, label: '+1.500 MMR (Top Tỉnh)', price: 560000, eta: '24 - 36 giờ' },
    2500: { points: 2500, label: '+2.500 MMR (Top VN)', price: 920000, eta: '2 - 3 ngày' },
    4000: { points: 4000, label: '+4.000 MMR (Top Global)', price: 1450000, eta: '3 - 5 ngày' }
  };

  const VOUCHERS = {
    XAYDA10: { type: 'percent', value: 0.10, label: 'Giảm 10% (Mã XAYDA10)' },
    NEWBIE50K: { type: 'fixed', value: 50000, minOrder: 150000, label: 'Giảm 50.000đ (Đơn từ 150k)' },
    VIP20: { type: 'percent', value: 0.20, minOrder: 500000, label: 'Giảm 20% VIP (Đơn từ 500k)' }
  };

  // Precompute linear star index up to Legend (25 stars), then Mythic 0..250
  function getNonMythicBaseIndex(tierId, stars) {
    let idx = 0;
    for (const t of RANK_TIERS) {
      if (t.isMythic) break;
      if (t.id === tierId) {
        return idx + Math.max(0, Math.min(t.totalStars, Number(stars) || 0));
      }
      idx += t.totalStars;
    }
    return idx;
  }

  const MYTHIC_START_INDEX = (() => {
    let total = 0;
    for (const t of RANK_TIERS) {
      if (t.isMythic) break;
      total += t.totalStars;
    }
    return total;
  })();

  function getAbsoluteStarIndex(tierId, stars) {
    const tier = RANK_TIERS.find((t) => t.id === tierId);
    if (!tier) return 0;
    const clamped = Math.max(tier.minStar, Math.min(tier.maxStar, Number(stars) || tier.minStar));
    if (tier.isMythic) {
      return MYTHIC_START_INDEX + clamped;
    }
    return getNonMythicBaseIndex(tierId, clamped);
  }

  function getPriceForSingleStar(absStarIdx) {
    if (absStarIdx < MYTHIC_START_INDEX) {
      let cursor = 0;
      for (const t of RANK_TIERS) {
        if (t.isMythic) break;
        const span = t.totalStars;
        if (absStarIdx < cursor + span) return t.pricePerStar;
        cursor += span;
      }
    }
    const mStar = absStarIdx - MYTHIC_START_INDEX;
    if (mStar < 25) return 20000;
    if (mStar < 50) return 32000;
    if (mStar < 100) return 48000;
    return 65000;
  }

  function formatVnd(amount) {
    const rounded = Math.round(amount / 1000) * 1000;
    return `${rounded.toLocaleString('vi-VN')}đ`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createRankEmblemSvg(tier) {
    const c1 = tier.color;
    const c2 = tier.accent;
    const isHigh = tier.isMythic;
    return `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g-${tier.id}" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop stop-color="${c2}"/>
            <stop offset="1" stop-color="${c1}"/>
          </linearGradient>
        </defs>
        ${isHigh ? `<path d="M6 20L16 28L12 38L4 32L6 20Z" fill="${c1}" opacity="0.65"/>
                    <path d="M58 20L48 28L52 38L60 32L58 20Z" fill="${c1}" opacity="0.65"/>` : ''}
        <path d="M32 5L52 15V34C52 46.5 43.2 55 32 59C20.8 55 12 46.5 12 34V15L32 5Z" fill="#0d1428" stroke="url(#g-${tier.id})" stroke-width="3"/>
        <path d="M32 11L46 18.5V33C46 42.4 39.8 48.8 32 52C24.2 48.8 18 42.4 18 33V18.5L32 11Z" fill="url(#g-${tier.id})" fill-opacity="0.24"/>
        <polygon points="32,18 35.8,26.8 45,27.8 38,34.1 40,43.2 32,38.4 24,43.2 26,34.1 19,27.8 28.2,26.8" fill="url(#g-${tier.id})"/>
      </svg>
    `;
  }

  // =========================================================
  // APP STATE
  // =========================================================
  const state = {
    boosters: [],
    spotlightIndex: 0,
    spotlightTimer: null,
    activeRoleFilter: 'ALL',
    service: 'rank',
    selectedBoosterId: 'auto',
    voucherCode: '',
    quote: null,
    adminPin: sessionStorage.getItem('zboost_admin_pin') || '',
    lastCreatedOrderCode: ''
  };

  // =========================================================
  // TOAST
  // =========================================================
  function showToast(msg) {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  // =========================================================
  // HERO SPOTLIGHT & BOOSTER ROSTER
  // =========================================================
  function renderHeroSpotlight() {
    if (!state.boosters.length) return;
    const b = state.boosters[state.spotlightIndex % state.boosters.length];
    const spot = document.getElementById('heroSpotlight');
    spot.style.setProperty('--spot-aura', b.accentSoft);
    spot.innerHTML = `
      <img src="${b.image}" alt="${escapeHtml(b.name)}" />
      <div class="spotlight-top-badge">
        <span class="spot-pill" style="color:${b.accent};border-color:${b.accent}">${escapeHtml(b.badge)}</span>
        <span class="spot-pill ${b.status === 'available' ? 'online' : 'busy'}">● ${escapeHtml(b.statusText)}</span>
      </div>
      <div class="spotlight-overlay">
        <h3>${escapeHtml(b.name)}</h3>
        <p>${escapeHtml(b.epithet)} • ${escapeHtml(b.roleLabel)}</p>
        <div class="spotlight-meta">
          <span>Winrate <strong class="text-emerald">${b.winrate}%</strong></span>
          <span>Đỉnh cao <strong class="text-gold">${b.maxStars} Sao</strong></span>
          <span>Nhấn xem hồ sơ ➔</span>
        </div>
      </div>
    `;
    spot.onclick = () => openBoosterModal(b.id);

    const thumbs = document.getElementById('heroThumbs');
    thumbs.innerHTML = state.boosters.map((item, idx) => `
      <button type="button" class="thumb-btn ${idx === state.spotlightIndex ? 'active' : ''}" data-idx="${idx}" title="${escapeHtml(item.name)}">
        <img src="${item.image}" alt="${escapeHtml(item.name)}" />
      </button>
    `).join('');

    thumbs.querySelectorAll('.thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.spotlightIndex = Number(btn.dataset.idx);
        renderHeroSpotlight();
        resetSpotlightTimer();
      });
    });
  }

  function resetSpotlightTimer() {
    if (state.spotlightTimer) clearInterval(state.spotlightTimer);
    state.spotlightTimer = setInterval(() => {
      if (!state.boosters.length) return;
      state.spotlightIndex = (state.spotlightIndex + 1) % state.boosters.length;
      renderHeroSpotlight();
    }, 5200);
  }

  function renderBoosterPicker() {
    const grid = document.getElementById('boosterPickerGrid');
    const items = [
      { id: 'auto', name: 'Ngẫu Nhiên', sub: 'Nhanh nhất', img: '' },
      ...state.boosters.map((b) => ({
        id: b.id,
        name: b.name,
        sub: b.role,
        img: b.image
      }))
    ];

    grid.innerHTML = items.map((item) => `
      <button type="button" class="picker-item ${state.selectedBoosterId === item.id ? 'active' : ''}" data-bid="${item.id}">
        ${item.img
          ? `<img class="picker-avatar" src="${item.img}" alt="${escapeHtml(item.name)}" />`
          : `<span class="picker-avatar">⚡</span>`}
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <small>${escapeHtml(item.sub)}</small>
        </div>
      </button>
    `).join('');

    grid.querySelectorAll('.picker-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedBoosterId = btn.dataset.bid;
        renderBoosterPicker();
        recalculate();
      });
    });
  }

  function renderBoostersGrid() {
    const grid = document.getElementById('boostersGrid');
    const list = state.activeRoleFilter === 'ALL'
      ? state.boosters
      : state.boosters.filter((b) => b.role === state.activeRoleFilter);

    grid.innerHTML = list.map((b) => `
      <article class="booster-card" style="--card-accent:${b.accent}; --card-soft:${b.accentSoft}">
        <div class="booster-poster-wrap" data-view-booster="${b.id}">
          <img src="${b.image}" alt="${escapeHtml(b.name)}" loading="lazy" />
          <div class="poster-gradient"></div>
          <div class="poster-badges">
            <span class="spot-pill" style="color:${b.accent};border-color:${b.accent}">${escapeHtml(b.badge)}</span>
            <span class="spot-pill ${b.status === 'available' ? 'online' : 'busy'}">● ${escapeHtml(b.statusText)}</span>
          </div>
        </div>
        <div class="booster-info">
          <div class="booster-name-row">
            <h3>${escapeHtml(b.name)}</h3>
            <span class="booster-role-tag">${escapeHtml(b.role)}</span>
          </div>
          <p class="booster-epithet">${escapeHtml(b.epithet)}</p>
          <div class="booster-metrics">
            <div>
              <strong class="text-emerald">${b.winrate}%</strong>
              <span>Winrate</span>
            </div>
            <div>
              <strong class="text-gold">${b.maxStars}★</strong>
              <span>Max Sao</span>
            </div>
            <div>
              <strong>${b.completedOrders}+</strong>
              <span>Đơn Xong</span>
            </div>
          </div>
          <div class="hero-tags">
            ${b.heroes.map((h) => `<span class="hero-tag">${escapeHtml(h)}</span>`).join('')}
          </div>
          <div class="booster-card-actions">
            <button type="button" class="btn-outline btn-sm" data-view-booster="${b.id}">Xem Poster</button>
            <button type="button" class="btn-primary btn-sm" data-pick-booster="${b.id}">Chọn Cày Thủ</button>
          </div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-view-booster]').forEach((el) => {
      el.addEventListener('click', () => openBoosterModal(el.dataset.viewBooster));
    });

    grid.querySelectorAll('[data-pick-booster]').forEach((el) => {
      el.addEventListener('click', () => selectBoosterAndScroll(el.dataset.pickBooster));
    });
  }

  function selectBoosterAndScroll(boosterId) {
    state.selectedBoosterId = boosterId;
    renderBoosterPicker();
    recalculate();
    closeModal('boosterModal');
    const b = state.boosters.find((item) => item.id === boosterId);
    showToast(`Đã chọn cày thủ ${b ? b.name : ''}!`);
    document.getElementById('calculator').scrollIntoView({ behavior: 'smooth' });
  }

  function openBoosterModal(boosterId) {
    const b = state.boosters.find((item) => item.id === boosterId);
    if (!b) return;
    const body = document.getElementById('boosterModalBody');
    body.innerHTML = `
      <div class="booster-modal-poster" style="border-color:${b.accent};box-shadow:0 0 36px ${b.accentSoft}">
        <img src="${b.image}" alt="${escapeHtml(b.name)}" />
      </div>
      <div>
        <span class="section-tag" style="color:${b.accent};border-color:${b.accent};background:${b.accentSoft}">${escapeHtml(b.badge)}</span>
        <h2 style="margin:4px 0 6px;font-size:2rem">${escapeHtml(b.name)}</h2>
        <p style="margin:0 0 14px;color:${b.accent};font-weight:700">"${escapeHtml(b.slogan)}"</p>
        <p class="muted-text" style="margin-bottom:18px">${escapeHtml(b.bio)}</p>

        <div class="booster-metrics" style="margin-bottom:16px">
          <div>
            <strong class="text-emerald">${b.winrate}%</strong>
            <span>Tỷ Lệ Thắng</span>
          </div>
          <div>
            <strong class="text-gold">${b.maxStars} Sao</strong>
            <span>Đỉnh Cao Rank</span>
          </div>
          <div>
            <strong>${b.completedOrders}+</strong>
            <span>Đơn Hoàn Thành</span>
          </div>
        </div>

        <div style="margin-bottom:18px">
          <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:6px">Tướng tủ gánh team:</div>
          <div class="hero-tags">
            ${b.heroes.map((h) => `<span class="hero-tag">${escapeHtml(h)}</span>`).join('')}
          </div>
        </div>

        <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:20px">
          ⏱ Thời gian hoàn thành trung bình: <strong style="color:var(--text)">${escapeHtml(b.avgTime)}</strong>
        </div>

        <button type="button" class="btn-primary btn-block btn-lg" id="modalPickBoosterBtn">
          Đặt Đơn Với ${escapeHtml(b.name)} ➔
        </button>
      </div>
    `;
    document.getElementById('modalPickBoosterBtn').addEventListener('click', () => selectBoosterAndScroll(b.id));
    openModal('boosterModal');
  }

  // =========================================================
  // RANK SELECTORS & CALCULATOR
  // =========================================================
  function populateRankSelects() {
    const fromTierEl = document.getElementById('fromTier');
    const toTierEl = document.getElementById('toTier');
    const options = RANK_TIERS.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
    fromTierEl.innerHTML = options;
    toTierEl.innerHTML = options;

    fromTierEl.value = 'epic';
    toTierEl.value = 'mythic';
    syncRankSubControls('from');
    syncRankSubControls('to');
    document.getElementById('fromStars').value = '10';
    document.getElementById('toStars').value = '15';
  }

  function syncRankSubControls(side) {
    const tierId = document.getElementById(`${side}Tier`).value;
    const tier = RANK_TIERS.find((t) => t.id === tierId);
    const label = document.getElementById(`${side}SubLabel`);
    const input = document.getElementById(`${side}Stars`);

    label.textContent = `Số Sao (${tier.minStar} – ${tier.maxStar} sao)`;
    input.min = tier.minStar;
    input.max = tier.maxStar;
    const cur = Number(input.value);
    if (Number.isNaN(cur) || cur < tier.minStar || cur > tier.maxStar) {
      input.value = side === 'from' ? tier.minStar : Math.min(tier.maxStar, tier.minStar + 15);
    }
  }

  function renderRankEmblem(side) {
    const tierId = document.getElementById(`${side}Tier`).value;
    const tier = RANK_TIERS.find((t) => t.id === tierId);
    const wrap = document.getElementById(`${side}Emblem`);
    const stars = Math.max(tier.minStar, Math.min(tier.maxStar, Number(document.getElementById(`${side}Stars`).value) || tier.minStar));
    wrap.innerHTML = `
      ${createRankEmblemSvg(tier)}
      <div class="rank-emblem-meta">
        <strong style="color:${tier.accent}">${tier.name}</strong>
        <span>${stars} Sao</span>
      </div>
    `;
  }

  function getSelectedAddons() {
    const ids = ['addonExpress', 'addonDuo', 'addonHero', 'addonClip', 'addonOffline'];
    const selected = [];
    let totalRate = 0;
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && el.checked) {
        const rate = Number(el.dataset.rate) || 0;
        totalRate += rate;
        selected.push({ id, rate, label: el.dataset.label });
      }
    }
    return { selected, totalRate };
  }

  function recalculate() {
    const warningEl = document.getElementById('rankWarning');
    warningEl.classList.add('hidden');
    let valid = true;

    let serviceLabel = 'Cày Rank MLBB';
    let fromLabel = '';
    let toLabel = '';
    let unitLabel = 'Sao';
    let totalUnits = 1;
    let basePrice = 0;
    let etaHoursMin = 6;
    let etaHoursMax = 12;

    if (state.service === 'rank') {
      renderRankEmblem('from');
      renderRankEmblem('to');

      const fromTierId = document.getElementById('fromTier').value;
      const toTierId = document.getElementById('toTier').value;
      const fromTier = RANK_TIERS.find((t) => t.id === fromTierId);
      const toTier = RANK_TIERS.find((t) => t.id === toTierId);

      const fromStars = Math.max(fromTier.minStar, Math.min(fromTier.maxStar, Number(document.getElementById('fromStars').value) || fromTier.minStar));
      const toStars = Math.max(toTier.minStar, Math.min(toTier.maxStar, Number(document.getElementById('toStars').value) || toTier.minStar));

      fromLabel = `${fromTier.name} (${fromStars}★)`;
      toLabel = `${toTier.name} (${toStars}★)`;

      const startIdx = getAbsoluteStarIndex(fromTierId, fromStars);
      const endIdx = getAbsoluteStarIndex(toTierId, toStars);

      if (endIdx <= startIdx) {
        valid = false;
        warningEl.textContent = '⚠️ Rank mục tiêu phải cao hơn Rank hiện tại ít nhất 1 sao.';
        warningEl.classList.remove('hidden');
        totalUnits = 0;
        basePrice = 0;
      } else {
        totalUnits = endIdx - startIdx;
        for (let i = startIdx; i < endIdx; i++) {
          basePrice += getPriceForSingleStar(i);
        }
        etaHoursMin = Math.max(4, Math.round(totalUnits * 0.42));
        etaHoursMax = Math.max(8, Math.round(totalUnits * 0.68));
      }
    } else if (state.service === 'stars') {
      serviceLabel = 'Cày Sao Lẻ';
      const bracketKey = document.getElementById('starBracket').value;
      const count = Number(document.getElementById('starCount').value) || 1;
      document.getElementById('starCountLabel').textContent = `${count} Sao`;
      const bInfo = STAR_BRACKET_PRICES[bracketKey];
      fromLabel = bInfo.label;
      toLabel = `+${count} Sao`;
      unitLabel = 'Sao';
      totalUnits = count;
      basePrice = count * bInfo.price;
      etaHoursMin = Math.max(3, Math.round(count * 0.45));
      etaHoursMax = Math.max(6, Math.round(count * 0.72));
    } else if (state.service === 'mmr') {
      serviceLabel = 'Cày MMR / Top Tướng';
      const hero = document.getElementById('mmrHero').value;
      const pkgKey = document.getElementById('mmrPackage').value;
      const pkg = MMR_PACKAGES[pkgKey];
      fromLabel = `Tướng ${hero}`;
      toLabel = pkg.label;
      unitLabel = 'MMR';
      totalUnits = pkg.points;
      basePrice = pkg.price;
      etaHoursMin = Math.round(pkg.points / 65);
      etaHoursMax = Math.round(pkg.points / 42);
    } else if (state.service === 'placement') {
      serviceLabel = 'Phân Hạng / Cày Trận';
      const mode = document.getElementById('placementMode').value;
      const countWrap = document.getElementById('placementCountWrap');
      const matches = Number(document.getElementById('placementMatches').value) || 10;

      if (mode === 'mythic10') {
        countWrap.classList.add('hidden');
        fromLabel = 'Phân Hạng Mythic';
        toLabel = '10 Trận (Cam kết 8-10 Win)';
        unitLabel = 'Trận';
        totalUnits = 10;
        basePrice = 220000;
        etaHoursMin = 5;
        etaHoursMax = 9;
      } else if (mode === 'classic_wr') {
        countWrap.classList.remove('hidden');
        document.getElementById('placementCountLabel').textContent = `${matches} Trận Thắng`;
        fromLabel = 'Cày Winrate Thường';
        toLabel = `+${matches} Trận Thắng`;
        unitLabel = 'Trận';
        totalUnits = matches;
        basePrice = matches * 15000;
        etaHoursMin = Math.max(3, Math.round(matches * 0.35));
        etaHoursMax = Math.max(6, Math.round(matches * 0.55));
      } else if (mode === 'mcl') {
        countWrap.classList.remove('hidden');
        const cups = Math.min(5, Math.max(1, Math.round(matches / 6) || 1));
        document.getElementById('placementCountLabel').textContent = `${cups} Cúp MCL`;
        fromLabel = 'Giải Đấu Tuần MCL';
        toLabel = `Vô Địch ${cups} Cúp`;
        unitLabel = 'Cúp';
        totalUnits = cups;
        basePrice = cups * 180000;
        etaHoursMin = 2;
        etaHoursMax = 4;
      } else {
        countWrap.classList.remove('hidden');
        document.getElementById('placementCountLabel').textContent = `${matches} Trận Kéo 1-1`;
        fromLabel = 'Coaching & Kéo Chung';
        toLabel = `${matches} Trận Cùng Pro`;
        unitLabel = 'Trận';
        totalUnits = matches;
        basePrice = matches * 45000;
        etaHoursMin = Math.max(2, Math.round(matches * 0.4));
        etaHoursMax = Math.max(4, Math.round(matches * 0.6));
      }
    }

    const { selected: addons, totalRate } = getSelectedAddons();
    const isExpress = addons.some((a) => a.id === 'addonExpress');
    if (isExpress) {
      etaHoursMin = Math.max(2, Math.round(etaHoursMin * 0.62));
      etaHoursMax = Math.max(4, Math.round(etaHoursMax * 0.65));
    }

    const estimatedTime = etaHoursMax >= 48
      ? `${Math.round(etaHoursMin / 24)} - ${Math.ceil(etaHoursMax / 24)} ngày`
      : `${etaHoursMin} - ${etaHoursMax} giờ`;

    const addonCost = Math.round(basePrice * totalRate);
    const subtotal = basePrice + addonCost;

    // Voucher calculation
    let discountAmount = 0;
    let appliedVoucherLabel = '';
    const vMsg = document.getElementById('voucherMsg');
    if (state.voucherCode) {
      const v = VOUCHERS[state.voucherCode];
      if (!v) {
        vMsg.textContent = `Mã "${state.voucherCode}" không hợp lệ.`;
        vMsg.className = 'voucher-msg err';
      } else if (v.minOrder && subtotal < v.minOrder) {
        vMsg.textContent = `Mã ${state.voucherCode} áp dụng cho đơn từ ${formatVnd(v.minOrder)}.`;
        vMsg.className = 'voucher-msg err';
      } else {
        discountAmount = v.type === 'percent' ? Math.round(subtotal * v.value) : v.value;
        appliedVoucherLabel = v.label;
        vMsg.textContent = `✓ Đã áp dụng: ${v.label} (-${formatVnd(discountAmount)})`;
        vMsg.className = 'voucher-msg ok';
      }
    } else {
      vMsg.className = 'voucher-msg hidden';
    }

    const finalPrice = Math.max(0, subtotal - discountAmount);

    const selectedBooster = state.boosters.find((b) => b.id === state.selectedBoosterId);
    const boosterName = selectedBooster ? selectedBooster.name : 'Ngẫu nhiên (Nhanh nhất)';

    // Render summary
    document.getElementById('sumServiceBadge').textContent = serviceLabel;
    document.getElementById('sumEta').textContent = `⏱ ${estimatedTime}`;
    document.getElementById('sumFrom').textContent = fromLabel;
    document.getElementById('sumTo').textContent = toLabel;
    document.getElementById('sumUnits').textContent = `${totalUnits.toLocaleString('vi-VN')} ${unitLabel}`;
    document.getElementById('sumBooster').textContent = boosterName;

    const breakdownHtml = [
      `<div class="breakdown-row"><span>Giá gói cơ bản</span><strong>${formatVnd(basePrice)}</strong></div>`,
      ...addons.map((a) => `
        <div class="breakdown-row">
          <span>${escapeHtml(a.label)}</span>
          <strong>${a.rate > 0 ? `+${formatVnd(basePrice * a.rate)}` : 'Miễn phí'}</strong>
        </div>
      `),
      discountAmount > 0
        ? `<div class="breakdown-row"><span class="text-emerald">${escapeHtml(appliedVoucherLabel)}</span><strong class="text-emerald">-${formatVnd(discountAmount)}</strong></div>`
        : ''
    ].join('');
    document.getElementById('sumBreakdown').innerHTML = breakdownHtml;

    const origEl = document.getElementById('sumOriginalPrice');
    if (discountAmount > 0) {
      origEl.textContent = formatVnd(subtotal);
      origEl.classList.remove('hidden');
    } else {
      origEl.classList.add('hidden');
    }
    document.getElementById('sumFinalPrice').textContent = formatVnd(finalPrice);

    const checkoutBtn = document.getElementById('openCheckoutBtn');
    checkoutBtn.disabled = !valid || finalPrice <= 0;
    checkoutBtn.style.opacity = checkoutBtn.disabled ? '0.5' : '1';

    state.quote = {
      valid,
      serviceType: state.service,
      serviceLabel,
      fromLabel,
      toLabel,
      unitLabel,
      totalUnits,
      estimatedTime,
      addons: addons.map((a) => a.label),
      heroNote: document.getElementById('calcHeroNote').value.trim(),
      voucher: discountAmount > 0 ? state.voucherCode : '',
      basePrice,
      discountAmount,
      finalPrice: Math.round(finalPrice / 1000) * 1000,
      boosterId: state.selectedBoosterId,
      boosterName
    };
  }

  // =========================================================
  // CHECKOUT MODAL
  // =========================================================
  function openCheckout() {
    if (!state.quote || !state.quote.valid) {
      showToast('Vui lòng chọn Rank mục tiêu cao hơn Rank hiện tại.');
      return;
    }
    const q = state.quote;
    document.getElementById('checkoutFormView').classList.remove('hidden');
    document.getElementById('checkoutSuccessView').classList.add('hidden');

    document.getElementById('checkoutSummaryBar').innerHTML = `
      <div><strong>${escapeHtml(q.serviceLabel)}:</strong> ${escapeHtml(q.fromLabel)} ➔ <span class="text-gold">${escapeHtml(q.toLabel)}</span></div>
      <div>Cày thủ: <strong>${escapeHtml(q.boosterName)}</strong> • <strong class="text-gold">${formatVnd(q.finalPrice)}</strong></div>
    `;
    document.getElementById('coPayAmount').textContent = formatVnd(q.finalPrice);

    if (document.getElementById('addonDuo').checked) {
      document.getElementById('coLoginMethod').value = 'Kéo chung (Không đưa nick)';
    }
    openModal('checkoutModal');
  }

  async function submitCheckout(e) {
    e.preventDefault();
    const btn = document.getElementById('submitOrderBtn');
    btn.disabled = true;
    btn.textContent = 'Đang tạo đơn...';

    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'VietQR';
    const payload = {
      ...state.quote,
      customerName: document.getElementById('coName').value.trim(),
      gameId: document.getElementById('coGameId').value.trim(),
      serverId: document.getElementById('coServerId').value.trim(),
      loginMethod: document.getElementById('coLoginMethod').value,
      contact: document.getElementById('coContact').value.trim(),
      customerNote: document.getElementById('coNote').value.trim(),
      paymentMethod
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể tạo đơn.');

      const order = data.order;
      state.lastCreatedOrderCode = order.code;
      document.getElementById('createdOrderCode').textContent = order.code;
      document.getElementById('createdOrderDetails').innerHTML = `
        <div><strong>Dịch vụ:</strong> ${escapeHtml(order.serviceLabel)} (${escapeHtml(order.fromLabel)} ➔ ${escapeHtml(order.toLabel)})</div>
        <div><strong>Cày thủ phụ trách:</strong> ${escapeHtml(order.assignedBoosterName)}</div>
        <div><strong>Thanh toán (${escapeHtml(order.paymentMethod)}):</strong> <span class="text-gold">${formatVnd(order.finalPrice)}</span></div>
        <div><strong>Nội dung chuyển khoản:</strong> <code>${escapeHtml(order.code)} ${escapeHtml(order.customerName)}</code></div>
      `;
      document.getElementById('checkoutFormView').classList.add('hidden');
      document.getElementById('checkoutSuccessView').classList.remove('hidden');
      document.getElementById('checkoutForm').reset();
      showToast(`Tạo đơn ${order.code} thành công!`);
      loadBoosters();
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Xác Nhận Tạo Đơn Hàng';
    }
  }

  // =========================================================
  // LIVE ORDER TRACKER
  // =========================================================
  const STATUS_LABELS = {
    pending: 'Chờ Xác Nhận',
    in_progress: 'Đang Cày Realtime',
    completed: 'Đã Hoàn Thành',
    cancelled: 'Đã Hủy'
  };

  async function trackOrder(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return;
    document.getElementById('trackerInput').value = clean;
    const resultEl = document.getElementById('trackerResult');
    resultEl.innerHTML = `<p class="muted-text" style="text-align:center">Đang tải dữ liệu đơn ${escapeHtml(clean)}...</p>`;

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        resultEl.innerHTML = `<div class="calc-warning">${escapeHtml(data.error || 'Không tìm thấy đơn hàng.')}</div>`;
        return;
      }

      const { order, booster } = data;
      const pct = Math.min(100, Math.round((order.completedUnits / Math.max(1, order.totalUnits)) * 100));
      const step1Done = true;
      const step2Done = order.status === 'in_progress' || order.status === 'completed';
      const step3Done = order.status === 'completed';

      resultEl.innerHTML = `
        <div class="track-card">
          <div class="track-top">
            <div>
              <span class="section-tag" style="margin-bottom:6px">MÃ ĐƠN ${escapeHtml(order.code)}</span>
              <h3 style="margin:0 0 4px">${escapeHtml(order.fromLabel)} ➔ <span class="text-gold">${escapeHtml(order.toLabel)}</span></h3>
              <span class="muted-text">Khách hàng: <strong>${escapeHtml(order.customerName)}</strong> • ID MLBB: <strong>${escapeHtml(order.gameId)}</strong> ${order.serverId ? `(${escapeHtml(order.serverId)})` : ''}</span>
            </div>
            <span class="status-pill status-${order.status}">● ${STATUS_LABELS[order.status] || order.status}</span>
          </div>

          <div class="track-timeline">
            <div class="tl-step ${step1Done ? 'done' : ''}">1. Đã Tiếp Nhận</div>
            <div class="tl-step ${step2Done ? 'done' : ''}">2. Tuyển Thủ Đang Cày</div>
            <div class="tl-step ${step3Done ? 'done' : ''}">3. Hoàn Thành &amp; Nghiệm Thu</div>
          </div>

          <div class="progress-wrap">
            <div class="progress-labels">
              <span>Tiến độ: <strong>${order.completedUnits.toLocaleString('vi-VN')} / ${order.totalUnits.toLocaleString('vi-VN')} ${escapeHtml(order.unitLabel)}</strong></span>
              <strong class="text-emerald">${pct}%</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
          </div>

          <div class="track-booster-row">
            <div class="track-booster-id">
              <img src="${booster ? booster.image : '/assets/sy-kakarotto.png'}" alt="${escapeHtml(order.assignedBoosterName)}" />
              <div>
                <div style="font-size:0.76rem;color:var(--text-muted)">Cày thủ đang thực hiện</div>
                <strong>${escapeHtml(order.assignedBoosterName)}</strong>
                <div style="font-size:0.78rem;color:var(--gold)">${booster ? escapeHtml(booster.epithet) : ''}</div>
              </div>
            </div>
            <div style="display:flex;gap:18px;font-size:0.86rem">
              <div><span class="muted-text">Winrate đơn:</span> <strong class="text-emerald">${order.winrate || 95}%</strong></div>
              <div><span class="muted-text">Tổng phí:</span> <strong class="text-gold">${formatVnd(order.finalPrice)}</strong></div>
            </div>
          </div>

          <div style="font-size:0.84rem;font-weight:700;margin-bottom:8px">Lịch sử trận đấu cập nhật gần nhất:</div>
          <div class="match-log-list">
            ${(order.matchLogs || []).map((m) => `
              <div class="match-row">
                <span class="muted-text">${escapeHtml(m.time)}</span>
                <strong>${escapeHtml(m.hero)}</strong>
                <span>KDA: <strong>${escapeHtml(m.kda)}</strong></span>
                <span class="match-note">${escapeHtml(m.note)}</span>
                <span class="match-res ${escapeHtml(m.result)}">${escapeHtml(m.result)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } catch {
      resultEl.innerHTML = `<div class="calc-warning">Lỗi kết nối máy chủ. Vui lòng thử lại.</div>`;
    }
  }

  // =========================================================
  // REVIEWS
  // =========================================================
  async function loadReviews() {
    try {
      const res = await fetch('/api/reviews');
      const data = await res.json();
      const grid = document.getElementById('reviewsGrid');
      grid.innerHTML = (data.reviews || []).map((r) => `
        <article class="review-card card-glass">
          <div class="review-head">
            <strong>${escapeHtml(r.author)}</strong>
            <span class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
          </div>
          <span class="review-tag">${escapeHtml(r.rankTag)}</span>
          <p>"${escapeHtml(r.content)}"</p>
          <div class="review-foot">Thực hiện bởi: <strong style="color:var(--gold)">${escapeHtml(r.boosterName)}</strong></div>
        </article>
      `).join('');
    } catch {
      // ignore
    }
  }

  async function submitReview(e) {
    e.preventDefault();
    const payload = {
      author: document.getElementById('revAuthor').value.trim(),
      rankTag: document.getElementById('revRankTag').value.trim() || 'Khách Hàng Z-Boost',
      boosterName: document.getElementById('revBooster').value,
      rating: Number(document.getElementById('revRating').value) || 5,
      content: document.getElementById('revContent').value.trim()
    };
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      document.getElementById('reviewForm').reset();
      showToast('Cảm ơn bạn đã gửi đánh giá!');
      loadReviews();
    } catch (err) {
      showToast(err.message || 'Không gửi được đánh giá.');
    }
  }

  // =========================================================
  // ADMIN DASHBOARD
  // =========================================================
  function openAdmin() {
    openModal('adminModal');
    if (state.adminPin) {
      showAdminWorkspace();
    } else {
      document.getElementById('adminLoginView').classList.remove('hidden');
      document.getElementById('adminWorkspace').classList.add('hidden');
    }
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    const pin = document.getElementById('adminPinInput').value.trim();
    const errEl = document.getElementById('adminPinError');
    errEl.classList.add('hidden');
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || 'Sai mã PIN.';
        errEl.classList.remove('hidden');
        return;
      }
      state.adminPin = pin;
      sessionStorage.setItem('zboost_admin_pin', pin);
      document.getElementById('adminPinInput').value = '';
      showAdminWorkspace();
    } catch {
      errEl.textContent = 'Không thể kết nối máy chủ.';
      errEl.classList.remove('hidden');
    }
  }

  async function showAdminWorkspace() {
    document.getElementById('adminLoginView').classList.add('hidden');
    document.getElementById('adminWorkspace').classList.remove('hidden');
    await loadAdminOrders();
  }

  async function loadAdminOrders() {
    try {
      const res = await fetch('/api/orders', {
        headers: { 'x-admin-pin': state.adminPin }
      });
      const data = await res.json();
      const orders = data.orders || [];

      const totalRev = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (Number(o.finalPrice) || 0), 0);
      const pending = orders.filter((o) => o.status === 'pending').length;
      const running = orders.filter((o) => o.status === 'in_progress').length;
      const done = orders.filter((o) => o.status === 'completed').length;

      document.getElementById('adminKpis').innerHTML = `
        <div class="kpi-box"><small>Tổng Doanh Thu</small><strong class="text-gold">${formatVnd(totalRev)}</strong></div>
        <div class="kpi-box"><small>Chờ Xác Nhận</small><strong>${pending} đơn</strong></div>
        <div class="kpi-box"><small>Đang Cày</small><strong style="color:#7dd3fc">${running} đơn</strong></div>
        <div class="kpi-box"><small>Đã Hoàn Thành</small><strong class="text-emerald">${done} đơn</strong></div>
      `;

      const listEl = document.getElementById('adminOrdersList');
      if (!orders.length) {
        listEl.innerHTML = `<p class="muted-text" style="text-align:center">Chưa có đơn hàng nào.</p>`;
        return;
      }

      listEl.innerHTML = orders.map((o) => `
        <div class="admin-order-card" data-code="${escapeHtml(o.code)}">
          <div class="admin-order-head">
            <div>
              <strong style="color:var(--gold)">${escapeHtml(o.code)}</strong> •
              <strong>${escapeHtml(o.customerName)}</strong> (ID: ${escapeHtml(o.gameId)} • LH: ${escapeHtml(o.accountContact || o.accountContactMasked || '-')})
              <div class="muted-text">${escapeHtml(o.serviceLabel)}: ${escapeHtml(o.fromLabel)} ➔ ${escapeHtml(o.toLabel)} • <strong class="text-gold">${formatVnd(o.finalPrice)}</strong></div>
            </div>
            <span class="status-pill status-${o.status}">${STATUS_LABELS[o.status] || o.status}</span>
          </div>

          <div class="admin-order-controls">
            <select class="input-select adm-status">
              <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Chờ Xác Nhận</option>
              <option value="in_progress" ${o.status === 'in_progress' ? 'selected' : ''}>Đang Cày</option>
              <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>Hoàn Thành</option>
              <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Đã Hủy</option>
            </select>

            <select class="input-select adm-booster">
              ${state.boosters.map((b) => `<option value="${b.id}" ${o.assignedBoosterId === b.id ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
            </select>

            <span class="muted-text">Tiến độ: <strong>${o.completedUnits}/${o.totalUnits}</strong> ${escapeHtml(o.unitLabel)}</span>
            <button type="button" class="btn-outline btn-sm adm-bump">+${String(o.unitLabel || '').includes('MMR') ? '100 MMR' : `1 ${escapeHtml(o.unitLabel)}`}</button>
            <button type="button" class="btn-outline btn-sm adm-log-win">+ Trận MVP</button>
            <button type="button" class="btn-primary btn-sm adm-save">Lưu</button>
            <button type="button" class="btn-ghost btn-sm adm-del" style="color:#fb7185">Xóa</button>
          </div>
        </div>
      `).join('');

      listEl.querySelectorAll('.admin-order-card').forEach((card) => {
        const code = card.dataset.code;
        const order = orders.find((x) => x.code === code);

        card.querySelector('.adm-save').addEventListener('click', async () => {
          const status = card.querySelector('.adm-status').value;
          const assignedBoosterId = card.querySelector('.adm-booster').value;
          await patchOrder(code, { status, assignedBoosterId });
          showToast(`Đã cập nhật đơn ${code}`);
        });

        card.querySelector('.adm-bump').addEventListener('click', async () => {
          const step = String(order.unitLabel || '').includes('MMR') ? 100 : 1;
          const next = Math.min(order.totalUnits, order.completedUnits + step);
          const status = next >= order.totalUnits ? 'completed' : 'in_progress';
          await patchOrder(code, { completedUnits: next, status });
          showToast(`Đã cập nhật tiến độ ${code}: ${next}/${order.totalUnits}`);
        });

        card.querySelector('.adm-log-win').addEventListener('click', async () => {
          const booster = state.boosters.find((b) => b.id === order.assignedBoosterId) || state.boosters[0];
          const hero = booster.heroes[Math.floor(Math.random() * booster.heroes.length)];
          const k = 10 + Math.floor(Math.random() * 8);
          const d = Math.floor(Math.random() * 2);
          const a = 5 + Math.floor(Math.random() * 8);
          const step = String(order.unitLabel || '').includes('MMR') ? 50 : 1;
          const next = Math.min(order.totalUnits, order.completedUnits + step);
          await patchOrder(code, {
            status: next >= order.totalUnits ? 'completed' : 'in_progress',
            completedUnits: next,
            newMatch: {
              hero,
              kda: `${k}/${d}/${a}`,
              result: 'VICTORY',
              note: `MVP • +${step} ${order.unitLabel}`
            }
          });
          showToast(`Đã thêm trận thắng MVP (${hero}) vào ${code}!`);
        });

        card.querySelector('.adm-del').addEventListener('click', async () => {
          if (!confirm(`Xóa đơn hàng ${code}?`)) return;
          await fetch(`/api/orders/${encodeURIComponent(code)}`, {
            method: 'DELETE',
            headers: { 'x-admin-pin': state.adminPin }
          });
          showToast(`Đã xóa đơn ${code}`);
          loadAdminOrders();
          loadBoosters();
        });
      });
    } catch {
      showToast('Không thể tải danh sách đơn.');
    }
  }

  async function patchOrder(code, body) {
    const res = await fetch(`/api/orders/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': state.adminPin
      },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      await loadAdminOrders();
      await loadBoosters();
      const currentTracked = document.getElementById('trackerInput').value.trim().toUpperCase();
      if (currentTracked === code) trackOrder(code);
    }
  }

  // =========================================================
  // BGM PLAYER (Oblivion — TheFatRat Fred Eddy Remix)
  // =========================================================
  function setupBgmPlayer() {
    const audio = document.getElementById('bgmAudio');
    const playBtn = document.getElementById('bgmPlayBtn');
    const seek = document.getElementById('bgmSeek');
    const vol = document.getElementById('bgmVol');
    const timeEl = document.getElementById('bgmTime');
    const collapseBtn = document.getElementById('bgmCollapseBtn');
    const player = document.getElementById('bgmPlayer');
    const navToggle = document.getElementById('navMusicToggle');
    const navEq = document.getElementById('navEq');
    const navLabel = document.getElementById('navMusicLabel');

    audio.volume = 0.45;

    function fmtTime(sec) {
      if (!Number.isFinite(sec)) return '0:00';
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    function syncPlayUi() {
      const playing = !audio.paused;
      playBtn.textContent = playing ? '❚❚' : '▶';
      navToggle.classList.toggle('playing', playing);
      navEq.classList.toggle('active', playing);
      navLabel.textContent = playing ? 'Đang Phát' : 'Nhạc Nền';
    }

    async function togglePlay() {
      try {
        if (audio.paused) {
          await audio.play();
        } else {
          audio.pause();
        }
        syncPlayUi();
      } catch {
        showToast('Nhấn nút ▶ ở góc trái để bật nhạc nền.');
      }
    }

    playBtn.addEventListener('click', togglePlay);
    navToggle.addEventListener('click', togglePlay);

    audio.addEventListener('timeupdate', () => {
      if (audio.duration) {
        seek.value = String((audio.currentTime / audio.duration) * 100);
        timeEl.textContent = fmtTime(audio.currentTime);
      }
    });

    seek.addEventListener('input', () => {
      if (audio.duration) {
        audio.currentTime = (Number(seek.value) / 100) * audio.duration;
      }
    });

    vol.addEventListener('input', () => {
      audio.volume = Number(vol.value) / 100;
    });

    collapseBtn.addEventListener('click', () => {
      player.classList.toggle('collapsed');
      collapseBtn.textContent = player.classList.contains('collapsed') ? '+' : '−';
    });
  }

  // =========================================================
  // MODALS & DATA LOADING
  // =========================================================
  function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
    document.body.style.overflow = '';
  }

  async function loadBoosters() {
    try {
      const res = await fetch('/api/boosters');
      const data = await res.json();
      state.boosters = data.boosters || [];
      renderHeroSpotlight();
      renderBoosterPicker();
      renderBoostersGrid();
      recalculate();
    } catch {
      showToast('Không thể tải danh sách tuyển thủ.');
    }
  }

  // =========================================================
  // INIT & EVENT BINDINGS
  // =========================================================
  function bindEvents() {
    // Mobile menu
    document.getElementById('mobileMenuBtn').addEventListener('click', () => {
      document.getElementById('navLinks').classList.toggle('open');
    });
    document.querySelectorAll('#navLinks a').forEach((a) => {
      a.addEventListener('click', () => document.getElementById('navLinks').classList.remove('open'));
    });

    // Service tabs
    document.querySelectorAll('.service-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.service-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        state.service = tab.dataset.service;
        ['rank', 'stars', 'mmr', 'placement'].forEach((p) => {
          document.getElementById(`panel-${p}`).classList.toggle('hidden', p !== state.service);
        });
        recalculate();
      });
    });

    // Rank selects
    document.getElementById('fromTier').addEventListener('change', () => {
      syncRankSubControls('from');
      recalculate();
    });
    document.getElementById('toTier').addEventListener('change', () => {
      syncRankSubControls('to');
      recalculate();
    });

    ['fromStars', 'toStars',
      'starBracket', 'starCount', 'mmrHero', 'mmrPackage', 'placementMode', 'placementMatches', 'calcHeroNote'
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', recalculate);
      if (el) el.addEventListener('change', recalculate);
    });

    // Add-ons
    ['addonExpress', 'addonDuo', 'addonHero', 'addonClip', 'addonOffline'].forEach((id) => {
      document.getElementById(id).addEventListener('change', () => {
        if (id === 'addonHero') {
          document.getElementById('heroNoteWrap').classList.toggle('hidden', !document.getElementById(id).checked);
        }
        recalculate();
      });
    });

    // Voucher
    document.getElementById('applyVoucherBtn').addEventListener('click', () => {
      state.voucherCode = document.getElementById('voucherInput').value.trim().toUpperCase();
      recalculate();
    });
    document.querySelectorAll('.voucher-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.voucherCode = chip.dataset.code;
        document.getElementById('voucherInput').value = chip.dataset.code;
        recalculate();
      });
    });

    // Role filters
    document.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.activeRoleFilter = btn.dataset.role;
        renderBoostersGrid();
      });
    });

    // Checkout
    document.getElementById('openCheckoutBtn').addEventListener('click', openCheckout);
    document.getElementById('checkoutForm').addEventListener('submit', submitCheckout);
    document.querySelectorAll('#payMethods .pay-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        document.querySelectorAll('#payMethods .pay-option').forEach((o) => o.classList.remove('active'));
        opt.classList.add('active');
      });
    });

    document.getElementById('copyOrderCodeBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(state.lastCreatedOrderCode);
        showToast(`Đã sao chép mã ${state.lastCreatedOrderCode}`);
      } catch {
        showToast(`Mã đơn của bạn: ${state.lastCreatedOrderCode}`);
      }
    });

    document.getElementById('trackCreatedOrderBtn').addEventListener('click', () => {
      closeModal('checkoutModal');
      trackOrder(state.lastCreatedOrderCode);
      document.getElementById('tracker').scrollIntoView({ behavior: 'smooth' });
    });

    // Tracker
    document.getElementById('trackerForm').addEventListener('submit', (e) => {
      e.preventDefault();
      trackOrder(document.getElementById('trackerInput').value);
    });
    document.querySelectorAll('.demo-code-btn').forEach((btn) => {
      btn.addEventListener('click', () => trackOrder(btn.dataset.code));
    });

    // Reviews
    document.getElementById('reviewForm').addEventListener('submit', submitReview);

    // Admin
    document.getElementById('openAdminBtn').addEventListener('click', openAdmin);
    document.getElementById('footerAdminLink').addEventListener('click', openAdmin);
    document.getElementById('adminLoginForm').addEventListener('submit', handleAdminLogin);
    document.getElementById('adminRefreshBtn').addEventListener('click', loadAdminOrders);
    document.getElementById('adminLogoutBtn').addEventListener('click', () => {
      state.adminPin = '';
      sessionStorage.removeItem('zboost_admin_pin');
      document.getElementById('adminLoginView').classList.remove('hidden');
      document.getElementById('adminWorkspace').classList.add('hidden');
    });

    // Close modals
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['checkoutModal', 'boosterModal', 'adminModal'].forEach(closeModal);
      }
    });
  }

  async function init() {
    populateRankSelects();
    bindEvents();
    setupBgmPlayer();
    await Promise.all([loadBoosters(), loadReviews()]);
    resetSpotlightTimer();
    trackOrder('ZB-8801');
  }

  init();
})();
