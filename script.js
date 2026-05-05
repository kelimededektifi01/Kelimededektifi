// ==========================================
// 1. DEĞİŞKENLER VE AYARLAR
// ==========================================
let level = 4;
let maxAttempts = 6;
let attempt = 0;
let currentCol = 1;
let word = "";
let score = 0;
let words = {};
let timer;
let gameActive = false;
let timeLeft =0; 
let playerName = "Dedektif"; 
let playerAvatar = "🕵️‍♂️";
let bestScore = localStorage.getItem('kelimeDedektifi_bestScore') || 0;
let shareEmojis = []; // Her tahminin sonucunu burada tutacağız

// ==========================================
// 2. KLAVYE
// ==========================================
// Klavye Yapılandırması 
const keyboardLetters = [
    ["E", "R", "T", "Y", "U", "I", "O", "P", "Ğ", "Ü"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Ş", "İ"],
    ["Enter", "Z", "C", "V", "B", "N", "M", "Ö", "Ç", "⌫"]
];
// Sanal Klavyeyi Ekrana Çizen Fonksiyon
function createKeyboard() {
    const keyboardEl = document.getElementById("keyboard");
    keyboardEl.innerHTML = ""; 

    keyboardLetters.forEach(row => {
        const rowEl = document.createElement("div");
        rowEl.className = "keyboard-row";

        row.forEach(key => {
            const btn = document.createElement("button");
            btn.textContent = key;
            btn.className = "key";
            btn.setAttribute("data-key", key);

            if (key === "Enter" || key === "⌫") btn.classList.add("wide");

            btn.addEventListener("click", () => {
                let eventKey = key;
                if (key === "⌫") eventKey = "Backspace";
                handleKey({ key: eventKey });
            });

            rowEl.appendChild(btn);
        });
        keyboardEl.appendChild(rowEl);
    });
}
// Klavyedeki Tuşları Boyayan Fonksiyon
function updateKeyboardUI(letter, status) {
    const keyBtn = document.querySelector(`.key[data-key="${letter}"]`);
    if (!keyBtn) return;

    if (status === "correct") {
        keyBtn.classList.remove("present", "wrong");
        keyBtn.classList.add("correct");
    } else if (status === "present" && !keyBtn.classList.contains("correct")) {
        keyBtn.classList.remove("wrong");
        keyBtn.classList.add("present");
    } else if (status === "wrong" && !keyBtn.classList.contains("correct") && !keyBtn.classList.contains("present")) {
        keyBtn.classList.add("wrong");
    }
}
// Klavye Renklerini Sıfırlama
function resetKeyboardUI() {
    document.querySelectorAll('.key').forEach(key => {
        key.classList.remove('correct', 'present', 'wrong');
    });
}

// seviye atlama eşikleri
const scoreThresholds = {
    4: 500,   // 5 harfe geçmek için gereken puan
    5: 1250,  // 6 harfe geçmek için gereken puan
    6: 2200,  // 7 harfe geçmek için gereken puan
    7: 3500,   // 8 harfe geçmek için gereken puan
    8: 5000   // OYUNU BİTİRME EŞİĞİ
};

//sesler
const successSound = new Audio('sounds/dogru.mp3'); 
const errorSound = new Audio('sounds/hata.mp3');
errorSound.volume = 1.0; 
errorSound.preload = 'auto';
errorSound.load();

const grid = document.getElementById("grid");
const startBtn = document.getElementById("startBtn");
const howBtn = document.getElementById("howBtn");
const hintBtn = document.getElementById("hintBtn");
const timeBtn = document.getElementById("timeBtn");
const howPopup = document.getElementById("howPopup");
const keyboardEl = document.getElementById("keyboard");

// ==========================================
// 3. BUTONLARIN ÇALIŞMA MANTIĞI (EVENT LISTENERS)
// ==========================================
// BAŞLAT BUTONU
// 1. Önce butonları değişken olarak tanımla (Dosyanın üst kısımlarına ekleyebilirsin)
const magnifierBtn = document.getElementById("magnifierBtn");


// 2. Başlat butonunun içini güncelle
startBtn.addEventListener("click", () => {
  const nameInput = document.getElementById("username").value;
  if (nameInput.trim() !== "") playerName = nameInput;

  document.getElementById("message").innerHTML = `İyi şanslar ${playerAvatar} <b>${playerName}</b>!`;
  document.querySelector(".menu").style.display = "none";
  document.querySelector(".buttons").style.display = "flex";
  
  // Puanı test için 500 yapalım (Butonlar çalışıyor mu görmek için)
  // score = 500; 
  // document.getElementById("score").innerText = score;

  startLevel();
});

// 3. Ekipman butonlarına tıklama özelliği ekle
magnifierBtn.addEventListener("click", useMagnifier);


// 4. Fonksiyonları dosyanın en altına (endGame fonksiyonundan sonraya) ekle
function useMagnifier() {
    if (!gameActive) return;
    if (score < 350) { playError(); document.getElementById("puanHataPopup").classList.remove("hidden"); return; }
    
    const allKeys = document.querySelectorAll('.key:not(.wide)');
    const wordUpper = word.toLocaleUpperCase("tr-TR");
    let candidates = Array.from(allKeys).filter(key => 
        !wordUpper.includes(key.getAttribute('data-key')) && 
        !key.classList.contains('wrong') &&
        !key.classList.contains('eliminated')
    );

    if (candidates.length > 0) {
        score -= 350;
        document.getElementById("score").innerText = score;

       // --- PUAN DÜŞME EFEKTİ (-350) ---
        const scoreElem = document.getElementById("score");
        const rect = scoreElem.getBoundingClientRect();
        const floatingText = document.createElement("div");
        
        floatingText.className = "score-minus";
        floatingText.innerText = "-350";
        // Yazının konumu
        floatingText.style.left = (rect.left + 20) + "px";
        floatingText.style.top = (rect.top + window.scrollY) + "px";
        
        document.body.appendChild(floatingText);
        
        // Animasyon bitince elementi temizle
        setTimeout(() => floatingText.remove(), 1000);

        for (let i = 0; i < 3 && candidates.length > 0; i++) {
            const randomIndex = Math.floor(Math.random() * candidates.length);
            candidates[randomIndex].classList.add('eliminated');
            candidates.splice(randomIndex, 1);
        }
        document.getElementById("message").innerText = "🧹 Süpürge 3 harfi eledi!";
    }
}

// YARDIM BUTONU
howBtn.addEventListener("click", () => howPopup.classList.remove("hidden"));
// İPUCU BUTONU
hintBtn.addEventListener("click", getHint);
// SÜRE EKLE BUTONU
timeBtn.addEventListener("click", () => {
    if (!gameActive) return;
    if (score < 200) {
        playError();
        document.getElementById("puanHataPopup").classList.remove("hidden");
        return;
    }
    score -= 200;
    timeLeft += 15; // 15 saniye ekle
    document.getElementById("score").innerText = score;
    
//  Puan Düşme Efekti (-200 yazısı)
    const scoreElem = document.getElementById("score");
    const rect = scoreElem.getBoundingClientRect();
    const floatingText = document.createElement("div");
    
    floatingText.className = "score-minus";
    floatingText.innerText = "-200";
    floatingText.style.left = (rect.left + 20) + "px";
    floatingText.style.top = rect.top + "px";
    
    document.body.appendChild(floatingText);
    
    // Animasyon bitince temizle
    setTimeout(() => floatingText.remove(), 1000);

    showTimeGain(15);
});
//KALVYE
document.addEventListener("keydown", handleKey);

// ==========================================
// 4. BAŞLANGIÇ İŞLEMLERİ
// ==========================================
const allWords = Object.values(wordsData).flat();
allWords.forEach(k => {
    const len = k.length;
    if (len >= 4 && len <= 8) {
        if (!words[len]) words[len] = [];
        words[len].push(k.toLocaleUpperCase("tr-TR"));
    }
});

window.onload = () => {
    document.getElementById("bestScore").innerText = bestScore;
    typeEffect();
};
// ==========================================
// 5. ANA FONKSİYONLAR
// ==========================================
function startLevel() {
  createKeyboard(); // Klavye her seviyede yeniden oluşturulur
  resetKeyboardUI(); // Renkler temizlenir
  gameActive = true;
  attempt = 0;
  currentCol = 1;
  grid.innerHTML = "";
  document.getElementById("level").innerText = level;

  const list = words[level];
  if (!list || list.length === 0) {
    setTimeout(startLevel, 500);
    return;
  }

  word = list[Math.floor(Math.random() * list.length)];

  for (let i = 0; i < maxAttempts; i++) {
    const row = document.createElement("div");
    row.className = "row";
    for (let j = 0; j < level; j++) {
      const box = document.createElement("div");
      box.className = "box";
      row.appendChild(box);
    }
    grid.appendChild(row);
  }
  setFirstLetter();
  startTimer();
}

function handleKey(e) {
  if (!gameActive) return;
  const row = grid.children[attempt];
  if (!row) return;
  const boxes = row.children;

  if (e.key === "Backspace" && currentCol > 1) {
    let targetIndex = currentCol - 1;

    // Eğer silmek istediğin kutu ipucuysa (locked), onu atla ve bir önceki boş kutuyu bul
    while (targetIndex > 0 && boxes[targetIndex].classList.contains('locked')) {
        targetIndex--;
    }

    // İlk harf (0. indeks) her zaman kilitli olduğu için targetIndex > 0 kontrolü önemli
    if (targetIndex > 0) {
        currentCol = targetIndex;
        boxes[currentCol].textContent = "";
    }

  } else if (e.key === "Enter") {
    checkWord();

  } else if (/^[a-zA-ZçğıöşüÇĞİÖŞÜ]$/.test(e.key) && currentCol < level) {

    // Eğer şu anki kutu kilitliyse (ipucu harfiyse), yazmak yerine bir sonrakine geç
    while (currentCol < level && boxes[currentCol].classList.contains('locked')) {
        currentCol++;
    }

    // Eğer hala satırın sonuna gelmediysek harfi yaz
    if (currentCol < level) {
    const activeBox = boxes[currentCol];
    activeBox.textContent = e.key.toLocaleUpperCase("tr-TR");

    activeBox.style.boxShadow = "0 0 15px #00c6ff"; 
    setTimeout(() => activeBox.style.boxShadow = "", 150);
    
    currentCol++;

    // Yazdıktan sonra bir sonraki kutu da kilitliyse (ipucuysa), imleci yine kaydır
        while (currentCol < level && boxes[currentCol].classList.contains('locked')) {
            currentCol++;
        }
      }    
  }
}

function checkWord() {
  if (!gameActive) return;
  const row = grid.children[attempt];
  const boxes = row.children;
  let guess = "";
  for (let i = 0; i < level; i++) guess += boxes[i].textContent;

  if (guess.length !== level) {
    playError();
    row.classList.add("shake");
    document.getElementById("message").innerText = "Eksik harf!";
    setTimeout(() => row.classList.remove("shake"), 400);
    return;
  }

  if (!words[level].includes(guess)) {
    showError(row, boxes);
    return;
  }

  let wordArr = word.split("");
  let guessArr = guess.split("");
  let result = new Array(level).fill("wrong");

  for (let i = 0; i < level; i++) {
    if (guessArr[i] === wordArr[i]) {
      result[i] = "correct";
      wordArr[i] = null;
    }
  }
  for (let i = 0; i < level; i++) {
    if (result[i] === "correct") continue;
    let index = wordArr.indexOf(guessArr[i]);
    if (index !== -1) {
      result[i] = "present";
      wordArr[index] = null;
    }
  }

  result.forEach((r, i) => {
    setTimeout(() => {
        boxes[i].classList.add("flip", r);
        updateKeyboardUI(guessArr[i], r); // KLAVYEYİ BOYA
    }, i * 200);
});

 if (guess === word) {
    gameActive = false;
    clearInterval(timer);
    successSound.play();

    // konfeti efekti
    const count = 200;
    const defaults = { origin: { y: 0.7 }, zIndex: 10000 };

    function fire(particleRatio, opts) {
        confetti({
            ...defaults,
            ...opts,
            particleCount: Math.floor(count * particleRatio),
            colors: ['#00c6ff', '#f1c40f', '#ffffff', '#0072ff']
        });
    }

    fire(0.25, { spread: 26, startVelocity: 55 });
    fire(0.2, { spread: 60 });
    fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
    fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
    fire(0.1, { spread: 120, startVelocity: 45 });

    for (let i = 0; i < level; i++) {
        setTimeout(() => boxes[i].classList.add('dance'), i * 100);
    }
    
    score += (level * 100) + (timeLeft * 3);
    document.getElementById("score").innerText = score;
    
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('kelimeDedektifi_bestScore', bestScore);
        document.getElementById("bestScore").innerText = bestScore;
    }

    // seviye kontrolü
   if (score >= scoreThresholds[level]) {
    if (level < 8) {
        // Bir sonraki seviyeye geçiş (5, 6, 7 veya 8 harf)
        level++; 
        document.getElementById("message").innerHTML = `🚀 <b>TEBRİKLER!</b> ${score} puana ulaştın ve <b>${level} harfli</b> bölüme geçtin!`;
        setTimeout(startLevel, 2500);
    } else {
        // 8 harfli seviyede hedef puana (5000) ulaşıldı: OYUN BİTTİ
        gameActive = false;
        clearInterval(timer);
        
        // Yarım saniye bekleyip kazanan ekranını göster
        setTimeout(() => {
            endGame(true, "🏆 TEBRİKLER! Tüm vakaları çözdün ve Baş Dedektif rütbesine ulaştın!");
        }, 500);
        return; // Fonksiyondan çık, startLevel'ı çağırma
    }
} else {
    // Puan henüz yetersiz, aynı seviyede yeni kelimeye geç
    document.getElementById("message").innerHTML = `✅ Kelimeyi bildin! Seviye atlamak için ${scoreThresholds[level] - score} puan daha lazım.`;
    setTimeout(startLevel, 2500);
}
    return;
  }

  attempt++;
  currentCol = 1;
  if (attempt >= maxAttempts) {
    endGame(false, "Doğru kelime: " + word);
  } else {
    setTimeout(setFirstLetter, level * 200 + 200);
  }
}

// ==========================================
// 6. YARDIMCI SİSTEMLER
// ==========================================
function setFirstLetter() {
  const row = grid.children[attempt];
  if(row) {
    row.children[0].textContent = word[0];
    currentCol = 1;
  }
}

function startTimer() {
  clearInterval(timer);
  timeLeft = (level - 3) * 60;;
  const timerDisplay = document.getElementById("timer");
  timerDisplay.innerText = timeLeft;
  timerDisplay.style.color = "";

  timer = setInterval(() => {
    timeLeft--;
    timerDisplay.innerText = timeLeft;
    if (timeLeft <= 10 && timeLeft > 0) timerDisplay.style.color = "#ff4d4d";
    if (timeLeft <= 0) {
      clearInterval(timer);
      endGame(false, "⏰ Süre doldu!");
    }
  }, 1000);
}

function getHint() {
    if (!gameActive) return;

    if (score < 300) {// Puan kontrolü
        playError();
        document.getElementById("puanHataPopup").classList.remove("hidden");
        return;
    }

    const row = grid.children[attempt];
    const boxes = row.children;
    
  // 1. ADIM: Henüz ipucu verilmemiş kutuları bul
    let availableIndices = [];
    for (let j = 1; j < level; j++) {
        let isAlreadyFound = false;
        
        // Bu sütun (j) oyunun başından beri herhangi bir satırda yeşil (correct) oldu mu?
        for (let r = 0; r <= attempt; r++) {
            let cell = grid.children[r].children[j];
            if (cell.classList.contains("correct") || cell.classList.contains("locked")) {
                isAlreadyFound = true;
                break;
            }
        }
        // Eğer bu harf daha önce HİÇ bulunmadıysa ipucu listesine ekle
        if (!isAlreadyFound) {
            availableIndices.push(j);
        }
      }

    // 2. ADIM: Eğer boş yer varsa içlerinden RASTGELE birini seç
    if (availableIndices.length > 0) {
        // İndeks listesinden rastgele bir sayı seçiyoruz
        const randomIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
        const hintBox = boxes[randomIndex];

        // Harfi yerleştir ve "locked" sınıfı ile kilitle
        hintBox.textContent = word[randomIndex];
        hintBox.classList.add('locked'); 
        hintBox.classList.add('hint-flash');
        setTimeout(() => hintBox.classList.remove('hint-flash'), 800);

        // Puan düşme ve görsel efektler
        score -= 300;
        document.getElementById("score").innerText = score;

        // Puan düşme efekti (-300 yazısı)
        const scoreElem = document.getElementById("score");
        const rect = scoreElem.getBoundingClientRect();
        const floatingText = document.createElement("div");
        floatingText.className = "score-minus";
        floatingText.innerText = "-300";
        floatingText.style.left = (rect.left + 20) + "px";
        floatingText.style.top = rect.top + "px";
        document.body.appendChild(floatingText);
        setTimeout(() => floatingText.remove(), 1000);

      // Harf aldıktan sonra imleci (currentCol) satırdaki İLK BOŞ kutuya odakla
      let firstEmpty = -1;
      for (let i = 0; i < level; i++) {
        if (!boxes[i].classList.contains('locked') && boxes[i].textContent === "") {
            firstEmpty = i;
            break; 
        }
       }

      if (firstEmpty !== -1) {
        currentCol = firstEmpty; // Yazma sırasını boş olan o kutuya çek
      } else {
        // Eğer hiç boş yer kalmadıysa (tüm harfler ipucuyla dolduysa) otomatik kontrol et
        setTimeout(() => {
            checkWord();
        }, 500);
       }
    }
}

function endGame(win, msg) {
    gameActive = false;
    clearInterval(timer);

    const popup = document.getElementById("gameOver");
    const title = document.getElementById("gameOverTitle");
    const text = document.getElementById("gameOverText");

    title.innerText = win ? `🏆 TEBRİKLER ${playerAvatar}` : `💀 DOSYA KAPANDI ${playerAvatar}`;
    
    if (!win) {
        text.innerHTML = `${playerName}, ${msg}<br><br>Aranan Kelime: <span class="reveal-word">${word}</span><br>Skor: ${score}`;
    } else {
        text.innerHTML = `${playerName}, ${msg}<br>Skor: ${score}`;
    }

    popup.classList.remove("hidden");
}

function playError() {
    errorSound.pause(); 
    errorSound.currentTime = 0; 
    errorSound.volume = 1.0; 
    errorSound.play().catch(e => console.log("Ses çalma hatası:", e));
}

function showError(row, boxes) {
    playError();

    let toast = document.querySelector('.toast-error');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast-error';
        document.body.appendChild(toast);
    }
    
    let overlay = document.querySelector('.screen-shake-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'screen-shake-overlay';
        document.body.appendChild(overlay);
    }

    toast.innerText = "❌ KAYIT DIŞI KELİME!";
    toast.classList.add('show');
    overlay.classList.add('active');
    row.classList.add("shake");
    document.getElementById("message").innerText = "";

    setTimeout(() => {
        toast.classList.remove('show');
        overlay.classList.remove('active');
        row.classList.remove("shake");
        
        for (let i = 1; i < boxes.length; i++){
             if (!boxes[i].classList.contains('locked')) {
                boxes[i].textContent = "";
        } 
      }
      let lastFilled = 0;
        for (let i = 0; i < boxes.length; i++) {
            if (boxes[i].textContent !== "") lastFilled = i;
        }
        currentCol = lastFilled + 1;

        setFirstLetter();
    }, 1200);
}

function typeEffect() {
  const label = document.getElementById('inputLabel');
  if(!label) return;
  const text = "İsmini buraya yaz dedektif...";
  label.innerText = "";
  let i = 0;
  const timerType = setInterval(() => {
    if (i < text.length) {
      label.textContent += text.charAt(i);
      i++;
    } else {
      clearInterval(timerType);
    }
  }, 40);
}

// Süre Kazanma Efekti Fonksiyonu
function showTimeGain(amount) {
    const timerDisplay = document.getElementById("timer");
    const float = document.createElement("div");
    
    float.className = "floating-time";
    float.innerText = `+${amount}`;
    
    // Sürenin ekrandaki yerini hesapla
    const rect = timerDisplay.getBoundingClientRect();
    
    // Yazıyı sürenin tam üzerine (sayfa kaydırılmış olsa bile) konumlandır
    float.style.left = (rect.left + (rect.width / 2)) + "px";
    float.style.top = (rect.top + window.scrollY - 20) + "px";
    float.style.transform = "translateX(-50%)"; // Yatayda tam ortalaması için
    
    document.body.appendChild(float);
    
    setTimeout(() => float.remove(), 800);
}

function selectAvatar(emoji, element) {
  playerAvatar = emoji;
  document.querySelectorAll('.avatar').forEach(el => el.classList.remove('active'));
  element.classList.add('active');
}

function closePuanPopup() {
    document.getElementById("puanHataPopup").classList.add("hidden");
}

function closeHow() { howPopup.classList.add("hidden"); }
function showPuanHata() {
    playError();
    document.getElementById("puanHataPopup").classList.remove("hidden");
}