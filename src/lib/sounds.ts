export const playSound = (type: 'success' | 'error' | 'warning' | 'info') => {
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  if (type === 'success') {
    oscillator.frequency.value = 600;
    gainNode.gain.value = 0.1;
  } else if (type === 'error') {
    oscillator.frequency.value = 200;
    gainNode.gain.value = 0.2;
  } else if (type === 'warning') {
    oscillator.frequency.value = 400;
    gainNode.gain.value = 0.15;
  } else {
    oscillator.frequency.value = 500;
    gainNode.gain.value = 0.1;
  }

  oscillator.start();
  oscillator.stop(audioCtx.currentTime + 0.2);
};
