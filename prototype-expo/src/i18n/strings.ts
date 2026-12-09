import { EqPresetKey, LanguageCode, SortMode, VisualizerStyle } from '../types/radio';

export interface Translations {
  appName: string;
  brandSubtitle: string;
  tabStations: string;
  tabFavorites: string;
  tabHistory: string;
  tabSettings: string;
  stationsTitle: string;
  searchPlaceholder: string;
  featuredTitle: string;
  allStationsTitle: string;
  loadingStations: string;
  emptyStations: string;
  emptyStationsSub: string;
  resetFilters: string;
  liveOnAir: string;
  buffering: string;
  paused: string;
  stopped: string;
  streamError: string;
  httpWarning: string;
  lowBitrateWarning: string;
  play: string;
  pause: string;
  stop: string;
  previous: string;
  next: string;
  favorite: string;
  inFavorites: string;
  favoritesTitle: string;
  favoritesEmpty: string;
  favoritesEmptySub: string;
  browseStations: string;
  allFolders: string;
  createFolder: string;
  folderNamePlaceholder: string;
  chooseFolder: string;
  save: string;
  cancel: string;
  remove: string;
  historyTitle: string;
  historyEmpty: string;
  historyEmptySub: string;
  clearHistory: string;
  playsCount: (n: number) => string;
  settingsTitle: string;
  appearanceSection: string;
  audioSection: string;
  catalogSection: string;
  recordingsSection: string;
  aboutSection: string;
  themeLabel: string;
  themeSystem: string;
  themeDark: string;
  themeLight: string;
  languageLabel: string;
  visualizerLabel: string;
  visualizerModes: Record<VisualizerStyle, string>;
  visualizerDemoBadge: string;
  visualizerLiveBadge: string;
  autoConnectLabel: string;
  autoConnectDesc: string;
  mirrorLabel: string;
  refreshCatalog: string;
  importM3u: string;
  importM3uTitle: string;
  importM3uDesc: string;
  importM3uPlaceholder: string;
  loadSampleM3u: string;
  importNow: string;
  importSuccess: (count: number) => string;
  importEmpty: string;
  catalogLoaded: (count: number, source: string) => string;
  sleepTimer: string;
  sleepTimerOff: string;
  sleepTimerFadeNote: string;
  sleepTimerMinutes: (m: number) => string;
  equalizer: string;
  volumeBoost: string;
  volumeBoostDesc: string;
  eqPresets: Record<EqPresetKey, string>;
  recordStart: string;
  recordStop: string;
  recordingActive: string;
  noRecordings: string;
  sortModes: Record<SortMode, string>;
  genres: {
    all: string;
    pop: string;
    rock: string;
    jazz: string;
    electronic: string;
    classical: string;
    retro: string;
    news: string;
  };
  volume: string;
  folderAction: string;
  justNow: string;
  minutesAgo: (m: number) => string;
  hoursAgo: (h: number) => string;
  kbps: string;
  stereo: string;
  aboutDesc: string;
}

const RU: Translations = {
  appName: 'Magix Hi-Fi',
  brandSubtitle: 'ИНТЕРНЕТ-РАДИО · STUDIO DECK',
  tabStations: 'Эфир',
  tabFavorites: 'Избранное',
  tabHistory: 'История',
  tabSettings: 'Настройки',
  stationsTitle: 'Радиостанции',
  searchPlaceholder: 'Поиск по названию, жанру, тегам…',
  featuredTitle: 'Hi-Fi выбор · высокий битрейт',
  allStationsTitle: 'Все станции',
  loadingStations: 'Синхронизация каталога…',
  emptyStations: 'Станции не найдены',
  emptyStationsSub: 'Измените поисковый запрос или сбросьте фильтр жанра.',
  resetFilters: 'Сбросить фильтры',
  liveOnAir: 'В ЭФИРЕ',
  buffering: 'Подключение…',
  paused: 'Пауза',
  stopped: 'Остановлено',
  streamError: 'Поток недоступен · повторное подключение',
  httpWarning: 'Незащищённый HTTP-поток: передача данных без шифрования TLS.',
  lowBitrateWarning: 'Низкий битрейт (< 96 кбит/с) — возможна потеря детализации.',
  play: 'Воспроизвести',
  pause: 'Пауза',
  stop: 'Стоп',
  previous: 'Предыдущая',
  next: 'Следующая',
  favorite: 'В избранное',
  inFavorites: 'В избранном',
  favoritesTitle: 'Избранное',
  favoritesEmpty: 'Избранное пока пусто',
  favoritesEmptySub: 'Добавляйте любимые радиостанции и раскладывайте их по папкам.',
  browseStations: 'Открыть каталог',
  allFolders: 'Все папки',
  createFolder: 'Новая папка',
  folderNamePlaceholder: 'Например: Утро, Джаз, В дорогу',
  chooseFolder: 'Папка избранного',
  save: 'Сохранить',
  cancel: 'Отмена',
  remove: 'Убрать',
  historyTitle: 'История эфира',
  historyEmpty: 'История пока пуста',
  historyEmptySub: 'Здесь появятся последние 50 прослушанных станций.',
  clearHistory: 'Очистить',
  playsCount: (n) => `${n} просл.`,
  settingsTitle: 'Настройки Hi-Fi',
  appearanceSection: 'Интерфейс и тема',
  audioSection: 'Звук и визуализация',
  catalogSection: 'Каталог и M3U',
  recordingsSection: 'Записи эфира',
  aboutSection: 'О приложении',
  themeLabel: 'Оформление',
  themeSystem: 'Системная',
  themeDark: 'Тёмная',
  themeLight: 'Светлая',
  languageLabel: 'Язык интерфейса',
  visualizerLabel: 'Режим визуализатора',
  visualizerModes: {
    spectrum: 'Спектр',
    wave: 'Осциллограф',
    radial: 'Круговой',
    particles: 'Частицы',
  },
  visualizerDemoBadge: 'DEMO DSP',
  visualizerLiveBadge: 'HI-FI DSP',
  autoConnectLabel: 'Автоподключение',
  autoConnectDesc: 'Автоматически запускать последнюю станцию при открытии',
  mirrorLabel: 'Зеркало Radio Browser',
  refreshCatalog: 'Обновить каталог сейчас',
  importM3u: 'Импорт M3U плейлиста',
  importM3uTitle: 'Импорт M3U',
  importM3uDesc: 'Вставьте содержимое .m3u/.m3u8 файла (поддержка #EXTINF, tvg-logo, group-title).',
  importM3uPlaceholder: '#EXTM3U\n#EXTINF:-1 group-title="Jazz",My Hi-Fi Station\nhttps://stream.example.com/radio.mp3',
  loadSampleM3u: 'Загрузить пример M3U',
  importNow: 'Импортировать',
  importSuccess: (count) => `Импортировано станций: ${count}`,
  importEmpty: 'В тексте не найдено корректных радиопотоков.',
  catalogLoaded: (count, source) => `${count} станций · ${source}`,
  sleepTimer: 'Таймер сна',
  sleepTimerOff: 'Выключен',
  sleepTimerFadeNote: 'Плавное затухание громкости за 30 секунд до остановки.',
  sleepTimerMinutes: (m) => `${m} мин`,
  equalizer: 'Эквалайзер',
  volumeBoost: 'Усиление громкости',
  volumeBoostDesc: 'Тонкомпенсация Loudness +4 dB для тихих потоков',
  eqPresets: {
    normal: 'Обычный',
    classical: 'Классика',
    dance: 'Танцевальная',
    hiphop: 'Хип-хоп',
    jazz: 'Джаз',
    pop: 'Поп',
    rock: 'Рок',
  },
  recordStart: 'Запись',
  recordStop: 'Стоп REC',
  recordingActive: 'Идёт запись эфира',
  noRecordings: 'Записей пока нет. Нажмите «Запись» в плеере во время эфира.',
  sortModes: {
    popular: 'Популярные',
    alphabet: 'А–Я',
    genre: 'По жанру',
  },
  genres: {
    all: 'Все',
    pop: 'Поп',
    rock: 'Рок',
    jazz: 'Джаз',
    electronic: 'Электро',
    classical: 'Классика',
    retro: 'Ретро',
    news: 'Новости',
  },
  volume: 'Громкость',
  folderAction: 'Папка',
  justNow: 'Только что',
  minutesAgo: (m) => `${m} мин назад`,
  hoursAgo: (h) => `${h} ч назад`,
  kbps: 'кбит/с',
  stereo: 'STEREO · 44.1 kHz',
  aboutDesc: 'Современный Hi-Fi редизайн Android Internet Radio (ru.magix.internetradio) с 4-режимным визуализатором, 5-полосным эквалайзером, папками избранного, таймером сна и импортом M3U.',
};

const EN: Translations = {
  appName: 'Magix Hi-Fi',
  brandSubtitle: 'INTERNET RADIO · STUDIO DECK',
  tabStations: 'On Air',
  tabFavorites: 'Favorites',
  tabHistory: 'History',
  tabSettings: 'Settings',
  stationsTitle: 'Radio Stations',
  searchPlaceholder: 'Search by name, genre, tags…',
  featuredTitle: 'Hi-Fi Picks · High Bitrate',
  allStationsTitle: 'All Stations',
  loadingStations: 'Syncing station directory…',
  emptyStations: 'No stations found',
  emptyStationsSub: 'Try another search query or clear the genre filter.',
  resetFilters: 'Reset filters',
  liveOnAir: 'ON AIR',
  buffering: 'Connecting…',
  paused: 'Paused',
  stopped: 'Stopped',
  streamError: 'Stream unavailable · retrying',
  httpWarning: 'Unencrypted HTTP stream: audio is transmitted without TLS.',
  lowBitrateWarning: 'Low bitrate (< 96 kbps) — audio detail may be reduced.',
  play: 'Play',
  pause: 'Pause',
  stop: 'Stop',
  previous: 'Previous',
  next: 'Next',
  favorite: 'Add to favorites',
  inFavorites: 'Favorited',
  favoritesTitle: 'Favorites',
  favoritesEmpty: 'No favorites yet',
  favoritesEmptySub: 'Star stations you love and organize them into custom folders.',
  browseStations: 'Browse directory',
  allFolders: 'All folders',
  createFolder: 'New folder',
  folderNamePlaceholder: 'e.g. Morning, Jazz, Drive',
  chooseFolder: 'Favorites folder',
  save: 'Save',
  cancel: 'Cancel',
  remove: 'Remove',
  historyTitle: 'Listening History',
  historyEmpty: 'History is empty',
  historyEmptySub: 'Your last 50 played stations will appear here.',
  clearHistory: 'Clear',
  playsCount: (n) => `${n} plays`,
  settingsTitle: 'Hi-Fi Settings',
  appearanceSection: 'Appearance & Language',
  audioSection: 'Audio & Visualizer',
  catalogSection: 'Directory & M3U',
  recordingsSection: 'Stream Recordings',
  aboutSection: 'About',
  themeLabel: 'Theme',
  themeSystem: 'System',
  themeDark: 'Dark',
  themeLight: 'Light',
  languageLabel: 'Language',
  visualizerLabel: 'Visualizer Mode',
  visualizerModes: {
    spectrum: 'Spectrum',
    wave: 'Oscilloscope',
    radial: 'Radial',
    particles: 'Particles',
  },
  visualizerDemoBadge: 'DEMO DSP',
  visualizerLiveBadge: 'HI-FI DSP',
  autoConnectLabel: 'Auto-connect',
  autoConnectDesc: 'Automatically resume the last played station on launch',
  mirrorLabel: 'Radio Browser Mirror',
  refreshCatalog: 'Refresh directory now',
  importM3u: 'Import M3U Playlist',
  importM3uTitle: 'Import M3U',
  importM3uDesc: 'Paste .m3u/.m3u8 playlist content (#EXTINF, tvg-logo, group-title supported).',
  importM3uPlaceholder: '#EXTM3U\n#EXTINF:-1 group-title="Jazz",My Hi-Fi Station\nhttps://stream.example.com/radio.mp3',
  loadSampleM3u: 'Load sample M3U',
  importNow: 'Import',
  importSuccess: (count) => `Imported stations: ${count}`,
  importEmpty: 'No valid radio streams found in this text.',
  catalogLoaded: (count, source) => `${count} stations · ${source}`,
  sleepTimer: 'Sleep Timer',
  sleepTimerOff: 'Off',
  sleepTimerFadeNote: 'Smooth 30-second volume fade-out before stopping.',
  sleepTimerMinutes: (m) => `${m} min`,
  equalizer: 'Equalizer',
  volumeBoost: 'Volume Boost',
  volumeBoostDesc: 'Loudness enhancer +4 dB for quiet broadcasts',
  eqPresets: {
    normal: 'Normal',
    classical: 'Classical',
    dance: 'Dance',
    hiphop: 'Hip-Hop',
    jazz: 'Jazz',
    pop: 'Pop',
    rock: 'Rock',
  },
  recordStart: 'Record',
  recordStop: 'Stop REC',
  recordingActive: 'Recording live stream',
  noRecordings: 'No recordings yet. Tap "Record" in the player while listening.',
  sortModes: {
    popular: 'Popular',
    alphabet: 'A–Z',
    genre: 'By genre',
  },
  genres: {
    all: 'All',
    pop: 'Pop',
    rock: 'Rock',
    jazz: 'Jazz',
    electronic: 'Electronic',
    classical: 'Classical',
    retro: 'Retro',
    news: 'News',
  },
  volume: 'Volume',
  folderAction: 'Folder',
  justNow: 'Just now',
  minutesAgo: (m) => `${m}m ago`,
  hoursAgo: (h) => `${h}h ago`,
  kbps: 'kbps',
  stereo: 'STEREO · 44.1 kHz',
  aboutDesc: 'Modern Hi-Fi redesign of Android Internet Radio (ru.magix.internetradio) featuring a 4-mode visualizer, 5-band equalizer, favorite folders, sleep timer, and M3U import.',
};

export function getStrings(lang: LanguageCode): Translations {
  return lang === 'en' ? EN : RU;
}
