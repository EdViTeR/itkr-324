(() => {
  'use strict';

  const API_KEY = window.SOUNDSpace_CONFIG?.youtubeApiKey || '';
  const API_KEY_PLACEHOLDER = 'PASTE_NEW_RESTRICTED_API_KEY_HERE';

  let youtubeApiPromise = null;
  let player = null;
  let playerReady = false;
  let pendingVideo = null;
  let queue = [];
  let queueIndex = -1;
  let currentSearchQueue = [];

  function createGlobalPlayer() {
    if (document.getElementById('ssGlobalPlayer')) return;

    const dock = document.createElement('section');
    dock.id = 'ssGlobalPlayer';
    dock.className = 'ss-global-player hidden';
    dock.setAttribute('aria-label', 'Музыкальный плеер SoundSpace');
    dock.innerHTML = `
      <div class="ss-player-topbar" id="ssPlayerDragHandle">
        <div class="ss-player-drag-label">
          <span class="ss-player-brand-mark">♫</span>
          <span>SOUNDSPACE PLAYER</span>
          <span class="ss-player-drag-hint">Перетащи, чтобы переместить</span>
        </div>
        <div class="ss-player-window-actions">
          <button class="ss-player-window-button" id="ssPlayerSize" type="button" aria-expanded="false" title="Увеличить плеер">Увеличить</button>
          <button class="icon-button ss-player-close" id="ssPlayerClose" type="button" aria-label="Закрыть плеер" title="Закрыть">×</button>
        </div>
      </div>

      <div class="ss-player-body">
        <div class="ss-player-video" id="ssPlayerVideoArea">
          <div id="ssYoutubePlayerHost" class="ss-youtube-player-host"></div>
        </div>

        <div class="ss-player-info">
          <div class="ss-player-heading">
            <div class="ss-player-track-copy">
              <span class="ss-player-eyebrow">СЕЙЧАС ВОСПРОИЗВОДИТСЯ</span>
              <h3 id="ssPlayerTitle">Выбери композицию</h3>
              <p id="ssPlayerArtist">SoundSpace</p>
            </div>
          </div>
          <div class="ss-player-controls">
            <button class="ss-player-control" id="ssPlayerPrevious" type="button" aria-label="Предыдущая композиция" title="Предыдущая">|◀</button>
            <button class="ss-player-control ss-player-main-control" id="ssPlayerToggle" type="button" aria-label="Пауза" title="Пауза">Ⅱ</button>
            <button class="ss-player-control" id="ssPlayerNext" type="button" aria-label="Следующая композиция" title="Следующая">▶|</button>
            <span id="ssPlayerStatus" class="ss-player-status" aria-live="polite">Готов к воспроизведению</span>
          </div>
          <p class="ss-player-note">Громкость и перемотка доступны в самом плеере YouTube.</p>
        </div>
      </div>

      <div class="ss-player-resize-handle" id="ssPlayerResizeHandle" aria-hidden="true"></div>
    `;

    document.body.appendChild(dock);

    dock.querySelector('#ssPlayerPrevious').addEventListener('click', playPrevious);
    dock.querySelector('#ssPlayerNext').addEventListener('click', playNext);
    dock.querySelector('#ssPlayerToggle').addEventListener('click', togglePlayback);
    dock.querySelector('#ssPlayerClose').addEventListener('click', closePlayer);
    dock.querySelector('#ssPlayerSize').addEventListener('click', togglePlayerSize);

    attachPlayerDrag(dock);
    attachPlayerResize(dock);
  }

  function playerElement(id) {
    return document.getElementById(id);
  }

  function togglePlayerSize() {
    const dock = playerElement('ssGlobalPlayer');
    const button = playerElement('ssPlayerSize');
    if (!dock || !button) return;

    dock.style.width = '';
    dock.style.height = '';
    const expanded = dock.classList.toggle('is-expanded');
    button.textContent = expanded ? 'Уменьшить' : 'Увеличить';
    button.title = expanded ? 'Уменьшить плеер' : 'Увеличить плеер';
    button.setAttribute('aria-expanded', String(expanded));

    window.setTimeout(syncYouTubePlayerSize, 250);
  }

  function attachPlayerDrag(dock) {
    const handle = dock.querySelector('#ssPlayerDragHandle');
    if (!handle) return;

    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let dragging = false;

    handle.addEventListener('pointerdown', (event) => {
      if (window.matchMedia('(max-width: 680px)').matches) return;
      if (event.target.closest('button')) return;
      if (event.button !== 0) return;

      const rect = dock.getBoundingClientRect();
      startX = event.clientX;
      startY = event.clientY;
      startLeft = rect.left;
      startTop = rect.top;
      dragging = true;

      dock.style.left = `${rect.left}px`;
      dock.style.top = `${rect.top}px`;
      dock.style.right = 'auto';
      dock.style.bottom = 'auto';
      dock.classList.add('is-dragging');
      handle.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    handle.addEventListener('pointermove', (event) => {
      if (!dragging) return;

      const maxLeft = Math.max(12, window.innerWidth - dock.offsetWidth - 12);
      const maxTop = Math.max(12, window.innerHeight - dock.offsetHeight - 12);
      const nextLeft = Math.min(maxLeft, Math.max(12, startLeft + event.clientX - startX));
      const nextTop = Math.min(maxTop, Math.max(12, startTop + event.clientY - startY));

      dock.style.left = `${nextLeft}px`;
      dock.style.top = `${nextTop}px`;
    });

    const stopDragging = () => {
      dragging = false;
      dock.classList.remove('is-dragging');
    };

    handle.addEventListener('pointerup', stopDragging);
    handle.addEventListener('pointercancel', stopDragging);
  }

  function attachPlayerResize(dock) {
    const handle = dock.querySelector('#ssPlayerResizeHandle');
    if (!handle) return;

    let startX = 0;
    let startY = 0;
    let startWidth = 0;
    let startHeight = 0;
    let startLeft = 0;
    let startTop = 0;
    let resizing = false;

    handle.addEventListener('pointerdown', (event) => {
      if (window.matchMedia('(max-width: 680px)').matches) return;
      if (event.button !== 0) return;

      const rect = dock.getBoundingClientRect();
      startX = event.clientX;
      startY = event.clientY;
      startWidth = rect.width;
      startHeight = rect.height;
      startLeft = rect.left;
      startTop = rect.top;
      dock.style.left = `${rect.left}px`;
      dock.style.top = `${rect.top}px`;
      dock.style.right = 'auto';
      dock.style.bottom = 'auto';
      resizing = true;
      dock.classList.add('is-resizing');
      handle.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    handle.addEventListener('pointermove', (event) => {
      if (!resizing) return;

      const minWidth = Math.min(700, window.innerWidth - startLeft - 12);
      const minHeight = Math.min(320, window.innerHeight - startTop - 12);
      const maxWidth = Math.max(minWidth, window.innerWidth - startLeft - 12);
      const maxHeight = Math.max(minHeight, window.innerHeight - startTop - 12);
      const nextWidth = Math.min(maxWidth, Math.max(minWidth, startWidth + event.clientX - startX));
      const nextHeight = Math.min(maxHeight, Math.max(minHeight, startHeight + event.clientY - startY));

      dock.style.width = `${nextWidth}px`;
      dock.style.height = `${nextHeight}px`;
    });

    const stopResizing = () => {
      if (!resizing) return;
      resizing = false;
      dock.classList.remove('is-resizing');
      syncYouTubePlayerSize();
    };

    handle.addEventListener('pointerup', stopResizing);
    handle.addEventListener('pointercancel', stopResizing);
  }

  function syncYouTubePlayerSize() {
    if (!playerReady || !player || typeof player.setSize !== 'function') return;

    const videoArea = playerElement('ssPlayerVideoArea');
    if (!videoArea) return;

    const rect = videoArea.getBoundingClientRect();
    const width = Math.max(200, Math.round(rect.width));
    const height = Math.max(200, Math.round(rect.height));
    player.setSize(width, height);
  }

  function setPlayerStatus(message) {
    const status = playerElement('ssPlayerStatus');
    if (status) status.textContent = message;
  }

  function updatePlayerLabels(video) {
    const title = playerElement('ssPlayerTitle');
    const artist = playerElement('ssPlayerArtist');
    if (title) title.textContent = video?.title || 'Выбери композицию';
    if (artist) artist.textContent = video?.artist || 'YouTube';
  }

  function normalizeVideo(video) {
    return {
      trackId: video.trackId || '',
      videoId: String(video.videoId || video.youtubeVideoId || '').trim(),
      title: String(video.title || 'Без названия').trim(),
      artist: String(video.artist || video.channelTitle || 'YouTube').trim()
    };
  }

  function loadYouTubeIframeApi() {
    if (window.YT && typeof window.YT.Player === 'function') {
      return Promise.resolve(window.YT);
    }

    if (youtubeApiPromise) return youtubeApiPromise;

    youtubeApiPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector('script[data-youtube-iframe-api]');
      const previousCallback = window.onYouTubeIframeAPIReady;
      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        if (window.YT && typeof window.YT.Player === 'function') {
          resolve(window.YT);
        } else {
          reject(new Error('Не удалось загрузить YouTube Player API.'));
        }
      };

      window.onYouTubeIframeAPIReady = function () {
        if (typeof previousCallback === 'function') previousCallback();
        finish();
      };

      const timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('YouTube Player API не ответил. Проверь подключение к интернету.'));
      }, 20000);

      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.dataset.youtubeIframeApi = 'true';
        script.onerror = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeoutId);
          reject(new Error('Не удалось загрузить скрипт YouTube.'));
        };
        document.head.appendChild(script);
      }
    });

    return youtubeApiPromise;
  }

  function handlePlayerStateChange(event) {
    const YT = window.YT;
    const toggleButton = playerElement('ssPlayerToggle');

    if (event.data === YT.PlayerState.PLAYING) {
      setPlayerStatus('Воспроизводится');
      if (toggleButton) {
        toggleButton.textContent = 'Ⅱ';
        toggleButton.setAttribute('aria-label', 'Пауза');
        toggleButton.title = 'Пауза';
      }
    } else if (event.data === YT.PlayerState.PAUSED) {
      setPlayerStatus('Пауза');
      if (toggleButton) {
        toggleButton.textContent = '▶';
        toggleButton.setAttribute('aria-label', 'Продолжить');
        toggleButton.title = 'Продолжить';
      }
    } else if (event.data === YT.PlayerState.ENDED) {
      setPlayerStatus('Композиция завершена');
      if (queueIndex >= 0 && queueIndex < queue.length - 1) playNext();
      if (toggleButton) {
        toggleButton.textContent = '▶';
        toggleButton.setAttribute('aria-label', 'Воспроизвести');
      }
    } else if (event.data === YT.PlayerState.BUFFERING) {
      setPlayerStatus('Загрузка композиции...');
    } else if (event.data === YT.PlayerState.CUED) {
      setPlayerStatus('Готов к воспроизведению');
    }
  }

  function handlePlayerError(event) {
    const messages = {
      2: 'Некорректный идентификатор видео.',
      5: 'Ошибка HTML5-проигрывателя YouTube.',
      100: 'Видео удалено или недоступно.',
      101: 'Автор видео запретил встроенное воспроизведение.',
      150: 'Автор видео запретил встроенное воспроизведение.',
      153: 'YouTube не получил данные об источнике. Проверь Live Server и настройки referrer.'
    };
    setPlayerStatus(messages[event.data] || `Ошибка YouTube: ${event.data}`);
  }

  async function ensurePlayer(video) {
    pendingVideo = video;
    const YT = await loadYouTubeIframeApi();

    if (!player) {
      player = new YT.Player('ssYoutubePlayerHost', {
        width: '500',
        height: '281',
        videoId: video.videoId,
        playerVars: {
          autoplay: 1,
          controls: 1,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin
        },
        events: {
          onReady(event) {
            playerReady = true;
            const iframe = event.target.getIframe();
            iframe.setAttribute('title', 'YouTube music player');
            iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
            syncYouTubePlayerSize();
            if (pendingVideo?.videoId) {
              event.target.loadVideoById(pendingVideo.videoId);
            }
          },
          onStateChange: handlePlayerStateChange,
          onError: handlePlayerError
        }
      });
    } else if (playerReady) {
      player.loadVideoById(video.videoId);
    }
  }

  async function play(video, videos = []) {
    const selected = normalizeVideo(video);
    if (!selected.videoId) {
      setPlayerStatus('У этой композиции нет YouTube ID.');
      return false;
    }

    const normalizedQueue = videos.map(normalizeVideo).filter((item) => item.videoId);
    const selectedIndex = normalizedQueue.findIndex((item) => item.videoId === selected.videoId);

    if (selectedIndex === -1) {
      queue = [selected];
      queueIndex = 0;
    } else {
      queue = normalizedQueue;
      queueIndex = selectedIndex;
    }

    pendingVideo = selected;
    updatePlayerLabels(selected);
    const dock = playerElement('ssGlobalPlayer');
    dock?.classList.remove('hidden');
    document.body.classList.add('ss-player-open');
    setPlayerStatus('Подключаем YouTube...');

    try {
      await ensurePlayer(selected);
      return true;
    } catch (error) {
      console.error('SoundSpace Player:', error);
      setPlayerStatus(error.message || 'Не удалось запустить плеер.');
      return false;
    }
  }

  function playNext() {
    if (!queue.length) return;
    queueIndex = (queueIndex + 1) % queue.length;
    const nextVideo = queue[queueIndex];
    pendingVideo = nextVideo;
    updatePlayerLabels(nextVideo);
    if (playerReady) player.loadVideoById(nextVideo.videoId);
    else play(nextVideo, queue);
  }

  function playPrevious() {
    if (!queue.length) return;
    if (playerReady && player.getCurrentTime() > 5) {
      player.seekTo(0, true);
      return;
    }
    queueIndex = (queueIndex - 1 + queue.length) % queue.length;
    const previousVideo = queue[queueIndex];
    pendingVideo = previousVideo;
    updatePlayerLabels(previousVideo);
    if (playerReady) player.loadVideoById(previousVideo.videoId);
    else play(previousVideo, queue);
  }

  function updateTrackMetadata(track) {
    if (!track?.id) return;

    queue = queue.map((item) => item.trackId === track.id
      ? { ...item, title: track.title, artist: track.artist }
      : item
    );

    if (pendingVideo?.trackId === track.id) {
      pendingVideo = {
        ...pendingVideo,
        title: track.title,
        artist: track.artist
      };
      updatePlayerLabels(pendingVideo);
    }
  }

  function togglePlayback() {
    if (!playerReady || !player) {
      setPlayerStatus('Сначала выбери композицию.');
      return;
    }
    const state = player.getPlayerState();
    if (state === window.YT.PlayerState.PLAYING || state === window.YT.PlayerState.BUFFERING) {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
  }

  function closePlayer() {
    if (playerReady && player) player.stopVideo();
    playerElement('ssGlobalPlayer')?.classList.add('hidden');
    document.body.classList.remove('ss-player-open');
    setPlayerStatus('Воспроизведение остановлено');
  }

  function buildSearchCard(item, searchQueue) {
    const videoId = item.id?.videoId;
    const snippet = item.snippet || {};
    if (!videoId) return null;

    const video = {
      videoId,
      title: snippet.title || 'Без названия',
      artist: snippet.channelTitle || 'YouTube'
    };

    const card = document.createElement('article');
    card.className = 'youtube-result-card';

    const image = document.createElement('img');
    image.src = snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || '';
    image.alt = `Обложка: ${video.title}`;
    image.loading = 'lazy';

    const heading = document.createElement('h3');
    heading.className = 'youtube-result-title';
    heading.textContent = video.title;

    const channel = document.createElement('p');
    channel.className = 'youtube-result-channel';
    channel.textContent = video.artist;

    const actions = document.createElement('div');
    actions.className = 'youtube-result-actions';

    const playButton = document.createElement('button');
    playButton.className = 'button button-primary';
    playButton.type = 'button';
    playButton.textContent = 'Слушать';
    playButton.addEventListener('click', () => play(video, searchQueue));

    const saveButton = document.createElement('button');
    saveButton.className = 'button button-secondary';
    saveButton.type = 'button';
    saveButton.textContent = 'В библиотеку';
    saveButton.addEventListener('click', () => {
      if (!window.SoundSpace?.addYouTubeTrack) {
        setSearchStatus('Не удалось подключить библиотеку.');
        return;
      }
      const result = window.SoundSpace.addYouTubeTrack({
        videoId: video.videoId,
        title: video.title,
        channelTitle: video.artist
      });
      if (result === 'saved') {
        saveButton.textContent = 'Добавлено';
        saveButton.disabled = true;
      } else if (result === 'duplicate') {
        saveButton.textContent = 'Уже сохранено';
        saveButton.disabled = true;
      } else {
        setSearchStatus('Не удалось сохранить композицию.');
      }
    });

    const youtubeLink = document.createElement('a');
    youtubeLink.href = `https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`;
    youtubeLink.target = '_blank';
    youtubeLink.rel = 'noopener noreferrer';
    youtubeLink.className = 'youtube-result-link';
    youtubeLink.textContent = 'Открыть на YouTube ↗';

    actions.append(playButton, saveButton);
    card.append(image, heading, channel, actions, youtubeLink);
    return card;
  }

  function setSearchStatus(message) {
    const status = document.getElementById('youtubeSearchStatus');
    if (status) status.textContent = message;
  }

  async function searchYouTube(query) {
    if (!API_KEY || API_KEY === API_KEY_PLACEHOLDER) {
      throw new Error('Добавь новый ограниченный API-ключ в js/config.js.');
    }

    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.search = new URLSearchParams({
      part: 'snippet',
      q: query,
      type: 'video',
      videoEmbeddable: 'true',
      maxResults: '9',
      order: 'relevance',
      key: API_KEY
    }).toString();

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      const reason = data.error?.errors?.[0]?.reason;
      if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
        throw new Error('Закончилась дневная квота YouTube API. Попробуй завтра.');
      }
      if (reason === 'keyInvalid' || response.status === 400) {
        throw new Error('YouTube API отклонил ключ. Проверь js/config.js и ограничения ключа.');
      }
      throw new Error(data.error?.message || 'Ошибка поиска YouTube.');
    }

    return data.items || [];
  }

  async function runSearch(form) {
    const input = form.querySelector('#youtubeQuery');
    const resultsContainer = form.parentElement.querySelector('#youtubeResults');
    const submitButton = form.querySelector('button[type="submit"]');
    const query = input?.value.trim() || '';

    if (query.length < 2) {
      setSearchStatus('Введи хотя бы два символа.');
      return;
    }

    setSearchStatus('Ищем музыку на YouTube...');
    resultsContainer?.replaceChildren();
    if (submitButton) submitButton.disabled = true;

    try {
      const items = await searchYouTube(query);
      currentSearchQueue = items
        .filter((item) => item.id?.videoId && item.snippet)
        .map((item) => ({
          videoId: item.id.videoId,
          title: item.snippet.title,
          artist: item.snippet.channelTitle
        }));

      if (!currentSearchQueue.length) {
        setSearchStatus('Ничего не найдено. Попробуй другой запрос.');
        return;
      }

      const fragment = document.createDocumentFragment();
      items.forEach((item) => {
        const card = buildSearchCard(item, currentSearchQueue);
        if (card) fragment.append(card);
      });
      resultsContainer?.append(fragment);
      setSearchStatus(`Найдено результатов: ${currentSearchQueue.length}. Источник: YouTube.`);
    } catch (error) {
      console.error('Ошибка YouTube API:', error);
      setSearchStatus(error.message || 'Не удалось выполнить поиск.');
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  }

  function initSearch() {
    const form = document.getElementById('youtubeSearchForm');
    if (!form || form.dataset.initialized === 'true') return;
    form.dataset.initialized = 'true';
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      runSearch(form);
    });
  }

  createGlobalPlayer();

  window.SoundSpacePlayer = {
    play,
    playNext,
    playPrevious,
    togglePlayback,
    updateTrackMetadata,
    close: closePlayer,
    isReady: () => playerReady
  };

  window.SoundSpaceYouTube = { initSearch };
})();
