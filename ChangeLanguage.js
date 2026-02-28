const puppeteer = require('puppeteer');
const axios = require('axios');

// Настройки
const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k15436pc"; // Jakub Rosiński

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function changeLanguageToEnglish() {
    try {
        console.log(`[INFO] Запускаю профиль AdsPower: ${PROFILE_ID}...`);
        const startUrl = `${ADSPOWER_API}/api/v1/browser/start?user_id=${PROFILE_ID}&open_tabs=1&headless=0`;
        const response = await axios.get(startUrl);
        const wsUrl = response.data.data.ws.puppeteer;
        console.log(`[SUCCESS] Профиль запущен! WS URL: ${wsUrl}`);

        const browser = await puppeteer.connect({ browserWSEndpoint: wsUrl, defaultViewport: null });
        const pages = await browser.pages();
        const page = pages[0] || await browser.newPage();

        try {
            console.log('[NAV] Перехожу на Facebook...');
            await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded', timeout: 90000 });

            // --- Проверка языка и смена ---
            console.log('Checking language...');
            const lang = await page.evaluate(() => document.documentElement.getAttribute('lang'));

            if (lang !== 'en') {
                console.log(`Current language is ${lang}, changing to English (US)...`);

                // Переход напрямую в настройки языка
                await page.goto('https://www.facebook.com/settings/?tab=language', { waitUntil: 'domcontentloaded', timeout: 90000 });
                await sleep(5000);

                // Поиск кнопки изменения языка (используем надежный селектор)
                const langButton = await page.$('div[role="main"] div[style*="border-radius"] [role="button"]');
                if (langButton) {
                    console.log('Found language change button, clicking it.');
                    await langButton.click();
                    await sleep(5000);
                }

                // Ввод "US" в поле поиска языка
                const langInput = await page.$('div[aria-labelledby][role="dialog"] input[placeholder][type="text"]');
                if (langInput) {
                    console.log('Found language input field, typing "US".');
                    await langInput.type('US', { delay: Math.floor(Math.random() * 100) + 50 });
                    await sleep(1000);

                    // Выбор первого результата
                    const firstResult = await page.$('div[aria-labelledby][role="dialog"] div[data-visualcompletion="ignore-dynamic"] > div:nth-of-type(1)');
                    if (firstResult) {
                        console.log('Selected language from search results.');
                        await firstResult.click();
                    } else {
                        console.log('Pressed Enter to confirm language.');
                        await page.keyboard.press('Enter');
                    }
                }

                await sleep(5000);

                // Возвращаемся на главную
                await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded', timeout: 90000 });
                console.log('Navigated back after language change.');

            } else {
                console.log('Language is already English (US).');
            }

        } catch (error) {
            console.error(`[ERROR] Ошибка во время смены языка: ${error.message}`);
        } finally {
            // await browser.close();
        }

    } catch (error) {
        console.error(`[ERROR] Ошибка: ${error.message}`);
    }
}

changeLanguageToEnglish();