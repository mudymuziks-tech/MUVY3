// SHARED AVATAR RENDERING + LOCAL PROFILE PHOTO UPLOAD. Does not alter authentication.
(() => {
  const sessionKey = 'muvyLocalSession';
  const getInitial = (account) => {
    const name = typeof account?.name === 'string' ? account.name.trim() : '';
    const emailName = typeof account?.email === 'string' ? account.email.split('@')[0].replace(/[._-]+/g, ' ').trim() : '';
    return (name || emailName || 'M').charAt(0).toLocaleUpperCase();
  };
  const getImageUrl = (account) => {
    const candidates = [account?.profileImage, account?.avatarUrl, account?.photoUrl, account?.imageUrl];
    return candidates.find((value) => typeof value === 'string' && value.trim())?.trim() || '';
  };
  const render = (element, account) => {
    if (!element) return;
    const initial = getInitial(account), imageUrl = getImageUrl(account);
    element.replaceChildren();
    if (imageUrl) {
      const image = document.createElement('img');
      image.src = imageUrl; image.alt = ''; image.setAttribute('aria-hidden', 'true'); image.loading = 'lazy';
      image.addEventListener('error', () => {
        element.replaceChildren(document.createTextNode(initial));
        element.classList.remove('has-avatar-image');
      }, { once: true });
      element.append(image); element.classList.add('has-avatar-image'); return;
    }
    element.classList.remove('has-avatar-image'); element.textContent = initial;
  };
  const renderAll = (account = window.MUVYAuth?.getSession()) => {
    document.querySelectorAll('[data-muvy-avatar]').forEach((element) => render(element, account));
  };
  const getSessionStore = () => {
    try {
      if (localStorage.getItem(sessionKey)) return localStorage;
      if (sessionStorage.getItem(sessionKey)) return sessionStorage;
      localStorage.setItem('__muvy_storage_check__', '1'); localStorage.removeItem('__muvy_storage_check__');
      return localStorage;
    } catch { return sessionStorage; }
  };
  const makeImageData = (file) => new Promise((resolve, reject) => {
    const finish = (source, width, height, cleanup) => {
      const scale = Math.min(1, 512 / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext('2d');
      if (!context) { cleanup?.(); reject(new Error('Image processing is unavailable.')); return; }
      context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      cleanup?.();
      try { resolve(canvas.toDataURL('image/jpeg', 0.82)); }
      catch (error) { reject(error); }
    };
    if (window.createImageBitmap) {
      createImageBitmap(file).then(bitmap => finish(bitmap, bitmap.width, bitmap.height, () => bitmap.close())).catch(reject);
      return;
    }
    const image = new Image(), objectUrl = URL.createObjectURL(file);
    image.onload = () => finish(image, image.naturalWidth, image.naturalHeight, () => URL.revokeObjectURL(objectUrl));
    image.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('That image could not be opened.')); };
    image.src = objectUrl;
  });
  const bindUploadControls = () => {
    document.querySelectorAll('[data-avatar-upload]').forEach((button) => {
      const input = document.querySelector(button.getAttribute('data-avatar-upload'));
      if (!input || button.dataset.bound === 'true') return;
      button.dataset.bound = 'true';
      button.addEventListener('click', () => input.click());
      input.addEventListener('change', async () => {
        const file = input.files?.[0]; if (!file) return;
        const status = document.querySelector(button.getAttribute('data-avatar-status') || '');
        const say = (message, state = '') => { if (status) { status.textContent = message; status.dataset.state = state; } };
        if (!file.type.startsWith('image/')) { say('Choose an image file (JPG, PNG or WebP).', 'error'); input.value = ''; return; }
        if (file.size > 5 * 1024 * 1024) { say('Choose an image smaller than 5 MB.', 'error'); input.value = ''; return; }
        const account = window.MUVYAuth?.getSession();
        if (!account?.email) { say('Please sign in again before changing your photo.', 'error'); input.value = ''; return; }
        button.disabled = true; button.setAttribute('aria-busy', 'true'); say('Preparing your photo…');
        try {
          const profileImage = await makeImageData(file);
          const updated = { ...account, profileImage };
          getSessionStore().setItem(sessionKey, JSON.stringify(updated));
          renderAll(updated);
          say('Profile photo updated on this device.', 'success');
        } catch (error) {
          console.error('MUVY profile photo upload failed:', error);
          say('Could not save this photo. Try a smaller image or free some browser storage.', 'error');
        } finally {
          button.disabled = false; button.removeAttribute('aria-busy'); input.value = '';
        }
      });
    });
  };
  window.MUVYAvatar = { render, renderAll, getInitial, bindUploadControls };
  const init = () => { renderAll(); bindUploadControls(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
