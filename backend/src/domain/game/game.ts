import { PADDLE_SPEED, GOAL_LINE, BALL_RADIUS, GAME_HEIGHT, PADDLE_OFFSET, BALL_INITIAL_SPEED, MAX_SCORE } from '../../shared/gameConstants';
export class Ball {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    initialSpeed: number;

    constructor(x = 400, y = 200, vx = 3, vy = 0, radius = 5, speed = BALL_INITIAL_SPEED) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.radius = radius;
        this.initialSpeed = speed;
    }

    update(width: number, height: number) {
        this.x += this.vx;
        let remainingVy = this.vy;
        let newY = this.y + remainingVy;
        // Collision mur haut
        if (newY - this.radius < GOAL_LINE) {
            // Fraction du tick où la collision a lieu
            const t = (GOAL_LINE + this.radius - this.y) / remainingVy;
            this.y += remainingVy * t;
            this.vy = -this.vy;
            remainingVy = remainingVy * (1 - t);
            this.y += this.vy * (1 - t);
        }
        // Collision mur bas
        else if (newY + this.radius > height - GOAL_LINE) {
            const t = (height - GOAL_LINE - this.radius - this.y) / remainingVy;
            this.y += remainingVy * t;
            this.vy = -this.vy;
            remainingVy = remainingVy * (1 - t);
            this.y += this.vy * (1 - t);
        } else {
            this.y = newY;
        }
    }
}


export class Paddle {
    x: number;
    y: number;
    width: number;
    height: number;
    speed: number;

    constructor(x: number, y: number, width = 10, height = 80, speed = PADDLE_SPEED) { // valeurs alignées sur GAME_CONSTANTS
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height + 5;
        this.speed = speed;
    }
}

export class Player {
    id: string;
    paddle: Paddle;
    score: number = 0;
    constructor(id: string, paddle: Paddle) {
        this.id = id;
        this.paddle = paddle;
    }
}

export class Game {
    ball: Ball;
    players: Player[];
    intervalId: ReturnType<typeof setTimeout> | null = null;
    width: number;
    height: number;
    tickCallbacks: Array<() => void> = [];
    status: 'playing' | 'pause' | 'game_over' = 'playing';
    winner: string | null = null;
    maxScore: number;
    forfeitReason?: string; // Raison de l'abandon
    lastActivity: Map<string, number> = new Map(); // Timestamp de la dernière activité par joueur
    timeoutDuration: number = 30000; // 30 secondes par défaut
    isCleanedUp: boolean = false; // Flag pour éviter le cleanup multiple
    difficulty?: string;

    constructor(
        width = 600,
        height = 400,
        paddleWidth = 10,
        paddleHeight = 80,
        paddleSpeed = PADDLE_SPEED,
        ballSize = 10,
        ballInitialSpeed = BALL_INITIAL_SPEED,
        maxScore = MAX_SCORE,
        playerIds: string[] = ['player1', 'player2'], // IDs des joueurs en paramètre
        difficulty: string = 'medium'
    ) {
        this.width = width;
        this.height = height;
        this.maxScore = maxScore;
        this.difficulty = difficulty;
        // Initialisation aléatoire de la balle :
        const angle = Math.random() * Math.PI / 2 - Math.PI / 4;
        const vx = ballInitialSpeed * (Math.random() < 0.5 ? 1 : -1) * Math.cos(angle);
        const vy = ballInitialSpeed * Math.sin(angle);
        this.ball = new Ball(width / 2, height / 2, vx, vy, ballSize / 2, ballInitialSpeed); // rayon = taille/2
        
        // Créer les joueurs avec les IDs fournis
        // Décoller les paddles des murs verticaux (PADDLE_OFFSET partagé)
        this.players = [
            new Player(playerIds[0] || 'player1', new Paddle(PADDLE_OFFSET, height / 2, paddleWidth, paddleHeight, paddleSpeed)),
            new Player(playerIds[1] || 'player2', new Paddle(width - paddleWidth - PADDLE_OFFSET, height / 2, paddleWidth, paddleHeight, paddleSpeed))
        ];
    }

    handlePlayerMove(playerId: string, direction: 'up' | 'down' | 'stop') {
        const player = this.players.find(p => p.id === playerId);
        if (!player) {
            console.log('playerId not found:', playerId);
            console.warn(`⚠️ Player ${playerId} not found for move command`);
            return;
        }

        if (direction === 'up' || direction === 'down') {
            this.movePaddle(playerId, direction);
        }
    }

    movePaddle(playerId: string, direction: 'up' | 'down') {
        const player = this.players.find(p => p.id === playerId);
        if (!player) {
            console.warn(`⚠️ Player ${playerId} not found for paddle movement`);
            console.warn(`⚠️ Available players: ${this.players.map(p => p.id).join(', ')}`);
            return;
        }
        
        // Mettre à jour l'activité du joueur
        this.updatePlayerActivity(playerId);
        const minY = GOAL_LINE + BALL_RADIUS;
        const maxY = GAME_HEIGHT - GOAL_LINE - BALL_RADIUS - player.paddle.height;
        if (direction === 'up') {
            player.paddle.y = Math.max(minY, player.paddle.y - player.paddle.speed);
        } else if (direction === 'down') {
            player.paddle.y = Math.min(maxY, player.paddle.y + player.paddle.speed);
        }
    }

    // Mettre à jour l'activité d'un joueur
    updatePlayerActivity(playerId: string): void {
        this.lastActivity.set(playerId, Date.now());
    }

    // Vérifier les timeouts
    checkTimeouts(): string[] {
        const now = Date.now();
        const timedOutPlayers: string[] = [];
        
        for (const [playerId, lastActivity] of this.lastActivity) {
            if (now - lastActivity > this.timeoutDuration) {
                timedOutPlayers.push(playerId);
            }
        }
        
        return timedOutPlayers;
    }

    // Définir la durée du timeout
    setTimeoutDuration(duration: number): void {
        this.timeoutDuration = duration;
    }

    start() {
        this.status = 'playing';
        this.winner = null;
        
        // Initialiser l'activité des joueurs
        for (const player of this.players) {
            this.updatePlayerActivity(player.id);
        }
        
        this.intervalId = setInterval(() => {
            if (this.status === 'playing') {
                this.ball.update(this.width, this.height);
                this.checkPaddleCollision();
                this.checkScore();
                // Vérifier les timeouts
                const timedOutPlayers = this.checkTimeouts();
                if (timedOutPlayers.length > 0) { // Le premier joueur qui timeout perd
                    this.forfeit(timedOutPlayers[0], 'timeout');
                }
            }
            this.tickCallbacks.forEach(cb => cb());
            // Arrêter le jeu quand il se termine (sans rappeler stop en boucle)
            if (this.status === 'game_over' && this.intervalId) {
                // console.log(`Game over! Winner: ${this.winner}`);
                console.log('Game state:', this.getGameState());
                clearInterval(this.intervalId);
                this.intervalId = null;
                return; // Sortir du setInterval pour éviter la boucle
            }
        }, 30);
    }

    resetBall() {
        const angle = Math.random() * Math.PI / 2 - Math.PI / 4;
        const speed = BALL_INITIAL_SPEED;
        this.ball.initialSpeed = speed;
        const vx = speed * (Math.random() < 0.5 ? 1 : -1) * Math.cos(angle);
        const vy = speed * Math.sin(angle);
        this.ball.x = this.width / 2;
        this.ball.y = this.height / 2;
        this.ball.vx = vx;
        this.ball.vy = vy;
    }

    checkScore() {
        // Les goals sont maintenant à GOAL_LINE px du bord, paddles décalés
        if (this.ball.x - this.ball.radius <= GOAL_LINE) { // Si la balle sort à gauche (joueur 2 marque)
            console.log(`⚽ Goal! Player[1] scored at (${this.ball.x - this.ball.radius}, ${this.ball.y}) against (${this.players[0].paddle.x + this.players[0].paddle.width}, [${this.players[0].paddle.y}; ${this.players[0].paddle.y + this.players[0].paddle.height}])`);
            this.players[1].score++;
            this.resetBall();
        } else if (this.ball.x + this.ball.radius >= this.width - GOAL_LINE) { // Si la balle sort à droite (joueur 1 marque)
            console.log(`⚽ Goal! Player[0] scored at (${this.ball.x + this.ball.radius}, ${this.ball.y}) against (${this.players[1].paddle.x}, [${this.players[1].paddle.y}; ${this.players[1].paddle.y + this.players[1].paddle.height}])`);
            this.players[0].score++;
            this.resetBall();
        }
        // Vérifier si un joueur a atteint le score maximum
        const winner = this.players.find(p => p.score >= this.maxScore);
        if (winner) {
            this.status = 'game_over';
            this.winner = winner.id;
            console.log(`🏆 Game Over! Winner: ${winner.id}`);
        }
    }

    checkPaddleCollision() {
        const ball = this.ball;
        // Limite l'angle de rebond à 60° max (plus vertical = moins de rebonds plats)
        const MAX_BOUNCE_ANGLE = Math.PI / 3; // 60°
        const SPEED_INCREMENT = 1.05;

        this.players.forEach(player => {
            const paddle = player.paddle;
            // Collision précise : la balle doit traverser le paddle entre deux frames
            const prevX = ball.x - ball.vx;
            const prevY = ball.y - ball.vy;
            const paddleTop = paddle.y;
            const paddleBottom = paddle.y + paddle.height;
            const paddleLeft = paddle.x;
            const paddleRight = paddle.x + paddle.width;

            // Collision paddle gauche
            let collision = false;
            if (
                ball.vx < 0 &&
                prevX - ball.radius >= paddleRight &&
                ball.x - ball.radius <= paddleRight &&
                ball.y + ball.radius >= paddleTop &&
                ball.y - ball.radius <= paddleBottom
            ) {
                collision = true;
            }
            // Collision paddle droit
            if (
                ball.vx > 0 &&
                prevX + ball.radius <= paddleLeft &&
                ball.x + ball.radius >= paddleLeft &&
                ball.y + ball.radius >= paddleTop &&
                ball.y - ball.radius <= paddleBottom
            ) {
                collision = true;
            }
            if (collision) {
                const relativeIntersectY = (ball.y - (paddle.y + paddle.height / 2));
                const normalizedRelativeIntersectionY = relativeIntersectY / (paddle.height / 2);
                // Clamp pour éviter les valeurs hors [-1, 1]
                const clamped = Math.max(-1, Math.min(1, normalizedRelativeIntersectionY));
                const bounceAngle = clamped * MAX_BOUNCE_ANGLE;

                // Vitesse de la balle
                const ballSpeed = this.ball.initialSpeed * SPEED_INCREMENT;
                this.ball.initialSpeed = ballSpeed;
                const ballComingFromRight = ball.vx > 0;

                ball.vx = (ballComingFromRight ? -1 : 1) * ballSpeed * Math.cos(bounceAngle);
                ball.vy = ballSpeed * Math.sin(bounceAngle);

                // Replace légèrement la balle pour éviter qu’elle reste dans le paddle
                ball.x = ballComingFromRight
                    ? paddle.x - ball.radius + 5
                    : paddle.x + paddle.width + ball.radius + 5;
            }
        });
    }


    pause() {
        if (this.status === 'playing') {
            this.status = 'pause';
            console.log('⏸ Game paused');
        }
    }

    resume() {
        if (this.status === 'pause') {
            this.status = 'playing';
            console.log('▶️ Game resumed');
        }
    }

    restart() {
        console.log('🔁 Restarting game...');
        this.players.forEach(p => p.score = 0);
        this.status = 'playing';
        this.winner = null;
        this.forfeitReason = undefined;
        this.resetBall();

        this.players.forEach(p => this.updatePlayerActivity(p.id));
    }

    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    getGameState() {
        return {
            ball: { x: this.ball.x, y: this.ball.y },
            paddles: this.players.map(p => ({ id: p.id, x: p.paddle.x, y: p.paddle.y })),
            players: this.players.map(p => ({ id: p.id, score: p.score })),
            status: this.status,
            winner: this.winner,
            forfeitReason: this.forfeitReason,
            difficulty: this.difficulty
        };
    }

    getScore() {
        return {
            [this.players[0].id]: this.players[0].score,
            [this.players[1].id]: this.players[1].score
        };
    }

    // Met à jour l'état du jeu (positions, score, etc.)
    update() {
        if (this.status !== 'playing') return;
        this.ball.update(this.width, this.height);
        this.checkPaddleCollision();
        this.checkScore();
    }

    onTick(cb: () => void) {
        this.tickCallbacks.push(cb);
    }

    // Nouvelle méthode pour gérer l'abandon
    forfeit(playerId: string, reason: string = 'forfeit'): boolean {
        if (this.status !== 'playing') return false;
        const player = this.players.find(p => p.id === playerId);
        if (!player) return false;
        const opponent = this.players.find(p => p.id !== playerId);
        if (!opponent) return false;
        this.status = 'game_over';
        this.winner = opponent.id; // L'adversaire gagne automatiquement
        this.forfeitReason = reason;
        
        return true;
    }

    // Mettre à jour les IDs des joueurs avec les vrais IDs
    updatePlayerIds(playerIds: string[]): void {
        if (playerIds.length >= 1 && this.players[0]) {
            this.players[0].id = playerIds[0];
        }
        if (playerIds.length >= 2 && this.players[1]) {
            this.players[1].id = playerIds[1];
        }
    }

    // Arrêter complètement le jeu et nettoyer l'état
    cleanup(): void {
        // Éviter les appels multiples
        if (this.isCleanedUp) { return; }
        
        console.log('🧹 Cleaning up game state...');
        // Tout ré-initialiser
        this.isCleanedUp = true;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.players.forEach(player => {
            player.score = 0;
        });
        this.lastActivity.clear();
        this.ball.x = this.width / 2;
        this.ball.y = this.height / 2;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.players.forEach((player) => {
            player.paddle.y = this.height / 2;
        });
        this.winner = null;
        this.forfeitReason = undefined;
    }
}