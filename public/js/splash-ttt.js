// S[#]CIAL Animated Drawn Hashtag (#) Splash Screen + Double/Triple-Tap Tic-Tac-Toe Bot
// Uses true squared stencil brackets [ # ] + Devanagari "इधर है" + silky 3s curtain reveal

(function initSocialSplash() {
  const params = new URLSearchParams(location.search);
  const isEmbedded = params.get('embed') === '1';

  const style = document.createElement('style');
  style.textContent = `
    #socialSplashOverlay {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: #141110;
      background-image:
        radial-gradient(circle at 50% 45%, rgba(255, 105, 0, 0.14), transparent 55%),
        linear-gradient(to right, rgba(255,245,235,0.025) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(255,245,235,0.025) 1px, transparent 1px);
      background-size: 100% 100%, 36px 36px, 36px 36px;
      color: #FFFFFF;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      transition: opacity 0.6s cubic-bezier(.23,1,.32,1), transform 0.65s cubic-bezier(.23,1,.32,1);
    }
    #socialSplashOverlay.hiding {
      opacity: 0;
      transform: translateY(-18px);
      pointer-events: none;
    }
    .splash-skip {
      position: absolute;
      top: 22px;
      right: 24px;
      background: transparent;
      border: none;
      color: #A69D96;
      padding: 8px 14px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      cursor: pointer;
      transition: color 0.3s cubic-bezier(.23,1,.32,1);
    }
    .splash-skip:hover { color: #FF6900; }

    .splash-wordmark {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      transition: all 0.55s cubic-bezier(.23,1,.32,1);
    }
    .splash-letter {
      font-family: 'Saira Stencil One', Impact, sans-serif;
      font-size: clamp(2.8rem, 7vw, 4.6rem);
      letter-spacing: 0.06em;
      color: #FFFFFF;
      opacity: 0;
      animation: letter-in 0.7s cubic-bezier(.23,1,.32,1) 0.45s forwards;
      transition: opacity 0.4s cubic-bezier(.23,1,.32,1), width 0.45s cubic-bezier(.23,1,.32,1), transform 0.45s;
      user-select: none;
    }
    @keyframes letter-in {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .splash-mode-game .splash-letter,
    .splash-mode-game .splash-deva-sub {
      opacity: 0 !important;
      width: 0;
      height: 0;
      overflow: hidden;
      margin: 0;
    }

    /* True squared rounded-corner brackets around the # */
    .hash-stage {
      position: relative;
      width: 148px;
      height: 148px;
      padding: 14px;
      cursor: pointer;
      transition: width 0.55s cubic-bezier(.23,1,.32,1),
                  height 0.55s cubic-bezier(.23,1,.32,1),
                  padding 0.55s cubic-bezier(.23,1,.32,1);
      user-select: none;
    }
    .hash-stage::before,
    .hash-stage::after {
      content: '';
      position: absolute;
      top: 4px;
      bottom: 4px;
      width: 22px;
      border: 6px solid #FFFFFF;
      pointer-events: none;
      transition: all 0.5s cubic-bezier(.23,1,.32,1);
    }
    .hash-stage::before {
      left: 0;
      border-right: none;
      border-radius: 14px 0 0 14px;
    }
    .hash-stage::after {
      right: 0;
      border-left: none;
      border-radius: 0 14px 14px 0;
    }
    .hash-stage:hover::before { transform: translateX(-4px); border-color: #FF6900; }
    .hash-stage:hover::after { transform: translateX(4px); border-color: #FF6900; }

    .splash-mode-game .hash-stage {
      width: min(310px, 80vw);
      height: min(310px, 80vw);
      padding: 18px;
      cursor: default;
    }
    .splash-mode-game .hash-stage::before,
    .splash-mode-game .hash-stage::after {
      border-color: rgba(255, 105, 0, 0.55);
    }

    .hash-svg {
      width: 100%;
      height: 100%;
      overflow: visible;
      filter: drop-shadow(0 0 14px rgba(255, 105, 0, 0.35));
    }
    .hash-stroke {
      stroke: #FF6900;
      stroke-width: 14;
      stroke-linecap: round;
      stroke-dasharray: 290;
      stroke-dashoffset: 290;
      animation: draw-line 0.72s cubic-bezier(.23,1,.32,1) forwards;
    }
    .hash-stroke.s2 { animation-delay: 0.16s; }
    .hash-stroke.s3 { animation-delay: 0.32s; }
    .hash-stroke.s4 { animation-delay: 0.48s; }

    @keyframes draw-line {
      to { stroke-dashoffset: 0; }
    }

    .ttt-cells {
      position: absolute;
      inset: 18px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      grid-template-rows: repeat(3, 1fr);
      pointer-events: none;
    }
    .splash-mode-game .ttt-cells { pointer-events: auto; }
    .ttt-cell {
      background: transparent;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 13%;
    }
    .ttt-cell:hover:not(:disabled) {
      background: rgba(255, 105, 0, 0.1);
      border-radius: 10px;
    }
    .ttt-mark-path {
      fill: none;
      stroke-width: 10;
      stroke-linecap: round;
      stroke-dasharray: 260;
      stroke-dashoffset: 260;
      animation: draw-line 0.36s cubic-bezier(.23,1,.32,1) forwards;
    }
    .ttt-win-line {
      stroke: #4ADE80;
      stroke-width: 10;
      stroke-linecap: round;
      stroke-dasharray: 420;
      stroke-dashoffset: 420;
      animation: draw-line 0.45s cubic-bezier(.23,1,.32,1) forwards;
    }

    .splash-deva-sub {
      margin-top: 14px;
      font-family: 'Noto Sans Devanagari', sans-serif;
      font-size: 1.5rem;
      font-weight: 800;
      color: #FF6900;
      text-shadow: 0 0 22px rgba(255, 105, 0, 0.5);
      opacity: 0;
      animation: letter-in 0.7s cubic-bezier(.23,1,.32,1) 0.65s forwards;
    }

    .splash-progress-wrap {
      width: 180px;
      height: 3px;
      background: rgba(255,255,255,0.1);
      border-radius: 99px;
      overflow: hidden;
      margin-top: 26px;
    }
    .splash-progress-bar {
      height: 100%;
      width: 0%;
      background: #FF6900;
      animation: splash-timer 3s linear forwards;
    }
    @keyframes splash-timer { to { width: 100%; } }

    .splash-hint {
      margin-top: 12px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.7rem;
      font-weight: 600;
      color: #A69D96;
      letter-spacing: 0.1em;
      text-align: center;
    }
    .splash-game-hud {
      display: none;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      margin-top: 22px;
      text-align: center;
    }
    .splash-mode-game .splash-game-hud { display: flex; }
    .splash-mode-game .splash-progress-wrap,
    .splash-mode-game .splash-tap-hint { display: none; }

    .ttt-score-strip {
      display: flex;
      gap: 16px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.76rem;
      color: #D4CEC9;
      padding: 6px 14px;
      border-left: 2px solid #FF6900;
      border-right: 2px solid #FF6900;
    }
  `;
  document.head.appendChild(style);

  const WIN_LINES = [
    [0, 1, 2, 35, 50, 265, 50],
    [3, 4, 5, 35, 150, 265, 150],
    [6, 7, 8, 35, 250, 265, 250],
    [0, 3, 6, 50, 35, 50, 265],
    [1, 4, 7, 150, 35, 150, 265],
    [2, 5, 8, 250, 35, 250, 265],
    [0, 4, 8, 40, 40, 260, 260],
    [2, 4, 6, 260, 40, 40, 260]
  ];

  function createSplash(startInGame = false) {
    document.getElementById('socialSplashOverlay')?.remove();

    let tapCount = 0;
    let gameActive = startInGame;
    let dismissTimer = null;
    let board = Array(9).fill(null);
    let roundOver = false;
    let botThinking = false;
    let scores = { you: 0, bot: 0, draw: 0 };

    const overlay = document.createElement('div');
    overlay.id = 'socialSplashOverlay';
    if (startInGame) overlay.classList.add('splash-mode-game');

    overlay.innerHTML = `
      <button type="button" class="splash-skip" id="splashEnterNow">[ skip → ]</button>

      <div class="splash-wordmark">
        <span class="splash-letter">S</span>
        <div class="hash-stage" id="splashHashStage" title="Tap # twice to play Tic-Tac-Toe">
          <svg class="hash-svg" viewBox="0 0 300 300">
            <line class="hash-stroke s1" x1="100" y1="22" x2="100" y2="278" />
            <line class="hash-stroke s2" x1="200" y1="22" x2="200" y2="278" />
            <line class="hash-stroke s3" x1="22" y1="100" x2="278" y2="100" />
            <line class="hash-stroke s4" x1="22" y1="200" x2="278" y2="200" />
            <g id="tttWinLayer"></g>
          </svg>
          <div class="ttt-cells" id="tttCells">
            ${Array.from({ length: 9 }, (_, i) => `<button type="button" class="ttt-cell" data-idx="${i}" aria-label="Cell ${i + 1}"></button>`).join('')}
          </div>
        </div>
        <span class="splash-letter">CIAL</span>
      </div>

      <div class="splash-deva-sub">इधर है</div>

      <div class="splash-progress-wrap"><div class="splash-progress-bar"></div></div>
      <div class="splash-hint splash-tap-hint" id="splashTapHint">
        tap the <span style="color:#FF6900;">#</span> twice to play tic-tac-toe
      </div>

      <div class="splash-game-hud">
        <div id="tttStatusText" style="font-size:0.96rem; font-weight:700; color:#F5F1EB;">
          Your move (<span style="color:#FF6900;">X</span>) vs S[#]CIAL Bot (O)
        </div>
        <div class="ttt-score-strip" id="tttScoreStrip">
          <span>YOU <strong style="color:#FF6900;">0</strong></span>
          <span>BOT <strong>0</strong></span>
          <span>DRAW <strong style="color:#A69D96;">0</strong></span>
        </div>
        <div id="tttEndActions" style="display:none; gap:12px; flex-wrap:wrap; justify-content:center; margin-top:6px;">
          <button type="button" id="tttReplayBtn" class="b-btn solid">Play Another Round</button>
          <button type="button" id="tttExitBtn" class="b-btn">Step Inside →</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    function closeSplash() {
      if (dismissTimer) clearTimeout(dismissTimer);
      overlay.classList.add('hiding');
      setTimeout(() => overlay.remove(), 620);
    }

    function updateScores() {
      const strip = overlay.querySelector('#tttScoreStrip');
      if (strip) {
        strip.innerHTML = `
          <span>YOU <strong style="color:#FF6900;">${scores.you}</strong></span>
          <span>BOT <strong>${scores.bot}</strong></span>
          <span>DRAW <strong style="color:#A69D96;">${scores.draw}</strong></span>
        `;
      }
    }

    function renderMark(cellEl, mark) {
      if (mark === 'X') {
        cellEl.innerHTML = `
          <svg viewBox="0 0 100 100" style="width:100%;height:100%;">
            <line class="ttt-mark-path" stroke="#FF6900" x1="18" y1="18" x2="82" y2="82"/>
            <line class="ttt-mark-path" stroke="#FF6900" style="animation-delay:0.14s;" x1="82" y1="18" x2="18" y2="82"/>
          </svg>
        `;
      } else {
        cellEl.innerHTML = `
          <svg viewBox="0 0 100 100" style="width:100%;height:100%;">
            <circle class="ttt-mark-path" stroke="#F7F3EC" cx="50" cy="50" r="32"/>
          </svg>
        `;
      }
      cellEl.disabled = true;
    }

    function checkWinner(b) {
      for (const line of WIN_LINES) {
        const [a, c, d] = line;
        if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line };
      }
      if (b.every(Boolean)) return { winner: 'DRAW', line: null };
      return null;
    }

    function pickBotMove(b) {
      for (let i = 0; i < 9; i++) {
        if (!b[i]) {
          b[i] = 'O';
          if (checkWinner(b)?.winner === 'O') { b[i] = null; return i; }
          b[i] = null;
        }
      }
      if (Math.random() < 0.85) {
        for (let i = 0; i < 9; i++) {
          if (!b[i]) {
            b[i] = 'X';
            if (checkWinner(b)?.winner === 'X') { b[i] = null; return i; }
            b[i] = null;
          }
        }
      }
      if (!b[4]) return 4;
      const open = b.map((v, i) => (v ? null : i)).filter((v) => v !== null);
      return open[Math.floor(Math.random() * open.length)];
    }

    function finishRound(result) {
      roundOver = true;
      const statusEl = overlay.querySelector('#tttStatusText');
      const winLayer = overlay.querySelector('#tttWinLayer');
      if (result.line) {
        const [, , , x1, y1, x2, y2] = result.line;
        winLayer.innerHTML = `<line class="ttt-win-line" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
      }

      if (result.winner === 'X') {
        scores.you += 1;
        statusEl.innerHTML = `<span style="color:#4ADE80;">Oho — you beat the S[#]CIAL Bot. +25 Club Pts.</span>`;
        fetch('/api/club/minigame-win', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ points: 25 })
        }).catch(() => {});
      } else if (result.winner === 'O') {
        scores.bot += 1;
        statusEl.innerHTML = `<span style="color:#FF6900;">Bot takes this round — next #बनारसी पटियाला is on you.</span>`;
      } else {
        scores.draw += 1;
        statusEl.innerHTML = `Stalemate. Call it even over momos.`;
      }
      updateScores();
      overlay.querySelector('#tttEndActions').style.display = 'flex';
    }

    function resetBoard() {
      board = Array(9).fill(null);
      roundOver = false;
      botThinking = false;
      overlay.querySelector('#tttWinLayer').innerHTML = '';
      overlay.querySelector('#tttEndActions').style.display = 'none';
      overlay.querySelector('#tttStatusText').innerHTML = `Your move (<span style="color:#FF6900;">X</span>) vs S[#]CIAL Bot (O)`;
      overlay.querySelectorAll('.ttt-cell').forEach((c) => { c.innerHTML = ''; c.disabled = false; });
    }

    function unlockGame() {
      if (gameActive) return;
      gameActive = true;
      if (dismissTimer) clearTimeout(dismissTimer);
      overlay.classList.add('splash-mode-game');
    }

    overlay.querySelector('#splashHashStage').addEventListener('click', () => {
      if (gameActive) return;
      tapCount += 1;
      const hint = overlay.querySelector('#splashTapHint');
      if (tapCount === 1 && hint) {
        hint.innerHTML = `one more tap on <span style="color:#FF6900;">#</span> to play`;
      }
      if (tapCount >= 2) unlockGame();
    });

    overlay.querySelectorAll('.ttt-cell').forEach((cell) => {
      cell.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!gameActive || roundOver || botThinking) return;
        const idx = Number(cell.dataset.idx);
        if (board[idx]) return;

        board[idx] = 'X';
        renderMark(cell, 'X');
        const res = checkWinner(board);
        if (res) return finishRound(res);

        botThinking = true;
        overlay.querySelector('#tttStatusText').textContent = 'Bot is drawing...';
        setTimeout(() => {
          const move = pickBotMove(board);
          if (move !== undefined) {
            board[move] = 'O';
            const botCell = overlay.querySelector(`.ttt-cell[data-idx="${move}"]`);
            if (botCell) renderMark(botCell, 'O');
          }
          botThinking = false;
          const botRes = checkWinner(board);
          if (botRes) return finishRound(botRes);
          overlay.querySelector('#tttStatusText').innerHTML = `Your turn (<span style="color:#FF6900;">X</span>)`;
        }, 380);
      });
    });

    overlay.querySelector('#splashEnterNow').addEventListener('click', closeSplash);
    overlay.querySelector('#tttExitBtn').addEventListener('click', closeSplash);
    overlay.querySelector('#tttReplayBtn').addEventListener('click', resetBoard);

    if (!startInGame) {
      dismissTimer = setTimeout(() => {
        if (!gameActive) closeSplash();
      }, 3000);
    }
  }

  window.openSocialSplashGame = (startInGame = false) => createSplash(startInGame);

  if (!isEmbedded) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => createSplash(false));
    } else {
      createSplash(false);
    }
  }
})();
