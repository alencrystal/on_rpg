import abilities from "../data/ability.json" with { type: "json" };

const buttonsContainer = document.querySelector(".area-pulsanti");
const BUTTONS_PER_ROW = 3;

export const KEY_BINDINGS = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  select: "x",
  back: "z",
};

const normalizeKey = (key) => (key.length === 1 ? key.toLowerCase() : key);

function findDirectionalButton(currentButton, buttons, direction) {
  if (!currentButton) {
    return null;
  }

  const rows = [];
  let row = [];

  buttons.forEach((button) => {
    const spansRow =
      button.classList.contains("pulsante-switch") ||
      button.classList.contains("pulsante-indietro");

    if (spansRow) {
      if (row.length > 0) {
        rows.push(row);
        row = [];
      }
      rows.push([{ button, column: Math.floor(BUTTONS_PER_ROW / 2) }]);
      return;
    }

    row.push({ button, column: row.length });
    if (row.length === BUTTONS_PER_ROW) {
      rows.push(row);
      row = [];
    }
  });

  if (row.length > 0) {
    rows.push(row);
  }

  const rowIndex = rows.findIndex((buttons) =>
    buttons.some((entry) => entry.button === currentButton),
  );
  if (rowIndex < 0) {
    return currentButton;
  }

  const currentEntry = rows[rowIndex].find(
    (entry) => entry.button === currentButton,
  );

  if (direction === "left" || direction === "right") {
    const candidates = rows[rowIndex].filter(
      (entry) =>
        !entry.button.disabled &&
        (direction === "right"
          ? entry.column > currentEntry.column
          : entry.column < currentEntry.column),
    );
    candidates.sort((a, b) =>
      direction === "right" ? a.column - b.column : b.column - a.column,
    );
    return candidates[0]?.button ?? currentButton;
  }

  const rowStep = direction === "down" ? 1 : -1;
  for (
    let targetRowIndex = rowIndex + rowStep;
    targetRowIndex >= 0 && targetRowIndex < rows.length;
    targetRowIndex += rowStep
  ) {
    const candidates = rows[targetRowIndex].filter(
      (entry) => !entry.button.disabled,
    );
    if (candidates.length === 0) {
      continue;
    }

    return candidates.reduce((closest, entry) =>
      Math.abs(entry.column - currentEntry.column) <
      Math.abs(closest.column - currentEntry.column)
        ? entry
        : closest,
    ).button;
  }

  return currentButton;
}

function getSpriteUrl(sprite) {
  const clean = (sprite || "unknown").toLowerCase().replace(/[^a-z0-9]/g, "");
  return `sprite/${clean}.gif`;
}

// Converte i bersagli tecnici salvati nei dati in descrizioni leggibili.
// La tabella copre sia i bersagli delle mosse sia quelli dei loro effetti.
function describeTarget(target, isEffectTarget = false) {
  const targets = {
    self: "attacker",
    enemy: "a target",
    enemies: "enemies",
    everyone: "other characters",
    ally: "selected ally",
    allies: "all allies",
    team: "user's team",
  };

  // Se una mossa non specifica il bersaglio, il combattimento usa quello
  // scelto dal giocatore nella schermata successiva.
  return (
    targets[target] || (isEffectTarget ? "bersaglio non specificato" : "user")
  );
}

// Spiega l'effetto con testo adatto alla card, mantenendo un caso leggibile
// anche per effetti nuovi o non ancora gestiti dal gioco.
function describeEffect(effect) {
  if (!effect) {
    return "no effect";
  }

  let description;
  if (effect.type === "stat_change") {
    const action = effect.operation === "sub" ? "loose" : "gain";
    description = `${describeTarget(effect.target, true)} ${action} ${effect.value}% ${effect.stat}`;
  } else if (effect.type === "heal") {
    description = `heal by ${effect.value}% on ${describeTarget(effect.target, true)}`;
  } else if (effect.type === "move_target") {
    description =
      "modify the target of the moves (effetto non ancora implementato)";
  } else {
    description = `Effect: ${effect.type}`;
  }

  // Nei dati la probabilità è espressa come frazione (per esempio 0.5 = 50%);
  // il valore 1 indica quindi un effetto garantito.
  if (typeof effect.chance === "number" && effect.chance < 1) {
    description += ` (${Math.round(effect.chance * 100)}% di probabilità)`;
  }

  return description;
}

// Crea il testo del retro. La potenza è un valore base, non il danno finale:
// il danno effettivo dipende anche da statistiche, livello e tipo del bersaglio.
function getMoveDetails(move) {
  const details = [
    ["Power", move.power ?? "Non specificata"],
    ["Type", move.type || "Non specificato"],
    ["Category", move.category || "Non specificata"],
    ["Target", describeTarget(move.target)],
    ["Effect", describeEffect(move.effect)],
  ];

  return details;
}

let tooltipId = 0;
const STAT_LABELS = {
  hp: "Punti vita",
  atk: "Attacco",
  def: "Difesa",
  matk: "Attacco magico",
  mdef: "Difesa magica",
  spd: "Velocità",
};

function formatStat(value) {
  return typeof value === "number" && Number.isFinite(value)
    ? String(Number(value.toFixed(1)))
    : "N/D";
}

function appendTooltipRow(container, label, value) {
  const row = document.createElement("div");
  row.className = "card-tooltip-row";

  const title = document.createElement("strong");
  title.textContent = `${label}: `;

  const text = document.createElement("span");
  text.textContent = value;

  row.append(title, text);
  container.appendChild(row);
}

function appendStatTooltipRow(container, label, base, current) {
  const row = document.createElement("div");
  row.className = "card-tooltip-row";

  const title = document.createElement("strong");
  title.textContent = `${label}: `;
  row.appendChild(title);

  const currentValue = document.createElement("span");
  currentValue.textContent = formatStat(current);
  row.appendChild(currentValue);

  if (
    typeof base === "number" &&
    Number.isFinite(base) &&
    typeof current === "number" &&
    Number.isFinite(current)
  ) {
    const difference = Number((current - base).toFixed(1));
    if (difference !== 0) {
      const change = document.createElement("span");
      change.className =
        difference > 0
          ? "card-tooltip-change card-tooltip-change-positive"
          : "card-tooltip-change card-tooltip-change-negative";
      change.textContent =
        difference > 0 ? `+${formatStat(difference)}` : formatStat(difference);
      row.appendChild(change);
    }
  }

  const baseValue = document.createElement("span");
  baseValue.className = "card-tooltip-base";
  baseValue.textContent = ` ${formatStat(base)}`;
  row.appendChild(baseValue);

  container.appendChild(row);
}

function renderCharacterTooltip(card, character) {
  const ability = abilities.find((item) => item.id === character.ability);
  const tooltip = document.createElement("div");
  const tooltipIdValue = `character-tooltip-${tooltipId++}`;

  tooltip.className = "card-tooltip";
  tooltip.id = tooltipIdValue;
  tooltip.setAttribute("role", "tooltip");

  const title = document.createElement("strong");
  title.className = "card-tooltip-title";
  title.textContent = `${character.name}`;
  tooltip.appendChild(title);

  const statsTitle = document.createElement("strong");
  statsTitle.className = "card-tooltip-section";
  statsTitle.textContent = "Statistiche";
  tooltip.appendChild(statsTitle);

  Object.entries(STAT_LABELS).forEach(([stat, label]) => {
    const base = stat === "hp" ? character.stats.hp : character.stats[stat];
    const current =
      stat === "hp"
        ? character.stats_instance.max_hp
        : character.stats_instance[stat];
    appendStatTooltipRow(tooltip, label, base, current);
  });

  appendTooltipRow(tooltip, "Tipo", character.type.join(", ") || "Nessuno");
  appendTooltipRow(tooltip, "Archetipo", character.archetype || "Nessuno");
  appendTooltipRow(
    tooltip,
    "Abilità",
    ability ? `${ability.name}: ${ability.description}` : "Non specificata",
  );

  if (character.crisis || character.actived_ability) {
    appendTooltipRow(
      tooltip,
      "Stato",
      [
        character.crisis ? "In crisi" : null,
        character.actived_ability ? "Abilità speciale già attivata" : null,
      ]
        .filter(Boolean)
        .join(" · "),
    );
  }

  card.appendChild(tooltip);
  card.classList.add("card-con-tooltip");
  card.tabIndex = 0;
  card.setAttribute("role", "group");
  card.setAttribute(
    "aria-label",
    `${character.name}, livello ${character.level}`,
  );
  card.setAttribute("aria-describedby", tooltipIdValue);
}

// Aggiunge una finestra informativa ai soli pulsanti che hanno i dettagli di una
// mossa. Il nome rimane sempre visibile e il tooltip viene mostrato dal CSS solo
// quando il pulsante è in hover o ha il focus da tastiera.
function renderButtonLabel(button, element) {
  if (!button.details) {
    // Gli altri pulsanti (bersagli, switch e slot vuoti) mantengono il testo normale.
    element.textContent = button.label;
    return;
  }

  // Mantiene il nome come contenuto principale del pulsante, anche quando il
  // tooltip non è visibile.
  const label = document.createElement("span");
  label.className = "pulsante-label";
  label.textContent = button.label;
  element.appendChild(label);
  element.classList.add("pulsante-mossa");
  if (button.details.type) {
    element.dataset.type = button.details.type;
  }

  // Il tooltip è un elemento separato sovrapposto alla griglia, non una faccia
  // del pulsante: così il testo principale non scompare durante l'hover.
  const tooltip = document.createElement("span");
  tooltip.className = "pulsante-tooltip";
  tooltip.id = `move-tooltip-${tooltipId++}`;
  tooltip.setAttribute("role", "tooltip");
  element.setAttribute("aria-describedby", tooltip.id);

  // Ogni informazione viene aggiunta come testo, non come HTML, così nomi e
  // descrizioni delle mosse non vengono interpretati dal browser come markup.
  getMoveDetails(button.details).forEach(([label, value]) => {
    const row = document.createElement("span");
    row.className = "pulsante-dettaglio-riga";

    const title = document.createElement("strong");
    title.className = "pulsante-dettaglio-label";
    title.textContent = `${label}: `;

    const text = document.createElement("span");
    text.textContent = String(value);

    row.append(title, text);
    tooltip.appendChild(row);
  });

  element.appendChild(tooltip);
  element.classList.add("pulsante-con-tooltip");
}

/**
 * Mostra una griglia di pulsanti e restituisce una Promise
 * che si risolve con il `value` del pulsante cliccato.
 *
 * @param {Array<{label: string, value: any, disabled?: boolean, details?: object} | null>} buttons
 *        Ogni elemento è un pulsante, oppure `null` per uno slot vuoto (visibile ma non cliccabile).
 *        Se è presente `details`, il pulsante mostra le informazioni della mossa in hover.
 * @param {{showBackButton?: boolean}} options
 *        Se true, aggiunge un pulsante Indietro a tutta larghezza che risolve con `null`.
 */
export function waitForButtons(buttons, { showBackButton = false } = {}) {
  return new Promise((resolve) => {
    buttonsContainer.innerHTML = "";

    const buttonsToRender = showBackButton
      ? [...buttons, { label: "Indietro", value: null, isBackButton: true }]
      : buttons;

    buttonsToRender.forEach((btn) => {
      const el = document.createElement("button");
      el.className = "pulsante";

      if (btn === null) {
        // slot riservato: presente nel layout, ma vuoto e disabilitato
        el.disabled = true;
        el.classList.add("vuoto");
      } else {
        // Il renderer distingue i pulsanti normali dalle mosse con dettagli.
        if (btn.value === "switch") {
          el.classList.add("pulsante-switch");
        }
        if (btn.isBackButton) {
          el.classList.add("pulsante-indietro");
        }
        renderButtonLabel(btn, el);
        if (btn.disabled) {
          el.disabled = true;
        } else {
          el.addEventListener("click", () => {
            // disabilito tutti subito: evita doppi click durante il resolve
            buttonsContainer
              .querySelectorAll("button")
              .forEach((b) => (b.disabled = true));
            window.removeEventListener("keydown", handleKeydown);
            resolve(btn.value);
          });
        }
      }

      buttonsContainer.appendChild(el);
    });

    const buttonsInGrid = Array.from(
      buttonsContainer.querySelectorAll("button"),
    );
    const availableButtons = buttonsInGrid.filter((button) => !button.disabled);
    const backButton = buttonsContainer.querySelector(
      ".pulsante-indietro:not(:disabled)",
    );
    let selectedButton = availableButtons[0] ?? null;

    const selectButton = (button) => {
      selectedButton?.classList.remove("tastiera-selezionato");
      selectedButton = button;
      selectedButton?.classList.add("tastiera-selezionato");
      selectedButton?.focus({ preventScroll: true });
    };

    const handleKeydown = (event) => {
      if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      const pressedKey = normalizeKey(event.key);
      const directionByKey = {
        [normalizeKey(KEY_BINDINGS.up)]: "up",
        [normalizeKey(KEY_BINDINGS.down)]: "down",
        [normalizeKey(KEY_BINDINGS.left)]: "left",
        [normalizeKey(KEY_BINDINGS.right)]: "right",
      };
      const direction = directionByKey[pressedKey];

      if (direction) {
        event.preventDefault();
        selectButton(
          findDirectionalButton(selectedButton, buttonsInGrid, direction),
        );
      } else if (pressedKey === normalizeKey(KEY_BINDINGS.select)) {
        event.preventDefault();
        selectedButton?.click();
      } else if (pressedKey === normalizeKey(KEY_BINDINGS.back) && backButton) {
        event.preventDefault();
        backButton.click();
      }
    };

    selectButton(selectedButton);
    window.addEventListener("keydown", handleKeydown);
  });
}

export function updateCards(char_ist, activeId = -1) {
  const quadrati = document.querySelectorAll(".quadrato");

  quadrati.forEach((el, index) => {
    // Primi 3 = team 0 (riga sopra), ultimi 3 = team 1 (riga sotto)
    const team = index < 3 ? 0 : 1;
    const position = index % 3;

    // Trova il personaggio che occupa questo slot
    const character = char_ist.find(
      (c) => c.team === team && c.position === position,
    );

    if (!character) {
      // Slot vuoto (nessun personaggio in quella posizione)
      el.innerHTML = "";
      el.classList.remove("active", "ko");
      el.classList.remove("card-con-tooltip");
      el.removeAttribute("tabindex");
      el.removeAttribute("role");
      el.removeAttribute("aria-label");
      el.removeAttribute("aria-describedby");
      return;
    }

    renderCard(el, character, character.id_instance === activeId);
  });
}

function renderCard(el, c, isActive) {
  const hp = c.stats_instance.hp;
  const maxHp = c.stats_instance.max_hp;
  const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const hpClass = hpPct > 50 ? "" : hpPct > 25 ? "mid" : "low";

  const expNeeded = c.level * c.level * 75;
  const expPct = Math.min(100, (c.exp / expNeeded) * 100);

  const typeBadges = c.type
    .map((type) => `<span class="card-type" data-type="${type}">${type}</span>`)
    .join("");
  const spriteUrl = getSpriteUrl(c.sprite);

  el.innerHTML = `
        <div class="card-sprite">
            <span class="sprite-fallback">${c.sprite}</span>
            <img src="${spriteUrl}" alt="${c.name}" onerror="this.style.display='none'">
        </div>
        <div class="card-info">
            <div class="card-header">
                <span class="card-name">${c.name}</span>
                <span class="card-level">Lv.${c.level}</span>
            </div>
            <div class="card-sub">
                <span class="card-types">${typeBadges}</span>
            </div>
            <div class="bar bar-hp ${hpClass}">
                <div class="bar-fill" style="width: ${hpPct}%"></div>
                <span class="bar-label">${Math.round(hp)}/${Math.round(maxHp)}</span>
            </div>
            <div class="bar bar-exp">
                <div class="bar-fill" style="width: ${expPct}%"></div>
                <span class="bar-label">${c.exp}/${expNeeded}</span>
            </div>
        </div>
    `;

  renderCharacterTooltip(el, c);
  el.classList.toggle("active", isActive);
  el.classList.toggle("ko", !c.alive);
}

/** Svuota l'area dei pulsanti. */
export function clearButtons() {
  buttonsContainer.innerHTML = "";
}
