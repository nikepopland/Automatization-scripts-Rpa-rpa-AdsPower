const puppeteer = require('puppeteer-core');
const Humanizer = require('./Humanizer');

async function runFacebookConfirmFriendRequests(browserWsEndpoint, maxRequestsToConfirm) {
  let browser;
  let page;
  try {
    console.log(`Connecting to browser at ${browserWsEndpoint}...`);
    browser = await puppeteer.connect({
      browserWSEndpoint: browserWsEndpoint,
      defaultViewport: null,
      timeout: 90000
    });
    page = await browser.newPage();

    console.log('Navigating to Facebook friend requests page...');
    await page.goto('https://www.facebook.com/friends/requests', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(5000, 8000);

    // Проверка на наличие запросов
    const noRequestsText = await page.evaluate(() => {
      const body = document.body.innerText;
      return body.includes('No new requests') || 
             body.includes('When you have friend requests or suggestions') ||
             body.includes('you\'ll see them here');
    });

    if (noRequestsText) {
      console.log('No friend requests available. Skipping.');
      return;
    }

    let confirmedRequests = 0;
    const initialScrolls = Humanizer.randomInt(1, 3);

    for (let i = 0; i < initialScrolls; i++) {
        await Humanizer.smartScroll(page, Humanizer.randomInt(300, 800));
        await Humanizer.randomWait(2000, 4000);
    }

    // Главный цикл для подтверждения запросов
    for (let iteration = 0; iteration < maxRequestsToConfirm; iteration++) {
        console.log(`Checking for friend requests, iteration ${iteration + 1}...`);
        await Humanizer.randomWait(2000, 4000);

        // Ищем все кнопки "Confirm" на странице
        // Приоритетный селектор
        let confirmButtons = await page.$$('div[aria-label="Confirm"][role="button"]');
        
        // Альтернативный селектор
        if (confirmButtons.length === 0) {
          confirmButtons = await page.$$('button[aria-label="Confirm"]');
        }

        console.log(`Found ${confirmButtons.length} "Confirm" buttons.`);

        if (confirmButtons.length === 0) {
            console.log('No more Confirm buttons found on screen.');
            await Humanizer.smartScroll(page, Humanizer.randomInt(500, 1000));
            await Humanizer.randomWait(3000, 5000);
            
            // Повторная проверка после прокрутки
            confirmButtons = await page.$$('div[aria-label="Confirm"][role="button"]');
            if (confirmButtons.length === 0) {
                confirmButtons = await page.$$('button[aria-label="Confirm"]');
            }
            
            if (confirmButtons.length === 0) {
                console.log('No Confirm buttons after scrolling. Exiting loop.');
                break;
            }
        }

        for (const confirmButton of confirmButtons) {
            if (confirmedRequests >= maxRequestsToConfirm) {
                console.log(`Reached maximum friend requests to confirm (${maxRequestsToConfirm}). Stopping.`);
                break;
            }

            const isDisabled = await page.evaluate(el => {
              return el.getAttribute('aria-disabled') === 'true' || 
                     el.disabled || 
                     el.getAttribute('aria-hidden') === 'true';
            }, confirmButton);
            
            if (!isDisabled) {
                try {
                    await confirmButton.click();
                    confirmedRequests++;
                    console.log(`Confirmed a friend request. Total confirmed: ${confirmedRequests}.`);
                    await Humanizer.randomWait(2000, 4000);
                    
                    // Перерыв, чтобы не подтверждать слишком быстро
                    if (confirmedRequests % Humanizer.randomInt(1, 3) === 0) {
                        await Humanizer.randomWait(5000, 10000);
                    }
                    break; // Подтвердили один запрос, идем к следующей итерации
                } catch (e) {
                    console.log('Failed to click Confirm button:', e.message);
                }
            } else {
                console.log('Confirm button is disabled or hidden.');
            }
        }

        if (confirmedRequests >= maxRequestsToConfirm) {
            break;
        }
    }

    console.log(`Finished confirming friend requests. Total confirmed: ${confirmedRequests}.`);
    
    // Скриншот
    console.log('Taking final screenshot...');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const screenshotPath = `confirm_friends_success_${timestamp}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Screenshot saved to ${screenshotPath}`);

  } catch (error) {
    console.error('FacebookConfirmFriendRequests error:', error);
    if (page) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        await page.screenshot({ path: `error_confirm_friends_${timestamp}.png`, fullPage: false }).catch(err => console.error('Failed to take error screenshot:', err));
    }
  } finally {
    if (browser) {
      console.log('Disconnecting from browser...');
      await browser.disconnect();
      console.log('Browser disconnected.');
    }
  }
}

const browserWsEndpoint = process.argv[2];
const maxRequestsToConfirm = parseInt(process.argv[3], 10) || 3;

if (browserWsEndpoint) {
  runFacebookConfirmFriendRequests(browserWsEndpoint, maxRequestsToConfirm);
} else {
  console.error('Usage: node FacebookConfirmFriendRequests.js <browserWsEndpoint> [maxRequestsToConfirm]');
}
