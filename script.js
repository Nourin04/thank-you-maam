/**
 * Interactive Web Textbook Script
 * Handles:
 * - Keyword detection and automatic DOM wrapping
 * - Custom interactive hover popup tooltips (with collision detection & image fallback)
 * - Scroll progress indicator
 * - Light/Dark theme toggle
 */

// ==========================================================================
// 1. Terms Data & Mapping
// ==========================================================================
const termsData = [
    {
        id: "woman_with_purse",
        title: "Large Woman with a Large Purse",
        pattern: /large woman with a large purse/i,
        image: "images/woman_with_purse.png",
        dictionary: "A sizable handbag or pocketbook carried by a long strap slung diagonally across the shoulder.",
        context: "Mrs. Luella Bates Washington Jones walks alone along the sidewalk at eleven o'clock at night carrying her large purse slung across her shoulder."
    },
    {
        id: "snatch_purse",
        title: "Tried to Snatch Her Purse",
        pattern: /boy ran up behind her and tried to snatch her purse/i,
        image: "images/snatch_purse.png",
        dictionary: "To quickly seize or grab something from someone in a sudden attempt at theft.",
        context: "Roger runs up behind Mrs. Jones on the dark sidewalk and attempts to pull her large purse away from her shoulder."
    },
    {
        id: "strap_broke_fell",
        title: "Strap Broke and Boy Fell",
        pattern: /strap broke, but the boy lost his balance and fell on his back on the sidewalk/i,
        image: "images/strap_broke_fell.png",
        dictionary: "To lose stability when a supporting strap snaps, resulting in a sudden fall onto the pavement.",
        context: "The combined weight of the purse and the force of the pull snap the strap, sending Roger tumbling flat onto his back on the sidewalk."
    },
    {
        id: "shook_by_shirt",
        title: "Shook Him Until His Teeth Rattled",
        pattern: /picked the boy up by his shirt front, and shook him until his teeth rattled/i,
        image: "images/shook_by_shirt.png",
        dictionary: "To grasp someone by the front of their clothing and jolt them vigorously back and forth.",
        context: "Without hesitation, Mrs. Jones turns around, hoists the boy up by his shirt front, and shakes him forcefully."
    },
    {
        id: "stoop_pick_up_purse",
        title: "Stoop and Pick Up Her Purse",
        pattern: /bent down enough to permit him to stoop and pick up her purse/i,
        image: "images/stoop_pick_up_purse.png",
        dictionary: "To bend one's body forward and downward to retrieve an item from the ground.",
        context: "Still holding onto the boy so he cannot escape, Mrs. Jones bends down just enough to let him pick up her fallen pocketbook."
    },
    {
        id: "firmly_gripped",
        title: "Firmly Gripped by His Shirt Front",
        pattern: /Firmly gripped by his shirt front/i,
        image: "images/firmly_gripped.png",
        dictionary: "Held tightly and securely by the fabric at the chest of one's shirt.",
        context: "Held fast in Mrs. Jones's strong grasp, Roger cannot run away and has no choice but to answer her questions."
    },
    {
        id: "dragged_frightened_boy",
        title: "Dragging the Frightened Boy",
        pattern: /dragging the frightened boy behind her/i,
        image: "images/dragged_frightened_boy.png",
        dictionary: "Pulling a scared and reluctant person along behind as one walks.",
        context: "Determined to wash his dirty face and teach him right from wrong, Mrs. Jones marches up the street pulling Roger behind her."
    },
    {
        id: "sweat_struggle",
        title: "Sweat Popped Out and He Began to Struggle",
        pattern: /Sweat popped out on the boy['’]s face and he began to struggle/i,
        image: "images/sweat_struggle.png",
        dictionary: "Perspiration appearing suddenly on the skin due to fear or exertion while trying to break free.",
        context: "Terrified by Mrs. Jones's warning that he will remember her, Roger breaks into a sweat and tries to twist out of her grip."
    },
    {
        id: "jerked_around",
        title: "Jerked Him Around in Front of Her",
        pattern: /jerked him around in front of her/i,
        image: "images/jerked_around.png",
        dictionary: "Pulled someone sharply and abruptly so they face directly in front.",
        context: "When Roger begins to struggle, Mrs. Jones halts and spins him around in front of her to keep him under control."
    },
    {
        id: "half_nelson_drag",
        title: "Half-Nelson About His Neck",
        pattern: /put a half-nelson\* about his neck, and continued to drag him up the street/i,
        image: "images/half_nelson_drag.png",
        dictionary: "A wrestling hold in which one arm is passed under the opponent's arm from behind and the hand is pressed against the back of the neck.",
        context: "Mrs. Jones secures Roger in a firm half-nelson hold and continues dragging him up the street toward her home."
    }
];

// ==========================================================================
// 2. DOM Term Scanner & Parser
// ==========================================================================
function parseAndHighlightTerms(rootElement, terms) {
    if (!rootElement || !terms || terms.length === 0) return;

    // Sort terms by pattern source length descending so longer phrases match first
    const sortedTerms = [...terms].sort((a, b) => b.pattern.source.length - a.pattern.source.length);

    const textNodes = [];
    function findTextNodes(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            if (node.nodeValue.trim().length > 0) {
                textNodes.push(node);
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            const tagName = node.nodeName.toUpperCase();
            if (tagName !== 'SCRIPT' && tagName !== 'STYLE' && tagName !== 'HEADER' && tagName !== 'FOOTER' && !node.classList.contains('term') && !node.classList.contains('while-we-read-box')) {
                for (let child of node.childNodes) {
                    findTextNodes(child);
                }
            }
        } else {
            for (let child of node.childNodes) {
                findTextNodes(child);
            }
        }
    }
    findTextNodes(rootElement);

    textNodes.forEach(node => {
        processTextNode(node, sortedTerms);
    });
}

function processTextNode(textNode, terms) {
    const text = textNode.nodeValue;
    let earliestMatch = null;
    let matchingTerm = null;

    terms.forEach(term => {
        const regex = new RegExp(term.pattern.source, 'i');
        const match = text.match(regex);

        if (match && match.index !== undefined) {
            if (earliestMatch === null || match.index < earliestMatch.index) {
                earliestMatch = match;
                matchingTerm = term;
            }
        }
    });

    if (!earliestMatch || !matchingTerm) return;

    const matchIndex = earliestMatch.index;
    const matchedText = earliestMatch[0];
    const matchLength = matchedText.length;

    const parent = textNode.parentNode;
    if (!parent) return;

    const beforeText = text.substring(0, matchIndex);
    const afterText = text.substring(matchIndex + matchLength);

    const fragment = document.createDocumentFragment();

    if (beforeText.length > 0) {
        fragment.appendChild(document.createTextNode(beforeText));
    }

    const span = document.createElement('span');
    span.className = 'term';
    span.setAttribute('data-term-id', matchingTerm.id);
    span.textContent = matchedText;
    fragment.appendChild(span);

    if (afterText.length > 0) {
        const afterNode = document.createTextNode(afterText);
        fragment.appendChild(afterNode);
        processTextNode(afterNode, terms);
    }

    parent.replaceChild(fragment, textNode);
}

// ==========================================================================
// 3. Interactive Hover Popup Tooltip
// ==========================================================================
let popupEl = null;
let popupImgEl = null;
let popupFallbackEl = null;
let popupTitleEl = null;
let popupDictDescEl = null;
let popupContextDescEl = null;

function initTooltipSystem() {
    popupEl = document.getElementById('term-popup');
    if (!popupEl) return;

    popupImgEl = document.getElementById('popup-image');
    popupFallbackEl = document.getElementById('popup-fallback');
    popupTitleEl = document.getElementById('popup-title');
    popupDictDescEl = document.getElementById('popup-dict-desc');
    popupContextDescEl = document.getElementById('popup-context-desc');

    const termElements = document.querySelectorAll('.term');
    termElements.forEach(term => {
        term.addEventListener('mouseenter', handleTermMouseEnter);
        term.addEventListener('mousemove', handleTermMouseMove);
        term.addEventListener('mouseleave', handleTermMouseLeave);
    });
}

function handleTermMouseEnter(e) {
    const termId = e.currentTarget.getAttribute('data-term-id');
    const data = termsData.find(item => item.id === termId);

    if (!data) return;

    popupTitleEl.textContent = data.title;
    popupDictDescEl.textContent = data.dictionary;
    popupContextDescEl.textContent = data.context;

    if (data.image) {
        popupImgEl.style.display = 'block';
        popupImgEl.src = data.image;
        popupImgEl.alt = data.title;
        popupFallbackEl.classList.add('hidden');
        
        popupImgEl.onerror = () => {
            popupImgEl.style.display = 'none';
            popupFallbackEl.classList.remove('hidden');
        };
    } else {
        popupImgEl.style.display = 'none';
        popupFallbackEl.classList.remove('hidden');
    }

    popupEl.classList.remove('hidden');
    void popupEl.offsetWidth; // Trigger reflow for smooth transition
    popupEl.classList.add('active');
    popupEl.setAttribute('aria-hidden', 'false');

    positionTooltip(e.currentTarget);
}

function handleTermMouseMove(e) {
    if (popupEl && popupEl.classList.contains('active')) {
        positionTooltip(e.currentTarget);
    }
}

function handleTermMouseLeave() {
    if (!popupEl) return;
    popupEl.classList.remove('active');
    popupEl.classList.add('hidden');
    popupEl.setAttribute('aria-hidden', 'true');
}

function positionTooltip(targetElement) {
    if (!popupEl) return;

    const targetRect = targetElement.getBoundingClientRect();
    const popupRect = popupEl.getBoundingClientRect();

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let top = targetRect.top - popupRect.height - 12;
    let left = targetRect.left + (targetRect.width / 2) - (popupRect.width / 2);

    if (top < 10) {
        top = targetRect.bottom + 12;
    }

    if (left < 10) left = 10;
    if (left + popupRect.width > viewportWidth - 10) {
        left = viewportWidth - popupRect.width - 10;
    }

    popupEl.style.top = `${top}px`;
    popupEl.style.left = `${left}px`;
}

// ==========================================================================
// 4. Progress Bar & Theme Toggle
// ==========================================================================
function initProgressBar() {
    const progressBar = document.getElementById('progress-bar');
    if (!progressBar) return;

    window.addEventListener('scroll', () => {
        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = (winScroll / height) * 100;
        progressBar.style.width = `${scrolled}%`;
    });
}

function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;

    const currentTheme = localStorage.getItem('theme') || 'light';
    if (currentTheme === 'dark') {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
    }

    toggleBtn.addEventListener('click', () => {
        if (document.body.classList.contains('dark-theme')) {
            document.body.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
            localStorage.setItem('theme', 'light');
        } else {
            document.body.classList.remove('light-theme');
            document.body.classList.add('dark-theme');
            localStorage.setItem('theme', 'dark');
        }
    });
}

// Initialize everything on DOM Content Loaded
document.addEventListener('DOMContentLoaded', () => {
    const article = document.querySelector('article.textbook-article') || document.getElementById('chapter-reading-area');
    if (article) {
        parseAndHighlightTerms(article, termsData);
    }
    initTooltipSystem();
    initProgressBar();
    initThemeToggle();
});
