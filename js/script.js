const today = new Date("2026-05-15");
function getPastDateStr(days) {
    const d = new Date(today);
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0];
}

const rawData = [
    { id: 1, category: "실적/재무", title: "NICE평가정보, 2024년 창사 이래 최대 실적 달성", summary: "개인 및 기업 CB 사업의 안정적인 수요를 바탕으로 연결 기준 매출 5,000억 원 돌파. 견조한 펀더멘털 입증.", source: "금융보도", date: getPastDateStr(1) },
    { id: 2, category: "마이데이터/신사업", title: "나이스지키미, 마이데이터 '내 주식 몇 등급' 서비스 전격 출시", summary: "금융을 넘어 생활 데이터 전반으로 영역을 확장. 이종 산업 데이터 융합 가속화.", source: "IT뉴스", date: getPastDateStr(3) },
    { id: 3, category: "신용평가/CB", title: "비금융 데이터 결합한 '대안신용평가' 모델 고도화", summary: "통신, 이커머스 등 비금융 데이터를 결합한 대안신용평가 모델을 구축하여 한계 보완", source: "테크데일리", date: getPastDateStr(5) },
    { id: 4, category: "글로벌", title: "스노우플레이크 마켓플레이스 입점, 글로벌 데이터 유통망 확보", summary: "데이터 제공 방식 혁신 및 글로벌 시장 진출", source: "글로벌경제", date: getPastDateStr(10) },
    { id: 5, category: "글로벌", title: "베트남 등 동남아시아 시장 진출 본격화", summary: "국내 1위 CB 역량을 바탕으로 베트남 등 해외 시장에 진출하여 도약 추진", source: "아시아경제", date: getPastDateStr(15) },
    { id: 6, category: "신용평가/CB", title: "기술평가(TCB) 사업 우수 성과, 에티포스 'TI-1' 등급 부여", summary: "기업 대상 기술신용평가(TCB) 부문에서 꾸준한 성과 창출", source: "벤처타임스", date: getPastDateStr(20) },
    { id: 7, category: "마이데이터/신사업", title: "데이터 기반 AI 솔루션 사업 부문 강화 선언", summary: "기업의 데이터 분석 니즈를 충족시키는 AI 마케팅 솔루션 출시 임박", source: "AI타임즈", date: getPastDateStr(25) },
    { id: 8, category: "실적/재무", title: "LS증권, NICE평가정보 투자의견 'BUY' 목표가 유지", summary: "1분기 안정적 수익 창출을 근거로 긍정적 전망 제시", source: "증권뉴스", date: getPastDateStr(28) },
    { id: 9, category: "마이데이터/신사업", title: "여행어때 서비스와 마이데이터 결합 시너지", summary: "이종 산업간 데이터 융합을 통한 고객 맞춤형 추천 서비스 박차", source: "라이프매거진", date: getPastDateStr(35) },
    { id: 10, category: "신용평가/CB", title: "기업CB 데이터베이스 아시아 최대 규모 달성", summary: "수백만 건의 기업 정보를 바탕으로 정교한 리스크 분석 제공", source: "비즈인포", date: getPastDateStr(40) }
];

let filteredData = [...rawData];
let displayCount = 6;
let showBookmarksOnly = false;
const ITEMS_PER_PAGE = 6;
const BOOKMARKS_KEY = 'nice_bookmarks_premium';
let bookmarks = JSON.parse(localStorage.getItem(BOOKMARKS_KEY)) || [];

const DART_API_KEY = CONFIG.DART_API_KEY;

// -------------------------
// Helper: Robust Fetch with Proxies
// -------------------------
async function fetchWithProxies(targetUrl) {
    const proxies = [
        { url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl)}`, type: 'direct' },
        { url: `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`, type: 'direct' },
        { url: `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`, type: 'allorigins' }
    ];

    for (const proxy of proxies) {
        try {
            const response = await fetch(proxy.url);
            if (!response.ok) continue;
            let data;
            if (proxy.type === 'allorigins') {
                const wrapper = await response.json();
                data = JSON.parse(wrapper.contents);
            } else {
                data = await response.json();
            }
            if (data) return data;
        } catch (e) { console.warn(`Proxy ${proxy.type} failed`, e); }
    }
    throw new Error("데이터 조회 실패 (프록시 서버 오류)");
}

// -------------------------
// Weather Ticker
// -------------------------
const weatherTickerContent = document.getElementById('weatherTickerContent');
async function fetchWeatherData() {
    const API_KEY = CONFIG.ACCUWEATHER_API_KEY;
    const TARGET_URL = `https://dataservice.accuweather.com/currentconditions/v1/topcities/50?apikey=${API_KEY}`;
    try {
        const data = await fetchWithProxies(TARGET_URL);
        if (Array.isArray(data)) {
            let tickerHtml = '';
            data.forEach(city => {
                tickerHtml += `<div class="weather-item"><span class="weather-city">${city.LocalizedName}</span><span class="weather-text">${city.WeatherText}</span><span class="weather-temp">${city.Temperature.Metric.Value}°${city.Temperature.Metric.Unit}</span></div>`;
            });
            weatherTickerContent.innerHTML = tickerHtml + tickerHtml;
        }
    } catch (e) { weatherTickerContent.innerHTML = '<span>날씨 정보를 불러올 수 없습니다.</span>'; }
}

// -------------------------
// News Feed Logic
// -------------------------
const newsGrid = document.getElementById('newsGrid');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const globalSearch = document.getElementById('globalSearch');

function renderCards() {
    newsGrid.innerHTML = '';
    const dataToShow = filteredData.slice(0, displayCount);
    if (filteredData.length === 0) {
        newsGrid.innerHTML = '<div class="empty-state"><i class="fas fa-search"></i><p>검색 결과가 없습니다.</p></div>';
        loadMoreBtn.classList.add('hidden');
        return;
    }
    dataToShow.forEach((item) => {
        const isBookmarked = bookmarks.includes(item.id);
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `<div class="card-header"><span class="card-category">${item.category}</span></div><div class="card-body"><h3 class="card-title">${item.title}</h3><p class="card-summary">${item.summary}</p></div><div class="card-footer"><span class="source">${item.source}</span><span class="date">${item.date}</span><button class="bookmark-icon ${isBookmarked ? 'active' : ''}" onclick="toggleBookmark(event, ${item.id})" style="background:none; border:none; cursor:pointer; color: ${isBookmarked ? '#f59e0b' : '#cbd5e1'}; font-size: 1.1rem;"><i class="${isBookmarked ? 'fas' : 'far'} fa-star"></i></button></div>`;
        newsGrid.appendChild(card);
    });
    if (filteredData.length > displayCount) loadMoreBtn.classList.remove('hidden');
    else loadMoreBtn.classList.add('hidden');
}

function applyFilters() {
    const query = globalSearch.value.toLowerCase();
    const activeChip = document.querySelector('.cat-chip.active');
    const activeCat = activeChip ? activeChip.dataset.cat : 'all';
    filteredData = rawData.filter(item => {
        const matchSearch = item.title.toLowerCase().includes(query) || item.summary.toLowerCase().includes(query);
        const matchCat = activeCat === 'all' || item.category === activeCat;
        const matchBookmark = !showBookmarksOnly || bookmarks.includes(item.id);
        return matchSearch && matchCat && matchBookmark;
    });
    displayCount = ITEMS_PER_PAGE;
    renderCards();
}

// -------------------------
// TradingView Loader
// -------------------------
let tvWidgetsLoaded = false;
function loadTradingViewWidgets() {
    if (tvWidgetsLoaded) return;
    tvWidgetsLoaded = true;

    // 1. Tickers Widget
    const tickersScript = document.createElement('script');
    tickersScript.src = "https://s3.tradingview.com/external-embedding/embed-widget-tickers.js";
    tickersScript.async = true;
    tickersScript.innerHTML = JSON.stringify({
        "symbols": [
            { "proName": "KRX:KOSPI", "title": "KOSPI" },
            { "proName": "KRX:KOSDAQ", "title": "KOSDAQ" },
            { "proName": "FX_IDC:USDKRW", "title": "USD/KRW" }
        ],
        "colorTheme": "light", "isTransparent": true, "showSymbolLogo": true, "locale": "ko"
    });
    document.getElementById('tv-indices-widget').appendChild(tickersScript);

    // 2. Advanced Chart Widget
    const tvScript = document.createElement('script');
    tvScript.src = "https://s3.tradingview.com/tv.js";
    tvScript.onload = () => {
        if (typeof TradingView !== 'undefined') {
            new TradingView.widget({
                "autosize": true,
                "symbol": "KRX:030190",
                "interval": "D",
                "timezone": "Asia/Seoul",
                "theme": "light",
                "style": "1",
                "locale": "ko",
                "toolbar_bg": "#f1f3f6",
                "enable_publishing": false,
                "hide_top_toolbar": false,
                "container_id": "tradingview_030190_container"
            });
        }
    };
    document.head.appendChild(tvScript);
}

// -------------------------
// Navigation & Tab Logic
// -------------------------
const tabLinks = document.querySelectorAll('.tab-link');
const tabContents = document.querySelectorAll('.tab-content');
tabLinks.forEach(link => {
    link.addEventListener('click', () => {
        const targetId = link.dataset.tab;
        tabLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        tabContents.forEach(content => {
            content.classList.remove('active');
            if (content.id === targetId) content.classList.add('active');
        });
        if (targetId === 'market-section') loadTradingViewWidgets();
    });
});

// -------------------------
// Open DART Logic
// -------------------------
const fetchCompanyBtn = document.getElementById('fetchCompanyBtn');
const companyResult = document.getElementById('companyResult');
if (fetchCompanyBtn) {
    fetchCompanyBtn.addEventListener('click', async () => {
        const corpCode = document.getElementById('corpCodeInput').value.trim() || "00158325";
        companyResult.innerHTML = '<div class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>조회 중...</p></div>';
        try {
            const TARGET_URL = `https://opendart.fss.or.kr/api/company.json?crtfc_key=${DART_API_KEY}&corp_code=${corpCode}`;
            const data = await fetchWithProxies(TARGET_URL);
            if (data && data.status === '000') {
                const fields = [
                    { label: "정식명칭", value: data.corp_name, icon: "fa-signature" },
                    { label: "대표자명", value: data.ceo_nm, icon: "fa-user-tie" },
                    { label: "종목코드", value: data.stock_code, icon: "fa-barcode" },
                    { label: "주소", value: data.adres, icon: "fa-location-dot" }
                ];
                companyResult.innerHTML = fields.map(f => `<div class="info-item"><span class="info-label"><i class="fas ${f.icon}"></i> ${f.label}</span><span class="info-value">${f.value}</span></div>`).join('');
            } else throw new Error(data.message);
        } catch (e) { companyResult.innerHTML = `<p>${e.message}</p>`; }
    });
}

// Shareholders
const fetchShareholdersBtn = document.getElementById('fetchShareholdersBtn');
const marketExtraData = document.getElementById('marketExtraData');
if (fetchShareholdersBtn) {
    fetchShareholdersBtn.addEventListener('click', async () => {
        marketExtraData.innerHTML = '<div class="empty-state"><i class="fas fa-spinner fa-spin"></i><p>조회 중...</p></div>';
        try {
            // URL 파라미터를 명확히 설정 (typo 방지)
            const TARGET_URL = `https://opendart.fss.or.kr/api/majorStock.json?crtfc_key=${DART_API_KEY}&corp_code=00158325`;
            const data = await fetchWithProxies(TARGET_URL);
            if (data && data.status === '000') {
                const html = `<table class="shareholder-table"><thead><tr><th>주주명</th><th>지분율</th><th>변동사유</th></tr></thead><tbody>${data.list.slice(0, 5).map(s => `<tr><td>${s.shrholdr_nm}</td><td>${s.stkrt_bg_rate}%</td><td>${s.prmsn_nm || '-'}</td></tr>`).join('')}</tbody></table>`;
                marketExtraData.innerHTML = html;
            } else throw new Error(data.message || "데이터를 찾을 수 없습니다.");
        } catch (e) { marketExtraData.innerHTML = `<p style="padding: 2rem; color: #ef4444;">${e.message}</p>`; }
    });
}

// Init
fetchWeatherData();
renderCards();
