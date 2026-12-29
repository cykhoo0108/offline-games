// Sea Battle screens, part 5 of 6: vs computer (v1.256.0). Player 2 is the computer (seabattle-bot.js):
// it hides its fleet at random when you are Ready, thinks a moment before each shot, and you watch
// its shots land on your fleet. No cover between turns: one person, one phone.
(function () {
  'use strict';
  var priv = window.SeaBattleUI;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var sb = priv.st;
  var SB = priv.SB, Bot = window.SeaBattleBot, WIN_MS = priv.WIN_MS, cpu = priv.cpu, msg = priv.msg, save = priv.save,
      setBand = priv.setBand, renderBattle = priv.renderBattle, showBattle = priv.showBattle, incoming = priv.incoming;
  function finish() { return priv.finish.apply(this, arguments); }   // in a later part
  function showOver() { return priv.showOver.apply(this, arguments); }   // in a later part
  priv.cpuStart = cpuStart; priv.cpuTurn = cpuTurn; priv.cpuStop = cpuStop; priv.cpuResume = cpuResume;
  var timer = 0, THINKING = ' <span class="think">Computer is thinking\u2026</span>';

  // You are Ready: the computer hides its fleet (any legal layout, every one as likely) and you fire first.
  function cpuStart() {
    if (!SB.setFleet(sb.st, 1, SB.random(sb.st.cfg))) return;
    save();
    showBattle(0);
    msg('The computer hid its ships. You fire first.' + (sb.st.cfg.salvo ? ' Place your salvo, then fire.' : ' Pick a square on its sea.'));
  }
  // Your turn is over: the computer thinks, then fires. said: what your own turn did.
  function cpuTurn(said) {
    setBand(1, 'Computer\u2019s turn');
    msg((said ? said + ' ' : '') + THINKING);
    later();
  }
  function later() {
    clearTimeout(timer);
    timer = setTimeout(step, Bot.think(sb.st.cfg.cpu));
  }
  function cpuStop() { clearTimeout(timer); timer = 0; }
  // After a pause or a reload in the computer's turn: back to the battle, and it goes on thinking.
  function cpuResume() {
    if (!cpu() || sb.st.phase !== 'battle' || sb.st.turn !== 1) return;
    sb.passing = true;
    renderBattle(true);
    cpuTurn('');
  }
  function step() {
    timer = 0;
    if (!cpu() || sb.st.phase !== 'battle' || sb.st.turn !== 1 || sb.screen !== 'battle') return;
    var r = SB.turn(sb.st, Bot.pick(sb.st, 1, sb.st.cfg.cpu));
    if (!r) return;
    save();
    var said = incoming(sb.st.last);
    if (r.win) {
      renderBattle(true);
      setBand(1, 'Computer\u2019s turn');
      msg(said + ' Your whole fleet is down.', 'hit');
      landed(r);
      setTimeout(function () { sb.passing = false; finish(); showOver(true); }, WIN_MS);
      return;
    }
    if (r.again) {
      renderBattle(true);
      setBand(1, 'Computer\u2019s turn');
      msg(said + THINKING);
      landed(r);
      later();
      return;
    }
    sb.passing = false;
    showBattle(0);
    landed(r);
  }
  // The computer's shots on your fleet: a splash or a hit pop (FX skips them when Effects is off).
  function landed(r) {
    var FX = window.FX;
    if (!FX || !FX.on() || !sb.ownSea) return;
    r.acts.forEach(function (a) {
      a.cells.forEach(function (i) {
        var e = sb.ownSea.querySelector('.cell[data-i="' + i + '"]');
        if (!e) return;
        if (e.classList.contains('hit')) { FX.pop(e, 0.18); FX.burst(e, 8, 0.5); }
        else FX.pop(e, 0.1);
      });
    });
    if (r.acts.some(function (a) { return a.hits; })) FX.vibrate(15);
  }
})();
