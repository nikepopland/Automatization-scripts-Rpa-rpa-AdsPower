const puppeteer = require('puppeteer-core');
const Humanizer = require('./Humanizer');

async function runFacebookFirstScreenAllLikes(browserWsEndpoint) {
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

    console.log('Navigating to Facebook homepage...');
    await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(3000, 5000);

    console.log('Performing initial scroll to load more posts...');
    await Humanizer.smartScroll(page, Humanizer.randomInt(500, 1000)); // Небольшая прокрутка
    await Humanizer.randomWait(2000, 4000); // Ожидание загрузки контента

    console.log('Finding and liking all visible posts on the first screen...');
    
    // Приоритетный селектор для кнопки лайка
    let likeButtons = await page.$$('div[role="feed"] div[aria-label="Like"][role="button"]');
    
    // Альтернативный селектор
    if (likeButtons.length === 0) {
        likeButtons = await page.$$('button[aria-label="Like"]');
    }

    if (likeButtons.length === 0) {
        console.log('No like buttons found on the first screen. Skipping.');
        return; // Если лайков нет, просто выходим
    }

    console.log(`Found ${likeButtons.length} potential like buttons.`);

    let likedCount = 0;
    for (const button of likeButtons) {
        await Humanizer.randomWait(500, 1000);
        try {
            // Проверяем, лайкнут ли уже пост
            const isLiked = await page.evaluate(el => {
                return el.getAttribute('aria-pressed') === 'true' || 
                       (el.querySelector('div[style*="color: rgb(8, 102, 255)"]') !== null); // Проверка на синий цвет для лайка
            }, button);

            if (!isLiked) {
                await button.click();
                likedCount++;
                console.log('Liked a post.');
                await Humanizer.randomWait(1000, 2000); // Пауза после лайка
            } else {
                console.log('Post already liked or not a valid like button.');
            }
        } catch (e) {
            console.log('Error clicking like button:', e.message);
        }
    }

    console.log(`Finished liking posts on the first screen. Total liked: ${likedCount}.`);
    
    // Скриншот
    console.log('Taking final screenshot...');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const screenshotPath = `first_screen_likes_success_${timestamp}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Screenshot saved to ${screenshotPath}`);

  } catch (error) {
    console.error('FacebookFirstScreenAllLikes error:', error);
    if (page) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        await page.screenshot({ path: `error_first_screen_likes_snapshot_${timestamp}.png`, fullPage: false }).catch(err => console.error('Failed to take error screenshot in First Screen All Likes:', err));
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

if (browserWsEndpoint) {
  runFacebookFirstScreenAllLikes(browserWsEndpoint);
} else {
  console.error('Usage: node FacebookFirstScreenAllLikes.js <browserWsEndpoint>');
}
