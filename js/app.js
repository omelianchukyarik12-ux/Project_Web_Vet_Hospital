const STORAGE_KEY = 'vetclinic_app_data_v4';
const LEGACY_KEYS = ['vetclinic_app_data_v3'];
const today = (() => {
  const d = new Date(),
    z = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
})();

const PHOTO_DIRS = ['./', './images/', './img/', './assets/', './photos/'];
const PHOTO_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'];

// key -> файли, які шукає сайт. bases — можливі імена без розширення, ext — очікуване розширення
const PHOTOS = {
  hero: { label: 'vetirinar.jpg', bases: ['vetirinar'], ext: 'jpg' },
  therapy: { label: 'therapy.jpg', bases: ['therapy'], ext: 'jpg' },
  diagnostic: { label: 'diagnostic.jpg', bases: ['diagnostic'], ext: 'jpg' },
  images: { label: 'images.jpg (images_2.jpg)', bases: ['images', 'images_2'], ext: 'jpg' },
  kitten: {
    label: 'photo_2026-12-18_20-50-49.jpg',
    bases: ['photo_2026-12-18_20-50-49'],
    ext: 'jpg',
  },
  surgery: {
    label: 'photo_2026-12-18_20-51-01.jpg',
    bases: ['photo_2026-12-18_20-51-01'],
    ext: 'jpg',
  },
  pooch: { label: '448963-pevzl1-726.jpg', bases: ['448963-pevzl1-726'], ext: 'jpg' },
  meet: { label: '21-6.jpg', bases: ['21-6'], ext: 'jpg' },
  vaccine: { label: 'slide-04.jpg', bases: ['slide-04'], ext: 'jpg' },
  blood: { label: 'slide-01.jpg', bases: ['slide-01'], ext: 'jpg' },
  exam: {
    label: 'istockphoto-1435555882-612x612.jpg',
    bases: ['istockphoto-1435555882-612x612'],
    ext: 'jpg',
  },
  doctor: { label: 'statusvet-1block-fon.jpg', bases: ['statusvet-1block-fon'], ext: 'jpg' },
};
// Фото вбудовані прямо у файл — відображаються завжди, навіть без папки з картинками
const PHOTO_DATA = {
  hero: 'img/hero.webp',
  therapy: 'img/therapy.webp',
  diagnostic: 'img/diagnostic.webp',
  images: 'img/images.webp',
  kitten: 'img/kitten.webp',
  surgery: 'img/surgery.webp',
  pooch: 'img/pooch.webp',
  meet: 'img/meet.webp',
  vaccine: 'img/vaccine.webp',
  blood: 'img/blood.webp',
  exam: 'img/exam.webp',
  doctor: 'img/doctor.webp',
};
const photoState = {}; // key -> { url, from: 'server' | 'local' }

function photoCandidates(key) {
  const p = PHOTOS[key];
  const exts = [p.ext].concat(PHOTO_EXTS.filter((e) => e !== p.ext));
  const list = [];
  PHOTO_DIRS.forEach((dir) =>
    p.bases.forEach((base) => exts.forEach((ext) => list.push(dir + base + '.' + ext))),
  );
  return list;
}

function probeImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

function placeholderSvg(label) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">' +
    '<rect width="600" height="400" fill="#dfe9e4"/>' +
    '<g fill="none" stroke="#2f5d50" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".55">' +
    '<rect x="250" y="140" width="100" height="76" rx="10"/><circle cx="300" cy="178" r="20"/><path d="M270 140 l8 -14 h44 l8 14"/></g>' +
    '<text x="300" y="256" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" text-anchor="middle" fill="#234539">Фото не знайдено</text>' +
    '<text x="300" y="286" font-family="Segoe UI, Arial, sans-serif" font-size="16" text-anchor="middle" fill="#6c6a61">' +
    String(label).replace(/&/g, '&amp;').replace(/</g, '&lt;') +
    '</text>' +
    '<text x="300" y="316" font-family="Segoe UI, Arial, sans-serif" font-size="14" text-anchor="middle" fill="#b8502f">Натисніть, щоб підключити</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function applyPhoto(key, url, from) {
  photoState[key] = { url, from };
  document.querySelectorAll('img[data-photo="' + key + '"]').forEach((img) => {
    img.classList.remove('is-missing');
    img.src = url;
  });
  document.querySelectorAll('[data-bg-photo="' + key + '"]').forEach((el) => {
    el.style.backgroundImage = 'url("' + url + '")';
  });
}

function markPhotoMissing(key) {
  if (photoState[key]) return;
  photoState[key] = { url: null, from: 'missing' };
  const ph = placeholderSvg(PHOTOS[key].label);
  document.querySelectorAll('img[data-photo="' + key + '"]').forEach((img) => {
    img.classList.add('is-missing');
    img.src = ph;
  });
}

async function resolvePhoto(key) {
  for (const url of photoCandidates(key)) {
    if (photoState[key] && photoState[key].from === 'local') return; // користувач уже підключив вручну
    if (await probeImage(url)) {
      if (!(photoState[key] && photoState[key].from === 'local')) applyPhoto(key, url, 'server');
      return;
    }
  }
  if (!photoState[key]) markPhotoMissing(key);
}

function initPhotos() {
  const blank = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  document.querySelectorAll('img[data-photo]').forEach((img) => {
    img.src = blank;
  });
  Object.keys(PHOTOS).forEach((k) => {
    if (PHOTO_DATA[k]) applyPhoto(k, PHOTO_DATA[k], 'embedded');
  });
  Object.keys(PHOTOS)
    .filter((k) => !PHOTO_DATA[k])
    .forEach(resolvePhoto);
}

const defaultData = {
  doctors: [
    {
      id: 1,
      name: 'Олена Коваленко',
      spec: 'Терапевт',
      schedule: 'Пн–Пт: 09:00–18:00',
      phone: '+380 67 234 56 78',
      duration: '30–40 хв (первинний), 15–20 хв (повторний)',
      check: 'Температуру, серце й легені, слизові, лімфовузли, живіт, загальний стан і вагу.',
      tags: ['Первинний огляд', 'Чекап', 'Хронічні хвороби'],
    },
    {
      id: 2,
      name: 'Андрій Мельник',
      spec: 'Хірург',
      schedule: 'Вт–Сб: 10:00–19:00',
      phone: '+380 50 876 54 32',
      duration: 'Консультація 20–30 хв; операція — за планом',
      check: 'Новоутворення, рани, грижі, готовність до наркозу та передопераційні аналізи.',
      tags: ['Стерилізація', 'Кастрація', 'Ургентні втручання'],
    },
    {
      id: 3,
      name: 'Ірина Шевченко',
      spec: 'Дерматолог',
      schedule: 'Пн–Пт: 08:30–17:00',
      phone: '+380 93 345 12 90',
      duration: '30–40 хв, за потреби зішкріб і цитологія',
      check: 'Шкіру, шерсть, вуха, кігті, ознаки алергії та паразитів.',
      tags: ['Свербіж', 'Вуха', 'Алергії'],
    },
    {
      id: 4,
      name: 'Максим Бондаренко',
      spec: 'Вакцинація та УЗД',
      schedule: 'Ср–Нд: 09:00–17:30',
      phone: '+380 66 412 88 15',
      duration: 'Вакцинація 15–20 хв, УЗД 20–30 хв',
      check: 'Органи черевної порожнини, сечовий міхур, готовність до щеплення.',
      tags: ['УЗД', 'Щеплення', 'Ветпаспорт'],
    },
    {
      id: 5,
      name: 'Наталія Ткаченко',
      spec: 'Стоматолог',
      schedule: 'Пн, Ср, Пт: 10:00–18:30',
      phone: '+380 63 519 40 22',
      duration: '40–60 хв із підготовкою до чистки',
      check: 'Зубний камінь, ясна, прикус, рухливість зубів, запах із пащі.',
      tags: ['Чистка зубів', 'Ясна', 'Прикус'],
    },
    {
      id: 6,
      name: 'Дмитро Савченко',
      spec: 'Кардіолог та анестезіолог',
      schedule: 'Вт–Сб: 09:30–18:00',
      phone: '+380 97 640 11 73',
      duration: '30–40 хв, ЕКГ ≈ 15 хв',
      check: 'Ритм і шуми серця, артеріальний тиск, ризики анестезії перед операцією.',
      tags: ['ЕКГ', 'Тиск', 'Наркоз'],
    },
    {
      id: 7,
      name: 'Катерина Лисенко',
      spec: 'Лікар птахів та екзотів',
      schedule: 'Чт–Нд: 10:00–19:00',
      phone: '+380 99 208 65 41',
      duration: '30–40 хв',
      check: 'Дзьоб, пір’я, дихання, вагу, умови утримання та раціон.',
      tags: ['Птахи', 'Гризуни', 'Екзоти'],
    },
    {
      id: 8,
      name: 'Володимир Гончар',
      spec: 'Ортопед та реабілітолог',
      schedule: 'Пн, Вт, Чт: 11:00–19:00',
      phone: '+380 68 125 70 36',
      duration: '30–45 хв, відео ходи допомагає діагностиці',
      check: 'Ходу, суглоби, хребет, рухливість кінцівок, біль під час пальпації.',
      tags: ['Кульгавість', 'Суглоби', 'Реабілітація'],
    },
  ],
  services: [
    {
      id: 1,
      name: 'Первинний огляд',
      price: 350,
      description: 'Комплексний клінічний огляд, термометрія, аускультація та консультація лікаря.',
      duration: '30–40 хв',
      check: 'Температуру, серце й легені, слизові, шкіру, зуби, лімфовузли.',
      tip: 'Запишіть симптоми та візьміть ветпаспорт і виписки.',
      tags: ['Терапевт', 'Чекап'],
    },
    {
      id: 2,
      name: 'Комплексна вакцинація',
      price: 650,
      description: 'Профілактичне щеплення проти інфекційних хвороб із відміткою у ветпаспорті.',
      duration: '15–20 хв',
      check: 'Загальний стан і температуру перед щепленням, вагу, дату останньої дегельмінтизації.',
      tip: 'Після щеплення 24–48 годин спокою, без купання та протягів.',
      tags: ['Профілактика', 'Ветпаспорт'],
    },
    {
      id: 3,
      name: 'Чистка зубів (ультразвук)',
      price: 1200,
      description: 'Ультразвукове видалення каменю, нальоту та полірування емалі.',
      duration: '40–60 хв + відновлення',
      check: 'Зубний камінь, ясна, рухливість зубів, прикус.',
      tip: 'Голодну паузу перед процедурою узгодьте з лікарем.',
      tags: ['Стоматологія', 'Ультразвук'],
    },
    {
      id: 4,
      name: 'Обробка від паразитів',
      price: 280,
      description: 'Підбір та нанесення засобів від екто- й ендопаразитів за вагою тварини.',
      duration: '10–15 хв',
      check: 'Шерсть і шкіру, вуха, вагу тварини для підбору дози.',
      tip: 'Не купайте тварину 2–3 дні до і після нанесення крапель.',
      tags: ['Профілактика', 'Паразити'],
    },
    {
      id: 5,
      name: 'УЗД діагностика',
      price: 800,
      description: 'Ультразвукове обстеження органів черевної порожнини з висновком лікаря.',
      duration: '20–30 хв',
      check: 'Печінку, нирки, селезінку, шлунок і кишечник, сечовий міхур.',
      tip: '8–12 годин без корму; воду залишайте у вільному доступі.',
      tags: ['Діагностика', 'Висновок у день візиту'],
    },
    {
      id: 6,
      name: 'Аналіз крові (ЗАК + біохімія)',
      price: 950,
      description: 'Розширена лабораторна панель для оцінки печінки, нирок і загального стану.',
      duration: 'Забір ≈ 10 хв, результат за домовленістю',
      check: 'Показники печінки й нирок, глюкозу, ознаки запалення та анемії.',
      tip: '8–12 годин без корму перед забором крові.',
      tags: ['Лабораторія', 'Біохімія'],
    },
    {
      id: 7,
      name: 'Рентген у двох проєкціях',
      price: 700,
      description: 'Цифровий знімок із описом для діагностики травм та грудної клітки.',
      duration: '15–20 хв',
      check: 'Кістки та суглоби, грудну клітку, наявність сторонніх тіл.',
      tip: 'Знімайте відео кульгавості чи кашлю — лікарю це допоможе.',
      tags: ['Діагностика', 'Травми'],
    },
    {
      id: 8,
      name: 'Чіпування з реєстрацією',
      price: 550,
      description: 'Підшкірне введення мікрочіпа ISO та внесення даних у базу.',
      duration: '10–15 хв',
      check: 'Місце введення, наявність раніше встановленого чіпа, документи власника.',
      tip: 'Візьміть паспорт власника та ветпаспорт тварини.',
      tags: ['Документи', 'Мікрочіп'],
    },
    {
      id: 9,
      name: 'Кастрація / стерилізація',
      price: 2400,
      description: 'Планове хірургічне втручання з анестезіологічним супроводом та випискою.',
      duration: '40–90 хв + спостереження',
      check: 'Передопераційні аналізи, серце, ризики анестезії, стан рани після операції.',
      tip: 'Голодна пауза за вказівкою хірурга; підготуйте комірець або попону.',
      tags: ['Хірургія', 'Стаціонар'],
    },
    {
      id: 10,
      name: 'ЕКГ та вимірювання тиску',
      price: 550,
      description:
        'Оцінка ритму серця та артеріального тиску перед операцією чи при підозрі на кардіопатологію.',
      duration: '25–30 хв',
      check: 'Ритм і провідність серця, артеріальний тиск.',
      tip: 'Дайте тварині заспокоїтись у клініці 5–10 хвилин перед процедурою.',
      tags: ['Кардіологія', 'Перед наркозом'],
    },
    {
      id: 11,
      name: 'Консультація дерматолога',
      price: 450,
      description: 'Огляд шкіри, вух і шерсті, підбір обстежень за наявності свербежу чи висипань.',
      duration: '30 хв, за потреби цитологія',
      check: 'Шкіру, шерсть, вуха, кігті, ознаки алергії та паразитів.',
      tip: 'Не купайте тварину за 2–3 дні до візиту, щоб лікар побачив реальну картину.',
      tags: ['Шкіра', 'Вуха'],
    },
  ],
  patients: [
    {
      id: 1,
      name: 'Бакс',
      species: 'Собака',
      owner: 'Петренко Сергій',
      phone: '+380 67 234 56 78',
      visitDate: '2026-12-17',
      visitTime: '09:30',
      notes: 'Активний, щеплення за графіком',
    },
    {
      id: 2,
      name: 'Мурка',
      species: 'Кіт',
      owner: 'Шевченко Оксана',
      phone: '+380 50 987 65 43',
      visitDate: '2026-12-18',
      visitTime: '11:00',
      notes: 'Чутливий шлунок',
    },
    {
      id: 3,
      name: 'Кеша',
      species: 'Птах',
      owner: 'Мороз Віталій',
      phone: '+380 68 777 12 34',
      visitDate: '2026-12-19',
      visitTime: '14:15',
      notes: 'Хвилястий папуга',
    },
  ],
  appointments: [
    {
      id: 1,
      petName: 'Бакс',
      species: 'Собака',
      owner: 'Петренко Сергій',
      ownerPhone: '+380 67 234 56 78',
      service: 'Комплексна вакцинація',
      doctor: 'Максим Бондаренко',
      date: '2026-12-17',
      time: '09:30',
      price: 650,
      status: 'Виконано',
      notes: 'Планове щеплення',
    },
    {
      id: 2,
      petName: 'Мурка',
      species: 'Кіт',
      owner: 'Шевченко Оксана',
      ownerPhone: '+380 50 987 65 43',
      service: 'УЗД діагностика',
      doctor: 'Олена Коваленко',
      date: '2026-12-18',
      time: '11:00',
      price: 800,
      status: 'Заплановано',
      notes: 'Контрольний огляд',
    },
    {
      id: 3,
      petName: 'Кеша',
      species: 'Птах',
      owner: 'Мороз Віталій',
      ownerPhone: '+380 68 777 12 34',
      service: 'Первинний огляд',
      doctor: 'Катерина Лисенко',
      date: '2026-12-19',
      time: '14:15',
      price: 350,
      status: 'Заплановано',
      notes: 'Огляд дзьоба та крил',
    },
  ],
};

let doctors = [],
  services = [],
  patients = [],
  appointments = [],
  journal = [];
let session = null;

const SESSION_KEY = 'vetclinic_session_v1';
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
const ACCOUNTS = [
  { email: 'admin@vetklinika.ua', password: 'admin123', role: 'admin', name: 'Олексій Мартинюк' },
  { email: 'doctor@vetklinika.ua', password: 'doctor123', role: 'doctor', name: 'Олена Коваленко' },
  {
    email: 'reception@vetklinika.ua',
    password: 'reg12345',
    role: 'reception',
    name: 'Марина Гнатюк',
  },
];
const ROLE_LABELS = {
  admin: 'Адміністратор',
  doctor: 'Лікар',
  reception: 'Реєстратор',
  guest: 'Гість',
};
const PERMS = {
  admin: [
    'view_private',
    'add_patient',
    'delete_patient',
    'delete_appt',
    'status',
    'manage_services',
    'reports',
    'journal',
    'export',
  ],
  doctor: ['view_private', 'status', 'reports', 'export'],
  reception: ['view_private', 'add_patient', 'status', 'export'],
  guest: [],
};
const TAB_PERMS = { patients: 'view_private', reports: 'reports' };

function can(perm) {
  const role = session ? session.role : 'guest';
  return (PERMS[role] || []).includes(perm);
}

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !PERMS[s.role]) return null;
    if (Date.now() - Number(s.ts || 0) > SESSION_TTL) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  } catch (e) {
    return null;
  }
}

function startSession(acc) {
  session = { email: acc.email || '', role: acc.role, name: acc.name, ts: Date.now() };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (e) {}
  logAction('Вхід', ROLE_LABELS[acc.role] + (acc.email ? ' · ' + acc.email : ''));
  closeLogin(true);
  afterAuthChange();
  showToast('Вітаємо, ' + session.name + ' (' + ROLE_LABELS[session.role] + ')');
}

function demoLogin(role) {
  if (role === 'guest') {
    startSession({ role: 'guest', name: 'Гість' });
    return;
  }
  const acc = ACCOUNTS.find((a) => a.role === role);
  if (acc) startSession(acc);
}

function submitLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const pass = document.getElementById('loginPass').value;
  const err = document.getElementById('loginError');
  err.textContent = '';
  if (!email || !pass) {
    err.textContent = 'Введіть email і пароль або скористайтесь демо-входом.';
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    err.textContent = 'Некоректний формат email.';
    return;
  }
  const acc = ACCOUNTS.find((a) => a.email === email && a.password === pass);
  if (!acc) {
    err.textContent = 'Невірний email або пароль.';
    logAction('Невдала спроба входу', email);
    return;
  }
  document.getElementById('loginForm').reset();
  startSession(acc);
}

function logout() {
  logAction('Вихід', session ? session.name : '');
  session = null;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch (e) {}
  afterAuthChange();
  openLogin();
  showToast('Ви вийшли з системи');
}

function openLogin() {
  document.getElementById('authScreen').hidden = false;
  document.body.classList.add('auth-open');
  document.getElementById('authClose').hidden = !session;
  document.getElementById('loginError').textContent = '';
}

function closeLogin(force) {
  if (!force && !session) return;
  document.getElementById('authScreen').hidden = true;
  document.body.classList.remove('auth-open');
}

function renderAccountBox() {
  const box = document.getElementById('accountBox');
  if (!box) return;
  if (session && session.role !== 'guest') {
    box.innerHTML = `<div class="user-chip"><b>${escapeHtml(session.name)}</b><small>${ROLE_LABELS[session.role]}</small></div><button type="button" class="link-btn" onclick="logout()">Вийти</button>`;
  } else {
    box.innerHTML = `<div class="user-chip"><b>Гість</b><small>Перегляд</small></div><button type="button" class="link-btn" onclick="openLogin()">Увійти</button>`;
  }
}

function applyPermissions() {
  document.querySelectorAll('[data-perm]').forEach((el) => {
    el.hidden = !can(el.dataset.perm);
  });
  document.querySelectorAll('[data-noperm]').forEach((el) => {
    el.hidden = can(el.dataset.noperm);
  });
}

function afterAuthChange() {
  renderAccountBox();
  applyPermissions();
  renderAll();
  const active = document.querySelector('.tab-section.active');
  const id = active ? active.id.replace('tab-', '') : 'appointments';
  if (TAB_PERMS[id] && !can(TAB_PERMS[id])) switchTab('appointments');
}

function denyAction(msg) {
  showToast(msg || 'Недостатньо прав для цієї дії');
  if (!session || session.role === 'guest') openLogin();
}

function cloneDefaults() {
  return JSON.parse(JSON.stringify(defaultData));
}

function loadData() {
  let parsed = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      parsed = JSON.parse(raw);
    } else {
      for (const key of LEGACY_KEYS) {
        const old = localStorage.getItem(key);
        if (!old) continue;
        const o = JSON.parse(old);
        const known = new Set(defaultData.services.map((s) => s.name));
        parsed = {
          patients: o.patients,
          appointments: o.appointments,
          services: defaultData.services.concat(
            (o.services || []).filter((s) => !known.has(s.name)),
          ),
        };
        break;
      }
    }
  } catch (e) {
    parsed = null;
  }

  const d = cloneDefaults();
  const p = parsed || d;
  doctors = Array.isArray(p.doctors) && p.doctors.length ? p.doctors : d.doctors;
  services = Array.isArray(p.services) && p.services.length ? p.services : d.services;
  patients = Array.isArray(p.patients) ? p.patients : d.patients;
  appointments = Array.isArray(p.appointments) ? p.appointments : d.appointments;
  journal = Array.isArray(p.journal) ? p.journal : [];
}

function saveData() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ doctors, services, patients, appointments, journal }),
    );
  } catch (e) {
    showToast('Не вдалося зберегти дані');
  }
}

function logAction(action, details) {
  journal.unshift({
    id: Date.now() + '-' + Math.random().toString(16).slice(2, 6),
    ts: new Date().toISOString(),
    user: session ? session.name : 'Гість',
    role: session ? session.role : 'guest',
    action,
    details: details || '',
  });
  if (journal.length > 500) journal.length = 500;
  saveData();
  const rep = document.getElementById('tab-reports');
  if (rep && rep.classList.contains('active') && can('journal')) renderJournal();
}

function val(id) {
  const el = document.getElementById(id);
  return el ? el.value : '';
}

function todayStr(offsetDays) {
  const d = new Date();
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  const z = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
}

function switchTab(tabId) {
  const need = TAB_PERMS[tabId];
  if (need && !can(need)) {
    denyAction('Цей розділ доступний після входу з відповідною роллю');
    return;
  }
  document.querySelectorAll('.tab-section').forEach((sec) => sec.classList.remove('active'));
  document
    .querySelectorAll('.nav-link')
    .forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabId));
  const target = document.getElementById('tab-' + tabId);
  if (target) target.classList.add('active');
  if (tabId === 'reports') {
    renderReports();
    if (can('journal')) renderJournal();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goToPatientsForm() {
  if (!can('add_patient')) {
    denyAction('Створювати записи можуть реєстратор і адміністратор. Увійдіть у систему.');
    return;
  }
  switchTab('patients');
  setTimeout(() => document.getElementById('patName')?.focus(), 180);
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    el.style.display = 'none';
  }, 3600);
}

function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(d) {
  if (!d) return '—';
  const p = String(d).split('-');
  return p.length === 3 ? `${p[2]}.${p[1]}.${p[0]}` : String(d);
}

function formatDateTime(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '—';
  return d.toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function money(n) {
  return Number(n || 0).toLocaleString('uk-UA') + ' грн';
}

function getSpeciesPill(species) {
  const map = {
    Собака: 'species-dog',
    Кіт: 'species-cat',
    Гризун: 'species-rodent',
    Птах: 'species-bird',
  };
  return `<span class="pill ${map[species] || ''}">${escapeHtml(species || 'Інше')}</span>`;
}

function getStatusClass(status) {
  if (status === 'Виконано') return 'status-done';
  if (status === 'Скасовано') return 'status-cancelled';
  return 'status-planned';
}

function getInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('');
}

function chipsHtml(tags, extra) {
  if (!Array.isArray(tags) || !tags.length) return '';
  return `<div class="chips">${tags.map((t) => `<span class="chip ${extra || ''}">${escapeHtml(t)}</span>`).join('')}</div>`;
}

function uniq(arr) {
  return Array.from(new Set(arr.filter(Boolean)));
}

function fillSelect(id, items, allLabel) {
  const el = document.getElementById(id);
  if (!el) return;
  const cur = el.value;
  el.innerHTML =
    `<option value="all">${escapeHtml(allLabel)}</option>` +
    items.map((i) => `<option value="${escapeHtml(i)}">${escapeHtml(i)}</option>`).join('');
  if (items.includes(cur)) el.value = cur;
}

function populateFilterOptions() {
  const docNames = uniq(
    doctors
      .map((d) => d.name)
      .concat(appointments.map((a) => a.doctor).filter((n) => n && n !== 'Не призначено')),
  );
  const svcNames = uniq(services.map((s) => s.name).concat(appointments.map((a) => a.service)));
  fillSelect('appDoctorFilter', docNames, 'Усі лікарі');
  fillSelect('appServiceFilter', svcNames, 'Усі послуги');
  fillSelect('repDoctor', docNames, 'Усі лікарі');
  fillSelect('docSpec', uniq(doctors.map((d) => d.spec)), 'Усі спеціалізації');
  fillSelect('jrnAction', uniq(journal.map((j) => j.action)), 'Усі дії');
}

function fieldError(input, msg) {
  let box = input.parentElement.querySelector('.field-error');
  if (!box) {
    box = document.createElement('div');
    box.className = 'field-error';
    input.parentElement.appendChild(box);
  }
  box.textContent = msg || '';
  input.classList.toggle('invalid', !!msg);
  if (msg) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  return !msg;
}

function attachLiveClear(formId) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener('input', (e) => {
    if (e.target.classList && e.target.classList.contains('invalid')) fieldError(e.target, '');
  });
  form.addEventListener('change', (e) => {
    if (e.target.classList && e.target.classList.contains('invalid')) fieldError(e.target, '');
  });
}

function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length === 10 && d[0] === '0') d = '38' + d;
  if (d.length === 12 && d.startsWith('380'))
    return `+380 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10, 12)}`;
  return null;
}

function workingHours(dateStr) {
  const day = new Date(dateStr + 'T00:00:00').getDay();
  return ['09:00', day === 0 ? '18:00' : '20:00'];
}

function validatePatientForm() {
  const f = {
    name: document.getElementById('patName'),
    owner: document.getElementById('patOwner'),
    phone: document.getElementById('patPhone'),
    date: document.getElementById('patDate'),
    time: document.getElementById('patTime'),
    notes: document.getElementById('patNotes'),
  };
  let ok = true;
  ok =
    fieldError(
      f.name,
      /^[\p{L}\d'’\- ]{2,30}$/u.test(f.name.value.trim())
        ? ''
        : 'Кличка: 2–30 символів (літери, цифри, дефіс)',
    ) && ok;
  const owner = f.owner.value.trim();
  ok =
    fieldError(
      f.owner,
      owner.length <= 60 && /^[\p{L}'’\-]+(\s+[\p{L}'’\-]+)+$/u.test(owner)
        ? ''
        : 'Вкажіть прізвище та ім’я власника (лише літери)',
    ) && ok;
  ok =
    fieldError(
      f.phone,
      normalizePhone(f.phone.value) ? '' : 'Формат: +380 67 000 00 00 або 0670000000',
    ) && ok;

  const date = f.date.value,
    time = f.time.value;
  let dateMsg = '';
  if (!date) dateMsg = 'Оберіть дату прийому';
  else if (date < todayStr()) dateMsg = 'Дата не може бути в минулому';
  else if (date > todayStr(365)) dateMsg = 'Запис можливий не далі ніж на рік наперед';
  ok = fieldError(f.date, dateMsg) && ok;

  let timeMsg = '';
  if (!time) timeMsg = 'Вкажіть час прийому';
  else if (!dateMsg) {
    const [open, close] = workingHours(date);
    if (time < open || time >= close) timeMsg = `У цей день клініка приймає ${open}–${close}`;
    else if (date === todayStr()) {
      const now = new Date(),
        z = (n) => String(n).padStart(2, '0');
      if (time <= z(now.getHours()) + ':' + z(now.getMinutes())) timeMsg = 'Цей час уже минув';
    }
  }
  if (!timeMsg && date && time) {
    const doctor = val('patDoctor');
    if (
      doctor &&
      doctor !== 'Не призначено' &&
      appointments.some(
        (a) =>
          a.doctor === doctor && a.date === date && a.time === time && a.status === 'Заплановано',
      )
    ) {
      timeMsg = `У лікаря ${doctor} уже є запис на ${time}`;
    } else if (
      appointments.some(
        (a) =>
          a.status === 'Заплановано' &&
          a.date === date &&
          a.time === time &&
          String(a.petName).toLowerCase() === f.name.value.trim().toLowerCase() &&
          String(a.owner).toLowerCase() === owner.toLowerCase(),
      )
    ) {
      timeMsg = 'Такий запис уже існує';
    }
  }
  ok = fieldError(f.time, timeMsg) && ok;
  ok = fieldError(f.notes, f.notes.value.length <= 200 ? '' : 'Не більше 200 символів') && ok;
  if (!ok) document.querySelector('#patientForm .invalid')?.focus();
  return ok;
}

function validateServiceForm() {
  const f = {
    name: document.getElementById('newServiceName'),
    price: document.getElementById('newServicePrice'),
    duration: document.getElementById('newServiceDuration'),
    desc: document.getElementById('newServiceDesc'),
  };
  let ok = true;
  const name = f.name.value.trim();
  let nameMsg = '';
  if (name.length < 3 || name.length > 60) nameMsg = 'Назва: 3–60 символів';
  else if (services.some((s) => s.name.trim().toLowerCase() === name.toLowerCase()))
    nameMsg = 'Послуга з такою назвою вже існує';
  ok = fieldError(f.name, nameMsg) && ok;
  const price = Number(f.price.value);
  ok =
    fieldError(
      f.price,
      Number.isInteger(price) && price >= 1 && price <= 100000
        ? ''
        : 'Ціна — ціле число від 1 до 100 000 грн',
    ) && ok;
  ok = fieldError(f.duration, f.duration.value.length <= 40 ? '' : 'Не більше 40 символів') && ok;
  ok = fieldError(f.desc, f.desc.value.length <= 200 ? '' : 'Не більше 200 символів') && ok;
  if (!ok) document.querySelector('#serviceForm .invalid')?.focus();
  return ok;
}

function csvCell(v) {
  let s = String(v == null ? '' : v);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCsv(filename, rows, what) {
  if (!can('export')) {
    denyAction();
    return;
  }
  const csv = '\uFEFF' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
  downloadFile(filename, csv, 'text/csv;charset=utf-8');
  logAction('Експорт', `${what} (${Math.max(rows.length - 1, 0)} рядків) → ${filename}`);
  showToast('Файл ' + filename + ' збережено');
}

function stamp() {
  return todayStr();
}

function exportAppointments() {
  const rows = [
    [
      'Дата',
      'Час',
      'Тварина',
      'Вид',
      'Власник',
      'Телефон',
      'Послуга',
      'Лікар',
      'Ціна, грн',
      'Статус',
      'Примітки',
    ],
  ];
  getFilteredAppointments().forEach((a) =>
    rows.push([
      formatDate(a.date),
      a.time,
      a.petName,
      a.species,
      a.owner,
      a.ownerPhone,
      a.service,
      a.doctor,
      a.price,
      a.status,
      a.notes,
    ]),
  );
  downloadCsv(`zapysy_${stamp()}.csv`, rows, 'Журнал записів');
}

function exportPatients() {
  const rows = [['Кличка', 'Вид', 'Власник', 'Телефон', 'Дата прийому', 'Час прийому', 'Примітки']];
  getFilteredPatients().forEach((p) =>
    rows.push([p.name, p.species, p.owner, p.phone, formatDate(p.visitDate), p.visitTime, p.notes]),
  );
  downloadCsv(`patsiienty_${stamp()}.csv`, rows, 'Пацієнти');
}

function exportServices() {
  const rows = [['Назва', 'Опис', 'Тривалість', 'Ціна, грн']];
  getFilteredServices().forEach((s) => rows.push([s.name, s.description, s.duration, s.price]));
  downloadCsv(`poslugy_${stamp()}.csv`, rows, 'Послуги');
}

function exportJournal() {
  if (!can('journal')) {
    denyAction();
    return;
  }
  const rows = [['Час', 'Користувач', 'Роль', 'Дія', 'Деталі']];
  getFilteredJournal().forEach((j) =>
    rows.push([formatDateTime(j.ts), j.user, ROLE_LABELS[j.role] || j.role, j.action, j.details]),
  );
  downloadCsv(`zhurnal_${stamp()}.csv`, rows, 'Журнал дій');
}

function exportBackup() {
  if (!can('journal')) {
    denyAction();
    return;
  }
  const data = {
    exportedAt: new Date().toISOString(),
    doctors,
    services,
    patients,
    appointments,
    journal,
  };
  downloadFile(
    `vetklinika_backup_${stamp()}.json`,
    JSON.stringify(data, null, 2),
    'application/json',
  );
  logAction('Резервна копія', 'JSON');
  showToast('Резервну копію збережено');
}

function updateStats() {
  const total = appointments.length;
  const planned = appointments.filter((a) => a.status === 'Заплановано').length;
  const completed = appointments.filter((a) => a.status === 'Виконано').length;
  const revenue = appointments
    .filter((a) => a.status === 'Виконано')
    .reduce((sum, a) => sum + Number(a.price || 0), 0);
  document.getElementById('statTotal').textContent = total;
  document.getElementById('statPlanned').textContent = planned;
  document.getElementById('statCompleted').textContent = completed;
  document.getElementById('statRevenue').textContent = revenue.toLocaleString('uk-UA') + ' грн';
}

function getFilteredAppointments() {
  const q = val('appSearch').trim().toLowerCase();
  const st = val('appStatusFilter') || 'all';
  const doc = val('appDoctorFilter') || 'all';
  const svc = val('appServiceFilter') || 'all';
  const from = val('appFrom'),
    to = val('appTo');
  return appointments.filter((a) => {
    if (st !== 'all' && a.status !== st) return false;
    if (doc !== 'all' && a.doctor !== doc) return false;
    if (svc !== 'all' && a.service !== svc) return false;
    if (from && (!a.date || a.date < from)) return false;
    if (to && (!a.date || a.date > to)) return false;
    const hay =
      `${a.petName} ${a.owner} ${a.doctor} ${a.service} ${a.ownerPhone || ''}`.toLowerCase();
    return hay.includes(q);
  });
}

function resetAppFilters() {
  ['appSearch', 'appFrom', 'appTo'].forEach((id) => {
    document.getElementById(id).value = '';
  });
  ['appStatusFilter', 'appDoctorFilter', 'appServiceFilter'].forEach((id) => {
    document.getElementById(id).value = 'all';
  });
  renderAppointments();
}

function renderAppointments() {
  const tbody = document.getElementById('appointmentsTableBody');
  updateStats();
  if (!can('view_private')) {
    tbody.innerHTML = '';
    return;
  }
  const filtered = getFilteredAppointments();
  const from = val('appFrom'),
    to = val('appTo');
  const count = document.getElementById('appCount');
  count.textContent =
    from && to && from > to
      ? 'Початкова дата пізніша за кінцеву — змініть період'
      : `Показано ${filtered.length} з ${appointments.length} записів`;
  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-row">Записів не знайдено</td></tr>';
    return;
  }
  tbody.innerHTML = filtered
    .map(
      (a) => `
                <tr>
                    <td>${escapeHtml(formatDate(a.date))}</td>
                    <td>${escapeHtml(a.time || '—')}</td>
                    <td><strong>${escapeHtml(a.petName)}</strong><div style="margin-top:4px;">${getSpeciesPill(a.species)}</div></td>
                    <td>${escapeHtml(a.owner)}${a.ownerPhone ? `<div class="sub-text">${escapeHtml(a.ownerPhone)}</div>` : ''}</td>
                    <td>${escapeHtml(a.service)}</td>
                    <td>${escapeHtml(a.doctor)}</td>
                    <td><span class="price-pill">${Number(a.price || 0)} грн</span></td>
                    <td>${
                      can('status')
                        ? `
                        <select class="status-select ${getStatusClass(a.status)}" onchange="changeAppointmentStatus(${a.id}, this.value)">
                            <option value="Заплановано" ${a.status === 'Заплановано' ? 'selected' : ''}>Заплановано</option>
                            <option value="Виконано" ${a.status === 'Виконано' ? 'selected' : ''}>Виконано</option>
                            <option value="Скасовано" ${a.status === 'Скасовано' ? 'selected' : ''}>Скасовано</option>
                        </select>`
                        : `<span class="pill">${escapeHtml(a.status)}</span>`
                    }</td>
                    <td class="actions-cell">
                        <button type="button" class="btn-link-sm" onclick="openHistory(${a.id})">Історія</button>
                        ${can('delete_appt') ? `<button type="button" class="btn-danger-sm" onclick="deleteAppointment(${a.id})">Видалити</button>` : ''}
                    </td>
                </tr>
            `,
    )
    .join('');
}

function changeAppointmentStatus(id, val2) {
  if (!can('status')) {
    denyAction();
    renderAppointments();
    return;
  }
  const item = appointments.find((a) => a.id === id);
  if (!item) return;
  const old = item.status;
  if (old === val2) return;
  item.status = val2;
  if (!Array.isArray(item.history)) item.history = [];
  item.history.push({
    ts: new Date().toISOString(),
    user: session.name,
    text: `Статус: «${old}» → «${val2}»`,
  });
  logAction('Зміна статусу', `${item.petName} · ${item.service} · ${old} → ${val2}`);
  saveData();
  renderAppointments();
  if (document.getElementById('tab-reports').classList.contains('active')) renderReports();
  showToast('Статус запису оновлено');
}

function deleteAppointment(id) {
  if (!can('delete_appt')) {
    denyAction();
    return;
  }
  const item = appointments.find((a) => a.id === id);
  if (!item || !confirm(`Видалити запис «${item.petName} — ${item.service}»?`)) return;
  appointments = appointments.filter((a) => a.id !== id);
  logAction(
    'Видалення запису',
    `${item.petName} · ${item.service} · ${formatDate(item.date)} ${item.time}`,
  );
  saveData();
  renderAll();
  showToast('Запис видалено');
}

function openHistory(id) {
  const item = appointments.find((a) => a.id === id);
  if (!item) return;
  document.getElementById('historyTitle').textContent = `Історія запису: ${item.petName}`;
  document.getElementById('historySub').textContent =
    `${item.service} · ${item.doctor} · ${formatDate(item.date)} ${item.time || ''} · ${item.price || 0} грн · зараз: ${item.status}`;
  const list = Array.isArray(item.history) ? item.history.slice().reverse() : [];
  document.getElementById('historyBody').innerHTML = list.length
    ? list
        .map(
          (h) =>
            `<li>${escapeHtml(h.text)}<small>${escapeHtml(formatDateTime(h.ts))} · ${escapeHtml(h.user || '—')}</small></li>`,
        )
        .join('')
    : '<li>Змін статусу ще не було. Запис створено до ввімкнення історії або ще не змінювався.</li>';
  document.getElementById('historyModal').hidden = false;
}
function closeHistory() {
  document.getElementById('historyModal').hidden = true;
}

function populatePatientFormOptions() {
  const srv = document.getElementById('patService');
  const doc = document.getElementById('patDoctor');
  const curS = srv ? srv.value : '',
    curD = doc ? doc.value : '';
  if (srv)
    srv.innerHTML = services
      .map(
        (s) =>
          `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)} — ${Number(s.price || 0)} грн</option>`,
      )
      .join('');
  if (doc)
    doc.innerHTML =
      '<option value="Не призначено">Не призначено</option>' +
      doctors
        .map(
          (d) =>
            `<option value="${escapeHtml(d.name)}">${escapeHtml(d.name)} — ${escapeHtml(d.spec)}</option>`,
        )
        .join('');
  if (srv && curS) srv.value = curS;
  if (doc && curD) doc.value = curD;
}

function getFilteredPatients() {
  const q = val('patSearch').trim().toLowerCase();
  const sp = val('patSpeciesFilter') || 'all';
  return patients.filter((p) => {
    if (sp !== 'all' && p.species !== sp) return false;
    return `${p.name} ${p.owner} ${p.phone || ''} ${p.notes || ''}`.toLowerCase().includes(q);
  });
}

function resetPatientFilters() {
  document.getElementById('patSearch').value = '';
  document.getElementById('patSpeciesFilter').value = 'all';
  renderPatients();
}

function renderPatients() {
  const tbody = document.getElementById('patientsTableBody');
  if (!can('view_private')) {
    tbody.innerHTML = '';
    return;
  }
  const list = getFilteredPatients();
  document.getElementById('patCount').textContent =
    `Показано ${list.length} з ${patients.length} пацієнтів`;
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-row">Пацієнтів не знайдено</td></tr>';
    return;
  }
  tbody.innerHTML = list
    .map(
      (p) => `
                <tr>
                    <td><strong>${escapeHtml(p.name)}</strong></td>
                    <td>${getSpeciesPill(p.species)}</td>
                    <td>${escapeHtml(p.owner)}</td>
                    <td>${escapeHtml(p.phone || '—')}</td>
                    <td>${escapeHtml(formatDate(p.visitDate))}</td>
                    <td>${escapeHtml(p.visitTime || '—')}</td>
                    <td class="sub-text">${escapeHtml(p.notes || '—')}</td>
                    <td>${can('delete_patient') ? `<button type="button" class="btn-danger-sm" onclick="deletePatient(${p.id})">Видалити</button>` : ''}</td>
                </tr>
            `,
    )
    .join('');
}

function addPatient(e) {
  e.preventDefault();
  if (!can('add_patient')) {
    denyAction('Додавати пацієнтів можуть реєстратор і адміністратор');
    return;
  }
  if (!validatePatientForm()) {
    showToast('Перевірте поля форми — є помилки');
    return;
  }
  const petName = document.getElementById('patName').value.trim();
  const species = document.getElementById('patType').value;
  const owner = document.getElementById('patOwner').value.trim();
  const phone = normalizePhone(document.getElementById('patPhone').value);
  const visitDate = document.getElementById('patDate').value;
  const visitTime = document.getElementById('patTime').value;
  const serviceName = document.getElementById('patService').value || 'Первинний огляд';
  const doctor = document.getElementById('patDoctor').value || 'Не призначено';
  const notes = document.getElementById('patNotes').value.trim();
  const matched = services.find((s) => s.name === serviceName);
  const id = Date.now();

  patients.unshift({ id, name: petName, species, owner, phone, visitDate, visitTime, notes });
  appointments.unshift({
    id: id + 1,
    petName,
    species,
    owner,
    ownerPhone: phone,
    service: serviceName,
    doctor,
    date: visitDate,
    time: visitTime,
    price: matched ? Number(matched.price || 0) : 0,
    status: 'Заплановано',
    notes,
    history: [
      {
        ts: new Date().toISOString(),
        user: session.name,
        text: 'Запис створено · статус «Заплановано»',
      },
    ],
  });
  logAction(
    'Новий пацієнт і запис',
    `${petName} (${species}) · ${serviceName} · ${formatDate(visitDate)} ${visitTime} · ${doctor}`,
  );

  document.getElementById('patientForm').reset();
  document.getElementById('patDate').value = todayStr();
  saveData();
  renderAll();
  showToast('Пацієнта додано та створено запис');
}

function deletePatient(id) {
  if (!can('delete_patient')) {
    denyAction();
    return;
  }
  const p = patients.find((x) => x.id === id);
  if (!p || !confirm(`Видалити пацієнта «${p.name}» (${p.owner})?`)) return;
  patients = patients.filter((x) => x.id !== id);
  logAction('Видалення пацієнта', `${p.name} · ${p.owner}`);
  saveData();
  renderPatients();
  showToast('Пацієнта видалено');
}

function getFilteredServices() {
  const q = val('svcSearch').trim().toLowerCase();
  const max = val('svcMax');
  const sort = val('svcSort') || 'default';
  let list = services.filter((s) => {
    if (max !== '' && Number(s.price || 0) > Number(max)) return false;
    return `${s.name} ${s.description || ''} ${(s.tags || []).join(' ')}`.toLowerCase().includes(q);
  });
  if (sort === 'price-asc') list = list.slice().sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') list = list.slice().sort((a, b) => b.price - a.price);
  else if (sort === 'name') list = list.slice().sort((a, b) => a.name.localeCompare(b.name, 'uk'));
  return list;
}

function resetServiceFilters() {
  document.getElementById('svcSearch').value = '';
  document.getElementById('svcMax').value = '';
  document.getElementById('svcSort').value = 'default';
  renderServices();
}

function renderServices() {
  const list = getFilteredServices();
  const cnt = document.getElementById('svcCount');
  if (cnt) cnt.textContent = `Показано ${list.length} з ${services.length} послуг`;
  const grid = document.getElementById('priceGrid');
  if (grid) {
    grid.innerHTML = list.length
      ? list
          .map((s) => {
            const facts = [];
            if (s.duration)
              facts.push(`<div><dt>Тривалість</dt><dd>${escapeHtml(s.duration)}</dd></div>`);
            if (s.check)
              facts.push(`<div><dt>Що перевіряє лікар</dt><dd>${escapeHtml(s.check)}</dd></div>`);
            if (s.tip)
              facts.push(`<div><dt>Порада власнику</dt><dd>${escapeHtml(s.tip)}</dd></div>`);
            return `
                    <div class="price-card">
                        <div class="pc-name">${escapeHtml(s.name)}</div>
                        <div class="pc-val">${Number(s.price || 0)} грн</div>
                        <div class="pc-desc">${escapeHtml(s.description || '')}</div>
                        ${chipsHtml(s.tags)}
                        ${facts.length ? `<dl class="facts">${facts.join('')}</dl>` : ''}
                    </div>`;
          })
          .join('')
      : '<p class="empty-note">За вказаними фільтрами послуг не знайдено.</p>';
  }
  const tbody = document.getElementById('servicesTableBody');
  if (!tbody) return;
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Список послуг порожній</td></tr>';
    return;
  }
  tbody.innerHTML = list
    .map(
      (s) => `
                <tr>
                    <td><strong>${escapeHtml(s.name)}</strong></td>
                    <td class="sub-text">${escapeHtml(s.description || '—')}</td>
                    <td class="sub-text">${escapeHtml(s.duration || '—')}</td>
                    <td><span class="price-pill">${Number(s.price || 0)} грн</span></td>
                    <td>${can('manage_services') ? `<button type="button" class="btn-danger-sm" onclick="deleteService(${s.id})">Видалити</button>` : ''}</td>
                </tr>
            `,
    )
    .join('');
}

function addService(e) {
  e.preventDefault();
  if (!can('manage_services')) {
    denyAction('Керувати послугами може лише адміністратор');
    return;
  }
  if (!validateServiceForm()) {
    showToast('Перевірте поля форми — є помилки');
    return;
  }
  const item = {
    id: Date.now(),
    name: document.getElementById('newServiceName').value.trim(),
    price: Number(document.getElementById('newServicePrice').value),
    description: document.getElementById('newServiceDesc').value.trim(),
    duration: document.getElementById('newServiceDuration').value.trim(),
  };
  services.push(item);
  document.getElementById('serviceForm').reset();
  logAction('Нова послуга', `${item.name} · ${item.price} грн`);
  saveData();
  renderAll();
  showToast('Послугу додано');
}

function deleteService(id) {
  if (!can('manage_services')) {
    denyAction();
    return;
  }
  const s = services.find((x) => x.id === id);
  if (!s || !confirm(`Видалити послугу «${s.name}»?`)) return;
  services = services.filter((x) => x.id !== id);
  logAction('Видалення послуги', s.name);
  saveData();
  renderAll();
  showToast('Послугу видалено');
}

function resetDoctorFilters() {
  document.getElementById('docSearch').value = '';
  document.getElementById('docSpec').value = 'all';
  renderDoctors();
}

function renderDoctors() {
  const grid = document.getElementById('doctorsGrid');
  if (!grid) return;
  const q = val('docSearch').trim().toLowerCase();
  const spec = val('docSpec') || 'all';
  const list = doctors.filter(
    (d) =>
      (spec === 'all' || d.spec === spec) &&
      `${d.name} ${d.spec} ${(d.tags || []).join(' ')}`.toLowerCase().includes(q),
  );
  const cnt = document.getElementById('docCount');
  if (cnt) cnt.textContent = `Показано ${list.length} з ${doctors.length} лікарів`;
  grid.innerHTML = list.length
    ? list
        .map((d) => {
          const facts = [];
          if (d.check)
            facts.push(`<div><dt>Що перевіряє лікар</dt><dd>${escapeHtml(d.check)}</dd></div>`);
          if (d.duration)
            facts.push(`<div><dt>Тривалість прийому</dt><dd>${escapeHtml(d.duration)}</dd></div>`);
          return `
                <div class="doctor-card">
                    <div class="doctor-head">
                        <div class="doctor-avatar">${escapeHtml(getInitials(d.name))}</div>
                        <div>
                            <div class="doctor-name">${escapeHtml(d.name)}</div>
                            <div class="doctor-spec">${escapeHtml(d.spec)}</div>
                        </div>
                    </div>
                    ${chipsHtml(d.tags)}
                    ${facts.length ? `<dl class="facts">${facts.join('')}</dl>` : ''}
                    <div class="doctor-schedule">Графік: ${escapeHtml(d.schedule)}</div>
                    <div class="doctor-phone">${escapeHtml(d.phone)}</div>
                </div>`;
        })
        .join('')
    : '<p class="empty-note">Лікарів за вказаними фільтрами не знайдено.</p>';
}

function getReportList() {
  const from = val('repFrom'),
    to = val('repTo'),
    doc = val('repDoctor') || 'all';
  return appointments.filter((a) => {
    if (from && (!a.date || a.date < from)) return false;
    if (to && (!a.date || a.date > to)) return false;
    if (doc !== 'all' && a.doctor !== doc) return false;
    return true;
  });
}

function groupBy(list, keyFn) {
  const map = new Map();
  list.forEach((a) => {
    const k = keyFn(a) || '—';
    if (!map.has(k))
      map.set(k, { key: k, count: 0, done: 0, cancelled: 0, planned: 0, revenue: 0 });
    const g = map.get(k);
    g.count++;
    if (a.status === 'Виконано') {
      g.done++;
      g.revenue += Number(a.price || 0);
    } else if (a.status === 'Скасовано') g.cancelled++;
    else g.planned++;
  });
  return Array.from(map.values());
}

function setReportPeriod(days) {
  document.getElementById('repFrom').value = days ? todayStr(-(days - 1)) : '';
  document.getElementById('repTo').value = days ? todayStr() : '';
  renderReports();
}

function barsHtml(rows, cls, valueFn) {
  if (!rows.length) return '<p class="empty-note">Немає даних за обраний період.</p>';
  const max = Math.max(...rows.map((r) => r.value), 1);
  return rows
    .map(
      (r) => `
                <div class="bar-row">
                    <span>${escapeHtml(r.label)}</span>
                    <div class="bar-track"><div class="bar-fill ${cls}" style="width:${Math.max(3, Math.round((r.value / max) * 100))}%"></div></div>
                    <span class="bar-val">${escapeHtml(valueFn(r))}</span>
                </div>`,
    )
    .join('');
}

function summaryRows(groups) {
  if (!groups.length)
    return '<tr><td colspan="5" class="empty-row">Немає даних за обраний період</td></tr>';
  const t = groups.reduce(
    (s, g) => ({
      count: s.count + g.count,
      done: s.done + g.done,
      cancelled: s.cancelled + g.cancelled,
      revenue: s.revenue + g.revenue,
    }),
    { count: 0, done: 0, cancelled: 0, revenue: 0 },
  );
  return (
    groups
      .map(
        (g) =>
          `<tr><td>${escapeHtml(g.key)}</td><td>${g.count}</td><td>${g.done}</td><td>${g.cancelled}</td><td><span class="price-pill">${money(g.revenue)}</span></td></tr>`,
      )
      .join('') +
    `<tr class="total-row"><td><b>Разом</b></td><td><b>${t.count}</b></td><td><b>${t.done}</b></td><td><b>${t.cancelled}</b></td><td><b>${money(t.revenue)}</b></td></tr>`
  );
}

function computeReport() {
  const list = getReportList();
  const done = list.filter((a) => a.status === 'Виконано');
  const planned = list.filter((a) => a.status === 'Заплановано');
  const cancelled = list.filter((a) => a.status === 'Скасовано');
  const revenue = done.reduce((s, a) => s + Number(a.price || 0), 0);
  const expected = planned.reduce((s, a) => s + Number(a.price || 0), 0);
  return {
    list,
    done,
    planned,
    cancelled,
    revenue,
    expected,
    avg: done.length ? Math.round(revenue / done.length) : 0,
    cancelRate: list.length ? Math.round((cancelled.length / list.length) * 100) : 0,
    byService: groupBy(list, (a) => a.service).sort(
      (a, b) => b.revenue - a.revenue || b.count - a.count,
    ),
    byDoctor: groupBy(list, (a) => a.doctor).sort((a, b) => b.count - a.count),
    bySpecies: groupBy(list, (a) => a.species).sort((a, b) => b.count - a.count),
  };
}

function renderReports() {
  if (!can('reports')) return;
  const r = computeReport();
  const from = val('repFrom'),
    to = val('repTo');
  document.getElementById('repPeriodLabel').textContent =
    from && to && from > to
      ? 'Початкова дата пізніша за кінцеву — змініть період'
      : `Період: ${from ? formatDate(from) : 'з початку'} — ${to ? formatDate(to) : 'сьогодні й далі'} · записів у звіті: ${r.list.length}`;
  const card = (label, value, accent) =>
    `<div class="mini-stat ${accent ? 'accent' : ''}"><span>${label}</span><b>${value}</b></div>`;
  document.getElementById('reportCards').innerHTML =
    card('Усього записів', r.list.length) +
    card('Заплановано', r.planned.length) +
    card('Виконано', r.done.length) +
    card('Скасовано', r.cancelled.length) +
    card('Дохід (виконані)', money(r.revenue), true) +
    card('Очікуваний дохід', money(r.expected)) +
    card('Середній чек', money(r.avg)) +
    card('Частка скасувань', r.cancelRate + '%');
  document.getElementById('chartServices').innerHTML = barsHtml(
    r.byService
      .filter((g) => g.revenue > 0)
      .slice(0, 8)
      .map((g) => ({ label: g.key, value: g.revenue })),
    'terra',
    (x) => money(x.value),
  );
  document.getElementById('chartDoctors').innerHTML = barsHtml(
    r.byDoctor.slice(0, 8).map((g) => ({ label: g.key, value: g.count, done: g.done })),
    '',
    (x) => `${x.value} (викон. ${x.done})`,
  );
  document.getElementById('repTableServices').innerHTML = summaryRows(r.byService);
  document.getElementById('repTableDoctors').innerHTML = summaryRows(r.byDoctor);
  document.getElementById('repTableSpecies').innerHTML = summaryRows(r.bySpecies);
}

function exportReport() {
  const r = computeReport();
  const from = val('repFrom'),
    to = val('repTo'),
    doc = val('repDoctor') || 'all';
  const rows = [
    ['Звіт ВетКлініки'],
    [
      'Період',
      `${from ? formatDate(from) : 'з початку'} — ${to ? formatDate(to) : 'без обмеження'}`,
    ],
    ['Лікар', doc === 'all' ? 'Усі' : doc],
    [],
    ['Показник', 'Значення'],
    ['Усього записів', r.list.length],
    ['Заплановано', r.planned.length],
    ['Виконано', r.done.length],
    ['Скасовано', r.cancelled.length],
    ['Дохід (виконані), грн', r.revenue],
    ['Очікуваний дохід, грн', r.expected],
    ['Середній чек, грн', r.avg],
    ['Частка скасувань, %', r.cancelRate],
    [],
    ['За послугами'],
    ['Послуга', 'Записів', 'Виконано', 'Скасовано', 'Дохід, грн'],
  ];
  r.byService.forEach((g) => rows.push([g.key, g.count, g.done, g.cancelled, g.revenue]));
  rows.push([], ['За лікарями'], ['Лікар', 'Записів', 'Виконано', 'Скасовано', 'Дохід, грн']);
  r.byDoctor.forEach((g) => rows.push([g.key, g.count, g.done, g.cancelled, g.revenue]));
  rows.push([], ['За видами тварин'], ['Вид', 'Записів', 'Виконано', 'Скасовано', 'Дохід, грн']);
  r.bySpecies.forEach((g) => rows.push([g.key, g.count, g.done, g.cancelled, g.revenue]));
  downloadCsv(`zvit_${stamp()}.csv`, rows, 'Звіт');
}

function getFilteredJournal() {
  const q = val('jrnSearch').trim().toLowerCase();
  const act = val('jrnAction') || 'all';
  return journal.filter(
    (j) =>
      (act === 'all' || j.action === act) &&
      `${j.user} ${j.details} ${j.action} ${ROLE_LABELS[j.role] || ''}`.toLowerCase().includes(q),
  );
}

function resetJournalFilters() {
  document.getElementById('jrnSearch').value = '';
  document.getElementById('jrnAction').value = 'all';
  renderJournal();
}

function renderJournal() {
  if (!can('journal')) return;
  fillSelect('jrnAction', uniq(journal.map((j) => j.action)), 'Усі дії');
  const list = getFilteredJournal();
  const shown = list.slice(0, 150);
  document.getElementById('jrnCount').textContent =
    `Подій: ${list.length} з ${journal.length}` +
    (list.length > shown.length ? ` · на екрані останні ${shown.length}, у CSV — усі` : '');
  document.getElementById('journalTableBody').innerHTML = shown.length
    ? shown
        .map(
          (j) => `
                <tr>
                    <td class="sub-text" style="white-space:nowrap">${escapeHtml(formatDateTime(j.ts))}</td>
                    <td>${escapeHtml(j.user)}</td>
                    <td><span class="role-pill ${j.role === 'admin' ? 'admin' : ''}">${escapeHtml(ROLE_LABELS[j.role] || j.role)}</span></td>
                    <td><strong>${escapeHtml(j.action)}</strong></td>
                    <td class="sub-text">${escapeHtml(j.details)}</td>
                </tr>`,
        )
        .join('')
    : '<tr><td colspan="5" class="empty-row">Подій не знайдено</td></tr>';
}

function clearJournal() {
  if (!can('journal')) {
    denyAction();
    return;
  }
  if (!confirm('Очистити журнал дій? Цю дію не можна скасувати.')) return;
  journal = [];
  logAction('Очищення журналу', 'Журнал очищено адміністратором');
  renderJournal();
}

function resetDemoData() {
  if (!can('journal')) {
    denyAction();
    return;
  }
  if (
    !confirm(
      'Повернути пацієнтів, записи, послуги та лікарів до демо-стану? Власні дані буде втрачено.',
    )
  )
    return;
  const d = cloneDefaults();
  doctors = d.doctors;
  services = d.services;
  patients = d.patients;
  appointments = d.appointments;
  logAction('Скидання демо-даних', 'Відновлено початковий набір');
  saveData();
  renderAll();
  showToast('Демо-дані відновлено');
}

function renderAll() {
  populateFilterOptions();
  populatePatientFormOptions();
  renderAppointments();
  renderPatients();
  renderServices();
  renderDoctors();
  if (can('reports') && document.getElementById('tab-reports').classList.contains('active')) {
    renderReports();
    renderJournal();
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!document.getElementById('historyModal').hidden) closeHistory();
  else if (!document.getElementById('authScreen').hidden) closeLogin();
});

window.addEventListener('storage', (e) => {
  if (e.key === SESSION_KEY) {
    session = loadSession();
    afterAuthChange();
    if (!session) openLogin();
  } else if (e.key === STORAGE_KEY) {
    loadData();
    renderAll();
  }
});

initPhotos();
loadData();
session = loadSession();
attachLiveClear('patientForm');
attachLiveClear('serviceForm');
const patDateEl = document.getElementById('patDate');
patDateEl.min = todayStr();
patDateEl.max = todayStr(365);
patDateEl.value = todayStr();
renderAccountBox();
applyPermissions();
renderAll();
if (!session) openLogin();
