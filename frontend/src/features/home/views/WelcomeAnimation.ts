// features/home/animation/HomeAnimation.ts

export class HomeAnimation {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private animationId: number = 0;

  private ball = {
    x: 0,
    y: 0,
    dx: 3,
    dy: 2.5,
    size: 0,
    trail: [] as Array<{ x: number; y: number; alpha: number }>,
  };
  private paddle1 = { x: 0, y: 0, width: 0, height: 0, speed: 3.5, targetY: 0 };
  private paddle2 = { x: 0, y: 0, width: 0, height: 0, speed: 3.5, targetY: 0 };
  private particles: Array<{
    x: number;
    y: number;
    dx: number;
    dy: number;
    life: number;
    maxLife: number;
  }> = [];
  private score = { left: 0, right: 0 };
  private gameSpeed = 2;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.resize = this.resize.bind(this);
    this.animate = this.animate.bind(this);
  }

  private createParticles(x: number, y: number) {
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x,
        y,
        dx: (Math.random() - 0.5) * 6,
        dy: (Math.random() - 0.5) * 6,
        life: 30,
        maxLife: 30,
      });
    }
  }

  private animate() {
    if (!this.ctx) return;
    const canvas = this.canvas;
    this.ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    this.ctx.fillRect(0, 0, canvas.width, canvas.height);

    this.ball.x += this.ball.dx * this.gameSpeed;
    this.ball.y += this.ball.dy * this.gameSpeed;
    this.ball.trail.push({ x: this.ball.x, y: this.ball.y, alpha: 1.0 });
    if (this.ball.trail.length > 15) this.ball.trail.shift();
    if (
      this.ball.y <= this.ball.size ||
      this.ball.y >= canvas.height - this.ball.size
    ) {
      this.ball.dy = -this.ball.dy;
      this.createParticles(this.ball.x, this.ball.y);
    }

    this.paddle1.targetY =
      this.ball.y - this.paddle1.height / 2 + Math.sin(Date.now() * 0.001) * 30;
    this.paddle2.targetY =
      this.ball.y -
      this.paddle2.height / 2 +
      Math.cos(Date.now() * 0.0015) * 25;

    const lerp = 0.03;
    this.paddle1.y += (this.paddle1.targetY - this.paddle1.y) * lerp;
    this.paddle2.y += (this.paddle2.targetY - this.paddle2.y) * lerp;

    // Collisions paddles
    if (
      this.ball.x - this.ball.size <= this.paddle1.x + this.paddle1.width &&
      this.ball.y >= this.paddle1.y &&
      this.ball.y <= this.paddle1.y + this.paddle1.height &&
      this.ball.dx < 0
    ) {
      this.ball.dx = -this.ball.dx * 1.02;
      this.ball.dy += (Math.random() - 0.5) * 2;
      this.createParticles(this.ball.x, this.ball.y);
      this.gameSpeed = Math.min(this.gameSpeed * 1.005, 1.5);
    }

    if (
      this.ball.x + this.ball.size >= this.paddle2.x &&
      this.ball.y >= this.paddle2.y &&
      this.ball.y <= this.paddle2.y + this.paddle2.height &&
      this.ball.dx > 0
    ) {
      this.ball.dx = -this.ball.dx * 1.02;
      this.ball.dy += (Math.random() - 0.5) * 2;
      this.createParticles(this.ball.x, this.ball.y);
      this.gameSpeed = Math.min(this.gameSpeed * 1.005, 1.5);
    }

    // But marqué
    if (
      this.ball.x < -this.ball.size ||
      this.ball.x > canvas.width + this.ball.size
    ) {
      if (this.ball.x < 0) this.score.right++;
      else this.score.left++;

      this.ball.x = canvas.width / 2;
      this.ball.y = canvas.height / 2;
      this.ball.dx =
        (Math.random() > 0.5 ? 3 : -3) * (0.8 + Math.random() * 0.4);
      this.ball.dy = (Math.random() - 0.5) * 4;
      this.ball.trail = [];
      this.gameSpeed = 1;
    }

    this.paddle1.y = Math.max(
      0,
      Math.min(canvas.height - this.paddle1.height, this.paddle1.y)
    );
    this.paddle2.y = Math.max(
      0,
      Math.min(canvas.height - this.paddle2.height, this.paddle2.y)
    );

    this.particles = this.particles.filter((p) => {
      p.x += p.dx;
      p.y += p.dy;
      p.dx *= 0.98;
      p.dy *= 0.98;
      p.life--;
      return p.life > 0;
    });

    this.ctx.save();

    // Paddles arrondis et rose néon
    this.ctx.shadowColor = "#ff00ff";
    this.ctx.shadowBlur = 18;
    this.ctx.fillStyle = "#ff00ff";
    this.ctx.beginPath();
    this.ctx.moveTo(this.paddle1.x + 4, this.paddle1.y);
    this.ctx.lineTo(this.paddle1.x + this.paddle1.width - 4, this.paddle1.y);
    this.ctx.quadraticCurveTo(
      this.paddle1.x + this.paddle1.width,
      this.paddle1.y,
      this.paddle1.x + this.paddle1.width,
      this.paddle1.y + 4
    );
    this.ctx.lineTo(
      this.paddle1.x + this.paddle1.width,
      this.paddle1.y + this.paddle1.height - 4
    );
    this.ctx.quadraticCurveTo(
      this.paddle1.x + this.paddle1.width,
      this.paddle1.y + this.paddle1.height,
      this.paddle1.x + this.paddle1.width - 4,
      this.paddle1.y + this.paddle1.height
    );
    this.ctx.lineTo(this.paddle1.x + 4, this.paddle1.y + this.paddle1.height);
    this.ctx.quadraticCurveTo(
      this.paddle1.x,
      this.paddle1.y + this.paddle1.height,
      this.paddle1.x,
      this.paddle1.y + this.paddle1.height - 4
    );
    this.ctx.lineTo(this.paddle1.x, this.paddle1.y + 4);
    this.ctx.quadraticCurveTo(
      this.paddle1.x,
      this.paddle1.y,
      this.paddle1.x + 4,
      this.paddle1.y
    );
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.beginPath();
    this.ctx.moveTo(this.paddle2.x + 4, this.paddle2.y);
    this.ctx.lineTo(this.paddle2.x + this.paddle2.width - 4, this.paddle2.y);
    this.ctx.quadraticCurveTo(
      this.paddle2.x + this.paddle2.width,
      this.paddle2.y,
      this.paddle2.x + this.paddle2.width,
      this.paddle2.y + 4
    );
    this.ctx.lineTo(
      this.paddle2.x + this.paddle2.width,
      this.paddle2.y + this.paddle2.height - 4
    );
    this.ctx.quadraticCurveTo(
      this.paddle2.x + this.paddle2.width,
      this.paddle2.y + this.paddle2.height,
      this.paddle2.x + this.paddle2.width - 4,
      this.paddle2.y + this.paddle2.height
    );
    this.ctx.lineTo(this.paddle2.x + 4, this.paddle2.y + this.paddle2.height);
    this.ctx.quadraticCurveTo(
      this.paddle2.x,
      this.paddle2.y + this.paddle2.height,
      this.paddle2.x,
      this.paddle2.y + this.paddle2.height - 4
    );
    this.ctx.lineTo(this.paddle2.x, this.paddle2.y + 4);
    this.ctx.quadraticCurveTo(
      this.paddle2.x,
      this.paddle2.y,
      this.paddle2.x + 4,
      this.paddle2.y
    );
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.fillStyle = "#00ffff";
    this.ctx.shadowBlur = 20;
    this.ctx.beginPath();
    this.ctx.arc(this.ball.x, this.ball.y, this.ball.size, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.shadowBlur = 5;
    this.particles.forEach((p) => {
      const alpha = p.life / p.maxLife;
      this.ctx!.fillStyle = `rgba(0, 255, 255, ${alpha})`;
      this.ctx!.beginPath();
      this.ctx!.arc(p.x, p.y, 2, 0, Math.PI * 2);
      this.ctx!.fill();
    });

    this.ctx.shadowBlur = 10;
    this.ctx.strokeStyle = "#ff00ff";
    this.ctx.lineWidth = 2;
    this.ctx.globalAlpha = 0.3 + Math.sin(Date.now() * 0.003) * 0.2;
    this.ctx.setLineDash([20, 20]);
    this.ctx.lineDashOffset = Date.now() * 0.1;
    this.ctx.beginPath();
    this.ctx.moveTo(this.canvas.width / 2, 0);
    this.ctx.lineTo(this.canvas.width / 2, this.canvas.height);
    this.ctx.stroke();

    this.ctx.restore();
    this.animationId = requestAnimationFrame(this.animate);
  }

  private resize() {
    this.canvas.width = window.innerWidth;
    // Récupère la hauteur du header
    let headerHeight = 120;
    const header = document.querySelector(".header");
    if (header) {
      headerHeight = (header as HTMLElement).offsetHeight;
    }
    this.canvas.height = window.innerHeight - headerHeight;
    this.canvas.style.position = "absolute";
    this.canvas.style.top = `${headerHeight}px`;

    // Responsive sizes
    const w = this.canvas.width;
    const h = this.canvas.height;
    // Paddles
    this.paddle1.width = Math.max(12, Math.round(w * 0.012));
    this.paddle1.height = Math.max(80, Math.round(h * 0.18));
    this.paddle1.x = Math.max(20, Math.round(w * 0.02));
    this.paddle1.speed = Math.max(2.5, w * 0.003);

    this.paddle2.width = this.paddle1.width;
    this.paddle2.height = this.paddle1.height;
    this.paddle2.x = w - this.paddle2.width - this.paddle1.x;
    this.paddle2.speed = this.paddle1.speed;

    // Ball
    this.ball.size = Math.max(4, Math.round(w * 0.012));
    // Réinitialise la direction si la balle est au centre (nouvelle partie ou resize)
    if (this.ball.x === 0 && this.ball.y === 0) {
      this.ball.x = w / 2;
      this.ball.y = h / 2;
      this.ball.dx =
        (Math.random() > 0.5 ? 3 : -3) * (0.8 + Math.random() * 0.4);
      this.ball.dy = (Math.random() - 0.5) * 4;
    }
  }

  public start() {
    this.ctx = this.canvas.getContext("2d");
    if (!this.ctx) return;

    this.resize();
    // Centrage paddles
    this.paddle1.y = this.canvas.height / 2 - this.paddle1.height / 2;
    this.paddle2.y = this.canvas.height / 2 - this.paddle2.height / 2;
    // Ball au centre
    this.ball.x = this.canvas.width / 2;
    this.ball.y = this.canvas.height / 2;

    window.addEventListener("resize", () => {
      this.resize();
      // Recentrer paddles et balle après resize
      this.paddle1.y = this.canvas.height / 2 - this.paddle1.height / 2;
      this.paddle2.y = this.canvas.height / 2 - this.paddle2.height / 2;
      this.ball.x = this.canvas.width / 2;
      this.ball.y = this.canvas.height / 2;
    });
    this.animate();
  }

  public stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = 0;
    }
    window.removeEventListener("resize", this.resize);
  }
}
