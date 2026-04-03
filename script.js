const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');

let currentGame = '', score = 0, paused = false, gameActive = false, difficulty = 1, animationId;
let player = { x: 160, y: 300, w: 25, h: 25, emoji: '', dy: 0 }; // w, h를 실제 판정 크기로 조절
let objects = [];
const keys = {};

// 키보드 이벤트 리스너
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);
window.addEventListener('keydown', e => { if(e.code === 'KeyP') togglePause(); });

function showMainMenu() {
    gameActive = false;
    cancelAnimationFrame(animationId);
    document.getElementById('main-menu').style.display = 'block';
    document.getElementById('char-select').style.display = 'none';
    document.getElementById('game-stage').style.display = 'none';
}

function showCharSelect() {
    document.getElementById('main-menu').style.display = 'none';
    document.getElementById('char-select').style.display = 'block';
}

function startZombieGame(emoji) {
    currentGame = 'zombie';
    player.emoji = emoji;
    initGame("🧟 좀비 피하기");
}

function startFallGame() {
    currentGame = 'fall';
    player.emoji = '⚡'; 
    initGame("🐹 피카츄 낙하");
}

function initGame(title) {
    document.getElementById('game-stage').style.display = 'block';
    document.getElementById('main-menu').style.display = 'none';
    document.getElementById('char-select').style.display = 'none';
    document.getElementById('game-title').innerText = title;
    
    score = 0; paused = false; gameActive = true; objects = []; 
    player.x = 160; 
    
    if (currentGame === 'zombie') {
        player.y = 300;
        player.dy = 0;
    } else {
        player.y = 200;
        player.dy = -10; // [개선] 시작하자마자 살짝 위로 점프하여 여유 제공
        // 시작 직후 발판이 바로 나타나도록 초기화
        objects.push({x: 130, y: 350, w: 100, h: 15});
        objects.push({x: 50, y: 500, w: 100, h: 15});
    }
    update();
}

function setDifficulty(n) { 
    difficulty = n; 
}

function togglePause() { 
    if(!gameActive) return;
    paused = !paused; 
    document.getElementById('pause-msg').style.display = paused ? 'block' : 'none';
}

function update() {
    if (!gameActive) return;
    if (!paused) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 플레이어 이동 (좌우)
        if (keys['ArrowLeft'] && player.x > 0) player.x -= 5;
        if (keys['ArrowRight'] && player.x < canvas.width - 30) player.x += 5;
        
        // 게임 모드별 로직
        if (currentGame === 'zombie') {
            if (keys['ArrowUp'] && player.y > 0) player.y -= 5;
            if (keys['ArrowDown'] && player.y < canvas.height - 30) player.y += 5;
            // 좀비 생성 빈도 조절
            if (Math.random() < 0.03 * difficulty) {
                objects.push({ x: Math.random() * (canvas.width - 30), y: -30, w: 20, h: 20 });
            }
        } else {
            player.dy += 0.4 * difficulty; // 중력
            player.y += player.dy;
            // 발판 생성
            if (objects.length < 6 && Math.random() < 0.05) {
                objects.push({ x: Math.random() * (canvas.width - 80), y: 450, w: 80, h: 15 });
            }
        }

        ctx.font = "30px Arial";
        for (let i = objects.length - 1; i >= 0; i--) {
            let o = objects[i];
            if (currentGame === 'zombie') {
                o.y += (3 * difficulty); 
                ctx.fillText('🧟', o.x, o.y + 25);
                
                // [개선] 좀비 충돌 판정 정교화 (히트박스 축소)
                // 캐릭터의 중심점과 좀비의 중심점 거리를 계산하여 아주 가까울 때만 충돌 처리
                let pCenterX = player.x + 15;
                let pCenterY = player.y + 15;
                let zCenterX = o.x + 15;
                let zCenterY = o.y + 15;
                
                let dist = Math.sqrt((pCenterX - zCenterX)**2 + (pCenterY - zCenterY)**2);
                if (dist < 22) { // 22픽셀 이내로 겹칠 때만 사망 (매우 정교함)
                    return gameOver("좀비에게 잡혔습니다!");
                }
            } else {
                o.y -= (2 * difficulty); 
                ctx.fillStyle = '#4caf50'; 
                ctx.fillRect(o.x, o.y, o.w, o.h);
                
                // [개선] 발판 착지 판정 (캐릭터 발밑만 체크)
                if (player.dy > 0 && 
                    player.y + 30 >= o.y && player.y + 30 <= o.y + 20 && 
                    player.x + 25 > o.x && player.x < o.x + o.w) {
                    player.y = o.y - 30; 
                    player.dy = -8; // 발판을 밟으면 자동으로 살짝 점프 (포켓몬 컨셉)
                    score += 50; // 발판 밟으면 추가 점수
                }
            }
            // 화면 밖 오브젝트 제거
            if (o.y > 500 || o.y < -100) objects.splice(i, 1);
        }

        // 낙하 게임 사망 판정
        if (currentGame === 'fall' && player.y > canvas.height) {
            return gameOver("바닥으로 떨어졌습니다!");
        }

        // 플레이어 그리기
        ctx.fillText(player.emoji, player.x, player.y + 30);
        
        score++; 
        scoreEl.innerText = Math.floor(score / 10);
    }
    animationId = requestAnimationFrame(update);
}

function gameOver(msg) {
    gameActive = false; 
    alert("게임 오버!\n" + msg + "\n최종 점수: " + Math.floor(score / 10)); 
    showMainMenu();
}