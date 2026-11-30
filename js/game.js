import Input from './input.js';
import Battle from './battle.js';
import Rival from './rival.js';
import Player from './player.js';
import Button from './button.js'

export default class Game {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.input = new Input;
        this.bg = new Image();
        this.logo = new Image();
        this.tutorial = new Image();
        this.player = new Player("John Stranger", 'assets/entities/player-side.png');
        this.rivals = {
            rival1: new Rival("Goblin", 'assets/entities/goblin.png'),
            rival2: new Rival("Bandit Leader", 'assets/entities/ban-leader-side.png')
        }
        window.addEventListener('keydown', (e) => this.input.OnKeyDown(e, this, this.player, this.battle));
    }

    Start() {
        this.playButton = new Button(this.canvas.width / 2 - 75, this.canvas.height - 150 - 65, 150, 65, 'assets/buttons/boton-jugar.png', 'assets/buttons/boton-jugar-a.png');
        this.playButton.isSelected = true;
        this.input.onButton = this.playButton;
        this.resumeButton = new Button(this.canvas.width / 2 - 75, this.canvas.height - 310 - 65, 150, 65, 'assets/buttons/boton-reanudar.png', 'assets/buttons/boton-reanudar-a.png');
        this.exitButton = new Button(this.canvas.width / 2 - 75, this.canvas.height - 40 - 65, 150, 65, 'assets/buttons/boton-salir.png', 'assets/buttons/boton-salir-a.png');
        this.restartButton = new Button(this.canvas.width / 2 - 75, this.canvas.height - 130 - 65, 150, 65, 'assets/buttons/boton-reiniciar.png', 'assets/buttons/boton-reiniciar-a.png');
        this.tutorialButton = new Button(this.canvas.width / 2 - 75, this.canvas.height - 60 - 65, 150, 65, 'assets/buttons/boton-reglas.png', 'assets/buttons/boton-reglas-a.png');
        this.goblinPoster = new Button(this.canvas.width / 2 - 125 - 160, this.canvas.height - 300 - 65, 250, 250, 'assets/buttons/poster-goblin.png', 'assets/buttons/poster-goblin-a.png');
        this.blPoster = new Button(this.canvas.width / 2 - 125 + 160, this.canvas.height - 300 - 65, 250, 250, 'assets/buttons/poster-bl.png', 'assets/buttons/poster-bl-a.png');
        this.bg.src = 'assets/bg/wildwest-bg.png';
        this.logo.src = 'assets/logo/title.png';
        this.tutorial.src = 'assets/misc/Tutorial.png';
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.Loop(time));
    }

    CreateBattle(rivalSelected) {

        if (!this.player) {
            this.player = new Player("John Stranger", 'assets/entities/player-side.png');
        }
        if (!this.rival) {
            switch (rivalSelected) {
                case "Goblin":
                    this.rival = new Rival(rivalSelected, 'assets/entities/goblin.png');
                    break;
                case "Bandit Leader":
                    this.rival = new Rival(rivalSelected, 'assets/entities/ban-leader-side.png');
                    break;
                default:
                    this.rival = new Rival("Mouse", 'assets/entities/ban-leader-side.png');
            }
        }

        this.player.sizeX = 66 * 1.5;
        this.player.sizeY = 66 * 1.5;

        this.rival.sizeX = this.rival.sprite.width * 1.5;
        this.rival.sizeY = this.rival.sprite.height * 1.5;

        this.battle = new Battle(this.player, this.rival, this.input);

        const plrDeck = [
            "Mysterious Stranger",
            "Mysterious Stranger",
            "Mysterious Stranger",
            "Mysterious Stranger",
            "Bandit Leader",
            "Bandit Leader",
            "Goon",
            "Goon",
            "Big Iron",
            "Big Iron",
            "Cheese Moon",
            "Cheese Moon",
            "Sheriff Badge",
            "Sheriff Badge",
            "Sheriff Badge",
            "Cheese Amulet",
            "Cheese Amulet",
        ];

        let rvlDeck;

        switch (this.rival.name) {
            case "Goblin":
                /*
                rvlDeck = new Array();
                for (let i = 0; i < 14; i++) {
                    var randomCard = plrDeck[Math.floor(Math.random() * plrDeck.length)];
                    rvlDeck.push(randomCard);
                }
                console.log(rvlDeck);
                */
                rvlDeck = [
                    "Big Iron",
                    "Big Iron",
                    "Sheriff Badge",
                    "Sheriff Badge",
                    "Mysterious Stranger",
                    "Mysterious Stranger",
                    "Mysterious Stranger",
                    "Mysterious Stranger",
                    "Bandit Leader",
                    "Bandit Leader",
                    "Bandit Leader",
                    "Goon",
                    "Goon",
                    "Cheese Amulet",
                    "Cheese Amulet",
                    "Cheese Moon",
                    "Cheese Moon"
                ];
                break;
            case "Bandit Leader":
                rvlDeck = [
                    "Bandit Leader",
                    "Bandit Leader",
                    "Bandit Leader",
                    "Bandit Leader",
                    "Sheriff Badge",
                    "Sheriff Badge",
                    "Sheriff Badge",
                    "Cheese Moon",
                    "Cheese Moon",
                    "Cheese Moon",
                ];
                break;
            default:
                rvlDeck = plrDeck;
        }

        this.player.CreateDeck(plrDeck);
        this.rival.CreateDeck(rvlDeck);
        this.battle.StartBattle(this.canvas, this.ctx);

    }

    Update(dt) {
        if (this.input.gameState == Input.GAME_STATES.PLAY) {
            this.battle.UpdateHearts(dt);
            this.player.Update(dt);
            this.rival.Update(dt);
            for (let i = 0; i < this.battle.plrZones.length; i++) {
                for (let j = 0; j < this.battle.plrZones[i].cards.length; j++) {
                    if (this.battle.plrZones[i].cards[j]) {
                        this.battle.plrZones[i].cards[j].holo.Update(dt);
                        //console.log(this.battle.plrZones[i].cards[j].holo.scaleX);
                    }
                }
            }
            for (let i = 0; i < this.battle.rvlZones.length; i++) {
                for (let j = 0; j < this.battle.rvlZones[i].cards.length; j++) {
                    if (this.battle.rvlZones[i].cards[j]) {
                        this.battle.rvlZones[i].cards[j].holo.Update(dt);
                    }
                }
            }
        }
    }

    Draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.save();
        let offset = 150;
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.strokeStyle = "#000000";
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 1;
        this.ctx.lineWidth = 5;
        this.ctx.direction = "ltr";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.font = 'bold 80px Aseprite'

        switch (this.input.gameState) {
            case Input.GAME_STATES.TITLE:
                this.ctx.drawImage(this.bg, 0, 0, this.canvas.width, this.canvas.height);
                this.ctx.drawImage(this.logo, this.canvas.width / 2 - this.logo.width / 2, 30, this.logo.width, this.logo.height);
                this.playButton.Draw(this.canvas, this.ctx);
                this.tutorialButton.y = this.canvas.height - 60 - 65;
                this.tutorialButton.Draw(this.canvas, this.ctx);
                this.ctx.lineWidth = 3;
                this.ctx.font = "14px Aseprite";
                this.ctx.direction = "ltr";
                this.ctx.textAlign = "left";
                this.ctx.textBaseline = "bottom";
                this.ctx.strokeText('W/S - Mover de boton', 6, this.canvas.height - 6);
                this.ctx.fillText('W/S - Mover de boton', 6, this.canvas.height - 6);
                this.ctx.strokeText('Enter - Seleccionar', 6, this.canvas.height - 6 - 14 - 4);
                this.ctx.fillText('Enter - Seleccionar', 6, this.canvas.height - 6 - 14 - 4);
                break;
            case Input.GAME_STATES.SELECT:
                this.ctx.drawImage(this.bg, 0, 0, this.canvas.width, this.canvas.height);
                this.ctx.strokeText("SELECCIONAR RIVAL", this.canvas.width / 2, offset - 50);
                this.ctx.fillText("SELECCIONAR RIVAL", this.canvas.width / 2, offset - 50);
                this.ctx.lineWidth = 3;
                this.ctx.font = "14px Aseprite";
                this.ctx.direction = "ltr";
                this.ctx.textAlign = "left";
                this.ctx.textBaseline = "bottom";
                this.ctx.strokeText('A/D - Cambiar de rival', 6, this.canvas.height - 6);
                this.ctx.fillText('A/D - Cambiar de rival', 6, this.canvas.height - 6);
                this.ctx.strokeText('Enter - Seleccionar', 6, this.canvas.height - 6 - 14 - 4);
                this.ctx.fillText('Enter - Seleccionar', 6, this.canvas.height - 6 - 14 - 4);
                this.ctx.strokeText('Escape - Regresar', 6, this.canvas.height - 6 - 28 - 8);
                this.ctx.fillText('Escape - Regresar', 6, this.canvas.height - 6 - 28 - 8);
                this.goblinPoster.Draw(this.canvas, this.ctx);
                this.blPoster.Draw(this.canvas, this.ctx);
                break;
            case Input.GAME_STATES.TUTORIAL:
                this.ctx.drawImage(this.tutorial, 0, 0, this.canvas.width, this.canvas.height);
                this.ctx.lineWidth = 3;
                this.ctx.font = "14px Aseprite";
                this.ctx.direction = "ltr";
                this.ctx.textAlign = "left";
                this.ctx.textBaseline = "bottom";
                this.ctx.strokeText('Esc / Enter - Regresar', 6, this.canvas.height - 6);
                this.ctx.fillText('Esc / Enter - Regresar', 6, this.canvas.height - 6);
                break;
            case Input.GAME_STATES.PLAY:
                this.battle.Draw();
                break;
            case Input.GAME_STATES.PAUSE:
                this.ctx.drawImage(this.bg, 0, 0, this.canvas.width, this.canvas.height);
                this.ctx.strokeText("PAUSA", this.canvas.width / 2, offset - 50);
                this.ctx.fillText("PAUSA", this.canvas.width / 2, offset - 50);
                this.resumeButton.Draw(this.canvas, this.ctx);
                this.restartButton.Draw(this.canvas, this.ctx);
                this.exitButton.y = this.canvas.height - 40 - 65;

                this.exitButton.Draw(this.canvas, this.ctx);
                this.tutorialButton.y = this.canvas.height - 220 - 65;
                this.tutorialButton.Draw(this.canvas, this.ctx);
                this.ctx.lineWidth = 3;
                this.ctx.font = "14px Aseprite";
                this.ctx.direction = "ltr";
                this.ctx.textAlign = "left";
                this.ctx.textBaseline = "bottom";
                this.ctx.strokeText('W/S - Mover de boton', 6, this.canvas.height - 6);
                this.ctx.fillText('W/S - Mover de boton', 6, this.canvas.height - 6);
                this.ctx.strokeText('Enter - Seleccionar', 6, this.canvas.height - 6 - 14 - 4);
                this.ctx.fillText('Enter - Seleccionar', 6, this.canvas.height - 6 - 14 - 4);
                this.ctx.strokeText('Esc - Reanudar', 6, this.canvas.height - 6 - 28 - 8);
                this.ctx.fillText('Esc - Reanudar', 6, this.canvas.height - 6 - 28 - 8);
                break;
            case Input.GAME_STATES.WIN:
                if (this.input.onButton != this.exitButton) this.input.SelectingButton(this.exitButton);
                this.ctx.drawImage(this.bg, 0, 0, this.canvas.width, this.canvas.height);
                this.ctx.strokeText("VICTORIA", this.canvas.width / 2, offset);
                this.ctx.fillText("VICTORIA", this.canvas.width / 2, offset);
                this.ctx.lineWidth = 3;
                this.ctx.font = "14px Aseprite";
                this.ctx.direction = "ltr";
                this.ctx.textAlign = "left";
                this.ctx.textBaseline = "bottom";
                this.exitButton.y = this.canvas.height - offset - this.exitButton.height / 2;
                this.exitButton.Draw(this.canvas, this.ctx);
                this.ctx.strokeText('Esc/Enter - Salir', 6, this.canvas.height - 6);
                this.ctx.fillText('Esc/Enter - Salir', 6, this.canvas.height - 6);
                // this.ctx.strokeText("Presiona Escape para regresar al menu principal", this.canvas.width / 2, this.canvas.height - offset);
                // this.ctx.fillText("Presiona Escape para regresar al menu principal", this.canvas.width / 2, this.canvas.height - offset);
                break;
            case Input.GAME_STATES.LOSE:
                if (this.input.onButton != this.exitButton) this.input.SelectingButton(this.exitButton);
                this.input.SelectingButton(this.exitButton);
                this.ctx.drawImage(this.bg, 0, 0, this.canvas.width, this.canvas.height);
                this.ctx.strokeText("DERROTA", this.canvas.width / 2, offset);
                this.ctx.fillText("DERROTA", this.canvas.width / 2, offset);
                this.ctx.lineWidth = 3;
                this.ctx.font = "14px Aseprite";
                this.ctx.direction = "ltr";
                this.ctx.textAlign = "left";
                this.ctx.textBaseline = "bottom";
                this.exitButton.y = this.canvas.height - offset - this.exitButton.height / 2;
                this.exitButton.Draw(this.canvas, this.ctx);
                this.ctx.strokeText('Esc/Enter - Salir', 6, this.canvas.height - 6);
                this.ctx.fillText('Esc/Enter - Salir', 6, this.canvas.height - 6);
                // this.ctx.strokeText("Presiona Escape para regresar al menu principal", this.canvas.width / 2, this.canvas.height - offset);
                // this.ctx.fillText("Presiona Escape para regresar al menu principal", this.canvas.width / 2, this.canvas.height - offset);
                break;
            default:
                console.warn("invalid game state");
        }

        this.ctx.restore();
    }

    Loop(currentTime) {
        if (this.input.gameState != Input.GAME_STATES.PAUSE) {
            const dt = (currentTime - this.lastTime) / 1000;
            this.lastTime = currentTime;

            if (dt < 0.1) {
                this.Update(dt);
                this.Draw();
            }
        } else {
            this.Draw();
        }
        requestAnimationFrame((time) => this.Loop(time));
    }
}