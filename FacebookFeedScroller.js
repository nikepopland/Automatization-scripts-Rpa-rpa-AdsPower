const puppeteer = require('puppeteer');
const axios = require('axios');

// Настройки
const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k15436pc";
const SCROLL_COUNT = 1;
const LIKE_RATE = 30; // ~3 лайка на 10 постов

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runScroller() {
    try {
        console.log(`[INFO] Запускаю профиль AdsPower: ${PROFILE_ID}...`);
        
        // 1. Запуск профиля (Visible Mode)
        const startUrl = `${ADSPOWER_API}/api/v1/browser/start?user_id=${PROFILE_ID}&open_tabs=1&headless=0`;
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

        const pages = await browser.pages();
        const page = pages[0] || await browser.newPage();
        
        console.log(`[INFO] Перехожу на ленту Facebook...`);
 try {
         await page.goto('https://www.facebook.com/', { waitUntil: 'networkidle2' });

    } catch(e) {
        console.error('goto error', e)
    }
        
        // Ждем начальной загрузки
        await sleep(5000);

        // 3. Цикл скролла
        for (let i = 0; i < SCROLL_COUNT; i++) {
            console.log(`\n--- Скролл #${i + 1}/${SCROLL_COUNT} ---`);
            
            // Скроллим вниз (имитация чтения)
            await page.evaluate(() => {
                window.scrollBy(0, window.innerHeight * 0.8);
            });
            
            // Читаем пост (пауза 3-7 сек)
            const readTime = Math.floor(Math.random() * 4000) + 3000;
            console.log(`[READ] Читаю ${readTime}ms...`);
            await sleep(readTime);

            // Решаем, ставить ли лайк
            if (Math.random() * 100 < LIKE_RATE) {
                console.log(`[DECISION] Хочу поставить лайк! 👍`);
                
                // Ищем видимые кнопки лайка
                const likeButtons = await page.$$('div[aria-label="Like"][role="button"], div[aria-label="Нравится"][role="button"]');
                
                let clicked = false;
                for (const btn of likeButtons) {
                    // Проверяем видимость
                    const isVisible = await btn.evaluate(el => {
                        const rect = el.getBoundingClientRect();
                        console.log('Bounding Rect:', rect);
                        return (
                            rect.top >= 0 &&
                            rect.left >= 0 &&
                            rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
                            rect.right <= (window.innerWidth || document.documentElement.clientWidth)
                        );
                    });

                    if (isVisible) {
                        try {
                            console.log("Кнопка видна!");
                            await btn.click();
                            console.log(`[ACTION] Лайк поставлен!`);
                            clicked = true;
                            await sleep(2000); // Пауза после действия
                            break; // Хватит одного лайка на экран
                        } catch (e) {
                            console.error(`[WARN] Не удалось кликнуть: ${e.message}`);
                        }
                    } else {
                        console.log(`[INFO] Не нашел подходящей кнопки лайка на этом экране.`);
                    }
                }
                
                if (!clicked) {
                    console.log(`[INFO] Не нашел подходящей кнопки лайка на этом экране.`);
                }
            } else {
                console.log(`[DECISION] Пропускаю без лайка.`);
            }
        }

        console.log(`\n[DONE] Работа завершена.`);
        // await browser.disconnect();

    } catch (error) {
        console.error(`[ERROR] ${error.message}`);
    }
}

runScroller();