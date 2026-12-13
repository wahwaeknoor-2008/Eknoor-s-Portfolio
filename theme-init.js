// Read preferences before paint, including when arriving on a case study.
(() => {
  const { dataset } = document.documentElement;
  try {
    const theme = localStorage.getItem('eknoor-theme');
    if (theme === 'dark' || theme === 'light') dataset.theme = theme;
    if (localStorage.getItem('ew-universe-motion') === 'off') dataset.motion = 'off';
  } catch {}
})();
