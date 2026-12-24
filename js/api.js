/* =========================================================
   api.js｜資料層（第 1 個載入）
   職責：用 Axios 讀取 JSON、用 localStorage 讀寫使用者資料。
   不碰畫面（DOM）。
   ========================================================= */

const DATA_PATHS = {
	whiskies: './data/whiskies.json',
	guide: './data/guide.json',
}

const STORE_KEYS = {
	favorites: 'amber_favorites', // [whiskyId, ...]
	reviews: 'amber_reviews', // [{ id, whiskyId, rating, text, date }]
	tastings: 'amber_tastings', // [{ id, whiskyId, rating, note, photo, date }]
	ageOk: 'amber_age_ok', // 'yes'
}

// 讀取酒款資料：回傳整理過的陣列（型別統一、缺值補預設）
async function fetchWhiskies() {
	const res = await axios.get(DATA_PATHS.whiskies)
	if (!Array.isArray(res.data)) throw new Error('酒款資料格式錯誤')
	return res.data.map(normalizeWhisky)
}

// 讀取威士忌入門指南（章節 → 名詞）
async function fetchGuide() {
	const res = await axios.get(DATA_PATHS.guide)
	const data = res.data || {}
	const chapters = (Array.isArray(data.chapters) ? data.chapters : []).map((c) => ({
		...c,
		terms: Array.isArray(c.terms) ? c.terms : [],
	}))
	return { intro: data.intro || '', chapters }
}

// 資料整理：確保數字是數字、陣列是陣列，後面計算才不會出錯
function normalizeWhisky(raw) {
	return {
		...raw,
		id: Number(raw.id),
		age: raw.age === null || raw.age === undefined ? null : Number(raw.age),
		abv: Number(raw.abv) || 0,
		peat: Number(raw.peat) || 0,
		body: Number(raw.body) || 1,
		cask: Array.isArray(raw.cask) ? raw.cask : [],
		flavors: Array.isArray(raw.flavors) ? raw.flavors : [],
		prices: (raw.prices || []).map((p) => ({ ...p, price: Number(p.price) || 0 })),
		reviews: (raw.reviews || []).map((r) => ({ ...r, rating: Number(r.rating) || 0 })),
		image: raw.image || '', // 酒瓶照片路徑，沒有時是空字串
		credit: raw.credit || null,
		notes: raw.notes || {},
		serving: raw.serving || {},
	}
}

// localStorage 讀取：沒有存檔或格式壞掉都回傳預設值，不讓頁面壞掉
function loadStore(key, fallback = []) {
	try {
		const saved = localStorage.getItem(key)
		return saved ? JSON.parse(saved) : fallback
	} catch (err) {
		console.warn(`讀取 ${key} 失敗，改用預設值`, err)
		return fallback
	}
}

// localStorage 寫入：空間不足時會丟出錯誤，由呼叫端 catch 並提示使用者
function saveStore(key, value) {
	localStorage.setItem(key, JSON.stringify(value))
}

// 清除使用者資料（保留年齡確認）
function clearUserStore() {
	localStorage.removeItem(STORE_KEYS.favorites)
	localStorage.removeItem(STORE_KEYS.reviews)
	localStorage.removeItem(STORE_KEYS.tastings)
}

// 產生不重複的 id
function createId() {
	return Date.now() + Math.floor(Math.random() * 1000)
}
