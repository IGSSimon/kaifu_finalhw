/* =========================================================
   photo.js｜照片工具（第 3 個載入）
   職責：讀取使用者拍攝／上傳的照片，用 canvas 壓縮成小縮圖。
   localStorage 只有約 5MB，原圖（常常 3～5MB）存不下，一定要先壓縮。
   ========================================================= */

const PHOTO_MAX_SIDE = 480 // 長邊最多 480px
const PHOTO_QUALITY = 0.7 // JPEG 品質

// 把 File 讀成 dataURL 字串
function readFileAsDataURL(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader()
		reader.onload = () => resolve(reader.result)
		reader.onerror = () => reject(new Error('照片讀取失敗'))
		reader.readAsDataURL(file)
	})
}

// 把 dataURL 載入成 <img>
function loadImage(src) {
	return new Promise((resolve, reject) => {
		const img = new Image()
		img.onload = () => resolve(img)
		img.onerror = () => reject(new Error('這個檔案不是可讀取的圖片'))
		img.src = src
	})
}

// 壓縮照片：回傳 JPEG dataURL（約 30～60KB）
async function compressPhoto(file) {
	if (!file || !file.type.startsWith('image/')) {
		throw new Error('請選擇圖片檔')
	}
	const dataURL = await readFileAsDataURL(file)
	const img = await loadImage(dataURL)

	const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(img.width, img.height))
	const canvas = document.createElement('canvas')
	canvas.width = Math.round(img.width * scale)
	canvas.height = Math.round(img.height * scale)
	canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
	return canvas.toDataURL('image/jpeg', PHOTO_QUALITY)
}
