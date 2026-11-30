export default class Button {
    constructor(x, y, width, height, spriteOff, spriteOn) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.sprite = new Image();
        this.spriteOff = spriteOff;
        this.spriteOn = spriteOn;
        this.isSelected = false;
    }

    Draw(canvas, ctx) {
        if (this.isSelected) {
            this.sprite.src = this.spriteOn;
        } else {
            this.sprite.src = this.spriteOff;
        }
        ctx.drawImage(this.sprite, this.x, this.y, this.width, this.height);
    }
}