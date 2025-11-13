(() => {
  const VF = window.Vex?.Flow;
  const scoreCanvas = document.getElementById("scoreCanvas");
  const measureList = document.getElementById("measureList");
  const emptyState = document.getElementById("emptyState");
  const metaLabel = document.getElementById("scoreMeta");

  const controls = {
    instrument: document.getElementById("instrumentSelect"),
    clef: document.getElementById("clefSelect"),
    key: document.getElementById("keySelect"),
    time: document.getElementById("timeSelect"),
    pitch: document.getElementById("pitchSelect"),
    accidental: document.getElementById("accidentalSelect"),
    octave: document.getElementById("octaveInput"),
    restToggle: document.getElementById("restToggle"),
    dotToggle: document.getElementById("dotToggle"),
    figurePalette: document.getElementById("figurePalette"),
    addNote: document.getElementById("addNoteBtn"),
    addMeasure: document.getElementById("addMeasureBtn"),
    duplicateMeasure: document.getElementById("duplicateMeasureBtn"),
    undoNote: document.getElementById("undoNoteBtn"),
    clearScore: document.getElementById("clearScoreBtn"),
    download: document.getElementById("downloadBtn"),
    playScore: document.getElementById("playScoreBtn"),
    themeToggle: document.getElementById("themeToggle"),
  };

  const THEME_KEY = "atelier-theme";
  let audioContext = null;

  const state = {
    instrument: "piano",
    clef: "treble",
    key: "C",
    timeSignature: "4/4",
    activeDuration: "w",
    measures: [[]],
    lastMessage: "Listo para comenzar.",
  };

  if (!VF) {
    scoreCanvas.innerHTML =
      '<p>No se pudo cargar VexFlow. Revisa tu conexion y vuelve a abrir la app.</p>';
    return;
  }

  initializeTheme();

  function initializeTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    applyTheme(theme);
    controls.themeToggle?.addEventListener("click", () => {
      const next = document.body.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
    });
  }

  function applyTheme(theme) {
    document.body.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
    if (controls.themeToggle) {
      const isDark = theme === "dark";
      controls.themeToggle.textContent = isDark ? "☀️ Tema claro" : "🌙 Tema oscuro";
      controls.themeToggle.setAttribute("aria-pressed", String(isDark));
    }
  }

  function updateMeta(message) {
    if (message) {
      state.lastMessage = message;
    }
    const totalNotes = state.measures.reduce(
      (sum, measure) => sum + measure.length,
      0
    );
    emptyState.hidden = totalNotes > 0;
    metaLabel.textContent = `${state.measures.length} compas(es) - ${totalNotes} nota(s) - ${state.lastMessage}`;
  }

  function formatNoteLabel(note) {
    const names = {
      w: "Redonda",
      h: "Blanca",
      q: "Negra",
      8: "Corchea",
      16: "Semicorchea",
      32: "Fusa",
    };
    const accidental = note.accidental || "";
    const dotted = note.dotted ? " con puntillo" : "";
    if (note.rest) {
      return `${names[note.duration] || note.duration} en silencio${dotted}`;
    }
    return `${names[note.duration] || note.duration} ${note.pitch}${accidental}${note.octave}${dotted}`;
  }

  function refreshMeasureList() {
    measureList.innerHTML = "";
    state.measures.forEach((measure, index) => {
      const li = document.createElement("li");
      const items =
        measure.length === 0
          ? ["Vacio - agrega tu primera nota."]
          : measure.map(formatNoteLabel);
      li.innerHTML = `<strong>Compas ${index + 1}:</strong> ${items.join(" | ")}`;
      measureList.appendChild(li);
    });
  }

  function createStaveNote(note) {
    const duration = note.rest ? `${note.duration}r` : note.duration;
    const vfNote = new VF.StaveNote({
      clef: state.clef,
      keys: [note.rest ? "b/4" : `${note.pitch.toLowerCase()}/${note.octave}`],
      duration,
    });
    if (!note.rest && note.accidental) {
      vfNote.addAccidental(0, new VF.Accidental(note.accidental));
    }
    if (note.dotted) {
      vfNote.addDotToAll();
    }
    return vfNote;
  }

  function renderScore() {
    const measuresPerRow = 3;
    const staveWidth = 220;
    const rows = Math.max(1, Math.ceil(state.measures.length / measuresPerRow));
    const width = measuresPerRow * (staveWidth + 20) + 40;
    const height = rows * 150 + 40;

    scoreCanvas.innerHTML = "";
    const renderer = new VF.Renderer(scoreCanvas, VF.Renderer.Backends.SVG);
    renderer.resize(width, height);
    const context = renderer.getContext();
    context.setFont("Space Grotesk", 12);
    context.setFillStyle("#000");

    const [beats, beatValue] = state.timeSignature.split("/").map(Number);
    let x = 30;
    let y = 40;

    state.measures.forEach((measure, index) => {
      const stave = new VF.Stave(x, y, staveWidth);
      stave.addClef(state.clef);
      if (index === 0) {
        stave.addKeySignature(state.key);
        stave.addTimeSignature(state.timeSignature);
      }
      stave.setContext(context).draw();

      const voice = new VF.Voice({
        num_beats: beats,
        beat_value: beatValue,
      }).setMode(VF.Voice.Mode.SOFT);

      const notes =
        measure.length > 0
          ? measure.map(createStaveNote)
          : [
              new VF.StaveNote({
                clef: state.clef,
                keys: ["b/4"],
                duration: `${state.activeDuration}r`,
              }),
            ];

      voice.addTickables(notes);
      new VF.Formatter().joinVoices([voice]).format([voice], staveWidth - 40);
      voice.draw(context, stave);

      const isRowEnd = (index + 1) % measuresPerRow === 0;
      x = isRowEnd ? 30 : x + staveWidth + 20;
      if (isRowEnd) {
        y += 150;
      }
    });
  }

  function getActiveNote() {
    const octave = parseInt(controls.octave.value, 10);
    if (Number.isNaN(octave) || octave < 2 || octave > 6) {
      updateMeta("Selecciona una octava entre 2 y 6.");
      controls.octave.focus();
      return null;
    }
    return {
      pitch: controls.pitch.value,
      accidental: controls.accidental.value,
      octave,
      duration: state.activeDuration,
      rest: controls.restToggle.checked,
      dotted: controls.dotToggle.checked,
    };
  }

  function addNote() {
    const note = getActiveNote();
    if (!note) {
      return;
    }
    const targetMeasure = state.measures[state.measures.length - 1];
    targetMeasure.push(note);
    refreshMeasureList();
    renderScore();
    updateMeta("Nota agregada.");
  }

  function addMeasure() {
    state.measures.push([]);
    refreshMeasureList();
    renderScore();
    updateMeta("Nuevo compas listo.");
  }

  function duplicateMeasure() {
    const last = state.measures[state.measures.length - 1];
    if (!last || last.length === 0) {
      updateMeta("Necesitas un compas con notas para duplicar.");
      return;
    }
    const clone = last.map((note) => ({ ...note }));
    state.measures.push(clone);
    refreshMeasureList();
    renderScore();
    updateMeta("Compas duplicado.");
  }

  function undoNote() {
    const lastMeasure = state.measures[state.measures.length - 1];
    if (lastMeasure.length > 0) {
      lastMeasure.pop();
      if (lastMeasure.length === 0 && state.measures.length > 1) {
        state.measures.pop();
      }
      refreshMeasureList();
      renderScore();
      updateMeta("Se quito la ultima nota.");
      return;
    }
    if (state.measures.length > 1) {
      state.measures.pop();
      refreshMeasureList();
      renderScore();
      updateMeta("Se elimino el compas vacio.");
      return;
    }
    updateMeta("Nada que deshacer.");
  }

  function clearScore() {
    state.measures = [[]];
    refreshMeasureList();
    renderScore();
    updateMeta("Partitura reiniciada.");
  }

  function downloadScore() {
    const svg = scoreCanvas.querySelector("svg");
    if (!svg) {
      updateMeta("Nada que exportar todavia.");
      return;
    }
    const serializer = new XMLSerializer();
    const svgBlob = new Blob([serializer.serializeToString(svg)], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(svgBlob);
    const link = document.createElement("a");
    const fileName = `partitura-zury-${Date.now()}.svg`;
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    updateMeta("SVG descargado.");
  }

  function setActiveFigureButton(target) {
    if (!controls.figurePalette) {
      return;
    }
    const buttons = controls.figurePalette.querySelectorAll("button[data-duration]");
    buttons.forEach((button) => button.classList.toggle("active", button === target));
  }

  function handleFigurePalette(event) {
    const target = event.target.closest("button[data-duration]");
    if (!target) {
      return;
    }
    state.activeDuration = target.dataset.duration;
    const isRest = target.dataset.rest === "true";
    controls.restToggle.checked = isRest;
    setActiveFigureButton(target);
    updateMeta(`Figura seleccionada: ${target.innerText.trim()}`);
  }

  function ensureAudioContext() {
    if (audioContext) {
      return audioContext;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    audioContext = new AudioCtx();
    return audioContext;
  }

  function durationToSeconds(symbol, dotted) {
    const map = {
      w: 2.4,
      h: 1.2,
      q: 0.6,
      8: 0.3,
      16: 0.15,
      32: 0.08,
    };
    let base = map[symbol] || 0.6;
    if (dotted) {
      base *= 1.5;
    }
    return base;
  }

  function noteToFrequency(note) {
    const baseIndex = {
      C: 0,
      D: 2,
      E: 4,
      F: 5,
      G: 7,
      A: 9,
      B: 11,
    };
    let semitone = baseIndex[note.pitch] ?? 0;
    if (note.accidental === "#") {
      semitone += 1;
    } else if (note.accidental === "b") {
      semitone -= 1;
    }
    const midi = (note.octave + 1) * 12 + semitone;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function playScore() {
    const allNotes = state.measures.flat();
    if (allNotes.length === 0) {
      updateMeta("Agrega al menos una nota para reproducir.");
      return;
    }
    const ctx = ensureAudioContext();
    if (!ctx) {
      updateMeta("Audio no disponible en este navegador.");
      return;
    }
    let current = ctx.currentTime + 0.2;
    allNotes.forEach((note) => {
      const durationSeconds = durationToSeconds(note.duration, note.dotted);
      if (!note.rest) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = noteToFrequency(note);
        gain.gain.setValueAtTime(0.0001, current);
        gain.gain.linearRampToValueAtTime(0.25, current + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, current + durationSeconds);
        osc.connect(gain).connect(ctx.destination);
        osc.start(current);
        osc.stop(current + durationSeconds);
      }
      current += durationSeconds;
    });
    updateMeta("Reproduciendo bosquejo.");
  }

  controls.instrument.addEventListener("change", (event) => {
    state.instrument = event.target.value;
    const selected = event.target.selectedOptions[0];
    const autoClef = selected?.dataset?.clef;
    if (autoClef && autoClef !== state.clef) {
      state.clef = autoClef;
      controls.clef.value = autoClef;
    }
    renderScore();
    updateMeta("Instrumento ajustado.");
  });

  controls.clef.addEventListener("change", (event) => {
    state.clef = event.target.value;
    renderScore();
    updateMeta("Clave actualizada.");
  });

  controls.key.addEventListener("change", (event) => {
    state.key = event.target.value;
    renderScore();
    updateMeta("Tonalidad aplicada.");
  });

  controls.time.addEventListener("change", (event) => {
    state.timeSignature = event.target.value;
    renderScore();
    updateMeta("Compas actualizado.");
  });

  if (controls.figurePalette) {
    controls.figurePalette.addEventListener("click", handleFigurePalette);
  }
  controls.addNote.addEventListener("click", addNote);
  controls.addMeasure.addEventListener("click", addMeasure);
  controls.duplicateMeasure.addEventListener("click", duplicateMeasure);
  controls.undoNote.addEventListener("click", undoNote);
  controls.clearScore.addEventListener("click", clearScore);
  controls.download.addEventListener("click", downloadScore);
  controls.playScore.addEventListener("click", playScore);

  refreshMeasureList();
  renderScore();
  updateMeta();
})();
