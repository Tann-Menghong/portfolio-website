/** Where a visitor's light or dark choice is remembered. */
export const MODE_KEY = "portfolio-mode";

/** Runs before the first paint, so a remembered choice never flashes the other colours. */
export const MODE_SCRIPT = `try{var m=localStorage.getItem("${MODE_KEY}");if(m==="dark"||m==="light")document.documentElement.dataset.mode=m}catch(e){}`;
