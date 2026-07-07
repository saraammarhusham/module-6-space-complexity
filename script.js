/* =========================================================
   script.js
   Handles: theme toggle, section progress navigation,
   voice narration (Web Speech API), and the animated
   step-through of the A_TM undecidability proof.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* ---------------------------------------------------------
     1. THEME TOGGLE (dark / light)
  --------------------------------------------------------- */
  const themeBtn = document.getElementById('theme-toggle');
  const root = document.documentElement;

  function applyTheme(theme){
    root.setAttribute('data-theme', theme);
    themeBtn.querySelector('.icon').textContent = theme === 'light' ? '☀' : '☾';
    localStorage.setItem('atm-theme', theme);
  }
  applyTheme(localStorage.getItem('atm-theme') || 'dark');

  themeBtn.addEventListener('click', () => {
    const current = root.getAttribute('data-theme');
    applyTheme(current === 'light' ? 'dark' : 'light');
  });


  /* ---------------------------------------------------------
     2. PROGRESS NAVIGATION (highlight current section)
  --------------------------------------------------------- */
  const sections = Array.from(document.querySelectorAll('main > section'));
  const navLinks = Array.from(document.querySelectorAll('#progress-list a'));
  const linkBySection = new Map();
  navLinks.forEach(link => {
    const id = link.getAttribute('href').slice(1);
    linkBySection.set(id, link);
  });

  let currentSection = sections[0];

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const link = linkBySection.get(entry.target.id);
      if (!link) return;
      if (entry.isIntersecting){
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        link.classList.add('visited');
        currentSection = entry.target;
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

  sections.forEach(sec => sectionObserver.observe(sec));


  /* ---------------------------------------------------------
     3. VOICE NARRATION (Web Speech API)
     Reads the .narrate-text paragraph of whichever section
     is currently active. Highlights the text while speaking.
  --------------------------------------------------------- */
  const narrateBtn   = document.getElementById('narrate-btn');
  const narrateStop  = document.getElementById('narrate-stop');
  const rateSlider   = document.getElementById('rate-slider');
  const synth = window.speechSynthesis;

  function clearHighlights(){
    document.querySelectorAll('.narrate-text.speaking')
      .forEach(el => el.classList.remove('speaking'));
  }

  function speakCurrentSection(){
    if (!synth){
      alert('Sorry, your browser does not support speech synthesis.');
      return;
    }
    synth.cancel();
    clearHighlights();

    const textEl = currentSection.querySelector('.narrate-text');
    if (!textEl) return;

    const utter = new SpeechSynthesisUtterance(textEl.textContent.replace(/\s+/g, ' ').trim());
    utter.rate = parseFloat(rateSlider.value);
    utter.pitch = 1;

    utter.onstart = () => {
      textEl.classList.add('speaking');
      narrateBtn.setAttribute('aria-pressed', 'true');
      narrateBtn.querySelector('.lbl').textContent = 'Narrating…';
    };
    utter.onend = utter.onerror = () => {
      textEl.classList.remove('speaking');
      narrateBtn.setAttribute('aria-pressed', 'false');
      narrateBtn.querySelector('.lbl').textContent = 'Narrate section';
    };

    synth.speak(utter);
  }

  narrateBtn.addEventListener('click', speakCurrentSection);

  narrateStop.addEventListener('click', () => {
    if (synth) synth.cancel();
    clearHighlights();
    narrateBtn.setAttribute('aria-pressed', 'false');
    narrateBtn.querySelector('.lbl').textContent = 'Narrate section';
  });

  rateSlider.addEventListener('change', () => {
    if (synth && synth.speaking) speakCurrentSection();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && synth) synth.cancel();
  });


  /* ---------------------------------------------------------
     4. ANIMATED PROOF WALKTHROUGH
     A step-by-step state machine that highlights SVG
     elements and updates a caption:
       0. Idle
       1. H exists, D is built around it
       2. D receives input <M>
       3. D calls H on <M,<M>>
       4. D flips H's answer
       5. Self-reference: feed D its own description <D>
       6. Contradiction: endless accept/reject flip
  --------------------------------------------------------- */
  const playBtn   = document.getElementById('anim-play');
  const pauseBtn  = document.getElementById('anim-pause');
  const stepBtn   = document.getElementById('anim-step');
  const resetBtn  = document.getElementById('anim-reset');
  const speedCtrl = document.getElementById('anim-speed');
  const caption   = document.getElementById('anim-caption');
  const conclusionCard = document.getElementById('anim-conclusion');

  const boxH = document.getElementById('box-H');
  const boxD = document.getElementById('box-D');
  const boxResult = document.getElementById('box-result');
  const resultTitle = document.getElementById('result-title');
  const arrowInD = document.getElementById('arrow-in-d');
  const arrowDH  = document.getElementById('arrow-d-h');
  const arrowDOut = document.getElementById('arrow-d-out');
  const inputLabel = document.getElementById('input-label');
  const loopGroup = document.getElementById('loop-group');

  const steps = [
    {
      caption: 'Press Play to begin the animated walkthrough.',
      apply(){}
    },
    {
      caption: 'Step 1: Suppose H is a perfect decider for A_TM. D is a new machine that will use H.',
      apply(){
        boxH.classList.add('active');
        boxD.classList.add('active');
      }
    },
    {
      caption: 'Step 2: D receives an input \u27E8M\u27E9 \u2014 the description of some machine M.',
      apply(){
        arrowInD.classList.add('active');
        inputLabel.textContent = 'D\u2019s input: \u27E8M\u27E9';
      }
    },
    {
      caption: 'Step 3: D calls H on \u27E8M, \u27E8M\u27E9\u27E9 \u2014 asking "does M accept its own description?"',
      apply(){
        arrowDH.classList.add('active');
        boxH.classList.add('active');
      }
    },
    {
      caption: 'Step 4: D flips H\u2019s answer \u2014 if H says accept, D rejects; if H says reject, D accepts.',
      apply(){
        arrowDOut.classList.add('active');
        boxResult.classList.add('active');
        resultTitle.textContent = 'flip';
      }
    },
    {
      caption: 'Step 5: Now the trick \u2014 run D on its OWN description, \u27E8D\u27E9, instead of some other \u27E8M\u27E9.',
      apply(){
        inputLabel.textContent = 'D\u2019s input: \u27E8D\u27E9  (D examines itself!)';
        loopGroup.setAttribute('opacity', '1');
        boxResult.classList.remove('active');
        resultTitle.textContent = '?';
      }
    },
    {
      caption: 'Step 6: Contradiction! If D(\u27E8D\u27E9) accepts, by D\u2019s rule it must reject \u2014 and vice versa. The answer flips forever.',
      apply(){
        loopGroup.classList.add('flashing');
        boxH.classList.add('reject');
        boxD.classList.add('accept');
        resultTitle.textContent = '\u21C4';
        conclusionCard.hidden = false;
      }
    }
  ];

  let stepIndex = 0;
  let playing = false;
  let timer = null;

  function resetVisual(){
    [boxH, boxD, boxResult].forEach(b => b.classList.remove('active','accept','reject'));
    [arrowInD, arrowDH, arrowDOut].forEach(a => a.classList.remove('active'));
    loopGroup.setAttribute('opacity', '0');
    loopGroup.classList.remove('flashing');
    resultTitle.textContent = '?';
    inputLabel.textContent = 'D\u2019s input: \u27E8M\u27E9';
    conclusionCard.hidden = true;
  }

  function renderStep(){
    resetVisual();
    for (let i = 1; i <= stepIndex; i++){
      steps[i].apply();
    }
    caption.textContent = steps[stepIndex].caption;
  }

  function goToStep(i){
    stepIndex = Math.max(0, Math.min(steps.length - 1, i));
    renderStep();
    if (stepIndex === steps.length - 1) stopPlaying();
  }

  function stepForward(){
    if (stepIndex >= steps.length - 1){
      stopPlaying();
      return;
    }
    goToStep(stepIndex + 1);
  }

  function tick(){
    stepForward();
    if (stepIndex < steps.length - 1 && playing){
      const speed = parseFloat(speedCtrl.value);
      timer = setTimeout(tick, 2200 / speed);
    } else {
      stopPlaying();
    }
  }

  function startPlaying(){
    playing = true;
    playBtn.setAttribute('aria-pressed', 'true');
    if (stepIndex >= steps.length - 1) goToStep(0);
    const speed = parseFloat(speedCtrl.value);
    timer = setTimeout(tick, 2200 / speed);
  }

  function stopPlaying(){
    playing = false;
    playBtn.setAttribute('aria-pressed', 'false');
    if (timer) clearTimeout(timer);
    timer = null;
  }

  playBtn.addEventListener('click', () => { if (!playing) startPlaying(); });
  pauseBtn.addEventListener('click', stopPlaying);
  stepBtn.addEventListener('click', () => { stopPlaying(); stepForward(); });
  resetBtn.addEventListener('click', () => { stopPlaying(); goToStep(0); });

  renderStep();
});
