(() => {
  const form = document.getElementById('ai-chat-form');
  if (!form) return;

  const conversation = document.getElementById('ai-chat-log');
  const emptyState = document.getElementById('ai-chat-empty');
  const input = document.getElementById('ai-input');
  const sendButton = document.getElementById('ai-send-button');
  const attachButton = document.getElementById('ai-attach-button');
  const imageInput = document.getElementById('ai-image-input');
  const preview = document.getElementById('ai-image-preview');
  const previewImage = document.getElementById('ai-image-preview-image');
  const previewName = document.getElementById('ai-image-preview-name');
  const removeImageButton = document.getElementById('ai-image-remove');
  const status = document.getElementById('ai-chat-status');
  const composerDock = document.querySelector('.ai-chat-composer-dock');
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const maxImageBytes = 10 * 1024 * 1024;
  const objectUrls = new Set();
  let selectedImage = null;
  let sendingImage = false;

  function translate(source) {
    return window.MUVYLocale?.t(source) ?? source;
  }

  function setStatus(source = '') {
    if (status) status.textContent = source ? translate(source) : '';
  }

  function updateSendButton() {
    if (sendButton) {
      sendButton.disabled = sendingImage || (!input.value.trim() && !selectedImage);
    }
  }

  function scrollConversationToEnd() {
    conversation.scrollTop = conversation.scrollHeight;
  }

  function appendLocalizedText(container, source) {
    const text = document.createElement('span');
    text.dataset.l10n = source;
    text.textContent = translate(source);
    container.append(text);
    return text;
  }

  function appendMessage({ kind, text, imageUrl, notice = false }) {
    emptyState?.remove();

    const message = document.createElement('div');
    message.className = `ai-chat-message${kind === 'user' ? ' is-user' : ''}${notice ? ' is-notice' : ''}`;

    if (imageUrl) {
      const image = document.createElement('img');
      image.className = 'ai-chat-message-image';
      image.src = imageUrl;
      image.alt = translate('Attached image');
      message.append(image);
    }

    if (text) {
      const messageText = document.createElement('span');
      messageText.className = 'ai-chat-message-text';
      messageText.textContent = text;
      message.append(messageText);
    }

    conversation.append(message);
    scrollConversationToEnd();
    return message;
  }

  function appendNotice(source) {
    const message = appendMessage({ kind: 'assistant', notice: true });
    appendLocalizedText(message, source);
    scrollConversationToEnd();
    return message;
  }

  function appendMovieNotice(prefix, title) {
    const message = appendMessage({ kind: 'assistant' });
    const prefixText = document.createElement('span');
    prefixText.className = 'ai-chat-message-text';
    appendLocalizedText(prefixText, prefix);

    const movieTitle = document.createElement('span');
    movieTitle.className = 'ai-chat-message-text';
    movieTitle.textContent = title;
    message.append(prefixText, movieTitle);
    scrollConversationToEnd();
  }

  function clearSelectedImage({ revoke = true } = {}) {
    if (revoke && selectedImage?.url) {
      URL.revokeObjectURL(selectedImage.url);
      objectUrls.delete(selectedImage.url);
    }
    selectedImage = null;
    imageInput.value = '';
    preview.hidden = true;
    previewImage.removeAttribute('src');
    previewName.textContent = '';
    updateSendButton();
  }

  function resizeInput() {
    input.style.height = 'auto';
    const maxHeight = 132;
    input.style.height = `${Math.min(input.scrollHeight, maxHeight)}px`;
    input.style.overflowY = input.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }

  function acceptImage(file) {
    const hasSupportedExtension = /\.(jpe?g|png|webp)$/i.test(file.name);
    const hasSupportedType = !file.type || allowedTypes.has(file.type.toLowerCase());
    if (!hasSupportedExtension || !hasSupportedType) {
      setStatus('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > maxImageBytes) {
      setStatus('Images must be 10 MB or smaller.');
      return;
    }

    clearSelectedImage();
    const url = URL.createObjectURL(file);
    objectUrls.add(url);
    selectedImage = { file, url };
    previewImage.src = url;
    previewName.textContent = file.name;
    preview.hidden = false;
    setStatus('');
    updateSendButton();
  }

  async function identifyScreenshot(file) {
    const baseUrl = window.MUVY_API_BASE_URL;
    if (!baseUrl) {
      appendNotice("Movie recognition isn't configured here. The image wasn't sent.");
      return;
    }

    const formData = new FormData();
    formData.append('file', file, file.name);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 90_000);

    try {
      const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/identify`, {
        method: 'POST',
        headers: {
          'Accept-Language': window.MUVYLocale?.getTMDBLanguage?.() ?? 'en-US',
        },
        body: formData,
        signal: controller.signal,
      });

      let result;
      try {
        result = await response.json();
      } catch {
        throw new Error('Invalid movie recognition response.');
      }

      if (!response.ok) throw new Error('Movie recognition request failed.');

      if (result.matched && result.movie?.title) {
        appendMovieNotice('Verified movie:', result.movie.title);
      } else if (result.candidate_title) {
        appendMovieNotice('Possible match:', result.candidate_title);
      } else {
        appendNotice("I couldn't confidently identify a movie in this image.");
      }
    } catch {
      appendNotice("I couldn't process this image. Please try again later.");
    } finally {
      window.clearTimeout(timeout);
    }
  }

  attachButton.addEventListener('click', () => {
    imageInput.value = '';
    imageInput.click();
  });

  imageInput.addEventListener('change', () => {
    const file = imageInput.files?.[0];
    if (file) acceptImage(file);
  });

  previewImage.addEventListener('error', () => {
    if (!selectedImage) return;
    clearSelectedImage();
    setStatus('This image could not be previewed.');
  });

  removeImageButton.addEventListener('click', () => {
    clearSelectedImage();
    setStatus('');
  });

  input.addEventListener('input', () => {
    resizeInput();
    updateSendButton();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    const attachment = selectedImage;
    if (sendingImage || (!text && !attachment)) return;

    appendMessage({
      kind: 'user',
      text,
      imageUrl: attachment?.url,
    });
    input.value = '';
    resizeInput();
    clearSelectedImage({ revoke: false });
    setStatus('');

    if (!attachment) {
      appendNotice("Text chat isn't connected yet. Your message wasn't sent for AI processing.");
      return;
    }

    if (text) {
      appendNotice("Text chat isn't connected yet. Your message wasn't sent for AI processing.");
    }

    sendingImage = true;
    const checkingMessage = appendNotice('Checking screenshot with MUVY movie recognition…');
    updateSendButton();
    await identifyScreenshot(attachment.file);
    checkingMessage.remove();
    scrollConversationToEnd();
    sendingImage = false;
    updateSendButton();
  });

  const updateConversationReserve = () => {
    const dockHeight = composerDock.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--ai-chat-log-bottom-space', `${Math.ceil(dockHeight + 28)}px`);
  };
  if ('ResizeObserver' in window) {
    new ResizeObserver(updateConversationReserve).observe(composerDock);
  } else {
    window.addEventListener('resize', updateConversationReserve);
  }
  updateConversationReserve();

  const viewport = window.visualViewport;
  if (viewport) {
    let viewportUpdateScheduled = false;
    const updateChatViewport = () => {
      if (viewportUpdateScheduled) return;
      viewportUpdateScheduled = true;
      window.requestAnimationFrame(() => {
        viewportUpdateScheduled = false;
        document.documentElement.style.setProperty('--ai-chat-viewport-height', `${viewport.height}px`);
        document.documentElement.style.setProperty('--ai-chat-viewport-top', `${viewport.offsetTop}px`);
      });
    };
    viewport.addEventListener('resize', updateChatViewport);
    viewport.addEventListener('scroll', updateChatViewport);
    window.addEventListener('resize', updateChatViewport);
    updateChatViewport();
  }

  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    objectUrls.forEach((url) => URL.revokeObjectURL(url));
    objectUrls.clear();
  });

  resizeInput();
  updateSendButton();
})();
