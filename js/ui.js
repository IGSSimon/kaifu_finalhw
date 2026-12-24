/* =========================================================
   ui.js｜畫面層（第 4 個載入）
   職責：所有 render 函式、三種狀態提示、Toast、動畫。
   安全原則：
   - 自建 JSON 的酒款資料可以用 innerHTML 組字串。
   - 使用者輸入（評論、心得）一律用 textContent，避免 XSS。
   ========================================================= */

const exploreStatusEl = document.querySelector('#exploreStatus')
const whiskyListEl = document.querySelector('#whiskyList')
const resultCountEl = document.querySelector('#resultCount')
const featuredListEl = document.querySelector('#featuredList')
const favoriteListEl = document.querySelector('#favoriteList')
const recommendListEl = document.querySelector('#recommendList')
const recommendNoteEl = document.querySelector('#recommendNote')
const profilePanelEl = document.querySelector('#profilePanel')
const tastingListEl = document.querySelector('#tastingList')
const pickListEl = document.querySelector('#pickList')
const photoPreviewEl = document.querySelector('#photoPreview')
const detailTitleEl = document.querySelector('#detailTitle')
const detailBodyEl = document.querySelector('#detailBody')
const guideListEl = document.querySelector('#guideList')
const guideIntroEl = document.querySelector('#guideIntro')
const favCountEl = document.querySelector('#favCount')
const toastBodyEl = document.querySelector('#toastBody')

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
let featuredSwiper = null

/* ---------- 小工具 ---------- */

// 建立元素並用 textContent 填字（安全）
function createEl(tag, className = '', text = '') {
	const el = document.createElement(tag)
	if (className) el.className = className
	if (text) el.textContent = text
	return el
}

function formatPrice(n) {
	return `NT$ ${Number(n).toLocaleString('zh-TW')}`
}

function formatAge(age) {
	return age ? `${age} 年` : '無年份標示'
}

// 星等圖示（只吃數字，安全）
function starsHTML(rating) {
	const full = Math.round(Number(rating) || 0)
	let html = ''
	for (let i = 1; i <= 5; i++) {
		html += `<i class="bi ${i <= full ? 'bi-star-fill' : 'bi-star'}" aria-hidden="true"></i>`
	}
	return `<span class="stars" role="img" aria-label="${full} 顆星">${html}</span>`
}

// 酒瓶照片（Wikimedia Commons，授權標示見詳細頁與 README）
// image 只接受 ./images/whiskies/數字.jpg，避免資料被改成奇怪的網址
function bottleVisual(whisky, height = 150) {
	const h = Number(height)
	if (/^\.\/images\/whiskies\/\d+\.jpg$/.test(whisky.image)) {
		return `<img class="bottle-photo" src="${whisky.image}" alt="${whisky.name} 酒瓶照片" height="${h}" loading="lazy" decoding="async" />`
	}
	return `<span class="bottle-photo bottle-photo-empty" style="height:${h}px" role="img" aria-label="尚無照片"><i class="bi bi-image" aria-hidden="true"></i></span>`
}

/* ---------- 三種狀態 ---------- */

function renderLoading(container, text = '資料載入中…') {
	container.innerHTML = `
		<div class="state-box">
			<div class="spinner-border text-amber mb-2" role="status"><span class="visually-hidden">載入中</span></div>
			<p class="mb-0">${text}</p>
		</div>`
}

function renderError(container, message) {
	container.innerHTML = `
		<div class="alert alert-amber-danger d-flex flex-wrap align-items-center gap-3" role="alert">
			<i class="bi bi-wifi-off fs-4" aria-hidden="true"></i>
			<div class="flex-fill">
				<strong>資料載入失敗</strong>
				<p class="mb-0 small">${message}</p>
			</div>
			<button type="button" class="btn btn-amber btn-sm" data-action="retry">重新載入</button>
		</div>`
}

function renderEmpty(container, { icon, title, desc, actionHTML = '' }) {
	container.innerHTML = `
		<div class="col-12">
			<div class="state-box">
				<i class="bi ${icon}" aria-hidden="true"></i>
				<p class="fw-bold mb-1">${title}</p>
				<p class="mb-3 small">${desc}</p>
				${actionHTML}
			</div>
		</div>`
}

/* ---------- 酒款卡片 ---------- */

function whiskyCardHTML(w, ctx) {
	const isFav = ctx.favorites.includes(w.id)
	const { avg, count } = getAverageRating(w, ctx.myReviews)
	const rec = ctx.recMap ? ctx.recMap[w.id] : null
	const colClass = ctx.colClass || 'col-12 col-sm-6 col-lg-4 col-xl-3'

	// 推薦卡：酒瓶左上角放排名＋契合度（新手推薦沒有排名），內文放推薦理由
	const recBadge = rec
		? `<span class="rec-badge">${
				rec.match === null
					? '<span class="rec-match">新手推薦</span>'
					: `<span class="rec-rank">No.${rec.rank}</span><span class="rec-match">契合度 ${rec.match}%</span>`
			}</span>`
		: ''

	const recBlock = rec
		? `<div class="rec-reasons">
			   <p class="rec-reasons-title">推薦理由</p>
			   <ul class="reason-list">${rec.reasons.map((r) => `<li>${r}</li>`).join('')}</ul>
		   </div>`
		: `<div class="chip-list">${w.flavors
				.slice(0, 3)
				.map((f) => `<span class="chip">${f}</span>`)
				.join('')}</div>`

	return `
	<div class="${colClass} card-col">
		<article class="whisky-card">
			<div class="bottle-stage${rec ? ' has-badge' : ''}">${recBadge}${bottleVisual(w)}</div>
			<div class="card-main">
				<div>
					<h3>${w.name}</h3>
					<p class="name-en">${w.nameEn}</p>
				</div>
				<div class="meta-row">
					<span>${w.type}</span><span>${w.region}</span><span>${formatAge(w.age)}</span><span>${w.abv}%</span>
				</div>
				<div class="d-flex justify-content-between align-items-center">
					<span>${starsHTML(avg)} <span class="small text-soft">${avg.toFixed(1)}（${count}）</span></span>
					<span class="price-from small">${formatPrice(getLowestPrice(w))} 起</span>
				</div>
				${recBlock}
				<div class="card-actions">
					<button type="button" class="btn btn-amber btn-sm flex-fill" data-detail-id="${w.id}">看詳細</button>
					<button type="button" class="btn btn-ghost btn-icon btn-fav ${isFav ? 'is-active' : ''}" data-fav-id="${w.id}"
						aria-pressed="${isFav}" aria-label="${isFav ? '取消收藏' : '加入收藏'}：${w.name}">
						<i class="bi ${isFav ? 'bi-heart-fill' : 'bi-heart'}" aria-hidden="true"></i>
					</button>
				</div>
			</div>
		</article>
	</div>`
}

function renderWhiskyGrid(container, list, ctx) {
	container.innerHTML = list.map((w) => whiskyCardHTML(w, ctx)).join('')
	animateIn(container.querySelectorAll('.card-col'))
}

function renderResultCount(shown, total) {
	resultCountEl.textContent = shown === total ? `共 ${total} 支` : `找到 ${shown} 支（共 ${total} 支）`
}

// 篩選下拉選單：從資料自動產生選項
function fillFilterOptions(whiskies) {
	const unique = (arr) => [...new Set(arr)]
	const fill = (selector, values) => {
		const select = document.querySelector(selector)
		values.forEach((v) => select.append(new Option(v, v)))
	}
	fill('#typeFilter', unique(whiskies.map((w) => w.type)))
	fill('#regionFilter', unique(whiskies.map((w) => w.region)))
	fill('#flavorFilter', unique(whiskies.flatMap((w) => w.flavors)).sort((a, b) => a.localeCompare(b, 'zh-Hant')))
}

/* ---------- 首頁精選（Swiper） ---------- */

function renderFeatured(list, myReviews) {
	featuredListEl.innerHTML = list
		.map((w) => {
			const { avg } = getAverageRating(w, myReviews)
			return `
			<div class="swiper-slide h-auto">
				<button type="button" class="featured-slide" data-detail-id="${w.id}">
					${bottleVisual(w, 120)}
					<span>
						<span class="slide-title">${w.name}</span>
						<span class="d-block small text-soft mb-2">${w.region}，${w.type}</span>
						${starsHTML(avg)}
						<span class="d-block small mt-2">${w.notes.palate || ''}</span>
					</span>
				</button>
			</div>`
		})
		.join('')

	if (typeof Swiper === 'undefined') return // Swiper 沒載入也不影響其他功能
	if (featuredSwiper) featuredSwiper.destroy(true, true)
	featuredSwiper = new Swiper('.featured-swiper', {
		slidesPerView: 1,
		spaceBetween: 16,
		loop: list.length > 2,
		autoplay: prefersReducedMotion ? false : { delay: 4500, disableOnInteraction: true, pauseOnMouseEnter: true },
		pagination: { el: '.swiper-pagination', clickable: true },
		breakpoints: { 576: { slidesPerView: 1.3 }, 992: { slidesPerView: 1.15 } },
		a11y: { prevSlideMessage: '上一張', nextSlideMessage: '下一張', paginationBulletMessage: '第 {{index}} 張' },
	})
}

/* ---------- 詳細 Modal ---------- */

function renderDetail(w, ctx) {
	const isFav = ctx.favorites.includes(w.id)
	const lowest = getLowestPrice(w)
	const sortedPrices = [...w.prices].sort((a, b) => a.price - b.price)
	const s = w.serving

	detailTitleEl.textContent = w.name
	detailBodyEl.innerHTML = `
	<div class="detail-hero">
		<div class="text-center">${bottleVisual(w, 160)}<p class="photo-credit" data-photo-credit></p></div>
		<div>
			<p class="name-en mb-1">${w.nameEn}</p>
			<div class="chip-list mb-2">
				<span class="chip chip-amber">${w.type}</span>
				<span class="chip">${w.country}／${w.region}</span>
				<span class="chip">${formatAge(w.age)}</span>
				<span class="chip">酒精度 ${w.abv}%</span>
			</div>
			<p class="mb-2 small text-soft">${w.quality}</p>
			<button type="button" class="btn btn-sm btn-ghost btn-fav ${isFav ? 'is-active' : ''}" data-fav-id="${w.id}" aria-pressed="${isFav}">
				<i class="bi ${isFav ? 'bi-heart-fill' : 'bi-heart'}" aria-hidden="true"></i> ${isFav ? '已收藏' : '加入收藏'}
			</button>
		</div>
	</div>

	<ul class="nav nav-tabs" role="tablist">
		<li class="nav-item" role="presentation"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-basic" type="button" role="tab">基本資訊</button></li>
		<li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-make" type="button" role="tab">釀造與風味</button></li>
		<li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-price" type="button" role="tab">通路價格</button></li>
		<li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-serve" type="button" role="tab">適飲建議</button></li>
		<li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-review" type="button" role="tab">評論</button></li>
	</ul>
	<div class="tab-content">
		<div class="tab-pane fade show active" id="tab-basic" role="tabpanel">
			<table class="table info-table">
				<tbody>
					<tr><th scope="row">酒廠</th><td>${w.distillery}</td></tr>
					<tr><th scope="row">產地</th><td>${w.country}，${w.region}</td></tr>
					<tr><th scope="row">類型</th><td>${w.type}</td></tr>
					<tr><th scope="row">酒齡</th><td>${formatAge(w.age)}</td></tr>
					<tr><th scope="row">酒精度</th><td>${w.abv}%</td></tr>
					<tr><th scope="row">泥煤程度</th><td>${w.peat} / 5</td></tr>
					<tr><th scope="row">酒體</th><td>${w.body} / 5（1 輕盈、5 厚重）</td></tr>
				</tbody>
			</table>
		</div>
		<div class="tab-pane fade" id="tab-make" role="tabpanel">
			<h3 class="h6 text-soft">成份</h3>
			<p>${w.ingredients}</p>
			<h3 class="h6 text-soft">熟成桶</h3>
			<div class="chip-list mb-3">${w.cask.map((c) => `<span class="chip">${c}</span>`).join('')}</div>
			<h3 class="h6 text-soft">釀造方法</h3>
			<p>${w.process}</p>
			<h3 class="h6 text-soft">風味標籤</h3>
			<div class="chip-list mb-3">${w.flavors.map((f) => `<span class="chip chip-amber">${f}</span>`).join('')}</div>
			<table class="table info-table">
				<tbody>
					<tr><th scope="row">香氣</th><td>${w.notes.nose || '—'}</td></tr>
					<tr><th scope="row">口感</th><td>${w.notes.palate || '—'}</td></tr>
					<tr><th scope="row">尾韻</th><td>${w.notes.finish || '—'}</td></tr>
				</tbody>
			</table>
		</div>
		<div class="tab-pane fade" id="tab-price" role="tabpanel">
			<table class="table info-table">
				<thead><tr><th scope="col">通路</th><th scope="col" class="text-end">參考價</th><th scope="col" class="text-end">價格日期</th></tr></thead>
				<tbody>
					${sortedPrices
						.map(
							(p) => `<tr>
								<td>${p.channel} ${p.price === lowest ? '<span class="chip chip-amber ms-1">最低</span>' : ''}</td>
								<td class="text-end ${p.price === lowest ? 'price-best' : ''}">${formatPrice(p.price)}</td>
								<td class="text-end text-soft">${p.date}</td>
							</tr>`,
						)
						.join('')}
				</tbody>
			</table>
			<p class="small text-soft mt-3 mb-0"><i class="bi bi-info-circle" aria-hidden="true"></i> 以上為作業用示意參考價，實際售價與庫存請以各通路公告為準。</p>
		</div>
		<div class="tab-pane fade" id="tab-serve" role="tabpanel">
			<div class="serve-grid">
				<div class="serve-item"><i class="bi bi-cup" aria-hidden="true"></i><h3>建議酒杯</h3><p class="mb-0">${s.glass || '—'}</p></div>
				<div class="serve-item"><i class="bi bi-thermometer-half" aria-hidden="true"></i><h3>適飲溫度</h3><p class="mb-0">${s.temperature || '—'}</p></div>
				<div class="serve-item"><i class="bi bi-droplet" aria-hidden="true"></i><h3>加水比例</h3><p class="mb-0">${s.water || '—'}</p></div>
				<div class="serve-item"><i class="bi bi-list-check" aria-hidden="true"></i><h3>推薦喝法</h3>
					<div class="chip-list">${(s.styles || []).map((st) => `<span class="chip">${st}</span>`).join('')}</div>
				</div>
			</div>
			${s.tip ? `<p class="mt-3 mb-0"><i class="bi bi-lightbulb text-soft" aria-hidden="true"></i> ${s.tip}</p>` : ''}
		</div>
		<div class="tab-pane fade" id="tab-review" role="tabpanel">
			<div id="reviewPane"></div>
		</div>
	</div>`

	renderPhotoCredit(w)
	renderReviewPane(w, ctx)
}

// 照片出處（CC 授權規定要標作者與授權）：作者名稱來自外部，用 textContent 填入
function renderPhotoCredit(w) {
	const creditEl = detailBodyEl.querySelector('[data-photo-credit]')
	if (!w.image || !w.credit) {
		creditEl.remove()
		return
	}
	const link = createEl('a', '', `${w.credit.author}／${w.credit.license}`)
	if (/^https:\/\/commons\.wikimedia\.org\//.test(w.credit.source)) {
		link.href = w.credit.source
		link.target = '_blank'
		link.rel = 'noopener'
	}
	creditEl.append('照片：', link, '（Wikimedia Commons）')
}

// 評論分頁：使用者內容全部用 textContent
function renderReviewPane(w, ctx) {
	const pane = document.querySelector('#reviewPane')
	if (!pane) return
	pane.innerHTML = ''

	const { avg, count } = getAverageRating(w, ctx.myReviews)
	const summary = createEl('p', 'mb-3')
	summary.innerHTML = `${starsHTML(avg)} <strong class="ms-1">${avg.toFixed(1)}</strong> <span class="text-soft small">（${count} 則評論）</span>`
	pane.append(summary)

	// 我的評論：顯示或表單
	const mine = ctx.myReviews.find((r) => r.whiskyId === w.id)
	if (mine && !ctx.editingReview) {
		const box = createEl('div', 'my-review mb-3')
		const head = createEl('div', 'd-flex justify-content-between align-items-center flex-wrap gap-2')
		const left = createEl('div')
		left.append(createEl('strong', '', '我的評論 '))
		left.insertAdjacentHTML('beforeend', starsHTML(mine.rating))
		const actions = createEl('div', 'd-flex gap-2')
		actions.innerHTML = `
			<button type="button" class="btn btn-sm btn-ghost" data-review-action="edit">編輯</button>
			<button type="button" class="btn btn-sm btn-ghost" data-review-action="delete">刪除</button>`
		head.append(left, actions)
		box.append(head, createEl('p', 'review-text', mine.text), createEl('p', 'small text-soft mb-0 mt-1', mine.date))
		pane.append(box)
	} else {
		const form = createEl('form', 'my-review mb-3')
		form.id = 'reviewForm'
		form.noValidate = true
		form.innerHTML = `
			<p class="fw-bold mb-2">${mine ? '編輯我的評論' : '寫下你的評論'}</p>
			<div class="star-input mb-2" id="reviewStars" role="radiogroup" aria-label="評論分數"></div>
			<label for="reviewText" class="visually-hidden">評論內容</label>
			<textarea id="reviewText" class="form-control mb-2" rows="3" maxlength="300" placeholder="喝起來怎麼樣？（最多 300 字）"></textarea>
			<div class="invalid-msg mb-2" id="reviewError" hidden></div>
			<div class="d-flex gap-2">
				<button type="submit" class="btn btn-amber btn-sm">${mine ? '更新評論' : '送出評論'}</button>
				${mine ? '<button type="button" class="btn btn-ghost btn-sm" data-review-action="cancel">取消</button>' : ''}
			</div>`
		pane.append(form)
		form.querySelector('#reviewText').value = mine ? mine.text : ''
		renderStarInput(form.querySelector('#reviewStars'), mine ? mine.rating : 0)
	}

	// 範例評論
	const list = createEl('div')
	w.reviews.forEach((r) => {
		const item = createEl('div', 'review-item')
		const head = createEl('div', 'd-flex flex-wrap align-items-center gap-2')
		head.append(createEl('strong', '', r.user))
		head.insertAdjacentHTML('beforeend', starsHTML(r.rating))
		head.append(createEl('span', 'chip', '範例'), createEl('span', 'small text-soft ms-auto', r.date))
		item.append(head, createEl('p', 'review-text', r.text))
		list.append(item)
	})
	pane.append(list)
}

/* ---------- 星等輸入 ---------- */

function renderStarInput(container, value) {
	container.dataset.value = value
	container.innerHTML = [1, 2, 3, 4, 5]
		.map(
			(n) => `<button type="button" role="radio" data-star="${n}" aria-checked="${n === value}" aria-label="${n} 顆星"
				class="${n <= value ? 'is-on' : ''}"><i class="bi ${n <= value ? 'bi-star-fill' : 'bi-star'}" aria-hidden="true"></i></button>`,
		)
		.join('')
}

/* ---------- 拍照品飲 ---------- */

function renderPhotoPreview(dataURL) {
	photoPreviewEl.innerHTML = ''
	if (dataURL) {
		const img = createEl('img')
		img.src = dataURL
		img.alt = '品飲照片預覽'
		photoPreviewEl.append(img)
	} else {
		photoPreviewEl.innerHTML = '<i class="bi bi-image" aria-hidden="true"></i><p class="mb-0">還沒有照片（可略過）</p>'
	}
	document.querySelector('#removePhoto').hidden = !dataURL
}

function renderPickList(list, selectedId) {
	if (list.length === 0) {
		pickListEl.innerHTML = '<p class="pick-empty mb-0">查無符合的酒款，換個關鍵字試試</p>'
		return
	}
	pickListEl.innerHTML = list
		.map(
			(w) => `
			<button type="button" class="pick-item" role="radio" data-pick-id="${w.id}" aria-checked="${w.id === selectedId}">
				${bottleVisual(w, 40)}
				<span class="flex-fill">
					<span class="d-block">${w.name}</span>
					<span class="small">${w.nameEn}</span>
				</span>
				${w.id === selectedId ? '<i class="bi bi-check-circle-fill pick-check" aria-hidden="true"></i>' : ''}
			</button>`,
		)
		.join('')
}

function renderTastings(tastings, whiskyMap) {
	tastingListEl.innerHTML = ''
	if (tastings.length === 0) {
		renderEmpty(tastingListEl, {
			icon: 'bi-journal',
			title: '還沒有品飲紀錄',
			desc: '拍下你正在喝的那一瓶，留下第一筆紀錄吧。',
		})
		return
	}
	const sorted = [...tastings].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id - a.id)
	sorted.forEach((t) => {
		const w = whiskyMap[t.whiskyId]
		const col = createEl('div', 'col-12 col-md-6 card-col')
		const card = createEl('article', 'record-card')

		let thumb
		if (t.photo) {
			thumb = createEl('img', 'record-thumb')
			thumb.src = t.photo
			thumb.alt = `${w ? w.name : '酒款'}的品飲照片`
		} else {
			thumb = createEl('div', 'record-thumb')
			if (w) thumb.innerHTML = bottleVisual(w, 80)
		}

		const body = createEl('div')
		const head = createEl('div', 'd-flex justify-content-between align-items-start gap-2')
		const title = createEl('h4', '', w ? w.name : '已移除的酒款')
		head.append(title)
		const actions = createEl('div', 'd-flex gap-1 flex-shrink-0')
		actions.innerHTML = `
			<button type="button" class="btn btn-ghost btn-icon btn-sm" data-edit-tasting="${t.id}" aria-label="編輯這筆紀錄"><i class="bi bi-pencil" aria-hidden="true"></i></button>
			<button type="button" class="btn btn-ghost btn-icon btn-sm" data-delete-tasting="${t.id}" aria-label="刪除這筆紀錄"><i class="bi bi-trash" aria-hidden="true"></i></button>`
		head.append(actions)

		const meta = createEl('div', 'd-flex flex-wrap align-items-center gap-2 small text-soft')
		meta.insertAdjacentHTML('beforeend', starsHTML(t.rating))
		meta.append(createEl('span', '', t.date))
		if (w) {
			const link = createEl('button', 'btn btn-link btn-sm p-0', '看酒款')
			link.type = 'button'
			link.dataset.detailId = w.id
			meta.append(link)
		}

		body.append(head, meta, createEl('p', 'record-note', t.note || '（沒有寫心得）'))
		card.append(thumb, body)
		col.append(card)
		tastingListEl.append(col)
	})
	animateIn(tastingListEl.querySelectorAll('.card-col'))
}

/* ---------- 收藏 ---------- */

function updateFavCount(n) {
	favCountEl.textContent = n
}

/* ---------- 推薦 ---------- */

function renderProfile(profile) {
	const { counts } = profile
	const basis = `依據：收藏 ${counts.favorites} 支、評論 ${counts.reviews} 則、品飲紀錄 ${counts.tastings} 筆`

	if (profile.isCold) {
		profilePanelEl.innerHTML = `
			<h3 class="h5">你的口味輪廓</h3>
			<p class="text-soft small">${basis}</p>
			<p class="mb-3">還不夠了解你。收藏喜歡的酒、或給 4 星以上的評分，輪廓就會出現。</p>
			<a href="#explore" class="btn btn-amber btn-sm">去酒庫逛逛</a>`
		return
	}

	const flavors = topEntries(profile.flavorScore, 5)
	const regions = topEntries(profile.regionScore, 3)
	const peatPct = Math.round((profile.peatPref / 5) * 100)
	const bodyPct = Math.round(((profile.bodyPref - 1) / 4) * 100)

	profilePanelEl.innerHTML = `
		<h3 class="h5">你的口味輪廓</h3>
		<p class="text-soft small">${basis}</p>
		<div class="profile-row">
			<h3>最愛的風味</h3>
			<div class="chip-list">${flavors.map(([f]) => `<span class="chip chip-amber">${f}</span>`).join('') || '<span class="text-soft small">尚無</span>'}</div>
		</div>
		<div class="profile-row">
			<h3>偏好的產區</h3>
			<div class="chip-list">${regions.map(([r]) => `<span class="chip">${r}</span>`).join('') || '<span class="text-soft small">尚無</span>'}</div>
		</div>
		<div class="profile-row">
			<h3>泥煤傾向（${profile.peatPref.toFixed(1)} / 5）</h3>
			<div class="meter" role="img" aria-label="泥煤傾向 ${peatPct}%"><span style="width:${peatPct}%"></span></div>
			<div class="meter-scale"><span>無煙燻</span><span>重泥煤</span></div>
		</div>
		<div class="profile-row">
			<h3>酒體傾向（${profile.bodyPref.toFixed(1)} / 5）</h3>
			<div class="meter" role="img" aria-label="酒體傾向 ${bodyPct}%"><span style="width:${bodyPct}%"></span></div>
			<div class="meter-scale"><span>輕盈</span><span>厚重</span></div>
		</div>`
}

// 推薦區標題下的說明：依「有沒有偏好資料」切換，讓使用者知道下面的酒是怎麼來的
function renderRecommendNote(profile, recCount) {
	const { favorites, reviews, tastings } = profile.counts
	const hasData = favorites + reviews + tastings > 0

	if (profile.isCold && !hasData) {
		recommendNoteEl.textContent = `你還沒有收藏或評分，先推薦 ${recCount} 支新手入門款；收藏或評分後，會改依你的口味推薦。`
	} else if (profile.isCold) {
		recommendNoteEl.textContent = `還看不出你喜歡的口味（需要收藏，或給 4 星以上的評分），先推薦 ${recCount} 支新手入門款。`
	} else if (recCount === 0) {
		recommendNoteEl.textContent = `依你的收藏 ${favorites} 支、評論 ${reviews} 則、紀錄 ${tastings} 筆計算口味輪廓。`
	} else {
		recommendNoteEl.textContent = `依你的收藏 ${favorites} 支、評論 ${reviews} 則、紀錄 ${tastings} 筆，挑出最合你口味的 ${recCount} 支，依契合度排序。`
	}
}

function renderRecommendations(recs, ctx) {
	if (recs.length === 0) {
		renderEmpty(recommendListEl, {
			icon: 'bi-trophy',
			title: '你已經接觸過所有酒款了',
			desc: '酒庫裡的每一支你都收藏、評論或記錄過，太厲害了。',
		})
		return
	}
	const recMap = {}
	recs.forEach((r, i) => {
		recMap[r.whisky.id] = { ...r, rank: i + 1 } // recs 已依契合度排序，順序就是排名
	})
	renderWhiskyGrid(
		recommendListEl,
		recs.map((r) => r.whisky),
		{ ...ctx, recMap, colClass: 'col-12 col-sm-6 col-xl-4' },
	)
}

/* ---------- 威士忌入門指南 ---------- */

// 一個名詞：一句話重點 → 多知道一點 → 在本站試試（選填）
function guideTermEl(t, chapterTitle = '') {
	const item = createEl('article', 'guide-term')
	if (chapterTitle) item.append(createEl('p', 'guide-term-chapter', chapterTitle))
	const h = createEl('h4', '', t.term)
	if (t.en) h.append(createEl('span', 'en', t.en))
	item.append(h, createEl('p', 'guide-short', t.short))
	if (t.detail) item.append(createEl('p', 'guide-detail', t.detail))
	if (t.try) {
		const tip = createEl('p', 'guide-try')
		tip.append(createEl('span', 'guide-try-label', '在本站試試'), document.createTextNode(t.try))
		item.append(tip)
	}
	return item
}

// 章節用 Bootstrap Accordion，照學習順序排；同時只展開一章，避免抽屜太長
function renderGuide(data) {
	guideIntroEl.textContent = data.intro
	guideListEl.innerHTML = ''
	if (data.chapters.length === 0) {
		guideListEl.innerHTML = '<p class="text-soft">目前沒有指南內容</p>'
		return
	}
	const acc = createEl('div', 'accordion guide-accordion')
	acc.id = 'guideAccordion'
	data.chapters.forEach((c, i) => {
		const bodyId = `guide-ch-${i + 1}`
		const item = createEl('div', 'accordion-item')
		const header = createEl('h3', 'accordion-header')
		const btn = createEl('button', 'accordion-button collapsed')
		btn.type = 'button'
		btn.setAttribute('data-bs-toggle', 'collapse')
		btn.setAttribute('data-bs-target', `#${bodyId}`)
		btn.setAttribute('aria-expanded', 'false')
		btn.setAttribute('aria-controls', bodyId)
		const head = createEl('span', 'guide-ch-head')
		const title = createEl('span', 'guide-ch-title')
		title.append(createEl('span', 'guide-ch-no', String(i + 1).padStart(2, '0')), document.createTextNode(c.title))
		head.append(title, createEl('span', 'guide-ch-goal', `學完你會：${c.goal}`), createEl('span', 'guide-ch-count', `${c.terms.length} 個名詞`))
		btn.append(head)
		header.append(btn)
		const collapse = createEl('div', 'accordion-collapse collapse')
		collapse.id = bodyId
		collapse.setAttribute('data-bs-parent', '#guideAccordion')
		const body = createEl('div', 'accordion-body')
		c.terms.forEach((t) => body.append(guideTermEl(t)))
		collapse.append(body)
		item.append(header, collapse)
		acc.append(item)
	})
	guideListEl.append(acc)
}

function renderGuideResults(hits) {
	guideListEl.innerHTML = ''
	if (hits.length === 0) {
		guideListEl.innerHTML = '<p class="text-soft">查無這個名詞，換個關鍵字試試</p>'
		return
	}
	guideListEl.append(createEl('p', 'guide-result-count', `找到 ${hits.length} 個名詞`))
	hits.forEach((t) => guideListEl.append(guideTermEl(t, t.chapterTitle)))
}

/* ---------- Toast 與動畫 ---------- */

function showToast(message) {
	toastBodyEl.textContent = message
	bootstrap.Toast.getOrCreateInstance(document.querySelector('#appToast'), { delay: 2200 }).show()
}

// GSAP 卡片進場：只動 opacity 與 transform；減少動態時不播放
function animateIn(elements) {
	if (prefersReducedMotion || typeof gsap === 'undefined' || elements.length === 0) return
	gsap.from(elements, { opacity: 0, y: 16, duration: 0.45, stagger: 0.04, ease: 'power2.out', clearProps: 'opacity,transform' })
}
