const languageButtons = [...document.querySelectorAll('[data-language]')];
const locale = window.MUVYLocale;
if (!locale) throw new Error('The MUVY language service did not load.');
const activeLanguage = locale.currentLanguage;

languageButtons.forEach((button) => {
  const selected = button.dataset.language === activeLanguage;
  button.setAttribute('aria-pressed', String(selected));
  button.addEventListener('click', () => {
    locale.setLanguage(button.dataset.language);
    window.location.href = 'profile.html';
  });
});
