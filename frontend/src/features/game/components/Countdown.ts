// import { getSelectedLanguage, TRANSLATIONS } from '../../translations/translations';

// export function startCountdown(onEnd?: () => void) {
// // Crée l'overlay
// let overlay = document.createElement('div');
// overlay.id = 'simple-countdown-overlay';
// overlay.style.cssText = `
// 	position: fixed;
// 	top: 0; left: 0; width: 100vw; height: 100vh;
// 	display: flex; align-items: center; justify-content: center;
// 	background: rgba(0,0,0,0.5);
// 	z-index: 9999;
// 	pointer-events: none;
// `;

// let counter = document.createElement('div');
// counter.id = 'simple-countdown-counter';
// counter.style.cssText = `
// 	font-size: 7vw;
// 	color: #00ffff;
// 	font-family: 'Press Start 2P', monospace;
// 	text-shadow: 0 0 30px #00ffff, 0 0 10px #fff;
// 	animation: pop 0.5s;
// 	user-select: none;
// `;
// overlay.appendChild(counter);
// document.body.appendChild(overlay);

// const t = TRANSLATIONS[getSelectedLanguage()];
// const steps = [t.countdown.three, t.countdown.two, t.countdown.one, t.countdown.go];
// let i = 0;

// function showStep() {
// 	counter.textContent = steps[i];
// 	counter.style.animation = 'pop 0.5s';
// 	setTimeout(() => {
// 	counter.style.animation = '';
// 	i++;
// 	if (i < steps.length) {
// 		setTimeout(showStep, 700);
// 	} else {
// 		document.body.removeChild(overlay);
// 		if (onEnd) onEnd();
// 	}
// 	}, 500);
// }

// showStep();
// }

// features/game/components/Countdown.ts
import { getSelectedLanguage, TRANSLATIONS } from '../../translations/translations';

export function startCountdown(onEnd?: () => void) {
  let cancelled = false;
  const timeouts: number[] = [];

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    timeouts.forEach(clearTimeout);
    const overlay = document.getElementById('simple-countdown-overlay');
    if (overlay?.parentNode) overlay.parentNode.removeChild(overlay);
  };

  // UI
  const overlay = document.createElement('div');
  overlay.id = 'simple-countdown-overlay';
  overlay.style.cssText = `
    position: fixed; top:0; left:0; width:100vw; height:100vh;
    display:flex; align-items:center; justify-content:center;
    background: rgba(0,0,0,0.5); z-index:9999; pointer-events:none;
  `;
  const counter = document.createElement('div');
  counter.id = 'simple-countdown-counter';
  counter.style.cssText = `
    font-size:7vw; color:#00ffff; font-family:'Press Start 2P', monospace;
    text-shadow:0 0 30px #00ffff, 0 0 10px #fff; animation: pop 0.5s; user-select:none;
  `;
  overlay.appendChild(counter);
  document.body.appendChild(overlay);

  const t = TRANSLATIONS[getSelectedLanguage()];
  const steps = [t.countdown.three, t.countdown.two, t.countdown.one, t.countdown.go];
  let i = 0;

  const showStep = () => {
    if (cancelled) return;
    counter.textContent = steps[i];
    counter.style.animation = 'pop 0.5s';

    const a = window.setTimeout(() => {
      if (cancelled) return;
      counter.style.animation = '';
      i++;
      if (i < steps.length) {
        const b = window.setTimeout(showStep, 700);
        timeouts.push(b);
      } else {
        if (!cancelled) {
          overlay.parentNode?.removeChild(overlay);
          onEnd && onEnd();
        }
      }
    }, 500);

    timeouts.push(a);
  };

  showStep();
  return { cancel };
}
