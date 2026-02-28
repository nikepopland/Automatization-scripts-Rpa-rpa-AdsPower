const puppeteer = require('puppeteer-core');
const Humanizer = require('./Humanizer');

async function runFacebookReelsWatcher(browserWsEndpoint, viewCount, likeStrategy) {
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

    console.log('Navigating to Facebook Reels...');
    await page.goto('https://www.facebook.com/reel/', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(5000, 8000);

    for (let i = 0; i < viewCount; i++) {
      console.log(`Viewing Reel ${i + 1}/${viewCount}...`);
      
      // Смотрим текущий рил несколько секунд
      const watchTime = Humanizer.randomInt(5000, 12000); // 5-12 секунд просмотра
      console.log(`Watching current reel for ${watchTime / 1000} seconds...`);
      await Humanizer.randomWait(watchTime, watchTime + 1000);

      // Логика лайков
      let shouldLike = false;
      if (likeStrategy === 1) { // Like all
        shouldLike = true;
      } else if (likeStrategy === 3) { // Like randomly (50% chance)
        shouldLike = Humanizer.randomInt(0, 9) >= 5;
      } // else (likeStrategy === 2) shouldLike remains false

      if (shouldLike) {
        console.log('Attempting to like the current Reel.');
        
        // Приоритетный селектор: aria-label="Like"
        let likeButton = await page.$('div[aria-label="Like"][role="button"]');
        
        // Альтернативный селектор: button с aria-label="Like"
        if (!likeButton) {
          likeButton = await page.$('button[aria-label="Like"]');
        }
        
        // XPath селектор из RPA+
        if (!likeButton) {
          const likeButtonXPath = '//div[@data-ad-rendering-role="like_button"]/ancestor::div[@role="button"]';
          const xpathResult = await page.evaluateHandle((xpath) => {
                const res = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
                const results = [];
                for (let i = 0; i < res.snapshotLength; i++) results.push(res.snapshotItem(i));
                return results;
            }, likeButtonXPath);
          if (xpathResult.length > 0) {
            likeButton = xpathResult[0];
          }
        }

        if (likeButton) {
          // Проверяем, не лайкнут ли уже рил
          const isLiked = await page.evaluate(el => {
            return el.getAttribute('aria-pressed') === 'true' || 
                   el.classList.contains('x1b0d499') || // Facebook's liked state class
                   el.querySelector('svg[style*="color: rgb(8, 102, 255)"]') !== null;
          }, likeButton);
          
          if (!isLiked) {
            await likeButton.click();
            console.log('Liked the Reel.');
          } else {
            console.log('Reel already liked, skipping.');
          }
          await Humanizer.randomWait(1000, 2000);
        } else {
          console.log('Like button not found for this Reel.');
        }
      } else {
        console.log('Skipping like for this Reel (strategy).');
      }

      // Переход к следующему рилу
      if (i < viewCount - 1) {
        console.log('Moving to next Reel...');
        
        // Приоритетный метод: кнопка "Next Card"
        const nextCardButton = await page.$('div[aria-label="Next Card"][role="button"]');
        if (nextCardButton) {
          await nextCardButton.click();
          console.log('Clicked Next Card button.');
        } else {
          // Альтернативный метод: кнопка с aria-label="Next Card"
          const nextCardAlt = await page.$('button[aria-label="Next Card"]');
          if (nextCardAlt) {
            await nextCardAlt.click();
            console.log('Clicked Next Card button (alt selector).');
          } else {
            // Запасной метод: прокрутка вниз или стрелка вниз
            console.log('Next Card button not found, using keyboard ArrowDown...');
            await page.keyboard.press('ArrowDown');
          }
        }
        
        await Humanizer.randomWait(3000, 5000); // Ждем загрузки следующего рила
      }

      // Случайное движение мыши для имитации активности
      await Humanizer.randomMouseMove(page);
      await Humanizer.randomWait(500, 1000);
    }

    console.log(`Finished viewing ${viewCount} Reels.`);
    
    // Скриншот
    console.log('Taking final screenshot...');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const screenshotPath = `reels_watcher_success_${timestamp}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Screenshot saved to ${screenshotPath}`);

  } catch (error) {
    console.error('FacebookReelsWatcher error:', error);
    if (page) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        await page.screenshot({ path: `error_reels_watcher_${timestamp}.png`, fullPage: false }).catch(err => console.error('Failed to take error screenshot:', err));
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
const viewCount = parseInt(process.argv[3], 10) || 5;
const likeStrategy = parseInt(process.argv[4], 10) || 3;

if (browserWsEndpoint) {
  runFacebookReelsWatcher(browserWsEndpoint, viewCount, likeStrategy);
} else {
  console.error('Usage: node FacebookReelsWatcher.js <browserWsEndpoint> [viewCount] [likeStrategy (1:all, 2:none, 3:random)]');
}
