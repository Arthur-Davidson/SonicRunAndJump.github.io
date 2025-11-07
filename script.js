"use strict";

// Ciclo del juego para checar que todo cargue
let time = new Date(); // time guarda el momento actual para calcular el tiempo entre frames.
let deltaTime = 0; // diferencia de tiempo entre frames, util para animaciones suaves.
let game; // instancia principal del juego.

if (document.readyState === "complete" || document.readyState === "interactive") {
    setTimeout(Init, 1); // Cargar una funcion despues de un tiempo en milisegundos
} else {
    document.addEventListener("DOMContentLoaded", Init);
}

// Clase para movimiento de obstaculos y de nubes
class Entity {
    constructor(container, className, posX, posY) {
        this.container = container;
        this.element = document.createElement("div");
        this.element.classList.add(className);
        this.container.appendChild(this.element);

        this.posX = posX;
        this.posY = posY;
        this.updatePosition();
    }

    move(pixelsX) {
        this.posX -= pixelsX; // Mueve la entidad hacia la izquierda (posicion en X - pixeles).
        this.updatePosition();
    }

    updatePosition() { // Actualiza su posición visual.
        this.element.style.left = this.posX + "px";
        this.element.style.bottom = this.posY + "px";
    }

    remove() {
        this.container.removeChild(this.element);
    }
}

// Clase para el Personaje
class Character {
    constructor(container, floorY, impulse, gravity) {
        this.container = container;
        this.element = document.getElementById("character");
        this.floorY = floorY; // Altura al piso
        this.impulse = impulse;
        this.gravity = gravity;

        this.posX = 42;
        this.posY = floorY;
        this.velY = 0;
        this.jumping = false;
    }

    jump(audioJump, gameStarted, gameOver, backgroundMusic, stopped) {
        if (stopped) return; // Evita saltar si ya termino el juego

        if (this.posY === this.floorY) {
            if (!gameStarted.value) {
                gameStarted.value = true;
                gameOver.style.display = "none";
                backgroundMusic.currentTime = 0;
                backgroundMusic.play();
            }
            this.jumping = true;
            this.velY = this.impulse;
            this.element.classList.remove("character-running");

            audioJump.currentTime = 0;
            audioJump.play();
        }
    }


    update(deltaTime) { // Recibe deltaTime, que es el tiempo transcurrido desde el ultimo frame. 
        this.posY += this.velY * deltaTime;
        this.velY -= this.gravity * deltaTime;

        if (this.posY < this.floorY) {
            this.touchFloor();
        }
        this.element.style.bottom = this.posY + "px";
    }

    touchFloor() {
        this.posY = this.floorY;
        this.velY = 0;
        if (this.jumping) {
            this.element.classList.add("character-running");
        }
        this.jumping = false;
    }
}

// Estas dos clases heredan de Entity

// Obstaculos
class Obstacle extends Entity {
    constructor(container, posX, posY) {
        super(container, "obstacle1", posX, posY); // llamar al constructor de Entity
        if (Math.random() > 0.5) this.element.classList.add("obstacle2"); // 50% de probabilidad de aparecer
    }
}

// Nubes
class Cloud extends Entity {
    constructor(container, posX, posY) {
        super(container, "cloud", posX, posY); // llamar al constructor de Entity
    }
}

// Clase principal del juego
class Game {
    constructor() {
        this.floorY = 22;
        this.impulse = 900;
        this.gravity = 2500;

        this.container = document.getElementById("container");
        this.floor = document.getElementById("floor");
        this.textScore = document.getElementById("score");
        this.gameOver = document.getElementById("game-over");
        this.character = new Character(this.container, this.floorY, this.impulse, this.gravity);

        // Variables del juego
        this.floorX = 0;
        this.velScenario = 1280 / 3;
        this.gameVel = 1;
        this.score = 0;
        this.stopped = false;
        this.gameStarted = { value: false }; // Bandera para iniciar el juego

        // Obstáculos y nubes
        this.timeObstacle = 2;
        this.timeObstacleMin = 0.7; //tiempo minimo entre obstaculos.
        this.timeObstacleMax = 1.8; //tiempo maximo entre obstaculos.
        this.obstacles = [];

        this.timeCloud = 0.5;
        this.timeCloudMin = 0.7; //tiempo minimo entre nubes.
        this.timeCloudMax = 2.7; //tiempo maximo entre nubes.
        this.maxCloudY = 270;
        this.minCloudY = 100;
        this.clouds = [];
        this.velCloud = 0.5;

        // Audios
        this.audioJump = new Audio("audio/jump.mp3");
        this.audioCrashed = new Audio("audio/crashed.mp3");
        this.audioSpeed = new Audio("audio/spin.mp3");
        this.audioSuper = new Audio("audio/super.mp3");
        this.backgroundMusic = new Audio("audio/BGMusic.mp3");
        this.backgroundMusic.loop = true;
        this.backgroundMusic.volume = 0.3;

        document.addEventListener("keydown", ev => this.handleKeyDown(ev));
    }

    start() {
        this.gameOver.innerText = "Presiona ESPACIO para comenzar";
        this.gameOver.style.display = "block";
        this.loop();
    }

    handleKeyDown(ev) {
        if (ev.keyCode == 32) {
            this.character.jump(this.audioJump, this.gameStarted, this.gameOver, this.backgroundMusic, this.stopped);
        }
        if (ev.keyCode == 82 && this.stopped) { // Tecla R
            location.reload();
        }
    }


    loop() { // Ciclo del juego al restarlos, obtienes los milisegundos transcurridos.
        // Dividir entre 1000 lo convierte en segundos (deltaTime). 
        deltaTime = (new Date() - time) / 1000; // Calcula el tiempo entre frames
        time = new Date(); // time es la hora del frame anterior.
        this.update(); // Actualizar.
        requestAnimationFrame(() => this.loop()); // llamar a loop por frame y adaptar la animacion a la velocidad del navegador.
    }

    update() {
        if (this.stopped) return;

        this.moveFloor();
        this.character.update(deltaTime);

        if (this.gameStarted.value) {
            this.decideCreateObstacle();
            this.moveObstacles();
            this.detectCollision();
        }
        this.decideCreateClouds();
        this.moveClouds();
    }

    // Movimiento del piso
    moveFloor() {
        this.floorX += this.calculateMove();
        this.floor.style.left = -(this.floorX % this.container.clientWidth) + "px"; // Usa el modulo del ancho del contenedor 
        // para simular que el piso es infinito
    }

    calculateMove() {
        return this.velScenario * deltaTime * this.gameVel;
    }

    // Obstáculos
    decideCreateObstacle() {
        this.timeObstacle -= deltaTime;
        if (this.timeObstacle <= 0) {
            this.createObstacle();
        }
    }

    createObstacle() {
        let obstacle = new Obstacle(this.container, this.container.clientWidth, 16); // El clientWidth es el ancho visible de un elemento incluyendo el padding
        this.obstacles.push(obstacle);
        this.timeObstacle = this.timeObstacleMin + Math.random() * (this.timeObstacleMax - this.timeObstacleMin) / this.gameVel;
    }

    moveObstacles() {
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            if (this.obstacles[i].posX < -this.obstacles[i].element.clientWidth) {
                this.obstacles[i].remove();
                this.obstacles.splice(i, 1);
                this.getPoints();
            } else {
                this.obstacles[i].move(this.calculateMove());
            }
        }
    }

    // Nubes
    decideCreateClouds() {
        this.timeCloud -= deltaTime;
        if (this.timeCloud <= 0) {
            this.createCloud();
        }
    }

    createCloud() {
        let cloud = new Cloud(this.container, this.container.clientWidth, this.minCloudY + Math.random() * (this.maxCloudY - this.minCloudY));
        this.clouds.push(cloud);
        this.timeCloud = this.timeCloudMin + Math.random() * (this.timeCloudMax - this.timeCloudMin) / this.gameVel;
    }

    moveClouds() {
        for (let i = this.clouds.length - 1; i >= 0; i--) {
            if (this.clouds[i].posX < -this.clouds[i].element.clientWidth) {
                this.clouds[i].remove();
                this.clouds.splice(i, 1);
            } else {
                this.clouds[i].move(this.calculateMove() * this.velCloud);
            }
        }
    }

    // Puntaje
    getPoints() {
        this.score++;
        this.textScore.innerText = this.score;

        if (this.score === 10) {
            this.gameVel += 0.5;
            this.character.element.style.backgroundImage = "url('img/sonic-rapido.png')";
            this.audioSpeed.play();
        }
        else if (this.score === 50) {
            this.gameVel += 0.5;
            this.character.element.style.backgroundImage = "url('img/super-sonic.png')";
            this.audioSuper.play();
        }
        else if (this.score === 100) {
            this.gameVel += 0.7;
            this.audioSpeed.play();
        }
    }

    // Colisiones
    detectCollision() {
        for (let i = 0; i < this.obstacles.length; i++) {
            if (this.obstacles[i].posX > this.character.posX + this.character.element.clientWidth) {
                break;
            } else {
                if (this.isCollision(this.character.element, this.obstacles[i].element, 10, 30, 15, 20)) {
                    this.gameOverFunc();
                }
            }
        }
    }

    isCollision(a, b, paddingTop, paddingRight, paddingBottom, paddingLeft) { // Obtiene las posiciones y tamaños de los elementos a y b en pantalla.
        
        let aRect = a.getBoundingClientRect(); // aRect es el personaje.
        let bRect = b.getBoundingClientRect(); //bRect es el obstáculo.

        return !(
            ((aRect.top + aRect.height - paddingBottom) < (bRect.top)) || // Si el personaje está completamente debajo, no hay choque.
            (aRect.top + paddingTop > (bRect.top + bRect.height)) || // Si está completamente arriba, no hay choque.
            ((aRect.left + aRect.width - paddingRight) < bRect.left) || // Si está completamente a la izquierda, no hay choque.
            (aRect.left + paddingLeft > (bRect.left + bRect.width)) // Si está completamente a la derecha, no hay choque.
        );
        // Si ninguna condición de separación se cumple, entonces sí hay colisión.
    }

    // Game Over
    gameOverFunc() {
        this.crash();
        this.audioCrashed.play();
        this.gameOver.innerText = "GAME OVER\nPresiona R para reiniciar";
        this.gameOver.style.display = "block";
        this.backgroundMusic.pause();
        this.backgroundMusic.currentTime = 0;
    }

    crash() {
        this.character.element.classList.remove("character-running");
        this.character.element.classList.add("character-crashed");
        this.stopped = true;
    }
}

// Inicializar juego, esta función se llama cuando el documento HTML ya está cargado y listo.
function Init() {
    time = new Date(); // Guarda la hora actual en la variable time para calcular tiempo de frames.
    game = new Game();
    game.start();
}
