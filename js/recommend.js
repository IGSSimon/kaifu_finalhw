/* =========================================================
   recommend.js｜邏輯層（第 2 個載入）
   職責：平均分數計算、偏好分析、推薦演算法。純計算，不碰 DOM。
   規格見 docs/專案規劃書.md 第 4 章。
   ========================================================= */

const PREF_WEIGHTS = {
	favorite: 2, // 收藏 +2
	ratingCenter: 3, // 評分 r 星 → 權重 r - 3
}

// 一支酒的平均分數（範例評論 + 我的評論）
function getAverageRating(whisky, myReviews) {
	const ratings = whisky.reviews.map((r) => r.rating)
	const mine = myReviews.find((r) => r.whiskyId === whisky.id)
	if (mine) ratings.push(mine.rating)
	if (ratings.length === 0) return { avg: 0, count: 0 }
	const sum = ratings.reduce((total, r) => total + r, 0)
	return { avg: sum / ratings.length, count: ratings.length }
}

// 一支酒的最低價
function getLowestPrice(whisky) {
	if (whisky.prices.length === 0) return 0
	return Math.min(...whisky.prices.map((p) => p.price))
}

// 步驟 1：每支酒的喜好權重 { whiskyId: weight }
function collectSignals(favorites, myReviews, tastings) {
	const signals = {}
	const add = (id, w) => {
		signals[id] = (signals[id] || 0) + w
	}
	favorites.forEach((id) => add(id, PREF_WEIGHTS.favorite))
	myReviews.forEach((r) => add(r.whiskyId, r.rating - PREF_WEIGHTS.ratingCenter))
	tastings.forEach((t) => add(t.whiskyId, t.rating - PREF_WEIGHTS.ratingCenter))
	return signals
}

// 步驟 2：彙總成偏好輪廓
function buildProfile(whiskies, favorites, myReviews, tastings) {
	const signals = collectSignals(favorites, myReviews, tastings)
	const profile = {
		flavorScore: {},
		regionScore: {},
		typeScore: {},
		peatPref: 0,
		bodyPref: 0,
		touchedIds: Object.keys(signals).map(Number),
		positiveCount: 0,
		counts: { favorites: favorites.length, reviews: myReviews.length, tastings: tastings.length },
		isCold: true,
	}

	let peatSum = 0
	let bodySum = 0
	let positiveWeight = 0

	whiskies.forEach((w) => {
		const weight = signals[w.id]
		if (!weight) return
		w.flavors.forEach((f) => {
			profile.flavorScore[f] = (profile.flavorScore[f] || 0) + weight
		})
		profile.regionScore[w.region] = (profile.regionScore[w.region] || 0) + weight
		profile.typeScore[w.type] = (profile.typeScore[w.type] || 0) + weight
		if (weight > 0) {
			peatSum += w.peat * weight
			bodySum += w.body * weight
			positiveWeight += weight
			profile.positiveCount += 1
		}
	})

	if (positiveWeight > 0) {
		profile.peatPref = peatSum / positiveWeight
		profile.bodyPref = bodySum / positiveWeight
		profile.isCold = false
	}
	return profile
}

// 依分數排序後取前 n 名（只取正分）
function topEntries(scoreMap, n) {
	return Object.entries(scoreMap)
		.filter(([, score]) => score > 0)
		.sort((a, b) => b[1] - a[1])
		.slice(0, n)
}

// 步驟 3＋4：計算契合度與推薦理由
function recommendWhiskies(whiskies, profile, myReviews, limit = 6) {
	// 冷啟動：沒有正向偏好時，推薦新手友善且評分高的酒
	if (profile.isCold) {
		return whiskies
			.filter((w) => w.beginner && !profile.touchedIds.includes(w.id))
			.map((w) => ({
				whisky: w,
				match: null,
				reasons: ['新手友善、口感柔和', `平均 ${getAverageRating(w, myReviews).avg.toFixed(1)} 星`],
			}))
			.sort((a, b) => getAverageRating(b.whisky, myReviews).avg - getAverageRating(a.whisky, myReviews).avg)
			.slice(0, limit)
	}

	const topFlavors = topEntries(profile.flavorScore, 4)
	const flavorBase = topFlavors.reduce((sum, [, s]) => sum + s, 0) || 1
	const topRegion = topEntries(profile.regionScore, 1)
	const regionMax = topRegion.length ? topRegion[0][1] : 1

	return whiskies
		.filter((w) => !profile.touchedIds.includes(w.id))
		.map((w) => {
			const liked = w.flavors.filter((f) => (profile.flavorScore[f] || 0) > 0)
			const disliked = w.flavors.filter((f) => (profile.flavorScore[f] || 0) < 0)
			const likedSum = liked.reduce((sum, f) => sum + profile.flavorScore[f], 0)

			const flavorPart = Math.max(0, Math.min(1, likedSum / flavorBase) - disliked.length * 0.1)
			const regionValue = profile.regionScore[w.region] || 0
			const regionPart = regionValue > 0 ? regionValue / regionMax : 0
			const peatPart = 1 - Math.abs(w.peat - profile.peatPref) / 5
			const bodyPart = 1 - Math.abs(w.body - profile.bodyPref) / 4

			const raw = 0.5 * flavorPart + 0.15 * regionPart + 0.2 * peatPart + 0.15 * bodyPart
			const match = Math.round(Math.max(0, Math.min(1, raw)) * 100)

			const reasons = []
			if (liked.length) {
				const sortedLiked = liked.sort((a, b) => profile.flavorScore[b] - profile.flavorScore[a]).slice(0, 3)
				reasons.push(`你喜歡的風味：${sortedLiked.join('、')}`)
			}
			if (regionPart > 0) reasons.push(`你偏好的產區：${w.region}`)
			if (peatPart >= 0.8) reasons.push(`泥煤程度接近你的口味（${w.peat}/5）`)
			if (reasons.length === 0) reasons.push('換個口味試試看')

			return { whisky: w, match, reasons: reasons.slice(0, 3) }
		})
		.sort((a, b) => b.match - a.match)
		.slice(0, limit)
}
