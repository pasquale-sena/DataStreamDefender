// GameManager.js (FINAL FIX: Drawing methods moved inside the class)
import { Threat } from './Threat.js';
import { DefenseNode } from './DefenseNode.js';

const NODE_ATTRIBUTES = {
    'Firewall (L4)': { cost: 100 },
    'IDS/WAF (L7)': { cost: 150 },
    'Encryption (Data)': { cost: 200 },
    'Authentication Gate': { cost: 250 }
};

const THREAT_INSTRUCTIONS = {
    'Malware': {
        name: "Malware Attack (Virus/Trojan)",
        context: "A harmful payload designed to disrupt system operations. It uses network and application layer weaknesses.",
        defense: "Best countered by **Firewalls (L4)** for slowing, and **IDS/WAF (L7)** for precise, high-damage detection."
    },
    'Phishing Bot': {
        name: "Phishing Bot (Social Engineering)",
        context: "Threat attempting to impersonate a legitimate user or entity to steal credentials.",
        defense: "Highly vulnerable to the **Authentication Gate (IAM)** which instantly verifies and terminates the identity attack."
    },
    'Data Exfil': {
        name: "Data Exfiltration (Theft)",
        context: "A process where sensitive data is illegally copied or transferred out of the system.",
        defense: "Cannot be effectively destroyed by defenses, but its impact is mitigated by **Encryption (Data)**, which reduces the damage payload."
    },
    'Zero-Day': {
        name: "Zero-Day Exploit (Unknown Vulnerability)",
        context: "A high-HP threat using an attack vector with no known signature or patch. Requires layered force.",
        defense: "Requires concentrated fire from ALL available defenses. Use slow effects to maximize exposure time to high-damage nodes."
    }
};

export class GameManager {
    constructor(canvasWidth, canvasHeight, assets) {
        this.width = canvasWidth;
        this.height = canvasHeight;
        this.assets = assets; 
        
        this.activeThreats = [];
        this.placedNodes = [];
        this.VFX = []; 
        
        this.BUDGET = 1000;
        this.CORE_MAX_HEALTH = 10;
        this.CORE_HEALTH = this.CORE_MAX_HEALTH;
        this.WAVE_NUMBER = 0;
        
        this.GAME_MODE = 'WAVE_SETUP';
        this.placementMode = null; 
        
        this.isPaused = false;
        this.observedThreats = new Set();
        this.activeInstruction = null;
        this.spawnQueue = [];
        this.spawnIndex = 0;
        this.nextSpawnTime = 0;
        this.isSpawning = false;

        this.path = this.generatePath();
        this.waveData = this.defineWaves();
        
        this.ui = {
            budget: document.getElementById('budget-display'),
            coreHP: document.getElementById('core-hp-display'),
            wave: document.getElementById('wave-display')
        };
        this.updateUI(); 
    }

    // --- Core Logic Methods (Must be defined first) ---

    updateUI() { 
        this.ui.budget.textContent = this.BUDGET;
        this.ui.coreHP.textContent = `${this.CORE_HEALTH} / ${this.CORE_MAX_HEALTH}`;
        this.ui.wave.textContent = this.WAVE_NUMBER;
    }

    update() {
        if (this.GAME_MODE !== 'WAVE_ACTIVE' && this.GAME_MODE !== 'WAVE_SETUP' || this.isPaused) return; 

        // Check and apply instructional pause after delay
        if (this.activeInstruction && !this.activeInstruction.paused && frameCount >= this.activeInstruction.pauseTime) {
            this.isPaused = true;
            this.activeInstruction.paused = true; 
        }

        if (this.GAME_MODE === 'WAVE_ACTIVE' && this.spawnIndex < this.spawnQueue.length) {
             this.spawnThreatsLoop(); 
        }

        this.handlePassiveEffects();

        for (let i = this.activeThreats.length - 1; i >= 0; i--) {
            const threat = this.activeThreats[i];
            const reachedEnd = threat.move();
            
            if (reachedEnd) {
                this.takeCoreDamage(threat.coreDamage);
                this.activeThreats.splice(i, 1);
            } else if (threat.currentHP <= 0) {
                 this.BUDGET += 50;
                this.activeThreats.splice(i, 1);
            }
        }
        
        for (const node of this.placedNodes) {
            const attackResult = node.attemptAttack(this.activeThreats);
            if (attackResult) {
                this.handleAttackEffects(attackResult);
            }
        }
        
        if (this.activeThreats.length === 0 && this.spawnIndex >= this.spawnQueue.length && this.GAME_MODE === 'WAVE_ACTIVE') {
            this.endWave();
        }
        
        this.updateUI();
    }
    
    render() {
        this.drawPath();
        this.placedNodes.forEach(node => node.render());
        this.activeThreats.forEach(threat => threat.render());
        
        if (this.placementMode) {
            this.drawPlacementGhost();
        }
        this.drawCore();
        
        if (this.GAME_MODE === 'GAME_OVER') {
            this.drawGameOver();
        }
    }

    // --- Game Logic and Utility Methods ---

    generatePath() {
        return [
            { x: 0, y: this.height * 0.2 },
            { x: this.width * 0.3, y: this.height * 0.2 },
            { x: this.width * 0.3, y: this.height * 0.7 },
            { x: this.width * 0.8, y: this.height * 0.7 },
            { x: this.width * 0.95, y: this.height * 0.7 }
        ];
    }
    
    defineWaves() {
        return [
            [{ type: 'Malware', count: 10, delay: 60 }], 
            [{ type: 'Malware', count: 5, delay: 45 }, { type: 'Phishing Bot', count: 5, delay: 60 }],
            [{ type: 'Malware', count: 8, delay: 30 }, { type: 'Data Exfil', count: 5, delay: 90 }],
            [{ type: 'Malware', count: 10, delay: 30 }, { type: 'Phishing Bot', count: 5, delay: 45 }, { type: 'Data Exfil', count: 5, delay: 60 }],
            [{ type: 'Zero-Day', count: 1, delay: 180 }, { type: 'Malware', count: 15, delay: 20 }],
        ];
    }

    buildSpawnQueue(waveConfig) {
        this.spawnQueue = [];
        for (const group of waveConfig) {
            for (let i = 0; i < group.count; i++) {
                this.spawnQueue.push({ type: group.type, delay: group.delay });
            }
        }
    }

    spawnThreatsLoop() {
        if (this.isPaused || this.spawnIndex >= this.spawnQueue.length) {
            this.isSpawning = false; 
            return;
        }
        
        if (frameCount < this.nextSpawnTime) {
            this.isSpawning = true; 
            return;
        }

        const item = this.spawnQueue[this.spawnIndex];
        const startX = this.path[0].x;
        const startY = this.path[0].y;
        
        // EDUCATIONAL PAUSE CHECK
        if (!this.observedThreats.has(item.type)) {
            this.observedThreats.add(item.type);
            const threat = new Threat(this.path, item.type, startX, startY, this.assets);
            this.activeThreats.push(threat);
            
            this.activeInstruction = {
                threat: threat,
                info: THREAT_INSTRUCTIONS[item.type],
                pauseTime: frameCount + 120, // Pause happens 2 seconds later
                paused: false
            };
            this.spawnIndex++;
            this.isSpawning = false; 
            return;
        }

        // Standard spawn
        const threat = new Threat(this.path, item.type, startX, startY, this.assets);
        this.activeThreats.push(threat);
        
        this.nextSpawnTime = frameCount + item.delay;
        this.spawnIndex++;
        this.isSpawning = false; 
    }

    handlePassiveEffects() {
        const encryptionNodes = this.placedNodes.filter(n => n.type === 'Encryption (Data)');

        for (const threat of this.activeThreats) {
            if (threat.type === 'Data Exfil') {
                let insideEncryptionZone = false;
                
                for (const node of encryptionNodes) {
                    const dist = p5.Vector.dist(node.pos, threat.pos);
                    if (dist < node.range) {
                        insideEncryptionZone = true;
                        break; 
                    }
                }

                if (insideEncryptionZone) {
                    threat.coreDamage = Math.max(1, Math.round(threat.baseCoreDamage * 0.3)); 
                } else {
                    threat.coreDamage = threat.baseCoreDamage;
                }
            }
        }
    }

    handleAttackEffects(attackResult) {
        for (const effect of attackResult.effects) {
            const threat = effect.threat;
            
            if (effect.damage > 0) {
                threat.takeDamage(effect.damage);
                
                if (effect.type === 'laser') {
                    this.VFX.push({ 
                        pos: effect.threat.pos.copy(), type: 'laser', maxLifespan: 15, lifespan: 15,
                        startPos: attackResult.node.pos.copy() 
                    });
                } else if (effect.type === 'pulse') {
                    this.VFX.push({ 
                        pos: attackResult.node.pos.copy(), type: 'pulse', maxLifespan: 20, lifespan: 20,
                        radius: attackResult.node.range
                    });
                } else if (effect.type === 'auth_kill') {
                    this.VFX.push({ 
                        pos: effect.threat.pos.copy(), type: 'explosion', maxLifespan: 30, lifespan: 30,
                        color: attackResult.node.color 
                    });
                }
            }
        }
    }

    takeCoreDamage(damage) {
        this.CORE_HEALTH -= damage;
        if (this.CORE_HEALTH <= 0) {
            this.CORE_HEALTH = 0;
            this.GAME_MODE = 'GAME_OVER';
        }
    }
    
    placeNode(x, y) {
        if (!this.placementMode) return false;
        
        const nodeType = this.placementMode;
        const cost = NODE_ATTRIBUTES[nodeType].cost;
        
        if (this.BUDGET >= cost) {
            const newNode = new DefenseNode(x, y, nodeType, this.assets);
            this.placedNodes.push(newNode);
            this.BUDGET -= cost;
            this.placementMode = null;
            this.updateUI();
            return true;
        }
        return false;
    }
    
    startWave() {
        if (this.GAME_MODE !== 'WAVE_SETUP' || this.WAVE_NUMBER >= this.waveData.length) return;
        
        this.WAVE_NUMBER++;
        this.GAME_MODE = 'WAVE_ACTIVE';
        this.buildSpawnQueue(this.waveData[this.WAVE_NUMBER - 1]);
        this.spawnIndex = 0;
        this.nextSpawnTime = 0;
    }
    
    resumeSpawning() {
        this.isPaused = false;
        this.activeInstruction = null;
        this.nextSpawnTime = frameCount + 30; 
    }

    endWave() {
        this.BUDGET += 200; 
        this.updateUI();
        this.isPaused = true; 
        window.showWaveCompleteModal(this.WAVE_NUMBER);
    }
    
    // --- Drawing Helpers (MOVED FROM SKETCH.JS) ---
    // Note: These methods use the global p5.js functions (fill, rect, etc.) directly.
    
    drawPath() {
        const COLOR_NEON_CYAN = '#00ffff'; // Define colors locally for safety
        const NEON_CYAN = color(COLOR_NEON_CYAN);
        const NEON_CYAN_LOW_OPACITY = color(0, 255, 255, 50);

        if (!this.path || this.path.length < 2) return;

        // 1. Draw the pulsating neon glow layer
        noFill();
        stroke(NEON_CYAN_LOW_OPACITY); 
        strokeWeight(15 + sin(frameCount * 0.1) * 5); 
        
        beginShape();
        // Use standard vertices for stability (bypassing curveVertex issues)
        for (const point of this.path) {
            vertex(point.x, point.y);
        }
        endShape();

        // 2. Draw the inner solid path layer
        stroke(NEON_CYAN); 
        strokeWeight(10);
        
        beginShape();
        for (const point of this.path) {
            vertex(point.x, point.y);
        }
        endShape();
    }

    drawCore() {
        const corePos = this.path[this.path.length - 1];
        const COLOR_NEON_RED = '#ff073a'; // Define color locally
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
    }

    drawPlacementGhost() {
        const NODE_ATTRIBUTES_REF = {
            'Firewall (L4)': { range: 150, color: [0, 255, 255] },
            'IDS/WAF (L7)': { range: 100, color: [0, 255, 0] },
            'Encryption (Data)': { range: 250, color: [255, 0, 255] },
            'Authentication Gate': { range: 200, color: [255, 255, 0] }
        };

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
    }

    drawGameOver() {
        const COLOR_NEON_RED = '#ff073a';
        const COLOR_NEON_CYAN = '#00ffff';
        const COLOR_NEON_GREEN = '#39ff14';
        
        const RED_NEON = color(COLOR_NEON_RED); 
        const CYAN_NEON = color(COLOR_NEON_CYAN); 
        const GREEN_NEON = color(COLOR_NEON_GREEN); 
        
        push();
        rectMode(CORNER);
        fill(0, 0, 0, 220); 
        rect(0, 0, this.width, this.height);
        
        textAlign(CENTER, CENTER);
        
        textSize(48);
        fill(RED_NEON);
        text("CYBERSECURITY FAILURE", this.width / 2, this.height / 2 - 40);
        
        textSize(24);
        fill(CYAN_NEON);
        text(`Wave ${this.WAVE_NUMBER} - Core Data Vault Breached.`, this.width / 2, this.height / 2 + 10);
        
        textSize(18);
        fill(GREEN_NEON);
        text("Refresh to restart system protocols.", this.width / 2, this.height / 2 + 50);

        pop();
    }
}