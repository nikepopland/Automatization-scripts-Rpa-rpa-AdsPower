const puppeteer = require('puppeteer-core');
const Humanizer = require('./Humanizer');

async function runTopicMessageSender(browserWsEndpoint, topic, messageText) {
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

    console.log(`Navigating to Facebook post search for topic: "${topic}"...`);
    await page.goto(`https://www.facebook.com/search/posts/?q=${encodeURIComponent(topic)}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(5000, 8000);

    let messageSent = false;
    const maxScrolls = 2;

    for (let i = 0; i < maxScrolls; i++) {
        if (messageSent) break;

        await Humanizer.smartScroll(page, Humanizer.randomInt(500, 1500));
        await Humanizer.randomWait(2000, 4000);

        const posts = await page.$$('div[role="article"]');
        console.log(`Found ${posts.length} posts on screen.`);

        for (const post of posts) {
            if (messageSent) break;

            const authorLink = await post.$('h2 a, h3 a, strong a');
            
            if (authorLink) {
                const authorUrl = await page.evaluate(el => el.href, authorLink);
                if (authorUrl.includes('/groups/') || authorUrl.includes('/pages/')) continue;

                console.log(`Checking author: ${authorUrl}`);
                
                const newPage = await browser.newPage();
                try {
                    await newPage.goto(authorUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
                    await Humanizer.randomWait(3000, 5000);

                    // Logic from MessageSender.js
                    const messageButton = await newPage.$('div[role="button"][aria-label="Message"]');
                    if (messageButton) {
                        await messageButton.click();
                        console.log('Clicked "Message".');
                        await Humanizer.randomWait(3000, 5000);

                        const messageInput = await newPage.$('div[role="textbox"][aria-label="Message"]');
                        if (messageInput) {
                            await messageInput.type(messageText, { delay: Humanizer.randomInt(50, 150) });
                            await Humanizer.randomWait(1000, 2000);
                            await newPage.keyboard.press('Enter');
                            console.log('Message sent.');
                            messageSent = true;
                            
                            // Close chat logic
                            await Humanizer.randomWait(2000, 4000);
                            const closeChat = await newPage.$('div[aria-label="Close chat"]');
                            if (closeChat) await closeChat.click();
                        }
                    } else {
                        console.log('"Message" button not found.');
                    }
                } catch (e) {
                    console.log('Error processing profile:', e.message);
                } finally {
                    await newPage.close();
                }
                
                await Humanizer.randomWait(1000, 2000);
            }
        }
    }
    
  } catch (error) {
    console.error('Error executing TopicMessageSender script:', error);
  } finally {
    if (browser) await browser.disconnect();
  }
}

const browserWsEndpoint = process.argv[2];
const topic = process.argv[3];
const messageText = process.argv[4];

if (browserWsEndpoint && topic && messageText) {
  runTopicMessageSender(browserWsEndpoint, topic, messageText);
} else {
  console.error('Usage: node TopicMessageSender.js <browserWsEndpoint> <topic> <messageText>');
}
