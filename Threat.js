// Threat.js
export class Threat {
    constructor(path, type, startX, startY, assets) {
        this.path = path;
        this.type = type;
        this.assets = assets;
        this.pathIndex = 0;
        this.pos = createVector(startX, startY);
        // CRITICAL FIX: Ensure the threat starts exactly at the first waypoint's coordinates
        this.pos.x = this.path[0].x;
        this.pos.y = this.path[0].y;
        
        this.statuses = {}; 
        this.renderSize = 35;

        switch (type) {
            case 'Malware':
                this.maxHP = 50; this.baseSpeed = 1.5; this.baseCoreDamage = 1; this.color = color(255, 0, 0); 
                this.icon = this.assets.malwareIcon;
                break;
            case 'Phishing Bot':
                this.maxHP = 70; this.baseSpeed = 0.8; this.baseCoreDamage = 1; this.color = color(255, 255, 0); 
                this.icon = null; 
                break;
            case 'Data Exfil':
                this.maxHP = 100; this.baseSpeed = 1.0; this.baseCoreDamage = 3; this.color = color(0, 255, 255); 
                this.icon = this.assets.dataExfilIcon;
                break;
            case 'Zero-Day':
                this.maxHP = 200; this.baseSpeed = 1.2; this.baseCoreDamage = 5; this.color = color(255, 165, 0); 
                this.icon = null; 
                break;
        }

        this.currentHP = this.maxHP;
        this.currentSpeed = this.baseSpeed;
        this.coreDamage = this.baseCoreDamage;
    }

    move() {
        if (this.pathIndex >= this.path.length) {
            return true; // Reached the end
        }
        
        let effectiveSpeed = this.baseSpeed;
        if (this.hasStatus('SLOWED')) {
            effectiveSpeed *= 0.5;
        }
        
        for (const status in this.statuses) {
            this.statuses[status]--;
            if (this.statuses[status] <= 0) {
                delete this.statuses[status];
            }
        }
        
        // --- START OF CRITICAL MOVEMENT FIX ---
        
        let nextWaypoint = this.path[this.pathIndex];
        let target = createVector(nextWaypoint.x, nextWaypoint.y);
        
        // Use p5.Vector.sub() method to calculate direction without modifying the waypoint (target)
        let direction = p5.Vector.sub(target, this.pos);
        let distance = direction.mag();

        if (distance < effectiveSpeed) {
            // Reached the waypoint, snap to target and move to next index
            this.pos.set(target);
            this.pathIndex++;
        } else {
            // Move toward the waypoint
            direction.normalize().mult(effectiveSpeed);
            this.pos.add(direction);
        }
        
        // --- END OF CRITICAL MOVEMENT FIX ---

        return false;
    }

    takeDamage(amount) {
        this.currentHP -= amount;
        return this.currentHP <= 0;
    }
    
    applyStatus(status, duration) {
        this.statuses[status] = duration;
    }

    hasStatus(status) {
        return this.statuses.hasOwnProperty(status) && this.statuses[status] > 0;
    }

    render() {
        push();
        translate(this.pos.x, this.pos.y);
        
        // 1. Draw Icon
        if (this.icon) {
            imageMode(CENTER);
            image(this.icon, 0, 0, this.renderSize, this.renderSize);
        } else {
            fill(this.color);
            rectMode(CENTER);
            rect(0, 0, this.renderSize * 0.7, this.renderSize * 0.7);
        }
        
        // 2. CYBERPUNK Status Effect Visuals (Digital Lag/Ghosting)
        if (this.hasStatus('SLOWED')) {
            noFill();
            stroke(255, 0, 0, 100);
            ellipse(3, 0, this.renderSize); 
            stroke(0, 100, 255, 100);
            ellipse(-3, 0, this.renderSize); 
            
            stroke(0, 255, 255, 150);
            strokeWeight(3);
            ellipse(0, 0, this.renderSize + sin(frameCount * 0.5) * 2);
        }
        
        // 3. Draw HP bar
        let hpWidth = 25;
        let hpHeight = 4;
        let hpRatio = this.currentHP / this.maxHP;
        fill(255);
        rect(-hpWidth/2, -this.renderSize * 0.75, hpWidth, hpHeight);
        fill(0, 255, 0);
        rect(-hpWidth/2, -this.renderSize * 0.75, hpWidth * hpRatio, hpHeight);
        
        pop();
    }
}