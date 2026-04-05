
import '../../../styles/views/Game.css'

export function renderGame(): string {
return `
	<div class="game-layout">
	<!-- Loader de jeu -->
	<div id="game-loader" class="game-loader" ></div>

	<!-- Console de contrôle compacte -->
	<div class="control-console" id="control-console">
		<div class="console-panel">
			<div class="joystick-section">
				<div class="joystick-container">
					<div class="joystick-base">
						<div class="joystick-stick" id="joystick-stick">
							<div class="joystick-ball"></div>
						</div>
					</div>
				</div>
				<span class="control-label">CAMERA</span>
			</div>
			<div class="buttons-section">
				<button class="console-btn pause-btn" id="pause-btn">
					<span class="btn-icon">⏸</span>
					<span class="btn-label">PAUSE</span>
				</button>
				<div class="zoom-controls">
					<button class="console-btn zoom-btn" id="zoom-out">-</button>
					<button class="console-btn zoom-btn" id="zoom-in">+</button>
				</div>
			</div>
		</div>
	</div>

	<div class="game-wrapper">
		<div class="game-container">
		<div class="scoreboard">
			<div class="score side">
				<div class="goal-pop">+1</div>
				<span>0</span>
			</div>
			<span class="score-separator">:</span>
			<div class="score side">
				<div class="goal-pop">+1</div>
				<span>0</span>
			</div>
		</div>

		<canvas class="game-canvas" id="game-canvas"></canvas>

		<div id="pause-menu"></div>
		<div id="start-rules" class="pause-menu"></div>
		</div>
	</div>
	<footer class="game-footer"></footer>
	</div>
`
}
