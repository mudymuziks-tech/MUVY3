// SHARED AVATAR RENDERING: presentation only; reads the existing local session without changing auth.
(() => {
  const getInitial = (account) => {
    const name = typeof account?.name === 'string' ? account.name.trim() : '';
    const emailName = typeof account?.email === 'string' ? account.email.split('@')[0].replace(/[._-]+/g, ' ').trim() : '';
    return (name || emailName || 'M').charAt(0).toLocaleUpperCase();
  };

  const getImageUrl = (account) => {
    const candidates = [account?.avatarUrl, account?.profileImage, account?.photoUrl, account?.imageUrl];
    return candidates.find((value) => typeof value === 'string' && value.trim())?.trim() || '';
  };

  const render = (element, account) => {
    if (!element) return;
    const initial = getInitial(account);
    const imageUrl = getImageUrl(account);
    element.replaceChildren();

    if (imageUrl) {
      const image = document.createElement('img');
      image.src = imageUrl;
      image.alt = '';
      image.setAttribute('aria-hidden', 'true');
      image.loading = 'lazy';
      image.addEventListener('error', () => {
        element.replaceChildren(document.createTextNode(initial));
        element.classList.remove('has-avatar-image');
      }, { once: true });
      element.append(image);
      element.classList.add('has-avatar-image');
      return;
    }

    element.classList.remove('has-avatar-image');
    element.textContent = initial;
  };

  const renderAll = (account = window.MUVYAuth?.getSession()) => {
    document.querySelectorAll('[data-muvy-avatar]').forEach((element) => render(element, account));
  };

  window.MUVYAvatar = { render, renderAll, getInitial };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => renderAll(), { once: true });
  } else {
    renderAll();
  }
})();
