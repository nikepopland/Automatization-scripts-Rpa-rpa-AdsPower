const puppeteer = require('puppeteer-core');
const Humanizer = require('./Humanizer');

async function runTopicGroupPoster(browserWsEndpoint, topic, postText) {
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

    // 1. Search for groups
    console.log(`Searching for groups with topic: "${topic}"...`);
    await page.goto(`https://www.facebook.com/search/groups/?q=${encodeURIComponent(topic)}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(5000, 8000);

    // 2. Find a group to post in (prefer "Visit" which means joined, or "Public" if visible)
    // Actually, "Visit" is the button text for joined groups in search results.
    const visitButtonSelector = 'div[role="button"]:has-text("Visit")';
    let targetGroupLink = null;

    // Check for joined groups first
    const visitButton = await page.$(visitButtonSelector);
    if (visitButton) {
        console.log('Found a joined group ("Visit" button). Clicking...');
        await visitButton.click();
    } else {
        console.log('No joined groups found. Looking for a public group to join...');
        // This is complex because joining takes time/approval.
        // For this script, let's assume we want to post in a group we found.
        // Let's try to click the first group name we see
        const groupLinkSelector = 'div[role="article"] a[role="link"]'; // General link in result
        // Better: look for title links
        const links = await page.$$(groupLinkSelector);
        if (links.length > 0) {
             await links[0].click();
        } else {
            console.log('No groups found.');
            return;
        }
    }
    
    await Humanizer.randomWait(5000, 8000); // Wait for group load

    // 3. Check if we can post
    console.log('Looking for "Write something" input...');
    // Same selectors as WallPoster but for group context
    const createPostButtonSelector = 'div[role="button"] span:has-text("Write something")';
    const createPostButton = await page.$(createPostButtonSelector);

    if (createPostButton) {
        await createPostButton.click(); // Click to open modal
        await Humanizer.randomWait(2000, 4000);

        // 4. Type and Post
        const textBoxSelector = 'div[role="textbox"][contenteditable="true"]';
        await page.waitForSelector(textBoxSelector, { timeout: 10000 });
        const textBox = await page.$(textBoxSelector);
        
        if (textBox) {
            console.log(`Typing post: "${postText}"...`);
            await textBox.type(postText, { delay: Humanizer.randomInt(50, 150) });
            await Humanizer.randomWait(2000, 4000);

            const postButtonSelector = 'div[aria-label="Post"][role="button"]';
            const postButton = await page.$(postButtonSelector);
            if (postButton) {
                await postButton.click();
                console.log('Post submitted.');
                await Humanizer.randomWait(5000, 8000);
            } else {
                console.log('Post button not found.');
            }
        }
    } else {
        console.log('Cannot post in this group (not a member or pending approval).');
        // Optionally try to join here
        const joinButton = await page.$('div[aria-label="Join group"]');
        if (joinButton) {
            await joinButton.click();
            console.log('Sent join request instead.');
        }
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await page.screenshot({ path: `group_poster_result_${timestamp}.png`, fullPage: false });

  } catch (error) {
    console.error('Error executing TopicGroupPoster script:', error);
  } finally {
    if (browser) await browser.disconnect();
  }
}

const browserWsEndpoint = process.argv[2];
const topic = process.argv[3];
const postText = process.argv[4];

if (browserWsEndpoint && topic && postText) {
  runTopicGroupPoster(browserWsEndpoint, topic, postText);
} else {
  console.error('Usage: node TopicGroupPoster.js <browserWsEndpoint> <topic> <postText>');
}
