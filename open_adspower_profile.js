const puppeteer = require('puppeteer');
const axios = require('axios');
const fs = require('fs');

const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k19gbb67"; // Robert Kłowski

async function startProfileAndConnect() {
    try {
        console.log(`[INFO] Запускаю профиль AdsPower: ${PROFILE_ID}...`);
        
        // 1. Запрос на запуск профиля (открываем окно, не скрываем)
        // Добавляем open_tabs=1, чтобы открылась вкладка, и launch_args для видимости
        const startUrl = `${ADSPOWER_API}/api/v1/browser/start?user_id=${PROFILE_ID}&open_tabs=1&headless=0`; 
        const response = await axios.get(startUrl);
        const data = response.data;

        if (data.code !== 0) {
            console.error(`[ERROR] Не удалось запустить профиль: ${data.msg}`);
            return;
        }

        const wsUrl = data.data.ws.puppeteer;
        console.log(`[SUCCESS] Профиль запущен! WS URL: ${wsUrl}`);

        // 2. Подключение Puppeteer к запущенному браузеру
        console.log(`[INFO] Подключаюсь к браузеру...`);
        const browser = await puppeteer.connect({
            browserWSEndpoint: wsUrl,
            defaultViewport: null 
        });

        // 3. Открываем новую вкладку (или берем существующую)
        const pages = await browser.pages();
        const page = pages[0] || await browser.newPage();
        
        console.log(`[INFO] Перехожу на Facebook...`);
        await page.goto('https://www.facebook.com', { waitUntil: 'networkidle2', timeout: 60000 });

        // 4. Делаем скриншот
        const title = await page.title();
        console.log(`[INFO] Заголовок страницы: ${title}`);
        
        await page.screenshot({ path: 'facebook_klowski.png' });
        console.log(`[SUCCESS] Скриншот сохранен: facebook_klowski.png`);

        // Не закрываем браузер сразу, чтобы ты мог посмотреть результат
        // await browser.disconnect(); 

    } catch (error) {
        console.error(`[ERROR] Произошла ошибка: ${error.message}`);
    }
}

startProfileAndConnect();
