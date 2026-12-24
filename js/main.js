/* =========================================================
   main.js｜入口（最後載入）
   職責：開頁流程、全域狀態、所有事件綁定（addEventListener＋事件委派）。
   ========================================================= */

/* ---------- 全域狀態 ---------- */
let whiskies = [] // 酒款（唯讀，來自 JSON）
let whiskyMap = {} // id → 酒款，方便查找
let guideData = { intro: '', chapters: [] } // 威士忌入門指南
let favorites = loadStore(STORE_KEYS.favorites, [])
let myReviews = loadStore(STORE_KEYS.reviews, [])
let tastings = loadStore(STORE_KEYS.tastings, [])

let currentDetailId = null // 目前打開的酒款
let editingReview = false // 評論是否在編輯模式
let filterOptionsReady = false

// 品飲表單的暫存狀態
const tastingDraft = { photo: '', whiskyId: null, rating: 0, editingId: null }

const detailModal = new bootstrap.Modal('#detailModal')
const ageModal = new bootstrap.Modal('#ageModal')
const filterFormEl = document.querySelector('#filterForm')
const tastingFormEl = document.querySelector('#tastingForm')
const tastingStarsEl = document.querySelector('#tastingStars')

/* ---------- 共用 ---------- */

function getCtx() {
	return { favorites, myReviews, editingReview }
}

function today() {
	return new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD
}

// 存檔失敗（例如照片太多、空間不足）時提示，不讓頁面壞掉
function safeSave(key, value) {
	try {
		saveStore(key, value)
		return true
	} catch (err) {
		console.error(err)
		showToast('儲存失敗：瀏覽器空間不足，請刪除幾筆含照片的紀錄再試一次')
		return false
	}
}

/* ---------- 開頁流程 ---------- */

async function init() {
	renderLoading(exploreStatusEl, '正在打開酒櫃…')
	whiskyListEl.innerHTML = ''
	resultCountEl.textContent = ''

	try {
		whiskies = await fetchWhiskies()
		whiskyMap = Object.fromEntries(whiskies.map((w) => [w.id, w]))
		exploreStatusEl.innerHTML = ''

		if (!filterOptionsReady) {
			fillFilterOptions(whiskies)
			filterOptionsReady = true
		}
		renderAll()
	} catch (err) {
		console.error(err)
		renderError(exploreStatusEl, '無法讀取酒款資料，請確認網路連線，或是否使用 Live Server 開啟。')
		renderEmpty(recommendListEl, { icon: 'bi-wifi-off', title: '暫時無法推薦', desc: '酒款資料載入失敗。' })
	}

	// 入門指南失敗不影響主功能
	try {
		guideData = await fetchGuide()
		renderGuide(guideData)
	} catch (err) {
		console.error(err)
		guideListEl.innerHTML = '<p class="text-soft">入門指南載入失敗</p>'
	}
}

function renderAll() {
	renderFeatured(
		whiskies.filter((w) => w.featured),
		myReviews,
	)
	applyFilters()
	renderFavoriteSection()
	renderTastingSection()
	renderRecommendSection()
	renderPickList(getPickCandidates(), tastingDraft.whiskyId)
	updateFavCount(favorites.length)
}

/* ---------- F1 搜尋、篩選、排序 ---------- */

function getFilteredWhiskies() {
	const keyword = document.querySelector('#searchInput').value.trim().toLowerCase()
	const type = document.querySelector('#typeFilter').value
	const region = document.querySelector('#regionFilter').value
	const flavor = document.querySelector('#flavorFilter').value
	const peat = document.querySelector('#peatFilter').value
	const sort = document.querySelector('#sortSelect').value

	const peatMatch = {
		none: (p) => p === 0,
		light: (p) => p >= 1 && p <= 2,
		heavy: (p) => p >= 3,
	}

	const list = whiskies.filter((w) => {
		const haystack = [w.name, w.nameEn, w.distillery, w.region, w.country, w.type, ...w.flavors].join(' ').toLowerCase()
		if (keyword && !haystack.includes(keyword)) return false
		if (type && w.type !== type) return false
		if (region && w.region !== region) return false
		if (flavor && !w.flavors.includes(flavor)) return false
		if (peat && !peatMatch[peat](w.peat)) return false
		return true
	})

	const sorters = {
		rating: (a, b) => getAverageRating(b, myReviews).avg - getAverageRating(a, myReviews).avg,
		priceAsc: (a, b) => getLowestPrice(a) - getLowestPrice(b),
		priceDesc: (a, b) => getLowestPrice(b) - getLowestPrice(a),
		peat: (a, b) => b.peat - a.peat,
	}
	return sorters[sort] ? list.sort(sorters[sort]) : list
}

function applyFilters() {
	if (whiskies.length === 0) return
	const list = getFilteredWhiskies()
	renderResultCount(list.length, whiskies.length)

	if (list.length === 0) {
		renderEmpty(whiskyListEl, {
			icon: 'bi-search',
			title: '查無資料',
			desc: '沒有符合條件的威士忌，試試放寬篩選條件。',
			actionHTML: '<button type="button" class="btn btn-amber btn-sm" data-action="clear-filters">清除條件</button>',
		})
		return
	}
	renderWhiskyGrid(whiskyListEl, list, getCtx())
}

function clearFilters() {
	filterFormEl.reset()
	document.querySelector('#sortSelect').value = 'default'
	applyFilters()
}

/* ---------- F2 詳細 ---------- */

function openDetail(id) {
	const w = whiskyMap[id]
	if (!w) return
	currentDetailId = id
	editingReview = false
	renderDetail(w, getCtx())
	detailModal.show()
}

/* ---------- F5 收藏 ---------- */

function toggleFavorite(id) {
	const isFav = favorites.includes(id)
	const next = isFav ? favorites.filter((f) => f !== id) : [...favorites, id]
	if (!safeSave(STORE_KEYS.favorites, next)) return
	favorites = next

	updateFavButtons(id, !isFav)
	updateFavCount(favorites.length)
	renderFavoriteSection()
	renderRecommendSection()
	showToast(isFav ? `已取消收藏：${whiskyMap[id].name}` : `已加入收藏：${whiskyMap[id].name}`)
}

// 只更新畫面上所有同一支酒的收藏按鈕，不重畫整個列表
function updateFavButtons(id, isFav) {
	document.querySelectorAll(`[data-fav-id="${id}"]`).forEach((btn) => {
		btn.classList.toggle('is-active', isFav)
		btn.setAttribute('aria-pressed', isFav)
		const icon = btn.querySelector('.bi')
		icon.className = `bi ${isFav ? 'bi-heart-fill' : 'bi-heart'}`
		if (btn.hasAttribute('aria-label')) {
			btn.setAttribute('aria-label', `${isFav ? '取消收藏' : '加入收藏'}：${whiskyMap[id].name}`)
		} else {
			btn.lastChild.textContent = isFav ? ' 已收藏' : ' 加入收藏'
		}
	})
}

function renderFavoriteSection() {
	const list = favorites.map((id) => whiskyMap[id]).filter(Boolean)
	if (list.length === 0) {
		renderEmpty(favoriteListEl, {
			icon: 'bi-heart',
			title: '收藏是空的',
			desc: '在酒庫點愛心，把想喝、喜歡的酒收進來。',
			actionHTML: '<a href="#explore" class="btn btn-amber btn-sm">去酒庫逛逛</a>',
		})
		return
	}
	renderWhiskyGrid(favoriteListEl, list, getCtx())
}

/* ---------- F4 評論 ---------- */

function refreshAfterReviewChange() {
	renderReviewPane(whiskyMap[currentDetailId], getCtx())
	applyFilters()
	renderFavoriteSection()
	renderRecommendSection()
}

function submitReview(form) {
	const rating = Number(form.querySelector('#reviewStars').dataset.value)
	const text = form.querySelector('#reviewText').value.trim()
	const errorEl = form.querySelector('#reviewError')

	if (rating < 1) {
		errorEl.textContent = '請先點選星星給分數'
		errorEl.hidden = false
		return
	}
	if (text.length < 2) {
		errorEl.textContent = '評論至少寫 2 個字'
		errorEl.hidden = false
		return
	}

	const existing = myReviews.find((r) => r.whiskyId === currentDetailId)
	const next = existing
		? myReviews.map((r) => (r.whiskyId === currentDetailId ? { ...r, rating, text, date: today() } : r))
		: [...myReviews, { id: createId(), whiskyId: currentDetailId, rating, text, date: today() }]

	if (!safeSave(STORE_KEYS.reviews, next)) return
	myReviews = next
	editingReview = false
	refreshAfterReviewChange()
	showToast(existing ? '評論已更新' : '評論已送出')
}

function deleteReview() {
	if (!confirm('確定要刪除你對這支酒的評論嗎？')) return
	const next = myReviews.filter((r) => r.whiskyId !== currentDetailId)
	if (!safeSave(STORE_KEYS.reviews, next)) return
	myReviews = next
	editingReview = false
	refreshAfterReviewChange()
	showToast('評論已刪除')
}

/* ---------- F3 拍照品飲 ---------- */

function getPickCandidates() {
	const keyword = document.querySelector('#pickSearch').value.trim().toLowerCase()
	if (!keyword) return whiskies
	return whiskies.filter((w) => [w.name, w.nameEn, w.distillery].join(' ').toLowerCase().includes(keyword))
}

async function handlePhotoInput(input) {
	const file = input.files[0]
	if (!file) return
	try {
		tastingDraft.photo = await compressPhoto(file)
		renderPhotoPreview(tastingDraft.photo)
	} catch (err) {
		showToast(err.message)
	} finally {
		input.value = '' // 讓同一張照片可以再選一次
	}
}

function resetTastingForm() {
	Object.assign(tastingDraft, { photo: '', whiskyId: null, rating: 0, editingId: null })
	tastingFormEl.reset()
	document.querySelector('#tastingDate').value = today()
	document.querySelector('#tastingSubmit').innerHTML = '<i class="bi bi-journal-plus" aria-hidden="true"></i> 儲存紀錄'
	document.querySelector('#tastingCancel').hidden = true
	document.querySelector('#pickError').hidden = true
	document.querySelector('#ratingError').hidden = true
	renderPhotoPreview('')
	renderStarInput(tastingStarsEl, 0)
	renderPickList(whiskies, null)
}

function submitTasting() {
	const pickErr = document.querySelector('#pickError')
	const ratingErr = document.querySelector('#ratingError')
	pickErr.hidden = Boolean(tastingDraft.whiskyId)
	ratingErr.hidden = tastingDraft.rating > 0
	if (!tastingDraft.whiskyId || tastingDraft.rating < 1) return

	const record = {
		id: tastingDraft.editingId || createId(),
		whiskyId: tastingDraft.whiskyId,
		rating: tastingDraft.rating,
		note: document.querySelector('#tastingNote').value.trim(),
		photo: tastingDraft.photo,
		date: document.querySelector('#tastingDate').value || today(),
	}
	const isEdit = Boolean(tastingDraft.editingId)
	const next = isEdit ? tastings.map((t) => (t.id === record.id ? record : t)) : [...tastings, record]

	if (!safeSave(STORE_KEYS.tastings, next)) return
	tastings = next
	resetTastingForm()
	renderTastingSection()
	renderRecommendSection()
	showToast(isEdit ? '品飲紀錄已更新' : `已記下：${whiskyMap[record.whiskyId].name}`)
}

function startEditTasting(id) {
	const t = tastings.find((item) => item.id === id)
	if (!t) return
	Object.assign(tastingDraft, { photo: t.photo, whiskyId: t.whiskyId, rating: t.rating, editingId: t.id })
	document.querySelector('#pickSearch').value = ''
	document.querySelector('#tastingNote').value = t.note
	document.querySelector('#tastingDate').value = t.date
	document.querySelector('#tastingSubmit').innerHTML = '<i class="bi bi-check2" aria-hidden="true"></i> 更新紀錄'
	document.querySelector('#tastingCancel').hidden = false
	renderPhotoPreview(t.photo)
	renderStarInput(tastingStarsEl, t.rating)
	renderPickList(whiskies, t.whiskyId)
	document.querySelector('#tasting').scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' })
}

function deleteTasting(id) {
	if (!confirm('確定要刪除這筆品飲紀錄嗎？')) return
	const next = tastings.filter((t) => t.id !== id)
	if (!safeSave(STORE_KEYS.tastings, next)) return
	tastings = next
	if (tastingDraft.editingId === id) resetTastingForm()
	renderTastingSection()
	renderRecommendSection()
	showToast('品飲紀錄已刪除')
}

function renderTastingSection() {
	renderTastings(tastings, whiskyMap)
}

/* ---------- F6 推薦 ---------- */

function renderRecommendSection() {
	if (whiskies.length === 0) return
	const profile = buildProfile(whiskies, favorites, myReviews, tastings)
	const recs = recommendWhiskies(whiskies, profile, myReviews)
	renderProfile(profile)
	renderRecommendNote(profile, recs.length)
	renderRecommendations(recs, getCtx())
}

/* ---------- 年齡確認 ---------- */

function checkAge() {
	if (loadStore(STORE_KEYS.ageOk, '') !== 'yes') ageModal.show()
}

/* =========================================================
   事件綁定
   ========================================================= */

// 篩選：輸入或改選項就即時更新
filterFormEl.addEventListener('input', applyFilters)
filterFormEl.addEventListener('submit', (e) => e.preventDefault())
document.querySelector('#sortSelect').addEventListener('change', applyFilters)
document.querySelector('#clearFilters').addEventListener('click', clearFilters)

// 全站點擊事件委派：卡片、收藏、星等、選酒、紀錄按鈕都是動態產生的
document.addEventListener('click', (e) => {
	const target = e.target

	const detailBtn = target.closest('[data-detail-id]')
	if (detailBtn) return openDetail(Number(detailBtn.dataset.detailId))

	const favBtn = target.closest('[data-fav-id]')
	if (favBtn) return toggleFavorite(Number(favBtn.dataset.favId))

	const starBtn = target.closest('.star-input [data-star]')
	if (starBtn) {
		const group = starBtn.closest('.star-input')
		const value = Number(starBtn.dataset.star)
		renderStarInput(group, value)
		group.querySelector(`[data-star="${value}"]`).focus()
		if (group === tastingStarsEl) {
			tastingDraft.rating = value
			document.querySelector('#ratingError').hidden = true
		}
		return
	}

	const pickBtn = target.closest('[data-pick-id]')
	if (pickBtn) {
		tastingDraft.whiskyId = Number(pickBtn.dataset.pickId)
		document.querySelector('#pickError').hidden = true
		renderPickList(getPickCandidates(), tastingDraft.whiskyId)
		pickListEl.querySelector(`[data-pick-id="${tastingDraft.whiskyId}"]`).focus()
		return
	}

	const editTastingBtn = target.closest('[data-edit-tasting]')
	if (editTastingBtn) return startEditTasting(Number(editTastingBtn.dataset.editTasting))

	const deleteTastingBtn = target.closest('[data-delete-tasting]')
	if (deleteTastingBtn) return deleteTasting(Number(deleteTastingBtn.dataset.deleteTasting))

	const reviewAction = target.closest('[data-review-action]')
	if (reviewAction) {
		const action = reviewAction.dataset.reviewAction
		if (action === 'delete') return deleteReview()
		editingReview = action === 'edit'
		renderReviewPane(whiskyMap[currentDetailId], getCtx())
		return
	}

	const actionBtn = target.closest('[data-action]')
	if (actionBtn && actionBtn.dataset.action === 'retry') return init()
	if (actionBtn && actionBtn.dataset.action === 'clear-filters') return clearFilters()
})

// 評論表單（在 Modal 裡動態產生，用委派監聽 submit）
detailBodyEl.addEventListener('submit', (e) => {
	if (e.target.id !== 'reviewForm') return
	e.preventDefault()
	submitReview(e.target)
})

// 拍照／上傳
document.querySelector('#cameraInput').addEventListener('change', (e) => handlePhotoInput(e.target))
document.querySelector('#uploadInput').addEventListener('change', (e) => handlePhotoInput(e.target))
document.querySelector('#removePhoto').addEventListener('click', () => {
	tastingDraft.photo = ''
	renderPhotoPreview('')
})

// 選酒搜尋
document.querySelector('#pickSearch').addEventListener('input', () => {
	renderPickList(getPickCandidates(), tastingDraft.whiskyId)
})

// 品飲表單
tastingFormEl.addEventListener('submit', (e) => {
	e.preventDefault()
	submitTasting()
})
document.querySelector('#tastingCancel').addEventListener('click', resetTastingForm)

// 入門指南搜尋：有關鍵字時改成列出所有符合的名詞，清空就回到章節
document.querySelector('#guideSearch').addEventListener('input', (e) => {
	const kw = e.target.value.trim().toLowerCase()
	if (!kw) {
		renderGuide(guideData)
		return
	}
	const hits = guideData.chapters.flatMap((c) =>
		c.terms
			.filter((t) => `${t.term} ${t.en} ${t.short} ${t.detail}`.toLowerCase().includes(kw))
			.map((t) => ({ ...t, chapterTitle: c.title })),
	)
	renderGuideResults(hits)
})

// 清除我的資料
document.querySelector('#resetData').addEventListener('click', () => {
	if (!confirm('會清除你的收藏、評論與品飲紀錄，而且無法復原。確定嗎？')) return
	clearUserStore()
	favorites = []
	myReviews = []
	tastings = []
	resetTastingForm()
	renderAll()
	showToast('已清除你的資料')
})

// 年齡確認
document.querySelector('#ageYes').addEventListener('click', () => {
	safeSave(STORE_KEYS.ageOk, 'yes')
	ageModal.hide()
})
document.querySelector('#ageNo').addEventListener('click', () => {
	const body = document.querySelector('#ageBody')
	body.innerHTML = ''
	body.append(
		createEl('h2', 'h4', '謝謝你的誠實'),
		createEl('p', 'text-soft mb-0', '本網站僅供已成年者瀏覽，等你滿 18 歲再來喔。'),
	)
})

// 手機版：點選單連結後自動收合導覽列
document.querySelectorAll('#mainNav .nav-link').forEach((link) => {
	link.addEventListener('click', () => {
		const nav = document.querySelector('#mainNav')
		if (nav.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(nav).hide()
	})
})

/* ---------- 開始 ---------- */
checkAge()
document.querySelector('#tastingDate').value = today()
renderStarInput(tastingStarsEl, 0)
renderPhotoPreview('')
init()
