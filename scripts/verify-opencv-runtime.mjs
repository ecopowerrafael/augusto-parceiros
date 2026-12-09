import cvModule from '@techstark/opencv-js'

const cv = cvModule instanceof Promise ? await cvModule : cvModule
const source = cv.Mat.zeros(128, 192, cv.CV_8UC1)
const blurred = new cv.Mat()
const edges = new cv.Mat()
const laplacian = new cv.Mat()
const clahe = new cv.CLAHE(2, new cv.Size(8, 8))
const enhanced = new cv.Mat()
try {
  cv.GaussianBlur(source, blurred, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT)
  cv.Canny(blurred, edges, 60, 180)
  cv.Laplacian(blurred, laplacian, cv.CV_64F)
  clahe.apply(blurred, enhanced)
  if (edges.rows !== 128 || enhanced.cols !== 192) throw new Error('dimensões OpenCV inesperadas')
  globalThis.console.log(JSON.stringify({ opencv: true, version: cv.getBuildInformation().match(/OpenCV\s+version:\s*([^\n]+)/)?.[1]?.trim() || 'local', rows: edges.rows, cols: edges.cols, operators: ['GaussianBlur', 'Canny', 'Laplacian', 'CLAHE'] }))
} finally {
  source.delete(); blurred.delete(); edges.delete(); laplacian.delete(); enhanced.delete(); clahe.delete()
}
