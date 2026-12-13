const inputsContainer = document.getElementById('inputsContainer');
const addNameBtn = document.getElementById('addNameBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const extraTeamBtn = document.getElementById('extraTeamBtn');
const cardsGrid = document.getElementById('cardsGrid');

// Երաժշտության կառավարման տարրեր
const micMusicBtn = document.getElementById('micMusicBtn');
const volumeSlider = document.getElementById('volumeSlider');
const bgMusic = document.getElementById('bgMusic');

// Հակոբ + Արտակ զույգի անգլերեն մեկնաբանությունը
const HAKOB_ARTAK_REMARK = 'Such a great pair';

// Անգլերեն մեկնաբանություններ մյուս խմբերի համար (առանց կրկնվելու)
const OTHER_PAIR_REMARKS = [
    'What a random combo this is',
    'Try not to eat each other alive',
    'Alright, you will somehow survive together',
    'Solid team (probably)',
    'Keep it friendly, do not clash',
    'Can we swap these two for a second?',
    'You guys can head out and come back tomorrow',
    'Nothing to say, you actually match'
];

let lastMemeIndex = -1;
let currentPairsData = [];
let isBusy = false;

// Կարդում է HTML-ից 20 մեմերի հղումները
function getMemeUrls() {
    const nodes = document.querySelectorAll('#media-sources .meme-source');
    return Array.from(nodes)
        .map(el => (el.getAttribute('data-url') || '').trim())
        .filter(url => url !== '');
}

// Վերադարձնում է ռանդոմ մեմի հղումը (հնարավորության դեպքում չկրկնելով նախորդը)
function pickRandomMemeUrl(memes) {
    if (!memes || memes.length === 0) return '';
    if (memes.length === 1) {
        lastMemeIndex = 0;
        return memes[0];
    }

    let idx;
    do {
        idx = Math.floor(Math.random() * memes.length);
    } while (idx === lastMemeIndex);

    lastMemeIndex = idx;
    return memes[idx];
}

// Միկրոֆոնի կոճակի վիճակի թարմացում
function updateMicState() {
    const isPlaying = !bgMusic.paused && bgMusic.currentTime >= 0;
    micMusicBtn.classList.toggle('is-playing', isPlaying);
    micMusicBtn.setAttribute('aria-pressed', String(isPlaying));
    micMusicBtn.title = isPlaying ? 'Անջատել երգը' : 'Միացնել երգը';
}

bgMusic.volume = parseFloat(volumeSlider.value);

micMusicBtn.addEventListener('click', async () => {
    if (!bgMusic.paused) {
        bgMusic.pause();
        updateMicState();
        return;
    }

    const srcAttr = (bgMusic.getAttribute('src') || '').trim();
    if (!srcAttr) {
        updateMicState();
        return;
    }

    bgMusic.volume = parseFloat(volumeSlider.value);
    try {
        await bgMusic.play();
    } catch (_) {}
    updateMicState();
});

bgMusic.addEventListener('play', updateMicState);
bgMusic.addEventListener('pause', updateMicState);
bgMusic.addEventListener('ended', updateMicState);

volumeSlider.addEventListener('input', () => {
    bgMusic.volume = parseFloat(volumeSlider.value);
});

// Դաշտերի համարակալումը թարմացնելու ֆունկցիա
function refreshPlaceholders() {
    const inputs = inputsContainer.querySelectorAll('.name-input');
    inputs.forEach((input, idx) => {
        input.placeholder = `Name ${idx + 1}`;
    });
}

// (+) կոճակով նոր մասնակցի դաշտ ավելացնել
addNameBtn.addEventListener('click', () => {
    const row = document.createElement('div');
    row.className = 'input-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'name-input';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-btn';
    removeBtn.title = 'Հեռացնել';
    removeBtn.textContent = '×';

    removeBtn.addEventListener('click', () => {
        row.remove();
        refreshPlaceholders();
    });

    row.appendChild(input);
    row.appendChild(removeBtn);
    inputsContainer.appendChild(row);
    refreshPlaceholders();
    input.focus();
});

// Fisher-Yates խառնելու ալգորիթմ
function pureShuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// Ստեղծում է խմբեր՝ 2-ական հոգով, իսկ կենտ թվի դեպքում՝ 1 խումբ 3 հոգով, պահպանելով Hakob + Artak կանոնը
function buildTeams(names) {
    const isOdd = names.length % 2 !== 0;
    const hakob = names.find(name => name.trim().toLowerCase() === 'hakob');
    const artak = names.find(name => name.trim().toLowerCase() === 'artak');
    const hasHakobArtak = Boolean(hakob && artak);

    const pool = hasHakobArtak
        ? pureShuffle(names.filter(name => {
            const lower = name.trim().toLowerCase();
            return lower !== 'hakob' && lower !== 'artak';
        }))
        : pureShuffle(names);

    const teams = [];

    if (hasHakobArtak) {
        teams.push({
            players: pureShuffle([hakob, artak]),
            isHakobArtak: true
        });
    }

    if (isOdd) {
        // 3 հոգանոց խումբ ձևավորելու համար վերցնում ենք 3 մասնակից
        const tripleGroup = pool.splice(0, 3);
        teams.push({
            players: tripleGroup,
            isHakobArtak: false
        });
    }

    for (let i = 0; i < pool.length; i += 2) {
        teams.push({
            players: [pool[i], pool[i + 1]],
            isHakobArtak: false
        });
    }

    return pureShuffle(teams);
}

// Անգլերեն մեկնաբանությունների բաշխում՝ առանց կրկնության
function assignRemarks(teams) {
    const availableRemarks = pureShuffle(OTHER_PAIR_REMARKS);
    let remarkIndex = 0;

    return teams.map(team => {
        if (team.isHakobArtak) {
            return { ...team, remark: HAKOB_ARTAK_REMARK };
        }

        let remark;
        if (remarkIndex < availableRemarks.length) {
            remark = availableRemarks[remarkIndex];
            remarkIndex++;
        } else {
            const reshuffled = pureShuffle(OTHER_PAIR_REMARKS);
            remark = reshuffled[remarkIndex % reshuffled.length];
            remarkIndex++;
        }

        return { ...team, remark };
    });
}

// Քարտերի HTML-ի ստեղծում
function renderCards(count) {
    cardsGrid.innerHTML = '';
    for (let i = 0; i < count; i++) {
        const cardContainer = document.createElement('div');
        cardContainer.className = 'card-container';
        cardContainer.innerHTML = `
            <div class="card">
                <div class="card-front">
                    <div class="card-pattern"></div>
                    <div class="card-inner-frame">
                        <span class="hearts-top">♥ ♡ ♥</span>
                        <span class="teacher-name">Mis Lilya</span>
                        <span class="hearts-bottom">♡ ♥ ♡</span>
                    </div>
                </div>
                <div class="card-back"></div>
            </div>
        `;
        cardsGrid.appendChild(cardContainer);
    }
}

// Հաշվում է քարտի տեղաշարժը դեպի խմբի կենտրոն՝ թղթախաղի խառնման էֆեկտի համար
function setShuffleOffsets(containers) {
    const gridRect = cardsGrid.getBoundingClientRect();
    const centerX = gridRect.left + gridRect.width / 2;
    const centerY = gridRect.top + Math.min(gridRect.height / 2, 160);

    containers.forEach((container, idx) => {
        const rect = container.getBoundingClientRect();
        const cardCenterX = rect.left + rect.width / 2;
        const cardCenterY = rect.top + rect.height / 2;

        const dx = centerX - cardCenterX;
        const dy = centerY - cardCenterY;
        const tiltA = (idx % 2 === 0 ? -1 : 1) * (8 + (idx % 4) * 2);
        const riffleX = (idx % 2 === 0 ? 1 : -1) * 38;
        const dismissX = (idx % 2 === 0 ? -1 : 1) * 140;
        const dismissY = 60 + (idx % 3) * 25;
        const dismissRot = (idx % 2 === 0 ? -18 : 18);

        container.style.setProperty('--gather-x', `${dx}px`);
        container.style.setProperty('--gather-y', `${dy}px`);
        container.style.setProperty('--tilt-a', `${tiltA}deg`);
        container.style.setProperty('--riffle-x', `${riffleX}px`);
        container.style.setProperty('--dismiss-x', `${dismissX}px`);
        container.style.setProperty('--dismiss-y', `${dismissY}px`);
        container.style.setProperty('--dismiss-rot', `${dismissRot}deg`);
    });
}

// Սպասելու օգնական ֆունկցիա (միլիվայրկյաններով)
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function setControlsDisabled(disabled) {
    isBusy = disabled;
    shuffleBtn.disabled = disabled;
    extraTeamBtn.disabled = disabled || currentPairsData.length === 0;
}

shuffleBtn.addEventListener('click', async () => {
    if (isBusy) return;

    const inputs = inputsContainer.querySelectorAll('.name-input');
    const names = [];

    inputs.forEach(input => {
        const val = input.value.trim();
        if (val !== '') {
            names.push(val);
        }
    });

    if (names.length < 2) {
        alert('Խնդրում ենք մուտքագրել առնվազն 2 մասնակցի անուն։');
        return;
    }

    setControlsDisabled(true);

    const teamsWithRemarks = assignRemarks(buildTeams(names));
    currentPairsData = teamsWithRemarks;

    renderCards(teamsWithRemarks.length);

    const containers = Array.from(cardsGrid.querySelectorAll('.card-container'));
    setShuffleOffsets(containers);

    const memeUrls = getMemeUrls();

    containers.forEach((container, index) => {
        const cardBack = container.querySelector('.card-back');
        const team = teamsWithRemarks[index];
        const chosenMeme = pickRandomMemeUrl(memeUrls);

        const playersHtml = team.players
            .map(player => `<div class="player-name">${player}</div>`)
            .join('');

        cardBack.innerHTML = `
            ${chosenMeme ? `<img src="${chosenMeme}" alt="" class="card-meme-bg" loading="lazy" referrerpolicy="no-referrer">` : ''}
            <div class="card-back-scrim"></div>
            <div class="team-title">Խումբ ${index + 1}</div>
            <div class="players-box">${playersHtml}</div>
            <div class="pair-remark">${team.remark}</div>
        `;

        const imgEl = cardBack.querySelector('.card-meme-bg');
        if (imgEl) {
            imgEl.addEventListener('error', () => {
                imgEl.remove();
            }, { once: true });
        }
    });

    // 1. Թղթախաղի նման հավաքվել և խառնվել
    await new Promise(resolve => {
        requestAnimationFrame(() => {
            containers.forEach((container, index) => {
                container.classList.remove('deck-shuffling');
                void container.offsetWidth;
                container.style.animationDelay = `${index * 55}ms`;
                container.classList.add('deck-shuffling');
            });
        });

        const totalShuffleTime = 1650 + containers.length * 55;
        setTimeout(() => {
            containers.forEach(container => {
                container.classList.remove('deck-shuffling');
                container.style.animationDelay = '0ms';
            });
            resolve();
        }, totalShuffleTime);
    });

    // 2. Ամեն քարտը բացվում է ուղիղ 5 վայրկյանում (5000ms), հետո լինում է դադար (1200ms), նոր մյուսը
    const flipDurationMs = 5000;
    const pauseBetweenCardsMs = 1200;

    for (let i = 0; i < containers.length; i++) {
        const card = containers[i].querySelector('.card');
        card.classList.add('flipping-now');

        requestAnimationFrame(() => {
            card.classList.add('flipped');
        });

        await wait(flipDurationMs);
        card.classList.remove('flipping-now');

        if (i < containers.length - 1) {
            await wait(pauseBetweenCardsMs);
        }
    }

    setControlsDisabled(false);
});

// Extra team կոճակի անիմացիան՝ դանդաղ խառնում, մյուսները գնում/փոքրանում են, ընտրվածը մեծանում ու բացվում է
extraTeamBtn.addEventListener('click', async () => {
    if (isBusy || currentPairsData.length === 0) return;

    const containers = Array.from(cardsGrid.querySelectorAll('.card-container'));
    if (containers.length === 0) return;

    setControlsDisabled(true);

    // Վերադարձնում ենք ցանցի նորմալ դիրքին (եթե նախկինում Extra team եղել է)
    containers.forEach(container => {
        container.classList.remove('extra-chosen-spotlight', 'extra-dismissed', 'extra-swirling');
        container.style.animationDelay = '';
    });

    await wait(250);
    setShuffleOffsets(containers);

    // Փուլ 1: Դանդաղ խառնելու անիմացիա
    containers.forEach((container, idx) => {
        container.style.animationDelay = `${idx * 120}ms`;
        container.classList.add('extra-swirling');
    });

    await wait(2500);

    // Ընտրում ենք ռանդոմ մեկ խումբ բոլոր պատրաստի խմբերից
    const chosenIndex = Math.floor(Math.random() * containers.length);
    const chosenContainer = containers[chosenIndex];
    const chosenTeam = currentPairsData[chosenIndex];

    // Դադարեցնում ենք պտույտը
    containers.forEach(container => {
        container.classList.remove('extra-swirling');
        container.style.animationDelay = '0ms';
    });

    // Փուլ 2: Մյուս քարտերը փոքրանում և կողքերով գնում են, ընտրվածը դուրս է գալիս առաջ
    containers.forEach((container, idx) => {
        if (idx !== chosenIndex) {
            container.classList.add('extra-dismissed');
        }
    });

    // Համոզվում ենք, որ ընտրված քարտը սկզբում փակ վիճակում է, որպեսզի սիրուն բացվի առաջ գալուց հետո
    const chosenCard = chosenContainer.querySelector('.card');
    const chosenBack = chosenContainer.querySelector('.card-back');
    chosenCard.classList.remove('flipped', 'flipping-now');

    const memeUrls = getMemeUrls();
    const chosenMeme = pickRandomMemeUrl(memeUrls);
    const playersHtml = chosenTeam.players
        .map(player => `<div class="player-name">${player}</div>`)
        .join('');

    chosenBack.innerHTML = `
        ${chosenMeme ? `<img src="${chosenMeme}" alt="" class="card-meme-bg" loading="lazy" referrerpolicy="no-referrer">` : ''}
        <div class="card-back-scrim"></div>
        <div class="team-title">Խումբ ${chosenIndex + 1}</div>
        <div class="extra-task-badge">⚡ Extra Team Task ⚡</div>
        <div class="players-box">${playersHtml}</div>
        <div class="pair-remark">${chosenTeam.remark}</div>
    `;

    const imgEl = chosenBack.querySelector('.card-meme-bg');
    if (imgEl) {
        imgEl.addEventListener('error', () => {
            imgEl.remove();
        }, { once: true });
    }

    await wait(220);
    chosenContainer.classList.add('extra-chosen-spotlight');

    // Փուլ 3: Սիրուն բացվում է ընտրված թիմի քարտը
    await wait(950);
    chosenCard.classList.add('flipping-now');
    requestAnimationFrame(() => {
        chosenCard.classList.add('flipped');
    });

    await wait(5000);
    chosenCard.classList.remove('flipping-now');

    setControlsDisabled(false);
});