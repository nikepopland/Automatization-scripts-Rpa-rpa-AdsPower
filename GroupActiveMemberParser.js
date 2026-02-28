const puppeteer = require('puppeteer-core');
const fs = require('fs');
const Humanizer = require('./Humanizer');

async function runGroupActiveMemberParser(browserWsEndpoint, groupId) {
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

    const groupUrl = `https://www.facebook.com/groups/${groupId}`;
    console.log(`Navigating to group feed: ${groupUrl}...`);
    await page.goto(groupUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(5000, 8000);

    const activeMembers = new Set();
    const maxScrolls = 5;

    for (let i = 0; i < maxScrolls; i++) {
        console.log(`Scrolling... (${i + 1}/${maxScrolls})`);
        await Humanizer.smartScroll(page, Humanizer.randomInt(800, 1500));
        await Humanizer.randomWait(2000, 4000);

        // 1. Post authors (h2/h3 links)
        const postAuthors = await page.$$('div[role="article"] h2 a, div[role="article"] h3 a');
        for (const link of postAuthors) {
            const href = await page.evaluate(el => el.href, link);
            const name = await page.evaluate(el => el.textContent, link);
            if (href && name) activeMembers.add(JSON.stringify({ name, url: href, type: 'poster' }));
        }

        // 2. Commenters (links inside comment blocks)
        // Comments usually in div[aria-label="Comment"] -> links
        const comments = await page.$$('div[aria-label="Comment"] a[role="link"]');
        for (const link of comments) {
            const href = await page.evaluate(el => el.href, link);
            const name = await page.evaluate(el => el.textContent, link);
            // Filter out timestamps/replies
            if (href && name && name.length > 2 && !name.includes('Reply')) { 
                 activeMembers.add(JSON.stringify({ name, url: href, type: 'commenter' }));
            }
        }
    }

    const memberList = Array.from(activeMembers).map(m => JSON.parse(m));
    console.log(`Parsed ${memberList.length} unique active members.`);

    const filename = `group_active_members_${groupId}_${Date.now()}.json`;
    fs.writeFileSync(filename, JSON.stringify(memberList, null, 2));
    console.log(`Saved active members to ${filename}`);

  } catch (error) {
    console.error('Error executing GroupActiveMemberParser script:', error);
  } finally {
    if (browser) await browser.disconnect();
  }
}

const browserWsEndpoint = process.argv[2];
const groupId = process.argv[3];

if (browserWsEndpoint && groupId) {
  runGroupActiveMemberParser(browserWsEndpoint, groupId);
} else {
  console.error('Usage: node GroupActiveMemberParser.js <browserWsEndpoint> <groupId>');
}
