class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('score');
        
        // Размеры сетки
        this.gridSize = 20;
        this.cellSize = 0; // будет вычислен позже
        
        // Интервал игры (в миллисекундах) — увеличен для мобильных
        this.intervalDelay = 200;
        this.intervalId = null;
        
        // Начальное состояние
        this.reset();
        
        // Привязываем методы
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.gameLoop = this.gameLoop.bind(this);
        
        // Инициализация
        this.init();
    }
    
    reset() {
        // Змейка: начальная позиция (середина поля)
        const startX = Math.floor(this.gridSize / 2);
        const startY = Math.floor(this.gridSize / 2);
        
        this.snake = [
            {x: startX, y: startY},
            {x: startX - 1, y: startY},
            {x: startX - 2, y: startY}
        ];
        
        this.direction = 'right';
        this.nextDirection = 'right';
        this.food = this.generateFood();
        this.score = 0;
        this.gameOver = false;
        this.won = false;
        
        this.updateScore();
    }
    
    init() {
        // Устанавливаем размер канваса
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Управление с клавиатуры (для отладки на ПК)
        document.addEventListener('keydown', this.handleKeyDown);
        
        // Управление кнопками
        document.getElementById('btnUp').addEventListener('click', () => this.setDirection('up'));
        document.getElementById('btnDown').addEventListener('click', () => this.setDirection('down'));
        document.getElementById('btnLeft').addEventListener('click', () => this.setDirection('left'));
        document.getElementById('btnRight').addEventListener('click', () => this.setDirection('right'));
        
        // Свайп управление
        this.setupSwipeControls();
        
        // Кнопка рестарта
        document.getElementById('restartBtn').addEventListener('click', () => this.restart());
        
        // Запуск игры
        this.startGame();
    }
    
    resizeCanvas() {
        const container = this.canvas.parentElement;
        const size = Math.min(container.clientWidth, container.clientHeight, 400);
        this.canvas.width = size;
        this.canvas.height = size;
        this.cellSize = size / this.gridSize;
        this.draw();
    }
    
    setupSwipeControls() {
        let touchStartX = 0;
        let touchStartY = 0;
        let touchEndX = 0;
        let touchEndY = 0;
        
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, {passive: false});
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
        }, {passive: false});
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            touchEndX = e.changedTouches[0].clientX;
            touchEndY = e.changedTouches[0].clientY;
            
            const dx = touchEndX - touchStartX;
            const dy = touchEndY - touchStartY;
            const minDistance = 30;
            
            if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > minDistance) {
                // Горизонтальный свайп
                if (dx > 0) {
                    this.setDirection('right');
                } else {
                    this.setDirection('left');
                }
            } else if (Math.abs(dy) > minDistance) {
                // Вертикальный свайп
                if (dy > 0) {
                    this.setDirection('down');
                } else {
                    this.setDirection('up');
                }
            }
        }, {passive: false});
    }
    
    setDirection(newDirection) {
        if (this.gameOver) return;
        
        // Запрещаем разворот на 180 градусов
        const opposites = {
            'up': 'down',
            'down': 'up',
            'left': 'right',
            'right': 'left'
        };
        
        if (opposites[newDirection] !== this.direction) {
            this.nextDirection = newDirection;
        }
    }
    
    handleKeyDown(e) {
        const keyMap = {
            'ArrowUp': 'up',
            'ArrowDown': 'down',
            'ArrowLeft': 'left',
            'ArrowRight': 'right'
        };
        
        if (keyMap[e.key]) {
            e.preventDefault();
            this.setDirection(keyMap[e.key]);
        }
    }
    
    generateFood() {
        const maxAttempts = 1000;
        let attempts = 0;
        
        while (attempts < maxAttempts) {
            const food = {
                x: Math.floor(Math.random() * this.gridSize),
                y: Math.floor(Math.random() * this.gridSize)
            };
            
            if (!this.snake.some(segment => segment.x === food.x && segment.y === food.y)) {
                return food;
            }
            attempts++;
        }
        
        // Если не удалось найти место для еды, игрок выиграл
        this.won = true;
        return null;
    }
    
    move() {
        if (this.gameOver || this.won) return;
        
        // Обновляем направление
        this.direction = this.nextDirection;
        
        // Вычисляем новую голову
        const head = {...this.snake[0]};
        
        switch (this.direction) {
            case 'right': head.x++; break;
            case 'left': head.x--; break;
            case 'up': head.y--; break;
            case 'down': head.y++; break;
        }
        
        // Проверка на стены
        if (head.x < 0 || head.x >= this.gridSize || head.y < 0 || head.y >= this.gridSize) {
            this.gameOver = true;
            return;
        }
        
        // Проверка на еду
        const ateFood = this.food && head.x === this.food.x && head.y === this.food.y;
        
        // Добавляем новую голову
        this.snake.unshift(head);
        
        if (ateFood) {
            // Съели еду - увеличиваем счет и создаем новую еду
            this.score += 10;
            this.updateScore();
            this.food = this.generateFood();
            
            if (!this.food) {
                this.won = true;
            }
        } else {
            // Не съели еду - удаляем хвост
            this.snake.pop();
        }
        
        // Проверка на столкновение с собой (игнорируем голову)
        const headCollision = this.snake.slice(1).some(segment => 
            segment.x === head.x && segment.y === head.y
        );
        
        if (headCollision) {
            this.gameOver = true;
        }
    }
    
    updateScore() {
        this.scoreElement.textContent = this.score;
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Рисуем сетку
        for (let i = 0; i <= this.gridSize; i++) {
            this.ctx.beginPath();
            this.ctx.strokeStyle = '#2a3a5e';
            this.ctx.lineWidth = 0.5;
            
            // Вертикальные линии
            this.ctx.moveTo(i * this.cellSize, 0);
            this.ctx.lineTo(i * this.cellSize, this.canvas.height);
            
            // Горизонтальные линии
            this.ctx.moveTo(0, i * this.cellSize);
            this.ctx.lineTo(this.canvas.width, i * this.cellSize);
            
            this.ctx.stroke();
        }
        
        // Рисуем змейку
        this.snake.forEach((segment, index) => {
            const x = segment.x * this.cellSize;
            const y = segment.y * this.cellSize;
            
            if (index === 0) {
                // Голова
                this.ctx.fillStyle = '#4caf50';
            } else {
                // Тело
                const gradient = this.ctx.createLinearGradient(x, y, x + this.cellSize, y + this.cellSize);
                gradient.addColorStop(0, '#45a049');
                gradient.addColorStop(1, '#388e3c');
                this.ctx.fillStyle = gradient;
            }
            
            this.ctx.fillRect(x + 2, y + 2, this.cellSize - 4, this.cellSize - 4);
            
            // Глаза для головы
            if (index === 0) {
                this.ctx.fillStyle = 'white';
                const eyeSize = this.cellSize / 6;
                
                if (this.direction === 'right' || this.direction === 'left') {
                    // Горизонтальное движение
                    this.ctx.beginPath();
                    this.ctx.arc(x + this.cellSize * 0.7, y + this.cellSize * 0.3, eyeSize, 0, Math.PI * 2);
                    this.ctx.arc(x + this.cellSize * 0.7, y + this.cellSize * 0.7, eyeSize, 0, Math.PI * 2);
                    this.ctx.fillStyle = 'white';
                    this.ctx.fill();
                    
                    this.ctx.beginPath();
                    this.ctx.arc(x + this.cellSize * 0.7, y + this.cellSize * 0.3, eyeSize/2, 0, Math.PI * 2);
                    this.ctx.arc(x + this.cellSize * 0.7, y + this.cellSize * 0.7, eyeSize/2, 0, Math.PI * 2);
                    this.ctx.fillStyle = 'black';
                    this.ctx.fill();
                } else {
                    // Вертикальное движение
                    this.ctx.beginPath();
                    this.ctx.arc(x + this.cellSize * 0.3, y + this.cellSize * 0.7, eyeSize, 0, Math.PI * 2);
                    this.ctx.arc(x + this.cellSize * 0.7, y + this.cellSize * 0.7, eyeSize, 0, Math.PI * 2);
                    this.ctx.fillStyle = 'white';
                    this.ctx.fill();
                    
                    this.ctx.beginPath();
                    this.ctx.arc(x + this.cellSize * 0.3, y + this.cellSize * 0.7, eyeSize/2, 0, Math.PI * 2);
                    this.ctx.arc(x + this.cellSize * 0.7, y + this.cellSize * 0.7, eyeSize/2, 0, Math.PI * 2);
                    this.ctx.fillStyle = 'black';
                    this.ctx.fill();
                }
            }
        });
        
        // Рисуем еду
        if (this.food) {
            const x = this.food.x * this.cellSize;
            const y = this.food.y * this.cellSize;
            
            this.ctx.fillStyle = '#ff4444';
            this.ctx.beginPath();
            this.ctx.arc(x + this.cellSize/2, y + this.cellSize/2, this.cellSize/3, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Блики
            this.ctx.fillStyle = '#ff8888';
            this.ctx.beginPath();
            this.ctx.arc(x + this.cellSize/2 - 2, y + this.cellSize/2 - 2, this.cellSize/8, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        // Сообщения о конце игры
        if (this.gameOver) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.fillStyle = 'white';
            this.ctx.font = `bold ${this.cellSize * 1.5}px Arial`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('Игра окончена!', this.canvas.width/2, this.canvas.height/2 - this.cellSize);
            this.ctx.font = `${this.cellSize}px Arial`;
            this.ctx.fillText('Нажмите ↺', this.canvas.width/2, this.canvas.height/2 + this.cellSize);
        } else if (this.won) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.fillStyle = 'gold';
            this.ctx.font = `bold ${this.cellSize * 1.5}px Arial`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('Победа!', this.canvas.width/2, this.canvas.height/2 - this.cellSize);
            this.ctx.font = `${this.cellSize}px Arial`;
            this.ctx.fillStyle = 'white';
            this.ctx.fillText('Вы заполнили поле!', this.canvas.width/2, this.canvas.height/2 + this.cellSize);
        }
    }
    
    gameLoop() {
        this.move();
        this.draw();
    }
    
    startGame() {
        // Останавливаем предыдущий интервал, если есть
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        // Запускаем новый интервал
        this.intervalId = setInterval(() => this.gameLoop(), this.intervalDelay);
    }
    
    restart() {
        // Останавливаем интервал перед сбросом
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.reset();
        this.draw();
        this.startGame(); // Запускаем заново
    }
}

// Запуск игры после загрузки страницы
document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});