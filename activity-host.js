// Keep the record in the page's normal scroll flow, including its expanded date list.
(() => {
  const frame = document.querySelector('iframe[data-contribution-record]');
  if (!frame) return;
  const origin = new URL(frame.src).origin;
  const status = document.querySelector('#player-state');
  let ready = false;
  const observer = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    setTimeout(() => {
      if (!ready) {
        status.textContent =
          'The player is taking longer than usual. Use the GitHub history links below or reload to try again.';
        frame.style.height = '160px';
      }
    }, 12000);
  });
  observer.observe(frame);
  function sendPreferences() {
    if (!ready) return;
    const page = document.documentElement;
    const reduce = page.classList.contains('motion-off') || page.dataset.motion === 'off';
    frame.contentWindow.postMessage({ type: 'record-preferences', reduce }, origin);
  }
  window.addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow || event.origin !== origin) return;
    const { type, height } = event.data || {};
    if (type === 'record-ready') {
      status.hidden = true;
      ready = true;
      sendPreferences();
    }
    if (type === 'record-height' && Number.isInteger(height) && height > 0 && height < 5000) {
      frame.style.height = height + 'px';
    }
  });

  frame.addEventListener('load', () => {
    ready = true;
    status.hidden = true;
    sendPreferences();
  });
  new MutationObserver(sendPreferences).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-motion'],
  });
})();
