// Strings for the desktop side (tray menu, QR window). The phone remote has its own dictionary in remote.html.
const ru = {
  qrWindowTitle: 'Meme Overlay — пульт',
  qrHeading: '📱 Отсканируйте телефоном',
  qrHint: 'Телефон и компьютер должны быть в одной Wi‑Fi сети.<br>Окно можно закрыть — приложение останется в трее / строке меню.',
  qrNoNetwork: 'Нет подключения к сети 🤷',
  qrGifFolder: 'Папка с гифками: ',
  menuShowQR: 'Показать QR для телефона',
  menuOpenFolder: 'Открыть папку с гифками',
  menuDisplay: 'На каком экране показывать',
  menuDisplayItem: (n, w, h, primary) => `Экран ${n} (${w}×${h})${primary ? ' — основной' : ''}`,
  menuTestEffects: 'Тест эффектов',
  effectNormal: 'Обычно',
  effectFill: 'Заполнить экран',
  effectRise: 'Взлёт',
  effectStar: 'Звезда',
  menuQuit: 'Выход',
  logRemote: 'Пульт:',
  errBadToken: 'Неверный токен — отсканируйте QR заново',
  errNeedList: 'Нужен список пресетов',
  errBadType: 'Поддерживаются gif, webp, png, jpg, mp4, webm, mov'
};

const en = {
  qrWindowTitle: 'Meme Overlay — remote',
  qrHeading: '📱 Scan with your phone',
  qrHint: 'The phone and the computer must be on the same Wi‑Fi network.<br>You can close this window — the app stays in the tray / menu bar.',
  qrNoNetwork: 'No network connection 🤷',
  qrGifFolder: 'GIF folder: ',
  menuShowQR: 'Show QR code for phone',
  menuOpenFolder: 'Open GIF folder',
  menuDisplay: 'Display to show on',
  menuDisplayItem: (n, w, h, primary) => `Display ${n} (${w}×${h})${primary ? ' — primary' : ''}`,
  menuTestEffects: 'Test effects',
  effectNormal: 'Normal',
  effectFill: 'Fill screen',
  effectRise: 'Rise',
  effectStar: 'Star',
  menuQuit: 'Quit',
  logRemote: 'Remote:',
  errBadToken: 'Invalid token — scan the QR code again',
  errNeedList: 'A list of presets is required',
  errBadType: 'Supported: gif, webp, png, jpg, mp4, webm, mov'
};

const dictionaries = { ru, en };

// Language follows the OS locale; set MEME_LANG=ru|en to force one.
function pickLang(locale) {
  const forced = (process.env.MEME_LANG || '').toLowerCase();
  if (dictionaries[forced]) return forced;
  return /^ru\b/i.test(locale || '') ? 'ru' : 'en';
}

module.exports = { dictionaries, pickLang };
