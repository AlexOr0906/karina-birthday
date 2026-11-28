const config = window.QUEST_CONFIG;
const root = document.querySelector('#app');
const storageKey = 'karina-quest:' + config.revision;
let state = { step: -1, completed: 0, celebration: false };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Number.isInteger(saved.completed) && saved.completed >= 0 && saved.completed <= config.tasks.length) {
    state = { step: saved.completed ? saved.completed : -1, completed: saved.completed, celebration: false };
  }
} catch {}
let selection = null;
let sequence = [];
let attempts = 0;
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, handler, className = 'primary') {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ completed: state.completed })); } catch {}
}
function normalize(value) {
  return value.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function focusScreen() { root.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }
function render() {
  root.replaceChildren();
  selection = null; sequence = []; attempts = 0;
  if (state.step < 0) renderIntro();
  else if (state.step >= config.tasks.length) renderFinal();
  else renderTask();
  focusScreen();
}
function renderIntro() {
  const hero = element('section', undefined, 'hero screen');
  const copy = element('div', undefined, 'hero-copy');
  copy.append(element('div', 'Тебе сегодня 18', 'date'), element('h1', 'Кариночка,\nэто для тебя'));
  copy.querySelector('h1').style.whiteSpace = 'pre-line';
  copy.append(element('p', config.intro, 'intro'), button('Открыть моё приключение', () => { state.step = 0; render(); }), element('p', 'Проверим насколько хорошо ты нас помнишь)', 'small-note'));
  const art = element('div', undefined, 'envelope-scene');
  art.setAttribute('aria-hidden', 'true');
  const envelope = element('div', undefined, 'envelope');
  const peek = element('div', 'Самой\nлюбимой', 'letter-peek');
  peek.style.whiteSpace = 'pre-line'; peek.append(element('small', 'от человека, которому повезло'));
  envelope.append(peek, element('span', '♡', 'seal'));
  art.append(element('span', 'у меня для тебя кое-что есть', 'orbit-text'), envelope, element('span', '✧', 'doodle d1'), element('span', '♡', 'doodle d2'), element('span', 'открывать с улыбкой', 'caption'));
  hero.append(copy, art); root.append(hero);
}
function renderSidebar() {
  const sidebar = element('aside', undefined, 'sidebar');
  sidebar.append(element('h2', 'Наша маленькая\nистория'), element('p', 'Вспоминай, улыбайся и двигайся дальше. Я рядом.'));
  const steps = element('div', undefined, 'steps');
  config.tasks.forEach((task, i) => {
    const stamp = element('span', i < state.completed ? '♥' : '♡', 'step' + (i < state.completed ? ' done' : '') + (i === state.step ? ' current' : ''));
    stamp.setAttribute('aria-label', `Задание ${i + 1}${i < state.completed ? ' пройдено' : ''}`); steps.append(stamp);
  });
  sidebar.append(steps, element('div', `Задание ${state.step + 1} из ${config.tasks.length}`, 'progress-label'));
  return sidebar;
}
function renderTask() {
  const task = config.tasks[state.step];
  const layout = element('section', undefined, 'quest-layout screen');
  const card = element('div', undefined, 'card');
  card.append(element('h2', task.title));
  if (task.chat) {
    const chat = element('div', undefined, 'chat-memory');
    chat.append(element('div', task.chat.date, 'chat-date'));
    const bubble = element('div', undefined, 'chat-bubble');
    bubble.append(element('span', task.chat.sender + ' · ' + task.chat.time, 'chat-sender'), element('p', task.chat.text));
    chat.append(bubble); card.append(chat);
  }
  card.append(element('p', task.text));
  const photoPending = task.type === 'photo' && (!task.photo || !task.answers.length);
  if (task.type === 'photo') {
    const frame = element('div', undefined, 'photo-fragment');
    if (task.photo) {
      const image = element('img'); image.src = task.photo; image.alt = task.photoAlt;
      frame.append(image);
    } else {
      frame.classList.add('photo-pending');
      frame.append(element('span', '♡'), element('p', 'Сюда добавим вашу фотографию'));
    }
    card.append(frame);
    if (photoPending) card.append(element('p', 'Для этого задания ещё нужны фотография и название места. В черновике его можно пропустить.', 'small-note'));
  }
  const form = element('form');
  const controls = element('div');
  let input;
  if (task.type === 'choice') {
    controls.className = 'options';
    task.options.forEach((option, index) => {
      const optionButton = button(option, () => {
        selection = index;
        [...controls.children].forEach((node, i) => { node.classList.toggle('selected', i === index); node.setAttribute('aria-pressed', String(i === index)); });
        feedback.hidden = true; submit.disabled = false;
      }, 'option');
      optionButton.setAttribute('aria-pressed', 'false'); controls.append(optionButton);
    });
  } else if (task.type === 'input' || task.type === 'photo') {
    if (!photoPending) {
    const label = element('label', 'Твой ответ', 'input-label'); label.htmlFor = 'answer';
    input = element('input'); input.id = 'answer'; input.type = task.inputType || 'text'; input.placeholder = task.placeholder || 'Напиши здесь…'; input.autocomplete = 'off'; input.maxLength = 150;
    if (task.inputType === 'date') { input.min = '2000-01-01'; input.max = '2100-12-31'; }
    input.addEventListener('input', () => { submit.disabled = !input.value.trim(); feedback.hidden = true; });
    controls.append(label, input);
    }
  } else {
    const items = task.type === 'order' ? task.items : task.words;
    const pool = element('div', undefined, task.type === 'order' ? 'order-list' : 'chips');
    const answer = element(task.type === 'order' ? 'ol' : 'div', undefined, task.type === 'order' ? 'order-answer' : 'answer-area');
    const indices = shuffle(items.map((_, i) => i));
    const refreshAnswer = () => {
      answer.replaceChildren();
      sequence.forEach(index => {
        if (task.type === 'order') answer.append(element('li', items[index]));
        else answer.append(button(items[index], () => {
          sequence = sequence.filter(item => item !== index); refreshAnswer();
        }, 'selected-chip'));
      });
      [...pool.children].forEach((node, i) => {
        const used = sequence.includes(indices[i]); node.disabled = used;
        if (task.type === 'tiles') node.classList.toggle('used', used);
      });
      submit.disabled = sequence.length !== items.length; feedback.hidden = true;
    };
    indices.forEach(index => pool.append(button(items[index], () => { sequence.push(index); refreshAnswer(); }, task.type === 'order' ? 'option' : 'chip')));
    controls.append(answer, pool, button('Сбросить порядок', () => { sequence = []; refreshAnswer(); }, 'text-button'));
  }
  const feedback = element('div', undefined, 'feedback'); feedback.hidden = true; feedback.setAttribute('role', 'status');
  const hint = element('div', task.hint, 'hint'); hint.hidden = true;
  const actions = element('div', undefined, 'actions');
  const submit = element('button', photoPending ? 'Пропустить в черновике' : 'Проверить', 'primary'); submit.type = 'submit'; submit.disabled = !photoPending;
  const skip = button('Продолжить с подсказкой', () => complete(true), 'text-button'); skip.hidden = true;
  actions.append(submit);
  if (task.hint) actions.append(button('Нужна подсказка', () => { hint.hidden = !hint.hidden; }, 'text-button'));
  form.append(controls, feedback, hint, actions, skip);
  form.addEventListener('submit', event => {
    event.preventDefault();
    let correct = false;
    if (photoPending) correct = true;
    else if (task.type === 'choice') correct = selection === task.answer;
    else if (task.type === 'input' || task.type === 'photo') correct = task.answers.some(answer => normalize(answer) === normalize(input.value));
    else correct = sequence.length === (task.items || task.words).length && sequence.every((index, i) => index === i);
    if (correct) complete();
    else {
      attempts++; feedback.textContent = 'Кажется, чуть иначе. Попробуй ещё — или загляни в подсказку ♡'; feedback.hidden = false;
      if (attempts >= 2) { hint.hidden = false; skip.hidden = false; }
    }
  });
  card.append(form); layout.append(renderSidebar(), card); root.append(layout);
}
function stickerWindow(crop, className = 'reaction-sticker') {
  const sticker = element('span', undefined, className);
  sticker.setAttribute('aria-hidden', 'true');
  sticker.style.backgroundImage = `url("assets/${crop.sheet}")`;
  sticker.style.aspectRatio = `${crop.width} / ${crop.height}`;
  sticker.style.backgroundSize = `calc(var(--sticker-size) * 1152 / ${crop.width}) auto`;
  sticker.style.backgroundPosition = `calc(var(--sticker-size) * -${crop.x} / ${crop.width}) calc(var(--sticker-size) * -${crop.y} / ${crop.width})`;
  return sticker;
}
function complete(assisted = false) {
  const taskIndex = state.step;
  state.completed = Math.max(state.completed, taskIndex + 1); save();
  const layout = element('section', undefined, 'quest-layout screen');
  const card = element('div', undefined, 'card success-card');
  const task = config.tasks[taskIndex];
  if (task.sticker) card.append(stickerWindow(task.sticker));
  card.append(element('h2', assisted ? 'Идём дальше!' : task.successTitle || 'Угадала!'));
  if (task.chatReply) {
    const reply = element('div', undefined, 'chat-bubble chat-reply');
    reply.append(element('span', 'Кариночка💞 · 01:13', 'chat-sender'), element('p', task.chatReply)); card.append(reply);
  }
  if (task.type === 'photo' && task.photo) {
    const photo = element('img', undefined, 'memory-photo');
    photo.src = task.photo;
    photo.alt = task.photoAlt;
    card.append(photo);
  }
  if (task.success) {
    const caption = element('p', task.success, 'success-caption');
    if (task.successHeart) caption.append(stickerWindow({ sheet: 'love-stickers.png', x: 729, y: 1227, width: 132, height: 111 }, 'sticker-heart'));
    card.append(caption);
  }
  card.append(button(taskIndex === config.tasks.length - 1 ? 'К финалу' : 'Дальше', () => { state.step++; render(); }));
  layout.append(renderSidebar(), card); root.replaceChildren(layout); focusScreen();
  if (!assisted) celebrate(14);
}
function renderFinal() {
  const final = element('section', undefined, 'final screen');
  const card = element('div', undefined, 'card');
  card.append(element('div', '♡', 'success-heart'), element('h1', 'С днём рождения,\nлюбимая.'));
  const letter = element('div', undefined, 'full-letter');
  config.letter.forEach(line => letter.append(element('p', line)));
  card.append(letter);
  const reveal = button('А теперь — твой сюрприз', () => {
    reveal.remove();
    const location = element('div', undefined, 'location'); location.setAttribute('role', 'status');
    if (config.finalLocation.trim()) {
      location.append(element('span', config.finalMessage), element('strong', config.finalLocation));
      if (config.finalHint) {
        const hint = element('p', config.finalHint, 'location-hint');
        hint.hidden = true;
        const hintButton = button('В каком именно?', () => {
          hint.hidden = false;
          hintButton.remove();
        }, 'text-button');
        location.append(hintButton, hint);
      }
    } else {
      location.append(element('strong', 'Здесь появится тайник ♡'), element('p', 'Место ещё не выбрано. Перед праздником заменим эту надпись на настоящую подсказку.', 'draft-location'));
    }
    card.append(location, element('div', 'Обними меня, когда найдёшь.', 'signature')); celebrate();
  });
  card.append(reveal); final.append(card); root.append(final);
}
function celebrate(count = 35) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < count; i++) {
    const piece = element('span', undefined, 'confetti'); piece.setAttribute('aria-hidden', 'true');
    piece.style.setProperty('--x', Math.random() * 100 + 'vw'); piece.style.setProperty('--r', Math.random() * 360 + 'deg');
    piece.style.setProperty('--c', ['#c68da7', '#c4afd4', '#e2bc9c'][i % 3]); piece.style.animationDelay = Math.random() * .4 + 's';
    document.body.append(piece); piece.addEventListener('animationend', () => piece.remove());
  }
}
function requestRestart() {
  if (state.step === -1) return;
  const dialog = element('dialog', undefined, 'restart-dialog');
  dialog.append(element('h2', 'Начать сначала?'), element('p', 'Пройденные задания сбросятся.'));
  const actions = element('div', undefined, 'actions');
  actions.append(button('Продолжить квест', () => dialog.close(), 'text-button'), button('Начать заново', () => {
    state = { step: -1, completed: 0, celebration: false }; save(); dialog.close(); render();
  }));
  dialog.append(actions); dialog.addEventListener('close', () => dialog.remove()); document.body.append(dialog); dialog.showModal();
}
document.querySelector('#demo').hidden = !config.demo;
document.querySelector('#demo').textContent = 'Черновик · осталось выбрать тайник';
document.querySelector('#restart').addEventListener('click', requestRestart);
document.querySelector('.wordmark').addEventListener('click', event => { event.preventDefault(); requestRestart(); });
render();
