'use strict';
window.GiftViews = (() => {
  const {e, icon, timer} = U;
  const mePlays = s => Boolean(s.me && s.roster.some(p => p.id === s.me.id));
  function trivia(s, player) {
    const g = s.game, intro = g.part === 'intro', reveal = g.part === 'reveal';
    const saved = g.mine != null, won = g.streak > 0;
    let panel = '';
    if (intro) {
      panel = `<div class="radio-intro"><span>Live from the North Pole</span><h1>Family Trivia</h1>
        <p>21 questions · 15 seconds each</p><p>Each correct answer wins a point. See how many you can get in a row!</p></div>`;
    } else {
      let choices = '';
      if (g.choices.length) {
        choices = `<div class="answers">${g.choices.map((value,i) => {
          const picked = value === g.mine, correct = reveal && value === g.correct;
          const status = correct ? 'correct' : picked ? reveal ? 'missed' : 'chosen' : '';
          const votes = reveal ? g.votes[i] : 0;
          return `<button type="button" class="answer ${status}" data-act="answer" data-tag="${e(g.tag)}"
            data-arg="${e(value)}" aria-pressed="${picked}" ${player && !reveal ? '' : 'disabled'}>
            <span>${'ABCD'[i]}</span><b>${e(value)}</b>
            ${correct || (picked && !reveal) ? icon('check',19) : picked ? icon('close',18) : ''}
            ${reveal ? `<small aria-label="${votes} votes">${votes}</small><i style="--share:${votes/s.roster.length}"></i>` : ''}
          </button>`;
        }).join('')}</div>`;
      } else if (reveal) {
        choices = `<div class="reveal-answer">${icon('check')}<strong>${e(g.correct)}</strong></div>`;
      } else if (player) {
        choices = `<form data-form="typed" data-tag="${e(g.tag)}" class="inline-form">
          <label for="typed-answer">Your answer</label><div>
          <input id="typed-answer" name="answer" value="${e(g.mine)}" autocomplete="off" maxlength="90" required>
          <button class="btn primary">${saved ? 'Update' : 'Save answer'}</button></div></form>`;
      } else choices = '<p class="radio-wait">Write your answer on your phone.</p>';
      const status = reveal ? player ? won ? g.streak > 1 ? `${g.streak} in a row! +1` : 'You got it! +1' :
          saved ? `You picked “${e(g.mine)}”` : 'Time’s up' : g.hits === s.roster.length ? 'Everyone got it!' : 'The reveal' :
          player ? saved ? 'Saved · You can still change it' : g.choices.length ? 'Tap your answer' : 'Save before time runs out' : 'Answers coming in';
      panel = `<div class="question-number">Question ${g.index+1} of 21</div>
        <h1 class="radio-question">${e(g.question)}</h1>${choices}
        <div class="radio-report ${reveal && won ? 'bravo' : ''}" role="status"><strong>${status}</strong><span>
          ${reveal ? `${g.hits} of ${s.roster.length} correct` : `<b data-live="locked"></b> of ${s.roster.length} answered`}
        </span></div>
        ${reveal ? '' : '<div class="crowd-progress"><i></i></div>'}`;
    }
    return `<section class="game-stage radio-stage ${reveal ? 'unveil' : ''}">
      <div class="fest-header"><span class="on-air">${intro ? 'Warm up' : reveal ? 'Reveal' : 'On air'}</span>
        <b>${intro ? 'Starting soon' : 'Family Trivia'}</b>${timer(g.end)}</div>
      <div class="round-fuse"></div>
      <div class="radio-floor">${panel}</div>
      ${player && !intro ? `<div class="studio-totals">${icon('spark',17)} ${g.score} correct ${g.streak ? `<span></span> ${g.streak} in a row` : ''}</div>` : ''}
      </section>`;
  }
  function game(s) {
    const player = mePlays(s);
    if (s.game.type === 'trivia') return trivia(s, player);
    if (s.game.type === 'stocking') return Stocking.game(s, player);
    return PartyViews.game(s, player);
  }
  return {game, ...window.PlayoffViews, mePlays};
})();
