import { add_to_field, create_character,add_attack } from './utils/create_pg.js';
import choose_move from './utils/attack.js';
import { switch_position, battle_order_update, next_turn } from './utils/position_turn.js';
import alter_stat from './utils/edit_stat.js';
import check_level_up from './utils/level_up.js';
import { check_ability, check_crisis } from './utils/ability.js';

// ===== Aggancia console.log al div .terminale =====
const terminalEl = document.querySelector('.terminale');

function print(...args) {
    if (!terminalEl) return;
    terminalEl.textContent += args.join(' ') + '\n';
    terminalEl.scrollTop = terminalEl.scrollHeight;   // auto-scroll in fondo
}

const _originalLog = console.log;
console.log = function (...args) {
    _originalLog.apply(console, args);   // continua a stampare in Console (debug)
    print(...args);                      // e scrive nel .terminale
};


let field1 = [];

let num_char = 0;
export let char_ist = [];

export let battle_order = [];


// Check whether the battle is over: only one team remains alive.
function battleOver() {
    const aliveTeams = new Set(char_ist.filter(c => c.stats_instance.hp > 0).map(c => c.team));
    return aliveTeams.size <= 1;
}

async function startBattle() {
    // Create two teams
    for (let i = 0; i < 2; i++) {
        // Create three characters per team
        for (let j = 0; j < 3; j++) {
            let character = "character" + num_char;
            character = create_character();

            char_ist.push(character);
            [field1, character] = add_to_field(field1, character, i);

            for (let k = 0; k < 3; k++) {
                add_attack(char_ist[num_char]);
            }
            num_char++;
        }
    }

    // -1 is for all character, starting ability
    check_ability(-1, "start_battle");
    battle_order_update();
    console.log("Battle started!\n");

    // Battle loop
    while (!battleOver()) {
        await next_turn();
    }

    console.log('Battle ended');
}

window.addEventListener("start-battle", () => {
    void startBattle();
}, { once: true });


//lv_up(char_ist[0]);




//character, statistic, percentage value, operation
//alter_stat(char_ist[0], "atk", 50, "sub");

//attacker, defender, slot
//attack(char_ist[0], char_ist[1], 0);


//character, position
//switch_position(char_ist[2], 0);

// console.log(char_ist);
