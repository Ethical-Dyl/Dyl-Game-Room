'use strict';
(() => {
  const find = id => document.getElementById(id);
  const form = find('card-form'), name = find('player-name'), next = find('continue'), back = find('back');
  const note = find('room-note'), error = find('card-error'), switchEntry = find('switch-entry');
  const steps = [find('name-step'), find('picture-step')], markers = document.querySelectorAll('.pass-steps li');
  const query = new URLSearchParams(location.search), game = query.get('game');
  const gamePage = game && /^[a-z]+(?:-[a-z]+)*$/.test(game) ? '/try/' + game : '/try';
  let questions = location.pathname === '/questions' || query.get('next') === 'questions';
  let room, step = 0, saving = false, openingPhoto = false;
  const canSeat = () => room?.phase === 'lobby' && room.roster.length < 20;
  function openPlayerPage() {
    const path = game ? gamePage : questions ? '/questions' : '/';
    if (path === location.pathname + location.search) location.reload();
    else location.replace(path);
  }
  find('crop-inputs').innerHTML = FaceCrop.controls();
  const crop = FaceCrop.mount(find('enroll'), (hasPhoto, loading) => {
    openingPhoto = loading;
    find('use-initials').hidden = !hasPhoto;
    update();
  });
  function update() {
    const label = name.value.trim();
    find('card-name').textContent = label || 'Your name';
    find('initials').textContent = U.initials(label) || '✦';
    steps.forEach((section,i) => {
      section.hidden = step !== i;
      if (i === step) markers[i].setAttribute('aria-current','step');
      else markers[i].removeAttribute('aria-current');
      markers[i].classList.toggle('complete', i < step);
    });
    back.hidden = !step;
    back.disabled = saving;
    next.disabled = saving || openingPhoto || !label;
    next.textContent = saving ? 'Saving…' : !step ? 'Continue' : game ? 'Continue to game' :
      questions ? 'Open my private trivia' : canSeat() ? 'Join tournament' : 'Save my player card';
    switchEntry.hidden = Boolean(game) || !room || (questions && !canSeat());
    switchEntry.disabled = saving;
    switchEntry.textContent = questions ? 'Here to play? Join the tournament' : 'Just submitting trivia?';
    note.textContent = game ? 'This player card works across the Game Room.' :
      questions ? 'You can contribute private trivia without taking a seat.' :
      room && !canSeat() ? (room.phase === 'lobby' ? 'All 20 seats are taken. ' : 'The tournament has started. ') +
        'You can still save a player card.' : '';
  }
  function showStep(index) {
    step = index;
    update();
    (step ? steps[step].querySelector('h1') : name).focus();
  }
  async function readRoom() {
    const response = await fetch('/api/state?room=live&role=play');
    if (!response.ok) throw Error('Could not reach the game laptop. Check your Wi-Fi and try again.');
    room = await response.json();
    if (room.me) openPlayerPage();
    update();
  }
  name.addEventListener('input', () => { error.textContent = ''; name.removeAttribute('aria-invalid'); update(); });
  back.onclick = () => { error.textContent = ''; showStep(0); };
  switchEntry.onclick = () => { questions = !questions; update(); };
  find('use-initials').onclick = () => crop.reset();
  form.onsubmit = async event => {
    event.preventDefault();
    if (saving || openingPhoto || !name.value.trim()) return;
    error.textContent = '';
    if (!step) { showStep(1); return; }
    saving = true; update();
    try {
      if (!room) await readRoom();
      if (room.me) return;
      const data = crop.data(), seat = !questions && !game && canSeat();
      const response = await fetch('/api/action?room=live&role=play', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({type:'join',name:name.value.trim(),seat,...(data ? {photo:{data}} : {})})
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.error?.includes('name')) { name.setAttribute('aria-invalid','true'); showStep(0); }
        else await readRoom();
        throw Error(result.error || 'Your card could not be saved. Try again.');
      }
      openPlayerPage();
    } catch (err) {
      error.textContent = err.message || 'Check your Wi-Fi and try again.';
      saving = false; update();
    }
  };
  update();
  readRoom().catch(() => { error.textContent = 'Waiting for the game laptop. Check your Wi-Fi before saving.'; });
})();
