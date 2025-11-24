// DefenseNode.js
const NODE_ATTRIBUTES = {
    'Firewall (L4)': { cost: 100, range: 150, cooldown: 30, damage: 5, color: [0, 255, 255] },
    'IDS/WAF (L7)': { cost: 150, range: 100, cooldown: 15, damage: 30, color: [0, 255, 0] },
    'Encryption (Data)': { cost: 200, range: 250, cooldown: 1, damage: 0, color: [255, 0, 255] },
    'Authentication Gate': { cost: 250, range: 200, cooldown: 60, damage: 9999, color: [255, 255, 0] }
};

export class DefenseNode {
    constructor(x, y, type, assets) {
        this.pos = createVector(x, y);
        this.type = type;
        this.assets = assets;
        this.iconSize = 40;
        
        Object.assign(this, NODE_ATTRIBUTES[type]);
        this.lastAttackTime = 0;
        
        switch (type) {
            case 'Firewall (L4)': this.icon = this.assets.firewallIcon; break;
            case 'IDS/WAF (L7)': this.icon = this.assets.wafIcon; break;
            case 'Encryption (Data)': this.icon = this.assets.encryptionIcon; break;
            case 'Authentication Gate': this.icon = this.assets.authIcon; break;
        }
    }

    findTargets(threats) {
        return threats.filter(threat => {
            let dist = p5.Vector.dist(this.pos, threat.pos);
            return dist < this.range;
        });
    }

    attemptAttack(threats) {
        const targets = this.findTargets(threats);
        if (targets.length === 0 || this.type === 'Encryption (Data)') return null; 

        if (frameCount - this.lastAttackTime < this.cooldown) {
            return null;
        }

        this.lastAttackTime = frameCount;
        let effects = [];
        
        if (this.type === 'IDS/WAF (L7)') {
            const vulnerableTargets = targets.filter(t => ['Malware', 'Phishing Bot'].includes(t.type));
            if (vulnerableTargets.length > 0) {
                const primaryTarget = vulnerableTargets.sort((a, b) => 
                    p5.Vector.dist(this.pos, a.pos) - p5.Vector.dist(this.pos, b.pos)
                )[0];
                effects.push({ threat: primaryTarget, damage: this.damage, type: 'laser' });
            }
        } else if (this.type === 'Firewall (L4)') {
            effects = targets.map(target => {
                target.applyStatus('SLOWED', 180);
                return { threat: target, damage: this.damage, type: 'pulse' };
            });
        } else if (this.type === 'Authentication Gate') {
            const phishingTarget = targets.find(t => t.type === 'Phishing Bot');
            if (phishingTarget) {
                effects.push({ threat: phishingTarget, damage: this.damage, type: 'auth_kill' }); 
            }
        }
        
        return effects.length > 0 ? { node: this, effects: effects } : null;
    }

    render() {
        push();
        translate(this.pos.x, this.pos.y);
        
        // 1. Draw Range Indicator (Subtle Cyan Glow)
        noFill();
        stroke(this.color[0], this.color[1], this.color[2], 80);
        strokeWeight(1);
        ellipse(0, 0, this.range * 2);
        
        // CYBERPUNK: Draw noisy, unstable range boundary
        stroke(this.color[0], this.color[1], this.color[2], 150);
        strokeWeight(2);
        beginShape();
        for(let i = 0; i < 360; i += 15) {
            let flicker = map(noise(frameCount * 0.2 + i * 0.1), 0, 1, -8, 8);
            let r = this.range + flicker;
            let x = cos(radians(i)) * r;
            let y = sin(radians(i)) * r;
            vertex(x, y);
        }
        endShape(CLOSE); 
        
        // 2. Draw Node Icon (PNG)
        if (this.icon) {
            imageMode(CENTER);
            image(this.icon, 0, 0, this.iconSize, this.iconSize);
        }

        // 3. Special Visual: Encryption Pulsing Field
        if (this.type === 'Encryption (Data)') {
            let alpha = map(sin(frameCount * 0.05), -1, 1, 30, 100); 
            fill(this.color[0], this.color[1], this.color[2], alpha);
            noStroke();
            ellipse(0, 0, this.range * 2 - 10);
        }

        pop();
    }
}