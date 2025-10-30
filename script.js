// ==========================================================
// 1. الثوابت والمتغيرات الأساسية
// ==========================================================
const COOLDOWN_TIME = 10; // 10 ثوانٍ
const MAX_ROLL_NUMBER = 10000;
const SPECIAL_BONUS_THRESHOLD = 5000; // عتبة الرقم الخاص
const REFERRAL_BONUS = 5000;

let currentScore = 0;
let highestScore = 0;
let username = '';
let countryCode = '';
let selectedLanguage = 'ar';
let isCooldown = false;
let cooldownInterval;

// محاكاة قاعدة البيانات المحلية (Local Storage)
let usersData = JSON.parse(localStorage.getItem('rareNumberUsers')) || [];

// قائمة الدول المستخدمة (مع الأعلام)
const allCountries = [
    { code: 'SA', name_ar: 'السعودية', name_en: 'Saudi Arabia', flag: '🇸🇦' },
    { code: 'EG', name_ar: 'مصر', name_en: 'Egypt', flag: '🇪🇬' },
    { code: 'AE', name_ar: 'الإمارات', name_en: 'UAE', flag: '🇦🇪' },
    { code: 'QA', name_ar: 'قطر', name_en: 'Qatar', flag: '🇶🇦' },
    { code: 'KW', name_ar: 'الكويت', name_en: 'Kuwait', flag: '🇰🇼' },
    { code: 'JO', name_ar: 'الأردن', name_en: 'Jordan', flag: '🇯🇴' },
    { code: 'DZ', name_ar: 'الجزائر', name_en: 'Algeria', flag: '🇩🇿' },
    { code: 'MA', name_ar: 'المغرب', name_en: 'Morocco', flag: '🇲🇦' },
    { code: 'US', name_ar: 'الولايات المتحدة', name_en: 'USA', flag: '🇺🇸' },
    { code: 'GB', name_ar: 'المملكة المتحدة', name_en: 'UK', flag: '🇬🇧' },
    { code: 'FR', name_ar: 'فرنسا', name_en: 'France', flag: '🇫🇷' },
    // يمكن إضافة المزيد هنا
];

// قاموس الترجمة
const translations = {
    "app-title": { "ar": "لعبة الأرقام النادرة العالمية", "en": "Global Rare Number Game" },
    "select-language": { "ar": "اختر لغة التصفح", "en": "Select Browsing Language" },
    "username-placeholder": { "ar": "اسم المستخدم (مرة واحدة)", "en": "Username (Once)" },
    "setup-title": { "ar": "إعداد حسابك", "en": "Account Setup" },
    "select-country-title": { "ar": "اختر دولتك:", "en": "Select Your Country:" },
    "search-country-placeholder": { "ar": "ابحث عن دولتك", "en": "Search for your country" },
    "start-button": { "ar": "ابدأ اللعبة", "en": "Start Game" },
    "high-score-box-title": { "ar": "أعلى سكور:", "en": "Highest Score:" },
    "current-score-box-title": { "ar": "السكور الحالي:", "en": "Current Score:" },
    "initial-roll-text": { "ar": "اضغط على الزر", "en": "Press the Button" },
    "roll-button-text": { "ar": "احصل على رقم نادر", "en": "Get a Rare Number" },
    "leaderboard-title": { "ar": "🏆 المتصدرون (الأفراد)", "en": "🏆 Top Users (Global)" },
    "countries-leaderboard-title": { "ar": "🌐 المتصدرون (الدول)", "en": "🌐 Top Countries (Aggregate)" },
    "share-button-text": { "ar": "شارك لأصحابك (Share this for your friends)", "en": "Share this for your friends (Earn 5000)" },
    "username-label": { "ar": "الاسم:", "en": "Name:" },
    "country-label": { "ar": "الدولة:", "en": "Country:" },
    "high-score-label": { "ar": "أعلى سكور:", "en": "Highest Score:" },
    "join-date-label": { "ar": "تاريخ الانضمام:", "en": "Join Date:" },
    "time-spent-label": { "ar": "الوقت المستغرق:", "en": "Time Spent:" },
    "special-action-title": { "ar": "رقم نادر جداً!", "en": "Extremely Rare Number!" },
    "special-action-question": { "ar": "هل تريد إضافة [VALUE] إلى رصيدك أم خصمه من متصدر؟", "en": "Do you want to add [VALUE] to your score or deduct it from a leader?" },
    "add-score-button": { "ar": "إضافة لرصيدي", "en": "Add to My Score" },
    "deduct-score-button": { "ar": "الخصم من المتصدر", "en": "Deduct from Leader" },
    "deduct-target-placeholder": { "ar": "اختر المتصدر للخصم منه", "en": "Select Leader to Deduct From" },
};

// ==========================================================
// 2. إدارة اللغة والواجهة
// ==========================================================

function translateUI() {
    document.querySelectorAll('[data-lang]').forEach(element => {
        const key = element.getAttribute('data-lang');
        if (translations[key] && translations[key][selectedLanguage]) {
            let text = translations[key][selectedLanguage];
            if (element.tagName === 'INPUT' && element.hasAttribute('placeholder')) {
                element.placeholder = text;
            } else {
                element.textContent = text;
            }
        }
    });

    // تحديث اتجاه النص
    document.body.setAttribute('dir', selectedLanguage === 'ar' ? 'rtl' : 'ltr');
    document.getElementById('lang-toggle-btn').textContent = selectedLanguage === 'ar' ? 'EN' : 'AR';
}

function setLanguage(lang) {
    selectedLanguage = lang;
    localStorage.setItem('gameLang', lang);
    translateUI();
    document.getElementById('language-select').style.display = 'none';

    // التحقق من حالة المستخدم
    if (localStorage.getItem('username')) {
        loadGame();
    } else {
        document.getElementById('setup-screen').style.display = 'flex';
        renderCountryList();
    }
}

function toggleLanguage() {
    selectedLanguage = selectedLanguage === 'ar' ? 'en' : 'ar';
    localStorage.setItem('gameLang', selectedLanguage);
    translateUI();
}


// ==========================================================
// 3. إدارة المستخدم والدولة (التخزين الدائم)
// ==========================================================

function renderCountryList() {
    const listElement = document.getElementById('country-list');
    listElement.innerHTML = '';
    
    allCountries.forEach(country => {
        const countryName = country[`name_${selectedLanguage}`];
        const countryBox = document.createElement('div');
        countryBox.className = 'country-box';
        countryBox.setAttribute('data-code', country.code);
        countryBox.innerHTML = `${country.flag} ${countryName}`;
        countryBox.onclick = () => selectCountry(country.code);
        listElement.appendChild(countryBox);
    });
}

function filterCountries() {
    const query = document.getElementById('country-search').value.toLowerCase();
    document.querySelectorAll('.country-box').forEach(box => {
        const name = box.textContent.toLowerCase();
        if (name.includes(query)) {
            box.style.display = 'block';
        } else {
            box.style.display = 'none';
        }
    });
}

function selectCountry(code) {
    countryCode = code;
    document.querySelectorAll('.country-box').forEach(box => {
        box.classList.remove('selected');
        if (box.getAttribute('data-code') === code) {
            box.classList.add('selected');
        }
    });
    // تفعيل زر البدء بعد اختيار الدولة والتحقق من اسم المستخدم
    checkSetupValidity();
}

function checkSetupValidity() {
    const usernameInput = document.getElementById('username-input').value.trim();
    const startGameBtn = document.getElementById('start-game-btn');
    if (usernameInput && countryCode) {
        startGameBtn.disabled = false;
    } else {
        startGameBtn.disabled = true;
    }
}

function startGame() {
    username = document.getElementById('username-input').value.trim();
    if (!username || !countryCode) return;

    const countryInfo = allCountries.find(c => c.code === countryCode);
    const joinTime = new Date().toISOString();

    // حفظ بيانات المستخدم لأول مرة
    localStorage.setItem('username', username);
    localStorage.setItem('countryCode', countryCode);
    localStorage.setItem('joinTime', joinTime);

    // إضافة المستخدم إلى قائمة المستخدمين العالمية المحاكاة
    const newUser = { username, countryCode, highestScore: 0, joinTime, totalTimeSpent: 0 };
    usersData.push(newUser);
    localStorage.setItem('rareNumberUsers', JSON.stringify(usersData));

    // بدء اللعبة
    loadGame();
}

// ==========================================================
// 4. منطق اللعبة والسكور
// ==========================================================

function loadGame() {
    // تحميل البيانات المحفوظة
    username = localStorage.getItem('username');
    countryCode = localStorage.getItem('countryCode');
    const userIndex = usersData.findIndex(u => u.username === username);
    if (userIndex !== -1) {
        highestScore = usersData[userIndex].highestScore;
        currentScore = localStorage.getItem('currentScore') ? parseInt(localStorage.getItem('currentScore')) : 0;
    }

    // إخفاء شاشات الإعداد
    document.getElementById('setup-screen').style.display = 'none';
    document.getElementById('main-game-screen').style.display = 'flex';

    // تحديث الواجهة
    updateGameDisplays();
    checkCooldownState();
    updateLeaderboards();
    startTrackingTime();
}

function updateGameDisplays() {
    const countryName = allCountries.find(c => c.code === countryCode)[`name_${selectedLanguage}`];

    // تحديث الهيدر
    document.getElementById('user-initial').textContent = username.charAt(0).toUpperCase();

    // تحديث السكور
    document.getElementById('highest-score-display').textContent = highestScore;
    document.getElementById('current-score-display').textContent = currentScore;
    
    // تحديث قائمة معلومات المستخدم
    document.getElementById('info-username').textContent = username;
    document.getElementById('info-country').textContent = countryName;
    document.getElementById('info-high-score').textContent = highestScore;

    // تحديث بيانات التوقيت
    const joinDate = new Date(localStorage.getItem('joinTime'));
    document.getElementById('info-join-date').textContent = joinDate.toLocaleDateString(selectedLanguage);
    document.getElementById('info-time-spent').textContent = formatTime(usersData.find(u => u.username === username).totalTimeSpent);
}

// منطق توليد الأرقام النادرة (Rarity Logic)
function generateRareNumber() {
    // استخدام دالة الأس (Power function) لتركيز الاحتمالات على الأرقام الأدنى (منحنى حاد جداً)
    // Math.pow(Math.random(), X) حيث كلما زادت X زادت الندرة للأرقام العالية
    const RARITY_FACTOR = 3; 
    let steepFactor = Math.pow(Math.random(), RARITY_FACTOR);
    
    // لضمان وجود فرصة لرقم مليون (0.001%)، يجب أن يكون العامل تقريباً 0.00001
    // لكننا نقتصر على 10000 كحد أقصى للتبسيط
    
    let randomNumber = Math.floor(steepFactor * MAX_ROLL_NUMBER) + 1;
    
    // *تصحيح الندرة*: إذا كان الرقم العشوائي العادي (Math.random) أقل من 0.0001، اضمن رقم عالي جداً
    if (Math.random() < 0.00001) { // 1 في 100,000 محاولة (للحصول على رقم قريب من MAX)
         randomNumber = Math.floor(Math.random() * 500) + 9500; // بين 9500 و 10000
    }

    return randomNumber;
}

function rollNumber() {
    if (isCooldown) return;
    
    const number = generateRareNumber();
    document.getElementById('random-number-display').textContent = number;

    // تفعيل المؤقت
    startCooldown();

    if (number >= SPECIAL_BONUS_THRESHOLD) {
        // إذا كان الرقم خاصاً
        document.getElementById('special-number-value').textContent = number;
        document.getElementById('special-action-area').style.display = 'block';
        populateDeductTargetList(); // ملء قائمة الخصم
    } else {
        // إضافة النقاط بشكل طبيعي
        currentScore += number;
        updateUserScore(currentScore);
        document.getElementById('special-action-area').style.display = 'none';
    }
}

// ==========================================================
// 5. إدارة المؤقت (10 ثوانٍ)
// ==========================================================

function startCooldown() {
    isCooldown = true;
    const button = document.getElementById('roll-button');
    const timerDisplay = document.getElementById('cooldown-timer');
    button.disabled = true;
    timerDisplay.style.color = 'var(--error-color)';
    
    const cooldownEnd = Date.now() + COOLDOWN_TIME * 1000;
    localStorage.setItem('cooldownEnd', cooldownEnd);

    let remainingTime = COOLDOWN_TIME;
    
    if (cooldownInterval) clearInterval(cooldownInterval);
    
    countdownInterval = setInterval(() => {
        remainingTime--;

        if (remainingTime <= 0) {
            clearInterval(countdownInterval);
            isCooldown = false;
            button.disabled = false;
            timerDisplay.textContent = selectedLanguage === 'ar' ? 'جاهز الآن!' : 'Ready Now!';
            timerDisplay.style.color = 'var(--primary-color)';
            localStorage.removeItem('cooldownEnd');
            return;
        }

        timerDisplay.textContent = `${remainingTime}s`;
        
    }, 1000);
}

function checkCooldownState() {
    const cooldownEnd = localStorage.getItem('cooldownEnd');
    if (cooldownEnd) {
        const remainingMillis = cooldownEnd - Date.now();
        if (remainingMillis > 0) {
            const remainingSeconds = Math.ceil(remainingMillis / 1000);
            startCooldownFromRemaining(remainingSeconds);
        } else {
            localStorage.removeItem('cooldownEnd');
        }
    }
}

function startCooldownFromRemaining(remainingTime) {
    isCooldown = true;
    const button = document.getElementById('roll-button');
    button.disabled = true;
    
    if (cooldownInterval) clearInterval(cooldownInterval);

    countdownInterval = setInterval(() => {
        remainingTime--;
        
        if (remainingTime <= 0) {
            clearInterval(countdownInterval);
            isCooldown = false;
            button.disabled = false;
            document.getElementById('cooldown-timer').textContent = selectedLanguage === 'ar' ? 'جاهز الآن!' : 'Ready Now!';
            localStorage.removeItem('cooldownEnd');
            return;
        }
        document.getElementById('cooldown-timer').textContent = `${remainingTime}s`;
    }, 1000);
}


// ==========================================================
// 6. لوحات المتصدرين والمكافآت
// ==========================================================

function updateUserScore(newScore) {
    currentScore = newScore;
    localStorage.setItem('currentScore', currentScore);
    
    if (currentScore > highestScore) {
        highestScore = currentScore;
        const userIndex = usersData.findIndex(u => u.username === username);
        if (userIndex !== -1) {
            usersData[userIndex].highestScore = highestScore;
        }
        localStorage.setItem('rareNumberUsers', JSON.stringify(usersData));
    }
    
    updateGameDisplays();
    updateLeaderboards();
}

function updateLeaderboards() {
    // 1. ترتيب لوحة المتصدرين الأفراد
    usersData.sort((a, b) => b.highestScore - a.highestScore);
    localStorage.setItem('rareNumberUsers', JSON.stringify(usersData)); // تحديث التخزين

    const usersList = document.getElementById('users-leaderboard');
    usersList.innerHTML = '';
    
    usersData.slice(0, 25).forEach((user, index) => { // عرض أول 25 فقط
        const country = allCountries.find(c => c.code === user.countryCode);
        const countryName = country ? country[`name_${selectedLanguage}`] : user.countryCode;
        const listItem = document.createElement('li');
        listItem.innerHTML = `
            <span>#${index + 1} - ${user.username} ${country ? country.flag : ''}</span>
            <span>${user.highestScore}</span>
        `;
        usersList.appendChild(listItem);
    });

    // 2. تجميع نقاط الدول (محاكاة المجموع التراكمي)
    const countryScores = usersData.reduce((acc, user) => {
        if (!acc[user.countryCode]) {
            acc[user.countryCode] = 0;
        }
        acc[user.countryCode] += user.highestScore;
        return acc;
    }, {});

    const sortedCountries = Object.keys(countryScores).sort((a, b) => countryScores[b] - countryScores[a]);
    const countriesList = document.getElementById('countries-leaderboard');
    countriesList.innerHTML = '';
    
    sortedCountries.slice(0, 10).forEach((code, index) => {
        const country = allCountries.find(c => c.code === code);
        const countryName = country ? country[`name_${selectedLanguage}`] : code;
        const countryFlag = country ? country.flag : '❓';
        const listItem = document.createElement('li');
        listItem.innerHTML = `
            <span>#${index + 1} - ${countryName} ${countryFlag}</span>
            <span>${countryScores[code]}</span>
        `;
        countriesList.appendChild(listItem);
    });
}


// ==========================================================
// 7. منطق الخصم والإضافة (5000+)
// ==========================================================

function populateDeductTargetList() {
    const select = document.getElementById('deduct-target-select');
    select.innerHTML = `<option value="" disabled selected>${translations['deduct-target-placeholder'][selectedLanguage]}</option>`;

    // عرض أول 25 شخص فقط (لأن الخصم متاح منهم فقط)
    usersData.slice(0, 25).forEach((user) => {
        if (user.username !== username) { // لا يمكن الخصم من نفسه
            const option = document.createElement('option');
            option.value = user.username;
            option.textContent = `${user.username} (${user.highestScore})`;
            select.appendChild(option);
        }
    });
}

function addSpecialScore() {
    const specialNumber = parseInt(document.getElementById('special-number-value').textContent);
    currentScore += specialNumber;
    updateUserScore(currentScore);
    document.getElementById('special-action-area').style.display = 'none';
}

function deductSpecialScore() {
    const specialNumber = parseInt(document.getElementById('special-number-value').textContent);
    const targetUsername = document.getElementById('deduct-target-select').value;
    
    if (!targetUsername) {
        alert(selectedLanguage === 'ar' ? "الرجاء اختيار مستخدم للخصم منه." : "Please select a user to deduct from.");
        return;
    }

    const targetIndex = usersData.findIndex(u => u.username === targetUsername);
    if (targetIndex !== -1) {
        // الخصم من أعلى سكور للمستخدم الهدف
        usersData[targetIndex].highestScore = Math.max(0, usersData[targetIndex].highestScore - specialNumber);
        
        // حفظ التغييرات وتحديث لوحة الصدارة
        localStorage.setItem('rareNumberUsers', JSON.stringify(usersData));
        updateLeaderboards();
        
        alert(`${selectedLanguage === 'ar' ? 'تم خصم' : 'Deducted'} ${specialNumber} ${selectedLanguage === 'ar' ? 'من' : 'from'} ${targetUsername}!`);
        document.getElementById('special-action-area').style.display = 'none';
    }
}


// ==========================================================
// 8. وظائف إضافية (المشاركة والتوقيت)
// ==========================================================

function shareLink() {
    const link = `${window.location.href}?ref=${encodeURIComponent(username)}`;
    navigator.clipboard.writeText(link).then(() => {
        const statusElement = document.getElementById('share-link-status');
        statusElement.textContent = selectedLanguage === 'ar' 
            ? `تم نسخ الرابط! عند ضغط صديقك عليه، ستكسب ${REFERRAL_BONUS} نقاط.`
            : `Link copied! When your friend clicks it, you'll earn ${REFERRAL_BONUS} points.`;
        setTimeout(() => statusElement.textContent = '', 5000);
    }).catch(err => {
        console.error('Failed to copy text: ', err);
        alert(selectedLanguage === 'ar' ? 'فشل في نسخ الرابط. الرابط هو: ' + link : 'Failed to copy link. Link is: ' + link);
    });
}

function checkReferral() {
    const urlParams = new URLSearchParams(window.location.search);
    const referrer = urlParams.get('ref');

    if (referrer && referrer !== username && localStorage.getItem('refClaimed') !== referrer) {
        // التأكد من أن المستخدم ليس هو المُحيل وأنه لم يقم بالمكافأة بعد
        const referredUserIndex = usersData.findIndex(u => u.username === referrer);
        if (referredUserIndex !== -1) {
            
            // إضافة المكافأة إلى المُحيل (المستخدم الذي شارك الرابط)
            usersData[referredUserIndex].highestScore += REFERRAL_BONUS;
            usersData[referredUserIndex].highestScore = Math.max(usersData[referredUserIndex].highestScore, usersData[referredUserIndex].highestScore);
            
            // حفظ التغييرات وتحديث لوحة الصدارة
            localStorage.setItem('rareNumberUsers', JSON.stringify(usersData));
            updateLeaderboards();
            
            // وضع علامة على أن هذه المكافأة قد تمت (باستخدام اسم المُحيل كقيمة)
            localStorage.setItem('refClaimed', referrer);
            
            alert(`${selectedLanguage === 'ar' ? 'تمت إضافة' : 'Added'} ${REFERRAL_BONUS} ${selectedLanguage === 'ar' ? 'نقاط إلى رصيد' : 'points to'} ${referrer} ${selectedLanguage === 'ar' ? 'بسبب دخولك!' : 'for your entry!'}`);
        }
    }
}

function toggleUserInfo() {
    const dropdown = document.getElementById('user-info-dropdown');
    dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
}

function startTrackingTime() {
    let userIndex = usersData.findIndex(u => u.username === username);
    if (userIndex === -1) return;
    
    setInterval(() => {
        usersData[userIndex].totalTimeSpent += 1000; // إضافة ثانية واحدة
        localStorage.setItem('rareNumberUsers', JSON.stringify(usersData));
        document.getElementById('info-time-spent').textContent = formatTime(usersData[userIndex].totalTimeSpent);
    }, 1000);
}

function formatTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// ==========================================================
// 9. وظيفة البدء عند تحميل الصفحة
// ==========================================================

document.addEventListener('DOMContentLoaded', () => {
    // تحميل اللغة المحفوظة أو تعيين العربية كافتراضي
    selectedLanguage = localStorage.getItem('gameLang') || 'ar';
    translateUI();
    
    if (localStorage.getItem('username')) {
        // إذا كان المستخدم مسجلاً مسبقاً، تخطي شاشة اللغة والإعداد
        document.getElementById('language-select').style.display = 'none';
        loadGame();
        checkReferral(); // التحقق من رابط الإحالة
    } else {
        // إذا لم يكن مسجلاً، ابدأ بشاشة اللغة
        document.getElementById('language-select').style.display = 'flex';
    }
    
    // ربط المدخلات للتحقق من الصلاحية
    document.getElementById('username-input').addEventListener('input', checkSetupValidity);
});