class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.14,
    delay = 0
  ): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump(isTall = false): void {
    const base = isTall ? 185 : 250;
    this.tone(base, base * 2.1, 0.14, 'triangle', 0.14);
  }

  public playDoubleJump(): void {
    this.tone(380, 680, 0.11, 'sine', 0.13);
    this.tone(540, 880, 0.12, 'triangle', 0.11, 0.04);
  }

  public playStep(sprinting: boolean, giant = false): void {
    if (giant) {
      this.tone(72, 36, 0.09, 'triangle', 0.12);
      return;
    }
    this.tone(sprinting ? 135 : 105, 65, 0.04, 'sine', sprinting ? 0.05 : 0.03);
  }

  public playThrow(style: 'semicolon' | 'bracket' | 'coffee' | 'error_404'): void {
    if (style === 'coffee') {
      this.tone(280, 140, 0.13, 'sawtooth', 0.1);
    } else if (style === 'semicolon') {
      this.tone(620, 340, 0.08, 'square', 0.07);
    } else if (style === 'error_404') {
      this.tone(760, 290, 0.09, 'sawtooth', 0.09);
    } else {
      this.tone(480, 260, 0.1, 'triangle', 0.11);
    }
  }

  public playHolyCrosses(): void {
    // Church organ chord chime
    this.tone(523.25, 523.25, 0.45, 'triangle', 0.12, 0);
    this.tone(659.25, 659.25, 0.45, 'sine', 0.11, 0.03);
    this.tone(783.99, 783.99, 0.45, 'triangle', 0.11, 0.06);
    this.tone(1046.5, 1046.5, 0.55, 'sine', 0.1, 0.09);
  }

  public playInvincible(): void {
    this.tone(440, 880, 0.16, 'sine', 0.14, 0);
    this.tone(660, 1180, 0.22, 'triangle', 0.12, 0.07);
  }

  public playTitanGrow(): void {
    this.tone(95, 220, 0.36, 'sawtooth', 0.14, 0);
    this.tone(65, 130, 0.42, 'triangle', 0.16, 0.04);
  }

  public playUnlockAbility(): void {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.01, 0.18, 'triangle', 0.14, idx * 0.08);
    });
  }

  public playStomp(): void {
    this.tone(180, 520, 0.12, 'square', 0.13);
    this.tone(420, 120, 0.1, 'triangle', 0.14, 0.03);
  }

  public playEnemyHit(): void {
    this.tone(360, 160, 0.09, 'square', 0.1);
  }

  public playPlayerHurt(): void {
    this.tone(240, 75, 0.24, 'sawtooth', 0.18);
    this.tone(180, 55, 0.28, 'square', 0.12, 0.04);
  }

  public playPickup(): void {
    this.tone(523.25, 659.25, 0.1, 'sine', 0.13);
    this.tone(659.25, 1046.5, 0.16, 'triangle', 0.13, 0.08);
  }

  public playCheckpoint(): void {
    this.tone(440, 440, 0.08, 'triangle', 0.12);
    this.tone(554.37, 554.37, 0.08, 'triangle', 0.12, 0.08);
    this.tone(659.25, 880, 0.18, 'triangle', 0.14, 0.16);
  }

  public playBossAlert(): void {
    this.tone(220, 440, 0.2, 'sawtooth', 0.14);
    this.tone(220, 440, 0.2, 'sawtooth', 0.14, 0.25);
    this.tone(165, 110, 0.35, 'square', 0.16, 0.5);
  }

  public playBossSlam(): void {
    this.tone(140, 42, 0.28, 'sawtooth', 0.18);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.02, 0.22, 'triangle', 0.15, idx * 0.11);
    });
  }

  public playGameOver(): void {
    const notes = [330, 293.66, 261.63, 196];
    notes.forEach((n, idx) => {
      this.tone(n, n * 0.94, 0.24, 'sawtooth', 0.11, idx * 0.15);
    });
  }

  public playEnemyShoot(): void {
    this.tone(540, 220, 0.09, 'square', 0.07);
  }

  public playBossGunshot(): void {
    this.tone(420, 95, 0.09, 'sawtooth', 0.14);
    this.tone(180, 55, 0.11, 'square', 0.11, 0.01);
  }

  public playBossSpinStart(): void {
    this.tone(220, 740, 0.34, 'sawtooth', 0.14, 0);
    this.tone(330, 980, 0.36, 'triangle', 0.11, 0.05);
  }

  public playRevive(): void {
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.02, 0.16, 'triangle', 0.14, idx * 0.07);
    });
  }

  public playMeleeSlash(): void {
    this.tone(540, 140, 0.09, 'sawtooth', 0.11);
    this.tone(310, 95, 0.08, 'triangle', 0.08, 0.02);
  }

  public playAirDash(): void {
    this.tone(240, 740, 0.14, 'sawtooth', 0.12);
    this.tone(420, 920, 0.12, 'sine', 0.09, 0.02);
  }

  public playWallBreak(): void {
    this.tone(180, 48, 0.24, 'sawtooth', 0.18);
    this.tone(460, 110, 0.18, 'square', 0.12, 0.03);
  }

  public playChestOpen(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.01, 0.14, 'triangle', 0.13, idx * 0.06);
    });
  }

  public playSpellCast(): void {
    this.tone(330, 880, 0.18, 'sine', 0.13);
    this.tone(554.37, 1108.73, 0.2, 'triangle', 0.11, 0.04);
  }

  public playFastTravel(): void {
    this.tone(280, 980, 0.22, 'sine', 0.13);
    this.tone(420, 1260, 0.22, 'triangle', 0.1, 0.06);
  }

  public playPetAttack(kind: 'kitten' | 'monkey' | 'ai_drone'): void {
    if (kind === 'kitten') {
      this.tone(720, 320, 0.07, 'sawtooth', 0.06);
    } else if (kind === 'monkey') {
      this.tone(240, 110, 0.08, 'triangle', 0.08);
    } else {
      this.tone(640, 980, 0.07, 'sine', 0.06);
    }
  }

  public playPetSpecial(kind: 'kitten' | 'monkey' | 'ai_drone'): void {
    if (kind === 'kitten') {
      this.tone(360, 1080, 0.16, 'triangle', 0.09);
      this.tone(920, 260, 0.18, 'sawtooth', 0.08, 0.14);
    } else if (kind === 'monkey') {
      this.tone(420, 680, 0.07, 'triangle', 0.08, 0);
      this.tone(460, 740, 0.07, 'triangle', 0.08, 0.09);
      this.tone(520, 820, 0.07, 'triangle', 0.08, 0.18);
    } else {
      this.tone(480, 960, 0.12, 'sine', 0.08, 0);
      this.tone(720, 1240, 0.14, 'triangle', 0.07, 0.06);
    }
  }

  public playBouncePad(): void {
    this.tone(240, 760, 0.14, 'sine', 0.14, 0);
    this.tone(420, 1120, 0.12, 'triangle', 0.11, 0.04);
  }

  public playBeamCharge(): void {
    this.tone(180, 620, 0.45, 'sawtooth', 0.11, 0);
    this.tone(260, 880, 0.45, 'sine', 0.1, 0.08);
  }

  public playBinaryBeam(): void {
    this.tone(140, 95, 0.55, 'sawtooth', 0.17, 0);
    this.tone(520, 340, 0.45, 'square', 0.1, 0.02);
    this.tone(860, 480, 0.4, 'sine', 0.08, 0.06);
  }

  public playPrinterJam(): void {
    this.tone(420, 190, 0.08, 'square', 0.08, 0);
    this.tone(680, 310, 0.06, 'sawtooth', 0.06, 0.03);
  }
}

export const soundEngine = new SoundEngine();
