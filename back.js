const currentPageUrl = new URL(window.location.href);
const previousPageUrl = document.referrer ? new URL(document.referrer) : null;
const previousPageIsInApp = previousPageUrl
  && previousPageUrl.href !== currentPageUrl.href
  && previousPageUrl.protocol === currentPageUrl.protocol
  && (currentPageUrl.protocol === 'file:'
    ? new URL('.', previousPageUrl).pathname === new URL('.', currentPageUrl).pathname
    : previousPageUrl.origin === currentPageUrl.origin);

document.querySelectorAll('[data-app-back]').forEach((control) => {
  control.addEventListener('click', (event) => {
    if (control.hasAttribute('data-app-back-history') && window.history.length > 1) {
      event.preventDefault();
      window.history.back();
      return;
    }
    if (!previousPageIsInApp || window.history.length <= 1) return;
    event.preventDefault();
    window.history.back();
  });
});
