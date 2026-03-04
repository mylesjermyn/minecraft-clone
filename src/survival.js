export class Survival {
  constructor() {
    this.maxHealth = 20;
    this.maxHunger = 20;
    this.health = this.maxHealth;
    this.hunger = this.maxHunger;
    this.isDead = false;

    this._hungerTimer = 0;
    this._regenTimer = 0;
    this._starvationTimer = 0;
  }

  update(dt) {
    if (this.isDead) return;

    // Hunger drains 1 point per 60 seconds
    this._hungerTimer += dt;
    if (this._hungerTimer >= 60) {
      this._hungerTimer -= 60;
      this.hunger = Math.max(0, this.hunger - 1);
    }

    // Regen 1 HP per 4 seconds when hunger >= 18
    if (this.hunger >= 18 && this.health < this.maxHealth) {
      this._regenTimer += dt;
      if (this._regenTimer >= 4) {
        this._regenTimer -= 4;
        this.health = Math.min(this.maxHealth, this.health + 1);
      }
    } else {
      this._regenTimer = 0;
    }

    // Starvation damage when hunger = 0
    if (this.hunger === 0) {
      this._starvationTimer += dt;
      if (this._starvationTimer >= 4) {
        this._starvationTimer -= 4;
        this.takeDamage(1);
      }
    } else {
      this._starvationTimer = 0;
    }
  }

  takeDamage(amount) {
    if (this.isDead) return;
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.isDead = true;
    }
  }

  applyFallDamage(fallDistance) {
    if (fallDistance > 3) {
      const damage = Math.floor(fallDistance - 3);
      this.takeDamage(damage);
    }
  }

  eat(amount) {
    this.hunger = Math.min(this.maxHunger, this.hunger + amount);
  }

  respawn() {
    this.health = this.maxHealth;
    this.hunger = this.maxHunger;
    this.isDead = false;
    this._hungerTimer = 0;
    this._regenTimer = 0;
    this._starvationTimer = 0;
  }
}
