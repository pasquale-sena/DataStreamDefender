// Sketch.js

import { GameManager } from './GameManager.js';

let GM;
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
let assets = {}; 

// --- Color References ---
const COLOR_NEON_RED = '#ff073a';
const COLOR_NEON_CYAN = '#00ffff';
const COLOR_NEON_GREEN = '#39ff14';

// --- INSTRUCTIONAL TEXT CONTENT ---
const RATIONALE_TEXT = `
-- DEFENSE RATIONALE (LEARNING GUIDE) --

LAYER 1: Firewall (L4)
FUNCTION: Slows ALL threats and applies low AoE damage.
LEARNING: Basic network filtering and boundary protection.

LAYER 2: IDS/WAF (L7)
FUNCTION: High damage, but ONLY targets Malware/Phishing (Application Layer threats).
LEARNING: Signature-based analysis; specialized defense.

LAYER 3: Encryption (Data)
FUNCTION: PASSIVELY reduces the Core Damage payload of Data Exfil threats in range. (Doesn't destroy threats.)
LEARNING: Data Protection; mitigating the impact of a breach (confidentiality).

LAYER 4: Authentication Gate
FUNCTION: Instant kill on Phishing Bots only.
LEARNING: Identity Access Management; strong defense against social engineering.

SUCCESS REQUIRES LAYERED DEFENSE-IN-DEPTH!
`;

const NODE_INSTRUCTIONS = {
    'Firewall (L4)': {
        title: "Firewall (Layer 4)",
        func: "Function: Slows all incoming traffic and deals low damage.",
        rationale: "Rationale: Network Filtering & Boundary Protection."
    },
    'IDS/WAF (L7)': {
        title: "IDS/WAF (Layer 7)",
        func: "Function: High damage, effective ONLY against Malware & Phishing (Application threats).",
        rationale: "Rationale: Signature Analysis & Application Defense."
    },
    'Encryption (Data)': {
        title: "Encryption Node (Data Layer)",
        func: "Function: Passive effect. Reduces Data Exfil payload damage by 70%.",
        rationale: "Rationale: Data Protection & Confidentiality Mitigation."
    },
    'Authentication Gate': {
        title: "Authentication Gate (IAM)",
        func: "Function: Instantly kills Phishing Bots only (Identity Access Management).",
        rationale: "Rationale: Identity Verification & Access Control."
    }
};

// --- Global DOM element references ---
let instructionPopup;
let instructionTitle;
let instructionContext;
let instructionDefense;
let resumeButton;
let hoverPopup;
let hoverTitle;
let hoverFunction;
let hoverRationale;
let waveCompleteModal;

function initializeDOMReferences() {
    // Instruction Modal references
    instructionPopup = document.getElementById('instruction-popup');
    instructionTitle = document.getElementById('instruction-title');
    instructionContext = instructionPopup.querySelector('.instruction-context');
    instructionDefense = instructionPopup.querySelector('.instruction-defense');
    resumeButton = document.getElementById('resume-instruction-button');

    // Node Hover references
    hoverPopup = document.getElementById('node-hover-popup');
    hoverTitle = document.getElementById('hover-title');
    hoverFunction = document.getElementById('hover-function');
    hoverRationale = document.getElementById('hover-rationale');
    
    // Wave Complete Modal
    waveCompleteModal = document.getElementById('wave-complete-modal');

    // Attach resume listener (inside instruction popup)
    resumeButton.addEventListener('click', () => {
        if (GM && GM.isPaused) {
            instructionPopup.style.display = 'none';
            GM.resumeSpawning(); 
        }
    });
}


// --- UI Toggle Function (Controls Pause State) ---
function toggleRationaleModal(show) {
    const modal = document.getElementById('rationale-modal');
    const content = document.getElementById('rationale-content');
    
    if (!GM) return;

    if (show) {
        GM.isPaused = true;
        content.textContent = RATIONALE_TEXT;
        modal.style.display = 'block';
    } else {
        GM.isPaused = false;
        modal.style.display = 'none';
    }
}


// NEW: Function exposed to GameManager.js to show the wave completion message
window.showWaveCompleteModal = function(waveNumber) {
    const modal = document.getElementById('wave-complete-modal');
    document.getElementById('completed-wave-number').textContent = waveNumber;
    modal.style.display = 'block';

    document.getElementById('close-wave-complete-button').onclick = () => {
        modal.style.display = 'none';
        GM.GAME_MODE = 'WAVE_SETUP'; 
        GM.isPaused = false;
    };
}


// --- NEW: Global functions for HTML hover events (CRITICAL FIX FOR POSITIONING) ---
const BUTTON_HOVER_DELAY = 100;
let hoverTimer = null;
const POPUP_WIDTH = 250; 

window.showButtonHover = function(buttonElement) {
    clearTimeout(hoverTimer);
    
    hoverTimer = setTimeout(() => {
        if (GM && GM.isPaused) return; 

        const type = buttonElement.dataset.type;
        const data = NODE_INSTRUCTIONS[type];
        
        hoverTitle.textContent = data.title;
        hoverFunction.textContent = data.func;
        hoverRationale.textContent = data.rationale;
        
        const buttonRect = buttonElement.getBoundingClientRect();
        
        // CRITICAL FIX: Calculate position on the LEFT side of the Control Panel
        // Left = button's left edge minus popup width (250px) minus padding (20px)
        hoverPopup.style.left = `${buttonRect.left - POPUP_WIDTH - 20}px`; 
        hoverPopup.style.top = `${buttonRect.top}px`;
        hoverPopup.style.display = 'block';
    }, BUTTON_HOVER_DELAY);
};

window.hideButtonHover = function() {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
        if (hoverPopup) hoverPopup.style.display = 'none';
    }, 50); 
};


// NEW: Function to attach all UI listeners once DOM is ready
function attachUIListeners() {
    const startButton = document.getElementById('start-defense-button');
    const welcomeModal = document.getElementById('welcome-modal');
    const body = document.body;

    // 1. Initial Game Start Button
    startButton.addEventListener('click', () => {
        welcomeModal.style.display = 'none';
        body.classList.add('game-active');
        if (window.setup) {
            window.setup();
        }
    });

    // 2. Secondary Listeners 
    document.getElementById('close-rationale-button').addEventListener('click', () => toggleRationaleModal(false));
    document.getElementById('show-help-button').addEventListener('click', () => toggleRationaleModal(true));
    
    // Node Placement Buttons
    document.getElementById('node-placement-buttons').addEventListener('click', (event) => {
        if (GM && event.target.tagName === 'BUTTON' && event.target.id !== 'start-wave') {
            GM.placementMode = event.target.dataset.type;
        }
    });
    
    // Start Wave Button
    document.getElementById('start-wave').addEventListener('click', () => {
        if (GM) GM.startWave();
    });
}


// --- 0. INITIAL DOM HANDLER ---
document.addEventListener('DOMContentLoaded', () => {
    initializeDOMReferences();
    attachUIListeners();
});


// --- 1. PRELOAD ASSETS ---
window.preload = function() {
    assets.firewallIcon = loadImage('assets/Icon_Firewall_HexShield.png');
    assets.wafIcon = loadImage('assets/Icon_WAF_Crosshair.png');
    assets.encryptionIcon = loadImage('assets/Icon_Encryption_Rings.png');
    assets.authIcon = loadImage('assets/Icon_Auth_Key.png');
    assets.malwareIcon = loadImage('assets/Icon_Threat_Malware.png');
    assets.dataExfilIcon = loadImage('assets/Icon_Threat_DataCube.png');
};

// --- 2. SETUP ---
window.setup = function() {
    const canvas = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
    canvas.parent('game-container'); 
    
    GM = new GameManager(CANVAS_WIDTH, CANVAS_HEIGHT, assets); 
};

// --- 3. DRAW LOOP ---
window.draw = function() {
    if (!GM) {
        background(0, 0, 10);
        return; 
    }
    
    background(0, 0, 10); 

    GM.update();
    GM.render();
    
    drawVFX(); 
    drawCyberpunkOverlay(); 
    drawInstructionalModal(); 
};

// --- 4. INPUTS ---
window.mousePressed = function() {
    if (GM && !GM.isPaused && mouseX >= 0 && mouseX < CANVAS_WIDTH && mouseY >= 0 && mouseY < CANVAS_HEIGHT) {
        if (GM.placementMode) {
            GM.placeNode(mouseX, mouseY);
        }
    }
};

// --- 5. EDUCATIONAL MODAL RENDERER (Cleaned Scope) ---
function drawInstructionalModal() {
    if (GM.isPaused && GM.activeInstruction && GM.activeInstruction.paused) { 
        const instruction = GM.activeInstruction;
        const threatPos = instruction.threat.pos;

        instructionTitle.textContent = instruction.info.name;
        instructionContext.textContent = `Context: ${instruction.info.context}`;
        instructionDefense.textContent = `Defense Strategy: ${instruction.info.defense}`;
        
        const container = document.getElementById('game-container');
        const canvasRect = container.getBoundingClientRect();
        
        const left = canvasRect.left + threatPos.x + 20;
        const top = canvasRect.top + threatPos.y + 20;

        instructionPopup.style.left = `${left}px`;
        instructionPopup.style.top = `${top}px`;
        instructionPopup.style.display = 'block';

        push();
        stroke(255, 0, 0); 
        strokeWeight(2);
        line(threatPos.x, threatPos.y, threatPos.x + 20, threatPos.y + 20); 
        pop();
        
    } else if (!GM.isPaused && instructionPopup.style.display !== 'none') {
        instructionPopup.style.display = 'none';
    }
}


// --- 6. VISUAL EFFECTS RENDERER (Cleaned Scope) ---
function drawVFX() {
    for (let i = GM.VFX.length - 1; i >= 0; i--) {
        let fx = GM.VFX[i];
        
        push();
        translate(fx.pos.x, fx.pos.y);
        fx.lifespan--;

        let alpha = map(fx.lifespan, 0, fx.maxLifespan, 0, 255);

        if (fx.type === 'laser') {
            stroke(0, 255, 0, alpha); 
            strokeWeight(3);
            line(fx.startPos.x - fx.pos.x, fx.startPos.y - fx.pos.y, 0, 0); 
        } 
        else if (fx.type === 'pulse') {
            let size = map(fx.lifespan, 0, fx.maxLifespan, fx.radius * 0.5, 0); 
            noFill();
            stroke(0, 255, 255, alpha);
            strokeWeight(size * 0.05);
            ellipse(0, 0, fx.radius * 2); 
        }
        else if (fx.type === 'explosion') {
            let size = map(fx.lifespan, 0, fx.maxLifespan, 30, 80);
            fill(fx.color[0], fx.color[1], fx.color[2], alpha);
            noStroke();
            rectMode(CENTER);
            rect(0, 0, size * 0.1, size);
            rect(0, 0, size, size * 0.1);
        }

        pop();

        if (fx.lifespan <= 0) {
            GM.VFX.splice(i, 1);
        }
    }
}

// --- 7. CYBERPUNK OVERLAY FUNCTION (Cleaned Scope) ---
function drawCyberpunkOverlay() {
    push();
    
    // Scanlines
    stroke(255, 255, 255, 10);
    strokeWeight(1);
    for (let y = 0; y < CANVAS_HEIGHT; y += 4) {
        line(0, y, CANVAS_WIDTH, y);
    }
    
    // Random Glitch Flicker
    if (random() < 0.01) { 
        fill(255, 0, 0, 50); 
        rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
    
    // Pause Overlay
    if (GM.isPaused) {
        fill(0, 0, 0, 150);
        rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    pop();
}

// --- 8. ATTACHED DRAWING HELPERS (Path Integrity Confirmed) ---
const NODE_ATTRIBUTES_REF = {
    'Firewall (L4)': { range: 150, color: [0, 255, 255] },
    'IDS/WAF (L7)': { range: 100, color: [0, 255, 0] },
    'Encryption (Data)': { range: 250, color: [255, 0, 255] },
    'Authentication Gate': { range: 200, color: [255, 255, 0] }
};

GameManager.prototype.drawPath = function() {
    // CRITICAL PATH FIX: Added necessary safety check and robust color usage
    if (!this.path || this.path.length < 2) return;

    const NEON_CYAN = color(COLOR_NEON_CYAN);
    const NEON_CYAN_LOW_OPACITY = color(0, 255, 255, 50);

    noFill();
    stroke(NEON_CYAN); 
    strokeWeight(10);
    
    beginShape();
    curveVertex(this.path[0].x, this.path[0].y); 
    for (const point of this.path) {
        curveVertex(point.x, point.y);
    }
    curveVertex(this.path[this.path.length - 1].x, this.path[this.path.length - 1].y);
    endShape();

    stroke(NEON_CYAN_LOW_OPACITY); 
    strokeWeight(15 + sin(frameCount * 0.1) * 5); 
    beginShape();
    curveVertex(this.path[0].x, this.path[0].y); 
    for (const point of this.path) {
        curveVertex(point.x, point.y);
    }
    curveVertex(this.path[this.path.length - 1].x, this.path[this.path.length - 1].y);
    endShape();
};

GameManager.prototype.drawCore = function() {
    const corePos = this.path[this.path.length - 1];
    push();
    translate(corePos.x, corePos.y);
    
    const size = 50;
    fill(0, 50, 50);
    stroke(0, 255, 255);
    strokeWeight(2);
    rectMode(CENTER);
    rect(0, 0, size, size);
    
    if (this.CORE_HEALTH < this.CORE_MAX_HEALTH && frameCount % 10 < 5) {
        fill(255, 0, 0, 100);
        rect(0, 0, size + 5, size + 5);
    }
    
    const hpRatio = this.CORE_HEALTH / this.CORE_MAX_HEALTH;
    const barWidth = 60;
    const barHeight = 8;
    
    fill(255, 0, 0, 150);
    rect(0, 30, barWidth, barHeight); 
    
    fill(0, 255, 0);
    rect(0 - barWidth/2 + (barWidth * hpRatio) / 2, 30, barWidth * hpRatio, barHeight); 
    
    pop();
};

GameManager.prototype.drawPlacementGhost = function() {
    const nodeType = this.placementMode;
    const nodeData = NODE_ATTRIBUTES_REF[nodeType]; 
    
    push();
    translate(mouseX, mouseY);
    
    noFill();
    stroke(nodeData.color[0], nodeData.color[1], nodeData.color[2], 150);
    strokeWeight(2);
    
    beginShape();
    for(let i = 0; i < 360; i += 15) {
        let flicker = map(noise(frameCount * 0.2 + i * 0.1), 0, 1, -8, 8);
        let r = nodeData.range + flicker;
        let x = cos(radians(i)) * r;
        let y = sin(radians(i)) * r;
        vertex(x, y);
    }
    endShape(CLOSE); 
    
    let icon;
    switch (nodeType) {
        case 'Firewall (L4)': icon = this.assets.firewallIcon; break;
        case 'IDS/WAF (L7)': icon = this.assets.wafIcon; break;
        case 'Encryption (Data)': icon = this.assets.encryptionIcon; break;
        case 'Authentication Gate': icon = this.assets.authIcon; break;
    }

    if (icon) {
        imageMode(CENTER);
        tint(255, 150); 
        image(icon, 0, 0, 40, 40);
    }
    
    pop();
};

GameManager.prototype.drawGameOver = function() {
    push();
    rectMode(CORNER);
    fill(0, 0, 0, 220); 
    rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    textAlign(CENTER, CENTER);
    
    const RED_NEON = color(COLOR_NEON_RED); 
    const CYAN_NEON = color(COLOR_NEON_CYAN); 
    const GREEN_NEON = color(COLOR_NEON_GREEN); 
    
    textSize(48);
    fill(RED_NEON);
    text("CYBERSECURITY FAILURE", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
    
    textSize(24);
    fill(CYAN_NEON);
    text(`Wave ${this.WAVE_NUMBER} - Core Data Vault Breached.`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);
    
    textSize(18);
    fill(GREEN_NEON);
    text("Refresh to restart system protocols.", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);

    pop();
};