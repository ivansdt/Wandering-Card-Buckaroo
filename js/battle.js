import Card from './card.js';
import Zone from './zone.js';
import Input from './input.js';
import Player from './player.js';

let maxHand = 6;
let maxZones = 5;

const delay = (ms) => new Promise(r => setTimeout(r, ms))

export default class Battle {

    static DUEL_STATE = {
        PLAYING: 0,
        CALC: 1,
        REVEAL: 2,
    }
    constructor(plrEnt, rivalEnt, input, dt) {
        this.player = plrEnt;
        this.plrDeck = plrEnt.deck;
        this.plrGraveyard = plrEnt.gy;
        this.rvlGraveyard = rivalEnt.gy;
        this.rival = rivalEnt;
        this.rvlDeck = rivalEnt.deck;
        this.graveSprite = new Image();
        this.deckSprites = {
            Full: new Image(),
            Mid: new Image(),
            Low: new Image(),
            Empty: new Image(),
        };
        this.graveSprite.src = 'assets/misc/graveyard.png'
        this.deckSprites.Full.src = 'assets/cards/deck/DeckFull.png';
        this.deckSprites.Mid.src = 'assets/cards/deck/DeckMid.png';
        this.deckSprites.Low.src = 'assets/cards/deck/DeckLow.png';
        this.deckSprites.Empty.src = 'assets/cards/deck/DeckEmpty.png';
        this.isPlrTurn = false;
        this.plrZones = new Array();
        this.rvlZones = new Array();
        this.input = input;
        this.rvlLife = plrEnt.life;
        this.plrLife = rivalEnt.life;
        this.plrScore;
        this.rvlScore;
        this.canvas;
        this.ctx;
        this.state;
        this.cardIndex = new Image();
        this.bg = new Image();
        this.light = new Image();
        this.plrHrt = new Image();
        this.rvlHrt = new Image();
        this.cardIndex.src = 'assets/bg/battle-bg/card-background.png';
        this.plrHrt.src = 'assets/misc/heart-p.png';
        this.rvlHrt.src = 'assets/misc/heart-r.png';
        this.bg.src = 'assets/bg/battle-bg/BackgroundVer2.png';
        this.light.src = 'assets/bg/battle-bg/lighting.png';
        this.hrtTimer = Math.random() * Math.PI * 2;
        this.hrtScaleX = 1.0;
        this.hrtScaleY = 1.0;
    }

    GetCardsFromDeck(entity) {
        let availableCards = new Array();
        for (let i = 0; i < entity.deck.length; i++) {
            availableCards.push(entity.deck[i]);
        }
        for (let i = 0; i < maxHand; i++) {
            if (availableCards.length > 0) {
                let randomIndex = Math.floor(Math.random() * availableCards.length);
                let randomCard = availableCards.splice(randomIndex, 1)[0];
                entity.hand.push(randomCard);
                entity.deck.splice(entity.deck.indexOf(randomCard), 1);
                entity.hand[i].isSelected = false;
            } else {
                break;
            }
        }

    }

    DeleteHand(ent, hand) {
        let handSize = hand.length;
        for (let i = 0; i < handSize; i++) {
            let handCard = hand.splice(0, 1)[0];
            //if (!handCard.fromCard) 
            ent.deck.push(handCard);
            // console.log("i = " + i + " | hand size = " + hand.length);
            // console.log(hand);
        }
    }

    CreateZones() {
        // player zones
        for (let i = 0; i < maxZones; i++) {
            this.plrZones[i] = new Zone();
        }

        for (let i = 0; i < maxZones; i++) {
            this.rvlZones[i] = new Zone();
        }
    }

    CalculateValue(zones) {
        let totalValue = 0;
        for (let i = 0; i < maxZones; i++) {
            if (zones[i].cards[Card.CARD_TYPE.CREATURE]) {
                totalValue += zones[i].cards[Card.CARD_TYPE.CREATURE].value;
            }
            // console.log("value of " + (i + 1) + " zones: " + totalValue);
        }
        return totalValue;
    }

    CompareValues(totalValueP, totalValueR) {
        if (totalValueP > totalValueR) {
            this.rvlLife -= totalValueP - totalValueR
            // console.log("Player wins the round");
            return this.player;
        } else if (totalValueP < totalValueR) {
            this.plrLife -= totalValueR - totalValueP
            // console.log("Rival wins the round");
            return this.rival;
        } else {
            // console.log("It's a tie");
            return null;
        }
    }

    DoTurnEffects(ent, zones) {
        for (let i = 0; i < maxZones; i++) {
            for (let j = 0; j < zones[i].cards.length; j++) {
                if (zones[i].cards[j]) {
                    // console.log("doing turn effect for " + zones[i].cards[j].name + " on zone " + i)
                    zones[i].cards[j].TurnEffect(ent, zones, zones[i]);
                }
            }
        }
    }

    DrawHand(hand) {
        let offsetX = 80;
        let offsetY = 50;
        let riseOffset = 150 / 7
        // test de renderizado de cartas placeholder
        for (let i = hand.length - 1; i >= 0; i--) {
            // console.log("i: " + i);
            let totalWidth = hand[i].width + ((hand.length - 1) * offsetX);
            hand[i].x = (this.canvas.width / 2) + (i * offsetX) - (totalWidth / 2);
            if (!hand[i].y) hand[i].y = this.canvas.height - offsetY;
            this.ctx.save();
            this.ctx.strokeStyle = "#65ea50";
            this.ctx.lineWidth = 5;
            this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
            this.ctx.shadowBlur = 8;
            this.ctx.shadowOffsetX = 0;
            this.ctx.shadowOffsetY = 0;
            if (hand[i].transparent) {
                this.ctx.globalAlpha = 0.15;
            }
            if (hand[i].isSelected) {
                if (hand[i].y > 340) hand[i].y -= riseOffset;
                if (this.input.onSection == Input.SECTION.ZONES) {
                    this.ctx.strokeRect(hand[i].x - 5, hand[i].y - 5, hand[i].width + 10, hand[i].height + 10);
                }
            } else if (hand[i].y < 490) hand[i].y += riseOffset;;
            this.ctx.drawImage(hand[i].sprite, hand[i].x, hand[i].y, hand[i].width, hand[i].height);
            this.ctx.restore();
        }
    }

    DrawZones() {
        // dibujar player zone
        let zoneWidth = 180;
        let zoneHeight = 20;
        let offset = 210;
        let zoneOffset = 25;
        let numOffset = 10;
        let diagonalOffset = 10;
        let extraDiagonalOffset = diagonalOffset;
        for (let i = 0; i < maxZones; i++) {
            let zoneX = (this.canvas.width / 8) * 2 - (diagonalOffset + extraDiagonalOffset) * i + diagonalOffset;
            let zoneY = offset + (i * (zoneHeight + zoneOffset));
            let totalValue = 0;
            if (this.plrZones[i].isSelected && this.input.onSection == Input.SECTION.ZONES) {
                this.ctx.strokeStyle = "#5dd967";
            } else {
                this.ctx.strokeStyle = "#ffffff";
            }
            this.ctx.save();
            this.ctx.lineWidth = 3;
            this.ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
            this.ctx.shadowBlur = 5;
            this.ctx.shadowOffsetX = -5;
            this.ctx.shadowOffsetY = 3;
            this.ctx.beginPath();
            this.ctx.moveTo(zoneX, zoneY);
            this.ctx.lineTo(zoneX + zoneWidth, zoneY);
            this.ctx.lineTo(zoneX + zoneWidth - diagonalOffset, zoneY + zoneHeight);
            this.ctx.lineTo(zoneX - diagonalOffset, zoneY + zoneHeight);
            this.ctx.closePath();
            this.ctx.stroke();
            this.ctx.restore();
            //this.ctx.fillRect(zoneX, zoneY, zoneWidth, zoneHeight);
            for (let j = 0; j < this.plrZones[i].cards.length; j++) {
                if (this.plrZones[i].cards[j]) {
                    if (this.plrZones[i].cards[j].type == Card.CARD_TYPE.CREATURE) {
                        totalValue += this.plrZones[i].cards[j].value
                    }
                    this.plrZones[i].cards[j].holo.x = zoneX - diagonalOffset + zoneWidth - (j * (zoneWidth / 2)) - (this.plrZones[i].cards[j].holo.sizeX / 2 * (2 - j)) + (diagonalOffset * (1 - (j * 0.5)));
                    this.plrZones[i].cards[j].holo.y = zoneY + zoneHeight - this.plrZones[i].cards[j].holo.sizeY - (zoneHeight / 2);

                    this.ctx.save()
                    this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
                    this.ctx.shadowBlur = 5;
                    this.ctx.shadowOffsetX = 0;
                    this.ctx.shadowOffsetY = 5;
                    this.plrZones[i].cards[j].holo.Draw(this.ctx, this.player);
                    this.ctx.restore();
                    //this.ctx.drawImage(this.plrZones[i].cards[j].holo.sprite, this.plrZones[i].cards[j].holo.x, this.plrZones[i].cards[j].holo.y, this.plrZones[i].cards[j].holo.sizeX, this.plrZones[i].cards[j].holo.sizeY);
                }
            }
            this.ctx.save();
            this.ctx.fillStyle = "#000000";
            this.ctx.font = "15px Aseprite";
            this.ctx.direction = "rtl";
            this.ctx.textAlign = "right";
            this.ctx.textBaseline = "middle";
            this.ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
            this.ctx.shadowBlur = 5;
            this.ctx.shadowOffsetX = 0;
            this.ctx.shadowOffsetY = 2;
            this.ctx.lineWidth = 4;
            this.ctx.strokeText(totalValue, zoneX - diagonalOffset - numOffset, zoneY + (zoneHeight / 2));
            this.ctx.fillText(totalValue, zoneX - diagonalOffset - numOffset, zoneY + (zoneHeight / 2));
            this.ctx.restore();

        }
        // dibujar rival zone
        for (let i = 0; i < maxZones; i++) {
            let zoneX = ((this.canvas.width / 8) * 6) - zoneWidth + (diagonalOffset + extraDiagonalOffset) * (maxZones - 1 - i);
            let zoneY = offset + (i * (zoneHeight + zoneOffset));
            let totalValue = 0;
            this.ctx.save();
            this.ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
            this.ctx.shadowBlur = 5;
            this.ctx.shadowOffsetX = -5;
            this.ctx.shadowOffsetY = 3;
            this.ctx.strokeStyle = "#9a3f3f";
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.moveTo(zoneX, zoneY);
            this.ctx.lineTo(zoneX + zoneWidth, zoneY);
            this.ctx.lineTo(zoneX + zoneWidth - diagonalOffset, zoneY + zoneHeight);
            this.ctx.lineTo(zoneX - diagonalOffset, zoneY + zoneHeight);
            this.ctx.closePath();
            this.ctx.stroke();
            this.ctx.restore();
            //this.ctx.fillRect(zoneX, zoneY, zoneWidth, zoneHeight);
            for (let j = 0; j < this.rvlZones[i].cards.length; j++) {
                if (this.rvlZones[i].cards[j]) {
                    if (this.rvlZones[i].cards[j].type == Card.CARD_TYPE.CREATURE) {
                        totalValue += this.rvlZones[i].cards[j].value
                    }
                    this.rvlZones[i].cards[j].holo.x = zoneX + this.rvlZones[i].cards[j].holo.sizeX + (zoneWidth / 2 * j) - (this.rvlZones[i].cards[j].holo.sizeX / 2 * j) - (diagonalOffset * (1 - (j * 0.5)));
                    this.rvlZones[i].cards[j].holo.y = zoneY + zoneHeight - this.rvlZones[i].cards[j].holo.sizeY - (zoneHeight / 2);

                    this.ctx.save();
                    this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
                    this.ctx.shadowBlur = 5;
                    this.ctx.shadowOffsetX = 0;
                    this.ctx.shadowOffsetY = 5;
                    this.rvlZones[i].cards[j].holo.Draw(this.ctx, this.rival);
                    //this.ctx.drawImage(this.rvlZones[i].cards[j].holo.sprite, 0, 0, this.rvlZones[i].cards[j].holo.sizeX, this.rvlZones[i].cards[j].holo.sizeY);
                    this.ctx.restore();
                }
            }
            this.ctx.save();
            this.ctx.strokeStyle = "#b55a5a";
            this.ctx.fillStyle = "#000000";
            this.ctx.font = "15px Aseprite";
            this.ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
            this.ctx.shadowBlur = 5;
            this.ctx.shadowOffsetX = 0;
            this.ctx.shadowOffsetY = 2;
            this.ctx.direction = "ltr";
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "middle";
            this.ctx.lineWidth = 4;
            this.ctx.strokeText(totalValue, zoneX + zoneWidth + numOffset, zoneY + (zoneHeight / 2));
            this.ctx.fillText(totalValue, zoneX + zoneWidth + numOffset, zoneY + (zoneHeight / 2));
            this.ctx.restore();
        }
    }

    DrawHP() {
        let offsetX = 20;
        let offsetY = 20;
        let imgWidth = 100;
        let imgHeight = 100;
        this.ctx.save();
        this.ctx.lineWidth = 5;
        this.ctx.strokeStyle = "#000000";
        this.ctx.fillStyle = "#ffffff";
        this.ctx.font = "32px Aseprite";

        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 5;

        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "top";
        this.ctx.direction = "ltr";

        this.ctx.strokeText(this.player.name, offsetX, offsetY);
        this.ctx.fillText(this.player.name, offsetX, offsetY);

        this.ctx.textAlign = "right";
        this.ctx.textBaseline = "top";
        this.ctx.direction = "rtl";

        this.ctx.strokeText(this.rival.name, this.canvas.width - offsetX, offsetY);
        this.ctx.fillText(this.rival.name, this.canvas.width - offsetX, offsetY);

        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.direction = "ltr";

        this.ctx.drawImage(this.plrHrt, offsetX + (imgWidth - (imgWidth * this.hrtScaleX)) / 2, offsetY + 35 + (imgHeight - (imgHeight * this.hrtScaleY)), imgWidth * this.hrtScaleX, imgHeight + this.hrtScaleY);
        this.ctx.drawImage(this.rvlHrt, this.canvas.width - imgWidth - offsetX - (imgWidth - (imgWidth * this.hrtScaleX)) / 2, offsetY + 35 - (imgHeight - (imgHeight * this.hrtScaleY)), imgWidth, imgHeight);

        this.ctx.font = "38px Aseprite";

        this.ctx.strokeText(this.plrLife, offsetX + (imgWidth / 2) + 4 + (imgWidth - (imgWidth * this.hrtScaleX)) / 2, offsetY + (imgHeight / 2) + 35 + (imgHeight - (imgHeight * this.hrtScaleY)));
        this.ctx.fillText(this.plrLife, offsetX + (imgWidth / 2) + 4 + (imgWidth - (imgWidth * this.hrtScaleX)) / 2, offsetY + (imgHeight / 2) + 35 + (imgHeight - (imgHeight * this.hrtScaleY)));
        this.ctx.strokeText(this.rvlLife, this.canvas.width - offsetX - (imgWidth / 2) - (imgWidth - (imgWidth * this.hrtScaleX)) / 2, offsetY + (imgHeight / 2) + 35 - (imgHeight - (imgHeight * this.hrtScaleY)));
        this.ctx.fillText(this.rvlLife, this.canvas.width - offsetX - (imgWidth / 2) - (imgWidth - (imgWidth * this.hrtScaleX)) / 2, offsetY + (imgHeight / 2) + 35 - (imgHeight - (imgHeight * this.hrtScaleY)));
        this.ctx.restore();

    }

    DrawLight() {
        this.ctx.save();
        this.ctx.globalAlpha = 0.15;
        this.ctx.globalCompositeOperation = 'lighter';
        this.ctx.drawImage(this.light, 0, 0, this.canvas.width, this.canvas.height);
        this.ctx.globalAlpha = 0.05;
        this.ctx.globalCompositeOperation = 'hard-light';
        this.ctx.drawImage(this.light, 0, 0, this.canvas.width, this.canvas.height);
        this.ctx.restore();
    }

    DrawTotalScore(score, entity) {
        this.ctx.save();
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 5;
        this.ctx.direction = "ltr";
        this.ctx.font = "50px Aseprite";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.lineWidth = 5;
        this.ctx.strokeStyle = "#000000";
        if (entity instanceof Player) {
            this.ctx.fillStyle = "#35ad3f";
            this.ctx.strokeText(score, this.canvas.width / 8 * 2 + 90, this.canvas.height / 7);
            this.ctx.fillText(score, this.canvas.width / 8 * 2 + 90, this.canvas.height / 7);
        } else {
            this.ctx.fillStyle = "#c43434";
            this.ctx.strokeText(score, this.canvas.width - (this.canvas.width / 8 * 2) - 90, this.canvas.height / 7);
            this.ctx.fillText(score, this.canvas.width - (this.canvas.width / 8 * 2) - 90, this.canvas.height / 7);
        }
        this.ctx.restore();
    }

    DrawDifference(plrScore, rvlScore) {
        let diff;
        this.ctx.save();
        this.ctx.lineWidth = 5;
        this.ctx.strokeStyle = "#000000";
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 5;
        this.ctx.font = "40px Aseprite";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        if (plrScore > rvlScore) {
            this.ctx.fillStyle = "#6d2121";
            diff = rvlScore - plrScore;
        } else if (rvlScore > plrScore) {
            this.ctx.fillStyle = "#206b25";
            diff = plrScore - rvlScore;
        } else {
            this.ctx.fillStyle = "#aeaeae";
            diff = 0;
        }
        this.ctx.strokeText(diff, this.canvas.width / 2, this.canvas.height / 7);
        this.ctx.fillText(diff, this.canvas.width / 2, this.canvas.height / 7);
        this.ctx.restore();
    }

    async EndTurn(entity) {

        if (this.isPlrTurn) {
            // console.log("now rival turn");
            this.isPlrTurn = false;
            this.DeleteHand(this.player, this.player.hand);
            // calculo de puntos aqui
            await delay(1500);
            this.state = Battle.DUEL_STATE.CALC;
            // console.log("PLAYER SCORE:");
            this.plrScore = this.CalculateValue(this.plrZones);
            // console.log("RIVAL SCORE:");
            this.rvlScore = this.CalculateValue(this.rvlZones);
            await delay(1500);
            this.state = Battle.DUEL_STATE.REVEAL;
            await delay(1500);
            this.CompareValues(this.plrScore, this.rvlScore)
            if (this.plrLife <= 0) {
                this.EndBattle(Input.GAME_STATES.LOSE);
            } else if (this.rvlLife <= 0) {
                this.EndBattle(Input.GAME_STATES.WIN);
            } else {
                this.GetCardsFromDeck(this.player);
                this.GetCardsFromDeck(this.rival);
                this.state = Battle.DUEL_STATE.PLAYING;
                this.DoTurnEffects(this.player, this.plrZones);
                this.DoTurnEffects(this.rival, this.rvlZones);
                this.TurnHandler();
            }


        } else {
            this.DeleteHand(this.rival, this.rival.hand);
            // console.log("now player turn");
            this.isPlrTurn = true;
            this.input.SelectingNode(this.player.hand);
            this.TurnHandler();
        }
        entity.cardsPlayed = 0;
    }

    StartBattle(canvas, ctx) {
        this.input.ResetZone();
        this.input.ResetNode();
        this.CreateZones();
        this.GetCardsFromDeck(this.player);
        this.GetCardsFromDeck(this.rival);
        this.TurnHandler();
        this.canvas = canvas;
        this.ctx = ctx;
        this.input.onSection = Input.SECTION.HAND;
        this.state = Battle.DUEL_STATE.PLAYING;

        // testeo de carta en zona
        // this.plrZones[0].InsertCard(this.player.hand[0]);
    }

    ReceiveDelta(dt) {
        this.dt = dt;
    }

    SkipTurn() {
        this.EndTurn(this.player);
    }

    EndBattle(finishState) {
        // console.log("ENDING GAME");
        this.input.ResetZone();
        this.input.ResetNode();
        this.input.gameState = finishState;
    }

    async TurnHandler() {
        // turno de rival
        if (!this.isPlrTurn) {
            for (let i = 0; i < 3; i++) {
                await delay(1000);
                let wasPlayed;
                switch (this.rival.name) {
                    case "Goblin":
                        wasPlayed = this.rival.PlayRandomCard(this);
                        break;
                    case "The Bandit Leader":
                        wasPlayed = this.rival.PlayBanditLeaderStrat(this);
                        break;
                    default:
                        wasPlayed = this.rival.PlayRandomCard(this);
                }
                if (!wasPlayed) {
                    break;
                }
            }
            this.EndTurn(this.rival);
            // turno de jugador
        } else {
            if (this.player.cardsPlayed >= 3 || this.player.hand.length <= 0) {
                this.input.ResetNode();
                if (this.player.cardsPlayed < 3 && this.player.hand.length <= 0) {
                    // console.log("no more cards");
                    await delay(1000);
                }
                this.EndTurn(this.player);
            }
        }
    }

    GetDeckSprite(currentCount, maxCount = 20) {
        if (currentCount <= 0) {
            return this.deckSprites.Empty;
        }
        const ratio = currentCount / maxCount;
        if (ratio > 0.7) {
            return this.deckSprites.Full;
        } else if (ratio > 0.35) {
            return this.deckSprites.Mid;
        } else {
            return this.deckSprites.Low;
        }
    }

    UpdateHearts(dt) {
        this.hrtTimer += dt * 1.5;

        let breathe = Math.sin(this.hrtTimer) * 0.035;
        this.hrtScaleY = 1.0 + breathe;
        this.hrtScaleX = 1.0 - breathe * 0.25;
    }

    DrawBackground() {
        this.ctx.drawImage(this.bg, 0, 0, this.canvas.width, this.canvas.height);
    }

    DrawDeckAndGraveyard() {
        const gyWidth = 70;
        const gyHeight = 70;
        const deckWidth = 90;
        const deckHeight = 48;
        const offsetX = 50;
        const offsetPd = 11;
        // const offsetGd = 21;

        const plrGyX = this.canvas.width / 8 * 2 - gyWidth + 10 - offsetX;
        const plrGyY = 160;
        const plrDeckX = this.canvas.width / 8 * 2 - 80 - deckWidth + 10 - offsetX;
        const plrDeckY = 365;
        const rvlGyX = this.canvas.width - (this.canvas.width / 8 * 2) + 80 + offsetX;
        const rvlGyY = plrGyY;
        const rvlDeckX = this.canvas.width - (this.canvas.width / 8 * 2) + offsetX;
        const rvlDeckY = plrDeckY;

        this.ctx.save();
        this.ctx.direction = "ltr";

        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 2;

        this.ctx.drawImage(this.graveSprite, plrGyX, plrGyY, gyWidth, gyHeight);
        this.ctx.drawImage(this.graveSprite, rvlGyX, rvlGyY, gyWidth, gyHeight);

        this.ctx.fillStyle = "#ffffff";
        this.ctx.font = "bold 24px Aseprite";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.lineWidth = 3;
        this.ctx.strokeStyle = "#000000";
        this.ctx.strokeText(this.plrGraveyard.length, plrGyX + gyWidth / 2 + 7, plrGyY + gyHeight / 2 + 3);
        this.ctx.fillText(this.plrGraveyard.length, plrGyX + gyWidth / 2 + 7, plrGyY + gyHeight / 2 + 3);
        this.ctx.strokeText(this.rvlGraveyard.length, rvlGyX + gyWidth / 2 + 7, rvlGyY + gyHeight / 2 + 3);
        this.ctx.fillText(this.rvlGraveyard.length, rvlGyX + gyWidth / 2 + 7, rvlGyY + gyHeight / 2 + 3);

        const plrCurrentSprite = this.GetDeckSprite(this.plrDeck.length);
        const rvlCurrentSprite = this.GetDeckSprite(this.rvlDeck.length);

        if (plrCurrentSprite.complete && plrCurrentSprite.naturalWidth !== 0) {
            this.ctx.drawImage(plrCurrentSprite, plrDeckX, plrDeckY, deckWidth, deckHeight);
        }

        if (rvlCurrentSprite.complete && rvlCurrentSprite.naturalWidth !== 0) {
            this.ctx.drawImage(rvlCurrentSprite, rvlDeckX, rvlDeckY, deckWidth, deckHeight);
        }

        this.ctx.fillStyle = "#ffffff";
        this.ctx.font = "bold 24px Aseprite";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
        this.ctx.shadowBlur = 5;
        this.ctx.lineWidth = 3;
        this.ctx.strokeStyle = "#000000";
        this.ctx.strokeText(this.plrDeck.length, plrDeckX + ((deckWidth - offsetPd) / 2) + 2, plrDeckY + deckHeight + 20);
        this.ctx.fillText(this.plrDeck.length, plrDeckX + ((deckWidth - offsetPd) / 2) + 2, plrDeckY + deckHeight + 20);
        this.ctx.strokeText(this.rvlDeck.length, rvlDeckX + ((deckWidth - offsetPd) / 2) + 2, rvlDeckY + deckHeight + 20);
        this.ctx.fillText(this.rvlDeck.length, rvlDeckX + ((deckWidth - offsetPd) / 2) + 2, rvlDeckY + deckHeight + 20);

        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 3;

        this.player.x = this.canvas.width / 8 * 2 - 30 - this.player.sprite.width * 1.5 + 10 - offsetX;
        this.player.y = 220;

        this.rival.x = this.canvas.width - (this.canvas.width / 8 * 2) + 20 + offsetX + this.rival.sprite.width / 3;
        this.rival.y = 260 - this.rival.sprite.height / 2;

        if (this.player.sprite.complete && this.player.sprite.naturalWidth !== 0) {
            console.log("drawing plr");
            this.player.Draw(this.ctx);
        }
        if (this.rival.sprite.complete && this.rival.sprite.naturalWidth !== 0) {
            this.rival.Draw(this.ctx);
        }

        this.ctx.restore();
    }

    DrawIndex() {
        let offsetX = 35;
        let textOffset = 50;
        let initLineOffset = 26;
        let lineOffset = initLineOffset;
        let flavorOffset = lineOffset;
        let descLines = this.player.hand[this.input.nodeNumber].desc.split('\n');
        let flavorLines = this.player.hand[this.input.nodeNumber].flavor.split('\n');
        this.ctx.save();
        this.ctx.fillStyle = "#000000d3";
        this.ctx.font = "bold 38px Aseprite";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "top";
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
        this.ctx.shadowBlur = 5;
        this.ctx.lineWidth = 3;
        this.ctx.strokeStyle = "#000000";
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.fillStyle = "#ffffff";
        this.ctx.drawImage(this.cardIndex, this.canvas.width / 2 - this.cardIndex.width / 2, this.canvas.height / 2 - this.cardIndex.height / 2);
        this.ctx.drawImage(this.player.hand[this.input.nodeNumber].sprite, this.canvas.width / 2 - this.cardIndex.width / 2 + offsetX, this.canvas.height / 2 - this.player.hand[this.input.nodeNumber].height * 1.5 / 2, this.player.hand[this.input.nodeNumber].width * 1.5, this.player.hand[this.input.nodeNumber].height * 1.5);
        this.ctx.strokeText(this.player.hand[this.input.nodeNumber].name, this.canvas.width / 2 - this.cardIndex.width / 2 + offsetX * 1.5 + this.player.hand[this.input.nodeNumber].width * 1.5, this.canvas.height / 2 - this.player.hand[this.input.nodeNumber].height * 1.5 / 2);
        this.ctx.fillText(this.player.hand[this.input.nodeNumber].name, this.canvas.width / 2 - this.cardIndex.width / 2 + offsetX * 1.5 + this.player.hand[this.input.nodeNumber].width * 1.5, this.canvas.height / 2 - this.player.hand[this.input.nodeNumber].height * 1.5 / 2);
        this.ctx.font = "24px Aseprite";
        for (let i = 0; i < descLines.length; i++) {
            this.ctx.strokeText(descLines[i], this.canvas.width / 2 - this.cardIndex.width / 2 + offsetX * 1.5 + this.player.hand[this.input.nodeNumber].width * 1.5, this.canvas.height / 2 - this.player.hand[this.input.nodeNumber].height * 1.5 / 2 + textOffset + lineOffset);
            this.ctx.fillText(descLines[i], this.canvas.width / 2 - this.cardIndex.width / 2 + offsetX * 1.5 + this.player.hand[this.input.nodeNumber].width * 1.5, this.canvas.height / 2 - this.player.hand[this.input.nodeNumber].height * 1.5 / 2 + textOffset + lineOffset);
            lineOffset += initLineOffset;
        }
        flavorOffset = lineOffset + initLineOffset;
        this.ctx.font = "bold italic 18px Aseprite";
        for (let i = 0; i < flavorLines.length; i++) {
            this.ctx.strokeText(flavorLines[i], this.canvas.width / 2 - this.cardIndex.width / 2 + offsetX * 1.5 + this.player.hand[this.input.nodeNumber].width * 1.5, this.canvas.height / 2 - this.player.hand[this.input.nodeNumber].height * 1.5 / 2 + textOffset + flavorOffset);
            this.ctx.fillText(flavorLines[i], this.canvas.width / 2 - this.cardIndex.width / 2 + offsetX * 1.5 + this.player.hand[this.input.nodeNumber].width * 1.5, this.canvas.height / 2 - this.player.hand[this.input.nodeNumber].height * 1.5 / 2 + textOffset + flavorOffset);
            flavorOffset += initLineOffset;
        }
        this.ctx.restore();
    }

    DrawControls() {
        let offsetX = 6;
        let offsetY = 6;

        this.ctx.save();
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 1;
        this.ctx.lineWidth = 3;
        this.ctx.fillStyle = "#ffffff";
        this.ctx.strokeStyle = "#000000";
        this.ctx.font = "14px Aseprite";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "bottom";
        this.ctx.direction = "ltr";

        if (this.state == Battle.DUEL_STATE.PLAYING && this.isPlrTurn) {
            switch (this.input.onSection) {
                case Input.SECTION.HAND:
                    this.ctx.strokeText("A/D - Cambiar carta", offsetX, this.canvas.height - offsetY);
                    this.ctx.fillText("A/D - Cambiar carta", offsetX, this.canvas.height - offsetY);
                    this.ctx.strokeText("Enter - Elegir carta", offsetX, this.canvas.height - offsetY - 14 - 4);
                    this.ctx.fillText("Enter - Elegir carta", offsetX, this.canvas.height - offsetY - 14 - 4);
                    this.ctx.strokeText("R - Terminar turno", offsetX, this.canvas.height - offsetY - 28 - 8);
                    this.ctx.fillText("R - Terminar turno", offsetX, this.canvas.height - offsetY - 28 - 8);
                    this.ctx.strokeText("E - Info de carta", offsetX, this.canvas.height - offsetY - 42 - 12);
                    this.ctx.fillText("E - Info de carta", offsetX, this.canvas.height - offsetY - 42 - 12);
                    this.ctx.strokeText("Esc - Pausa", offsetX, this.canvas.height - offsetY - 56 - 16);
                    this.ctx.fillText("Esc - Pausa", offsetX, this.canvas.height - offsetY - 56 - 16);
                    break;
                case Input.SECTION.ZONES:
                    this.ctx.strokeText("W/S - Cambiar zona", offsetX, this.canvas.height - offsetY);
                    this.ctx.fillText("W/S - Cambiar zona", offsetX, this.canvas.height - offsetY);
                    this.ctx.strokeText("Enter - Jugar carta", offsetX, this.canvas.height - offsetY - 14 - 4);
                    this.ctx.fillText("Enter - Jugar carta", offsetX, this.canvas.height - offsetY - 14 - 4);
                    this.ctx.strokeText("Retroceso - Cancelar", offsetX, this.canvas.height - offsetY - 28 - 8);
                    this.ctx.fillText("Retroceso - Cancelar", offsetX, this.canvas.height - offsetY - 28 - 8);
                    this.ctx.strokeText("E - Info de carta", offsetX, this.canvas.height - offsetY - 42 - 12);
                    this.ctx.fillText("E - Info de carta", offsetX, this.canvas.height - offsetY - 42 - 12);
                    this.ctx.strokeText("Esc - Pausa", offsetX, this.canvas.height - offsetY - 56 - 16);
                    this.ctx.fillText("Esc - Pausa", offsetX, this.canvas.height - offsetY - 56 - 16);
                    break;
                case Input.SECTION.INDEX:
                    this.ctx.strokeText("E - Cerrar info de carta", offsetX, this.canvas.height - offsetY);
                    this.ctx.fillText("E - Cerrar info de carta", offsetX, this.canvas.height - offsetY);
                    this.ctx.strokeText("Esc - Pausa", offsetX, this.canvas.height - offsetY - 14 - 4);
                    this.ctx.fillText("Esc - Pausa", offsetX, this.canvas.height - offsetY - 14 - 4);
                    break;
                default:
                    console.log("invalid section (" + this.input.onSection + ")");
            }
        } else {
            this.ctx.strokeText("Esc - Pausa", offsetX, this.canvas.height - offsetY);
            this.ctx.fillText("Esc - Pausa", offsetX, this.canvas.height - offsetY);
        }
        this.ctx.restore();
    }

    Draw() {
        this.DrawBackground();
        this.DrawZones();
        this.DrawDeckAndGraveyard();
        this.DrawLight();
        this.DrawHand(this.player.hand);
        this.DrawHP();
        if (this.state == Battle.DUEL_STATE.CALC || this.state == Battle.DUEL_STATE.REVEAL) {
            this.DrawTotalScore(this.plrScore, this.player);
            this.DrawTotalScore(this.rvlScore, this.rival);
            if (this.state == Battle.DUEL_STATE.REVEAL) {
                this.DrawDifference(this.plrScore, this.rvlScore);
            }
        }
        if (this.input.onSection == Input.SECTION.INDEX) {
            this.DrawIndex();
        }
        this.DrawControls();
    }
}