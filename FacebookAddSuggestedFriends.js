const puppeteer = require('puppeteer');
const axios = require('axios');

// Настройки
const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k15436pc"; // Jakub Rosiński
const FRIENDS_TO_ADD = 2; // Сколько друзей добавить за раз (безопасно)

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runAddFriends() {
    try {
        console.log(`[INFO] Запускаю профиль AdsPower: ${PROFILE_ID}...`);
        
        // 1. Запуск профиля (Visible Mode)
        const startUrl = `${ADSPOWER_API}/api/v1/browser/start?user_id=${PROFILE_ID}&headless=0&open_tabs=1`;
        const response = await axios.get(startUrl);
        
        if (response.data.code !== 0) {
            console.error(`[ERROR] Не удалось запустить профиль: ${response.data.msg}`);
            return;
        }

        const wsUrl = response.data.data.ws.puppeteer;
        console.log(`[SUCCESS] Профиль запущен! WS URL: ${wsUrl}`);

        // 2. Подключение
        const browser = await puppeteer.connect({
            browserWSEndpoint: wsUrl,
            defaultViewport: null
        });

        const pages = await browser.newPage();
        const page = pages[0] || await browser.newPage();
        
        console.log(`[INFO] Перехожу на страницу рекомендаций друзей...`);
        // Пробуем два варианта URL (иногда Facebook меняет ссылки)
     await page.goto('https://www.facebook.com/friends/suggestions', { waitUntil: 'networkidle2' });
           await  page.screenshot({path: 'test.png' });
        
        await sleep(5000);

        // 3. Поиск кнопок "Добавить друга"
        // Ищем aria-label на разных языках (EN, RU, PL, UA)
           const selector = 'div[aria-label*="Add friend"][role="button"], div[aria-label*="Добавить друга"][role="button"], div[aria-label*="Dodaj znajomego"][role="button"]';
        
        console.log(`[SEARCH] Ищу кнопки добавления...`);
        let addedCount = 0;

        // Попробуем проскроллить немного вниз, чтобы подгрузить список
        await page.evaluate(() => window.scrollBy(0, 300));
        await sleep(2000);

        // Получаем список кнопок
        /*const buttons = await page.$$(selector);*/


let text = await page.evaluate(() =>  document.body.innerText)
 const buttons = await page.$$(selector);
        console.log("text;" + text);






        console.log(`[INFO] Найдено кнопок: ${buttons.length}`);
        // await browser.disconnect();

    } catch (error) {
        console.error(`[ERROR] ${error.message}`);
    }
}

runAddFriends();