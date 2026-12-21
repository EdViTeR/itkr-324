(() => {
  'use strict';

  const STORAGE_KEY = 'soundspace_data_v1';
  const toastElement = document.getElementById('toast');
  let toastTimer;

  const initialState = {
    tracks: [
      {
        id: 'seed-1', title: 'After Dark', artist: 'Mr.Kitty',
        genre: 'Electronic', rating: 9, favorite: true,
        cover: 'violet', addedAt: '2026-12-06T18:20:00.000Z'
      },
      {
        id: 'seed-2', title: 'Space Song', artist: 'Beach House',
        genre: 'Indie', rating: 10, favorite: true,
        cover: 'blue', addedAt: '2026-12-05T16:10:00.000Z'
      },
      {
        id: 'seed-3', title: '505', artist: 'Arctic Monkeys',
        genre: 'Alternative', rating: 9, favorite: false,
        cover: 'rose', addedAt: '2026-12-04T12:40:00.000Z'
      },
      {
        id: 'seed-4', title: 'Nights', artist: 'Frank Ocean',
        genre: 'R&B', rating: 8, favorite: false,
        cover: 'orange', addedAt: '2026-12-03T19:05:00.000Z'
      },
      {
        id: 'seed-5', title: 'The Less I Know The Better', artist: 'Tame Impala',
        genre: 'Indie', rating: 9, favorite: true,
        cover: 'green', addedAt: '2026-12-02T10:15:00.000Z'
      },
      {
        id: 'seed-6', title: 'Люби меня', artist: 'Электрофорез',
        genre: 'Synth-pop', rating: 8, favorite: false,
        cover: 'mono', addedAt: '2026-12-01T14:30:00.000Z'
      },
      {
        id: 'seed-7', title: '505 (Live)', artist: 'Arctic Monkeys',
        genre: 'Rock', rating: 7, favorite: false,
        cover: 'violet', addedAt: '2026-11-29T11:00:00.000Z'
      },
      {
        id: 'seed-8', title: 'Apocalypse', artist: 'Cigarettes After Sex',
        genre: 'Dream pop', rating: 10, favorite: true,
        cover: 'blue', addedAt: '2026-11-28T20:45:00.000Z'
      },
      {
        id: 'seed-9', title: 'Mis', artist: 'Alex G',
        genre: 'Indie', rating: 7, favorite: true,
        cover: 'blue', addedAt: '2026-12-07T16:45:00.000Z'
      },
      {
        id: 'seed-10', title: 'August 10', artist: 'Julie Doiron',
        genre: 'Alternative', rating: 8, favorite: true,
        cover: 'rose', addedAt: '2026-12-07T16:50:00.000Z'
      }
    ],
    collections: [
      {
        id: 'collection-1', name: 'Ночные поездки', description: 'Музыка для города после заката.',
        theme: 'violet', trackIds: ['seed-1', 'seed-2', 'seed-8'], createdAt: '2026-11-28T12:00:00.000Z'
      },
      {
        id: 'collection-2', name: 'Любимые', description: 'Композиции, к которым возвращаюсь снова.',
        theme: 'blue', trackIds: ['seed-2', 'seed-5', 'seed-8'], createdAt: '2026-11-29T12:00:00.000Z'
      },
      {
        id: 'collection-3', name: 'Немного ностальгии', description: 'Знакомые мелодии и особенное настроение.',
        theme: 'rose', trackIds: ['seed-3', 'seed-6'], createdAt: '2026-11-30T12:00:00.000Z'
      }
    ],
    entries: [
      {
        id: 'entry-1', trackId: 'seed-2', trackTitle: 'Space Song',
        artist: 'Beach House', mood: 'Ностальгия',
        note: 'Есть в этой песне что-то очень тёплое и немного грустное. Она напоминает о моментах, которые хочется сохранить подольше.', createdAt: '2026-12-05T20:15:00.000Z'
      },
      {
        id: 'entry-2', trackId: 'seed-5', trackTitle: 'The Less I Know The Better',
        artist: 'Tame Impala', mood: 'Энергия',
        note: 'Идеальный трек для дороги. Басовая линия моментально меняет настроение и заставляет двигаться в такт.', createdAt: '2026-12-02T17:40:00.000Z'
      }
    ]
  };

  function cloneInitialState() {
    return JSON.parse(JSON.stringify(initialState));
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return cloneInitialState();
      const parsed = JSON.parse(saved);
      if (!parsed || !Array.isArray(parsed.tracks) || !Array.isArray(parsed.collections) || !Array.isArray(parsed.entries)) {
        return cloneInitialState();
      }
      return parsed;
    } catch (error) {
      console.warn('Не удалось прочитать данные SoundSpace:', error);
      return cloneInitialState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn('Не удалось сохранить данные SoundSpace:', error);
      showToast('Не удалось сохранить данные. Проверь свободное место браузера.');
      return false;
    }
  }

  function makeId(prefix) {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return `${prefix}-${window.crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function getTrack(trackId) {
    return state.tracks.find((track) => track.id === trackId);
  }

  function pluralize(number, one, few, many) {
    const lastTwo = number % 100;
    const last = number % 10;
    if (lastTwo >= 11 && lastTwo <= 19) return many;
    if (last === 1) return one;
    if (last >= 2 && last <= 4) return few;
    return many;
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'Дата не указана';
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  }

  function formatShortDate(dateString) {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date);
  }

  function showToast(message) {
    if (!toastElement) return;
    toastElement.textContent = message;
    toastElement.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastElement.classList.remove('show'), 2600);
  }

  function setTodayLabel() {
    const todayLabel = document.getElementById('todayLabel');
    if (!todayLabel) return;
    todayLabel.textContent = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  }

  function coverMarkup(track, extraClass = '') {
    const cover = ['violet', 'blue', 'rose', 'orange', 'green', 'mono'].includes(track.cover) ? track.cover : 'violet';
    const letter = escapeHtml((track.title || '♫').trim().charAt(0).toUpperCase() || '♫');
    return `<div class="track-cover cover-${cover} ${extraClass}"><span class="cover-letter">${letter}</span><span class="cover-sticker">S / S</span></div>`;
  }

  function trackCardMarkup(track, options = {}) {
    const showActions = options.actions !== false;
    const isFavorite = Boolean(track.favorite);
    const rating = Number(track.rating) > 0 ? `★ ${Number(track.rating)}/10` : 'Без оценки';
    const playButton = track.youtubeVideoId
      ? `<button class="icon-button track-play-button" type="button" data-action="play-track" data-id="${escapeHtml(track.id)}" aria-label="Слушать ${escapeHtml(track.title)}" title="Слушать">▶</button>`
      : '';
    const editButton = options.editable
      ? `<button class="icon-button edit-track-button" type="button" data-action="edit-track" data-id="${escapeHtml(track.id)}" aria-label="Редактировать ${escapeHtml(track.title)}" title="Редактировать">✎</button>`
      : '';

    return `
      <article class="track-card">
        ${coverMarkup(track)}
        <div class="track-card-info">
          <div class="track-title-row">
            <h3 class="track-title" title="${escapeHtml(track.title)}">${escapeHtml(track.title)}</h3>
            <span class="rating-label">${rating}</span>
          </div>
          <p class="track-artist" title="${escapeHtml(track.artist)}">${escapeHtml(track.artist)}</p>
          <div class="track-card-bottom">
            <span class="genre-pill">${escapeHtml(track.genre || 'Other')}</span>
            <span class="track-artist">${formatShortDate(track.addedAt)}</span>
          </div>
          ${showActions ? `<div class="track-actions">
            <span class="action-label">${isFavorite ? 'В избранном' : 'Твоя музыка'}</span>
            ${playButton}
            <button class="icon-button ${isFavorite ? 'is-favorite' : ''}" type="button" data-action="favorite"
              data-id="${escapeHtml(track.id)}" aria-label="${isFavorite ? 'Убрать из избранного' : 'В избранное'}"
              title="${isFavorite ? 'Убрать из избранного' : 'В избранное'}">${isFavorite ? '♥' : '♡'}</button>
            ${editButton}
            ${options.deletable ? `<button class="icon-button danger" type="button" data-action="delete-track"
              data-id="${escapeHtml(track.id)}" aria-label="Удалить трек" title="Удалить трек">×</button>` : ''}
          </div>` : ''}
        </div>
      </article>`;
  }

  function openModal(modal) {
    if (!modal) return;
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    const firstInput = modal.querySelector('input:not([type="hidden"]), select, textarea');
    if (firstInput) window.setTimeout(() => firstInput.focus(), 50);
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.add('hidden');
    if (!document.querySelector('.modal-backdrop:not(.hidden)')) document.body.style.overflow = '';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach(closeModal);
  }

  function initializeHome() {
    const recentContainer = document.getElementById('recentTracks');
    if (!recentContainer) return;

    const recentTracks = [...state.tracks].sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt)).slice(0, 4);
    recentContainer.innerHTML = recentTracks.map((track) => trackCardMarkup(track)).join('');
    document.getElementById('homeEmpty')?.classList.toggle('hidden', state.tracks.length > 0);
    recentContainer.classList.toggle('hidden', state.tracks.length === 0);
    document.getElementById('statTracks').textContent = state.tracks.length;
    document.getElementById('statFavorites').textContent = state.tracks.filter((track) => track.favorite).length;
    document.getElementById('statCollections').textContent = state.collections.length;
    document.getElementById('statEntries').textContent = state.entries.length;

    const randomButton = document.getElementById(
      'randomTrackButton'
    );
    const randomResult = document.getElementById(
      'randomTrackResult'
    );

    const recommendations = [
      {
        title: 'After Dark',
        artist: 'Mr.Kitty'
      },
      {
        title: 'Space Song',
        artist: 'Beach House'
      },
      {
        title: '505',
        artist: 'Arctic Monkeys'
      },
      {
        title: 'The Perfect Girl',
        artist: 'Mareux'
      }
    ];

    let lastRandomIndex = -1;

    function getRandomTrack() {

      let randomIndex = Math.floor(
        Math.random() * recommendations.length
      );

      while (randomIndex === lastRandomIndex) {

        randomIndex = Math.floor(
          Math.random() * recommendations.length
        );

      }

      lastRandomIndex = randomIndex;

      return recommendations[randomIndex];
    }

    function showRandomTrack(track) {

      randomResult.style.fontWeight = 'bold';
      randomResult.textContent =
        'Твоя случайная рекомендация: ' +
        track.title + ' — ' +
        track.artist;

      randomResult.style.color = '#a88aff';

    }

    if (randomButton && randomResult) {
      randomButton.onclick = () => {
        const selectedTrack = getRandomTrack();
        showRandomTrack(selectedTrack);
      };
    }
  }

  function initializeLibrary() {
    const container = document.getElementById('libraryTracks');
    if (!container) return;

    const searchInput = document.getElementById('trackSearch');
    const genreFilter = document.getElementById('genreFilter');
    const sortSelect = document.getElementById('sortTracks');
    const favoriteFilter = document.getElementById('favoriteFilter');
    const modal = document.getElementById('trackModal');
    const form = document.getElementById('trackForm');
    const modalEyebrow = document.getElementById('trackModalEyebrow');
    const modalTitle = document.getElementById('trackModalTitle');
    const submitButton = document.getElementById('trackSubmitButton');

    function updateGenreOptions() {
      const currentValue = genreFilter.value;
      const genres = [...new Set(state.tracks.map((track) => track.genre).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'ru'));
      genreFilter.innerHTML = '<option value="all">Все жанры</option>' +
        genres.map((genre) => `<option value="${escapeHtml(genre)}">${escapeHtml(genre)}</option>`).join('');
      if (genres.includes(currentValue)) genreFilter.value = currentValue;
    }

    function matchesFilters(track, query, selectedGenre, favoritesOnly) {
      const searchable = `${track.title} ${track.artist} ${track.genre}`.toLocaleLowerCase('ru');
      const matchesSearch = searchable.includes(query);
      const matchesGenre = selectedGenre === 'all' || track.genre === selectedGenre;
      const matchesFavorite = !favoritesOnly || track.favorite;
      return matchesSearch && matchesGenre && matchesFavorite;
    }

    function render() {
      updateGenreOptions();
      const query = searchInput.value.trim().toLocaleLowerCase('ru');
      const selectedGenre = genreFilter.value;
      const favoritesOnly = favoriteFilter.value === 'favorites';

      const tracks = state.tracks.filter((track) =>
        matchesFilters(track, query, selectedGenre, favoritesOnly)
      );

      switch (sortSelect.value) {
        case 'oldest':
          tracks.sort((a, b) => new Date(a.addedAt) - new Date(b.addedAt));
          break;
        case 'rating':
          tracks.sort((a, b) => Number(b.rating) - Number(a.rating));
          break;
        case 'title':
          tracks.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
          break;
        default:
          tracks.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
      }

      container.innerHTML = tracks.map((track) =>
        trackCardMarkup(track, { deletable: true, editable: true })
      ).join('');

      document.getElementById('trackCountLabel').textContent =
        `${tracks.length} ${pluralize(tracks.length, 'трек', 'трека', 'треков')}`;
      document.getElementById('libraryEmpty').classList.toggle('hidden', tracks.length > 0);
      container.classList.toggle('hidden', tracks.length === 0);
    }

    function openTrackForm(track = null) {
      form.reset();
      form.elements.editingTrackId.value = track ? track.id : '';

      if (track) {
        const genreSelect = form.elements.genre;
        const genreExists = [...genreSelect.options].some((option) => option.value === (track.genre || 'Other'));
        if (!genreExists && track.genre) {
          genreSelect.add(new Option(track.genre, track.genre));
        }

        form.elements.title.value = track.title || '';
        form.elements.artist.value = track.artist || '';
        genreSelect.value = track.genre || 'Other';
        form.elements.rating.value = String(Number(track.rating) || 0);
        form.elements.cover.value = track.cover || 'violet';

        modalEyebrow.textContent = 'РЕДАКТИРОВАНИЕ КОМПОЗИЦИИ';
        modalTitle.textContent = 'Редактировать трек';
        submitButton.textContent = 'Сохранить изменения';
      } else {
        modalEyebrow.textContent = 'НОВАЯ КОМПОЗИЦИЯ';
        modalTitle.textContent = 'Добавить трек';
        submitButton.textContent = 'Сохранить трек';
      }

      openModal(modal);
    }

    document.getElementById('openTrackModal')?.addEventListener('click', () => openTrackForm());
    document.getElementById('emptyAddTrack')?.addEventListener('click', () => openTrackForm());

    container.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="edit-track"]');
      if (!button) return;

      const track = getTrack(button.dataset.id);
      if (track) openTrackForm(track);
    });

    searchInput.addEventListener('input', render);
    genreFilter.addEventListener('change', render);
    sortSelect.addEventListener('change', render);
    favoriteFilter.addEventListener('change', render);

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const formData = new FormData(form);
      const title = String(formData.get('title') || '').trim();
      const artist = String(formData.get('artist') || '').trim();
      const genre = String(formData.get('genre') || 'Other');
      const rating = Number(formData.get('rating') || 0);
      const cover = String(formData.get('cover') || 'violet');
      const editingTrackId = String(formData.get('editingTrackId') || '');

      if (!title || !artist) return;

      if (editingTrackId) {
        const track = getTrack(editingTrackId);
        if (!track) {
          showToast('Не удалось найти композицию для редактирования.');
          closeModal(modal);
          return;
        }

        const previousValues = {
          title: track.title,
          artist: track.artist,
          genre: track.genre,
          rating: track.rating,
          cover: track.cover
        };

        Object.assign(track, { title, artist, genre, rating, cover });

        if (!saveState()) {
          Object.assign(track, previousValues);
          return;
        }

        window.SoundSpacePlayer?.updateTrackMetadata?.(track);
        form.reset();
        closeModal(modal);
        render();
        showToast('Изменения композиции сохранены');
        return;
      }

      const newTrack = {
        id: makeId('track'),
        title,
        artist,
        genre,
        rating,
        favorite: false,
        cover,
        addedAt: new Date().toISOString()
      };

      state.tracks.unshift(newTrack);
      if (!saveState()) {
        state.tracks.shift();
        return;
      }

      form.reset();
      closeModal(modal);
      render();
      showToast('Новый трек добавлен в библиотеку');
    });

    render();
    return render;
  }

  function initializeCollections() {
    const container = document.getElementById('collectionsGrid');
    if (!container) return;
    const createModal = document.getElementById('collectionModal');
    const addModal = document.getElementById('addToCollectionModal');
    const createForm = document.getElementById('collectionForm');
    const addForm = document.getElementById('addToCollectionForm');
    const trackSelect = document.getElementById('collectionTrackSelect');

    function collectionMarkup(collection) {
      const collectionTracks = (collection.trackIds || []).map(getTrack).filter(Boolean);
      const theme = ['violet', 'blue', 'rose', 'orange', 'green'].includes(collection.theme) ? collection.theme : 'violet';
      const trackRows = collectionTracks.slice(0, 4).map((track) => `
        <div class="collection-track-row">
          <span class="mini-cover cover-${['violet', 'blue', 'rose', 'orange', 'green', 'mono'].includes(track.cover) ? track.cover : 'violet'}">♫</span>
          <span class="collection-track-name">${escapeHtml(track.title)} <span class="collection-track-artist">· ${escapeHtml(track.artist)}</span></span>
          <button class="icon-button danger"
          type="button" data-action="remove-collection-track" data-collection-id="${escapeHtml(collection.id)}"
          data-track-id="${escapeHtml(track.id)}" aria-label="Убрать трек из плейлиста" title="Убрать из плейлиста">×</button>
        </div>`).join('');
      return `
        <article class="collection-card">
          <div class="collection-card-top">
            <div class="collection-cover cover-${theme}"><span class="collection-cover-symbol">♫</span></div>
            <div class="collection-copy"><h3 title="${escapeHtml(collection.name)}">${escapeHtml(collection.name)}</h3>
            <p>${escapeHtml(collection.description || 'Твоя личная музыкальная коллекция.')}</p>
            <span class="collection-meta">${collectionTracks.length} ${pluralize(collectionTracks.length, 'трек', 'трека', 'треков')}</span>
            </div>
          </div>
          <div class="collection-track-list">
          ${trackRows || '<span class="collection-no-tracks">В этой подборке пока нет композиций.</span>'}
          ${collectionTracks.length > 4 ? `<span class="collection-no-tracks">И ещё ${collectionTracks.length - 4} 
          ${pluralize(collectionTracks.length - 4, 'трек', 'трека', 'треков')}</span>` : ''}</div>
          <div class="collection-card-actions">
          <button class="button button-secondary" type="button" data-action="add-to-collection" 
          data-id="${escapeHtml(collection.id)}">＋ Добавить трек</button><button class="icon-button danger" 
          type="button" data-action="delete-collection" data-id="${escapeHtml(collection.id)}" 
          aria-label="Удалить подборку" title="Удалить подборку">×</button></div>
        </article>`;
    }

    function render() {
      const collections = [...state.collections].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      container.innerHTML = collections.map(collectionMarkup).join('');
      document.getElementById('collectionsEmpty').classList.toggle('hidden', collections.length > 0);
      container.classList.toggle('hidden', collections.length === 0);
    }

    function openAddTrack(collectionId) {
      const collection = state.collections.find((item) => item.id === collectionId);
      if (!collection) return;
      const availableTracks = state.tracks.filter((track) => !(collection.trackIds || []).includes(track.id));
      if (availableTracks.length === 0) {
        showToast(state.tracks.length === 0 ? 'Сначала добавь треки в библиотеку' : 'Все треки уже находятся в этой подборке');
        return;
      }
      trackSelect.innerHTML = availableTracks.map((track) =>
        `<option value="${escapeHtml(track.id)}">${escapeHtml(track.title)} — ${escapeHtml(track.artist)}</option>`).join('');
      addForm.elements.collectionId.value = collectionId;
      openModal(addModal);
    }

    document.getElementById('openCollectionModal')?.addEventListener('click', () => openModal(createModal));
    document.getElementById('emptyAddCollection')?.addEventListener('click', () => openModal(createModal));

    createForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const formData = new FormData(createForm);
      const name = String(formData.get('name') || '').trim();
      if (!name) return;
      state.collections.unshift({
        id: makeId('collection'),
        name,
        description: String(formData.get('description') || '').trim(),
        theme: String(formData.get('theme') || 'violet'),
        trackIds: [],
        createdAt: new Date().toISOString()
      });
      saveState();
      createForm.reset();
      closeModal(createModal);
      render();
      showToast('Подборка создана');
    });

    addForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const collectionId = addForm.elements.collectionId.value;
      const trackId = trackSelect.value;
      const collection = state.collections.find((item) => item.id === collectionId);
      if (!collection || !trackId) return;
      collection.trackIds = collection.trackIds || [];
      if (!collection.trackIds.includes(trackId)) collection.trackIds.push(trackId);
      saveState();
      closeModal(addModal);
      render();
      showToast('Трек добавлен в подборку');
    });

    container.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      if (button.dataset.action === 'add-to-collection') openAddTrack(button.dataset.id);
      if (button.dataset.action === 'remove-collection-track') {
        const collection = state.collections.find((item) => item.id === button.dataset.collectionId);
        if (!collection) return;
        collection.trackIds = (collection.trackIds || []).filter((id) => id !== button.dataset.trackId);
        saveState();
        render();
        showToast('Трек удалён из плейлиста');
      }
      if (button.dataset.action === 'delete-collection') {
        const collection = state.collections.find((item) => item.id === button.dataset.id);
        if (!collection || !window.confirm(`Удалить подборку «${collection.name}»?`)) return;
        state.collections = state.collections.filter((item) => item.id !== button.dataset.id);
        saveState();
        render();
        showToast('Подборка удалена');
      }
    });

    render();
    return render;
  }

  function initializeDiary() {
    const form = document.getElementById('diaryForm');
    if (!form) return;
    const trackSelect = document.getElementById('diaryTrackSelect');
    const container = document.getElementById('diaryEntries');
    const moodIcons = { 'Спокойствие': '☁', 'Радость': '☀', 'Ностальгия': '☾', 'Грусть': '♡', 'Энергия': 'ϟ' };

    function updateTrackOptions() {
      const current = trackSelect.value;
      trackSelect.innerHTML = '<option value="">Без привязки к треку</option>' + state.tracks
        .slice().sort((a, b) => a.title.localeCompare(b.title, 'ru'))
        .map((track) => `<option value="${escapeHtml(track.id)}">${escapeHtml(track.title)} — ${escapeHtml(track.artist)}</option>`).join('');
      if (state.tracks.some((track) => track.id === current)) trackSelect.value = current;
    }

    function render() {
      const entries = [...state.entries].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      container.innerHTML = entries.map((entry) => {
        const linkedTrack = getTrack(entry.trackId);
        const title = linkedTrack ? linkedTrack.title : (entry.trackTitle || 'Запись без названия');
        const artist = linkedTrack ? linkedTrack.artist : (entry.artist || 'Личная заметка');
        return `
          <article class="diary-entry">
            <div class="diary-entry-top"><span class="diary-date">
            ${formatDate(entry.createdAt)}</span><span class="mood-badge">
            ${moodIcons[entry.mood] || '✦'} 
            ${escapeHtml(entry.mood || 'Без настроения')}</span></div>
            <h3>${escapeHtml(title)}</h3>
            <p>${escapeHtml(entry.note)}</p>
            <div class="diary-entry-footer"><span>${escapeHtml(artist)}</span>
            <button class="icon-button danger" type="button" data-action="delete-entry" 
            data-id="${escapeHtml(entry.id)}" aria-label="Удалить запись" 
            title="Удалить запись">×</button>
            </div>
          </article>`;
      }).join('');
      document.getElementById('entryCount').textContent = `${entries.length} ${pluralize(entries.length, 'запись', 'записи', 'записей')}`;
      document.getElementById('diaryEmpty').classList.toggle('hidden', entries.length > 0);
      container.classList.toggle('hidden', entries.length === 0);
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const note = String(formData.get('note') || '').trim();
      if (!note) return;
      const trackId = String(formData.get('trackId') || '');
      const track = getTrack(trackId);
      state.entries.unshift({
        id: makeId('entry'),
        trackId: track ? track.id : '',
        trackTitle: track ? track.title : 'Личная заметка',
        artist: track ? track.artist : 'Без привязки к треку',
        mood: String(formData.get('mood') || 'Спокойствие'),
        note,
        createdAt: new Date().toISOString()
      });
      saveState();
      form.reset();
      updateTrackOptions();
      render();
      showToast('Запись сохранена в дневнике');
    });

    container.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="delete-entry"]');
      if (!button) return;
      if (!window.confirm('Удалить эту запись из дневника?')) return;
      state.entries = state.entries.filter((entry) => entry.id !== button.dataset.id);
      saveState();
      render();
      showToast('Запись удалена');
    });

    updateTrackOptions();
    render();
    return render;
  }

  function handleGlobalActions() {
    document.addEventListener('click', (event) => {
      const closeButton = event.target.closest('[data-close-modal]');
      if (closeButton) {
        closeModal(closeButton.closest('.modal-backdrop'));
        return;
      }

      const backdrop = event.target.classList?.contains('modal-backdrop') ? event.target : null;
      if (backdrop) closeModal(backdrop);

      const button = event.target.closest('[data-action="favorite"], [data-action="delete-track"], [data-action="play-track"]');
      if (!button) return;

      if (button.dataset.action === 'play-track') {
        const track = getTrack(button.dataset.id);
        if (!track || !track.youtubeVideoId) {
          showToast('У этой композиции нет ссылки на YouTube.');
          return;
        }

        const queue = state.tracks
          .filter((item) => item.youtubeVideoId)
          .map((item) => ({
            trackId: item.id,
            videoId: item.youtubeVideoId,
            title: item.title,
            artist: item.artist
          }));

        if (window.SoundSpacePlayer) {
          window.SoundSpacePlayer.play({
            trackId: track.id,
            videoId: track.youtubeVideoId,
            title: track.title,
            artist: track.artist
          }, queue);
        } else {
          showToast('Музыкальный плеер ещё загружается.');
        }
        return;
      }

      if (button.dataset.action === 'favorite') {
        const track = getTrack(button.dataset.id);
        if (!track) return;
        track.favorite = !track.favorite;
        saveState();
        refreshCurrentPage();
        showToast(track.favorite ? 'Добавлено в избранное' : 'Удалено из избранного');
      }

      if (button.dataset.action === 'delete-track') {
        const track = getTrack(button.dataset.id);
        if (!track || !window.confirm(`Удалить «${track.title}» из библиотеки?`)) return;
        state.tracks = state.tracks.filter((item) => item.id !== track.id);
        state.collections.forEach((collection) => {
          collection.trackIds = (collection.trackIds || []).filter((id) => id !== track.id);
        });
        saveState();
        refreshCurrentPage();
        showToast('Трек удалён из библиотеки и подборок');
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeAllModals();
    });
  }

  function refreshCurrentPage() {
    const page = document.body.dataset.page;
    if (page === 'home') initializeHome();
    if (page === 'library') initializeLibraryRefresh?.();
    if (page === 'collections') initializeCollectionsRefresh?.();
    if (page === 'diary') initializeDiaryRefresh?.();
  }

  let initializeLibraryRefresh = null;
  let initializeCollectionsRefresh = null;
  let initializeDiaryRefresh = null;

  window.SoundSpace = {
    addYouTubeTrack(video) {
      const videoId = String(video.videoId || '').trim();
      const title = String(video.title || '').trim();
      const channelTitle = String(video.channelTitle || '').trim();

      if (!videoId || !title) return 'error';

      const alreadySaved = state.tracks.some((track) => track.youtubeVideoId === videoId);
      if (alreadySaved) {
        showToast('Эта композиция уже есть в библиотеке.');
        return 'duplicate';
      }

      const newTrack = {
        id: makeId('youtube'),
        title,
        artist: channelTitle || 'YouTube',
        genre: 'Other',
        rating: 0,
        favorite: false,
        cover: 'violet',
        addedAt: new Date().toISOString(),
        youtubeVideoId: videoId,
        youtubeDataFetchedAt: new Date().toISOString()
      };

      state.tracks.unshift(newTrack);
      if (!saveState()) {
        state.tracks.shift();
        return 'error';
      }

      refreshCurrentPage();
      showToast('Композиция добавлена в библиотеку!');
      return 'saved';
    },

    getYouTubeTracks() {
      return state.tracks
        .filter((track) => track.youtubeVideoId)
        .map((track) => ({
          trackId: track.id,
          videoId: track.youtubeVideoId,
          title: track.title,
          artist: track.artist
        }));
    }
  };

  function updateActiveNavigation() {
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.main-nav .nav-link').forEach((link) => {
      const linkFile = new URL(link.href, window.location.href).pathname.split('/').pop();
      link.classList.toggle('active', linkFile === currentFile);
    });
  }

  function initializeCurrentPage() {
    initializeLibraryRefresh = null;
    initializeCollectionsRefresh = null;
    initializeDiaryRefresh = null;

    setTodayLabel();

    const page = document.body.dataset.page;
    if (page === 'home') initializeHome();
    if (page === 'library') initializeLibraryRefresh = initializeLibrary();
    if (page === 'collections') initializeCollectionsRefresh = initializeCollections();
    if (page === 'diary') initializeDiaryRefresh = initializeDiary();

    window.SoundSpaceYouTube?.initSearch();
    updateActiveNavigation();
  }

  const validPages = new Set([
    'index.html',
    'library.html',
    'collections.html',
    'diary.html'
  ]);

  async function navigateToPage(url, addHistory = true) {
    const targetUrl = new URL(url, window.location.href);
    const targetFile = targetUrl.pathname.split('/').pop();

    if (targetUrl.origin !== window.location.origin || !validPages.has(targetFile)) {
      window.location.href = targetUrl.href;
      return;
    }

    const renderedPageFile = {
      home: 'index.html',
      library: 'library.html',
      collections: 'collections.html',
      diary: 'diary.html'
    }[document.body.dataset.page];

    if (targetFile === renderedPageFile && targetUrl.search === window.location.search) {
      return;
    }

    try {
      const response = await fetch(targetUrl.href, {
        headers: { 'X-Requested-With': 'SoundSpace-Navigation' }
      });

      if (!response.ok) throw new Error(`Не удалось открыть страницу (${response.status}).`);

      const html = await response.text();
      const nextDocument = new DOMParser().parseFromString(html, 'text/html');
      const nextMain = nextDocument.querySelector('.main-content');
      const currentMain = document.querySelector('.main-content');

      if (!nextMain || !currentMain) {
        window.location.href = targetUrl.href;
        return;
      }

      currentMain.innerHTML = nextMain.innerHTML;
      document.body.dataset.page = nextDocument.body.dataset.page || '';
      document.title = nextDocument.title;

      document.querySelectorAll('body > .modal-backdrop').forEach((modal) => modal.remove());
      nextDocument.querySelectorAll('body > .modal-backdrop').forEach((modal) => {
        document.body.appendChild(document.importNode(modal, true));
      });

      if (addHistory) {
        window.history.pushState({ soundSpace: true }, '', targetUrl.pathname + targetUrl.search + targetUrl.hash);
      }

      document.body.style.overflow = '';
      window.scrollTo({ top: 0, behavior: 'instant' });
      initializeCurrentPage();
    } catch (error) {
      console.error('Ошибка перехода SoundSpace:', error);
      window.location.href = targetUrl.href;
    }
  }

  function handleSpaNavigation() {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const link = event.target.closest('a[href]');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;

      const targetUrl = new URL(link.href, window.location.href);
      const targetFile = targetUrl.pathname.split('/').pop();
      if (targetUrl.origin !== window.location.origin || !validPages.has(targetFile)) return;

      event.preventDefault();
      navigateToPage(targetUrl, true);
    });

    window.addEventListener('popstate', () => {
      navigateToPage(window.location.href, false);
    });
  }

  function boot() {
    handleGlobalActions();
    handleSpaNavigation();
    initializeCurrentPage();
  }

  document.addEventListener('DOMContentLoaded', boot);

})();
