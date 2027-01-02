/** Skala tampilan saat ini (1 di ponsel, lebih kecil di desktop), untuk ukuran piksel yang dihitung di JS. */
export const uiScale = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16
