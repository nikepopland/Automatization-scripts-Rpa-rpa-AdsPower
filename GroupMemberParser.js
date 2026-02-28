const puppeteer = require('puppeteer-core');
const fs = require('fs');
const Humanizer = require('./Humanizer');

async function runGroupMemberParser(browserWsEndpoint, groupId) {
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

    const membersUrl = `https://www.facebook.com/groups/${groupId}/members`;
    console.log(`Navigating to group members page: ${membersUrl}...`);
    await page.goto(membersUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(5000, 8000);

    const members = new Set();
    const maxScrolls = 5; // Configurable

    for (let i = 0; i < maxScrolls; i++) {
        console.log(`Scrolling... (${i + 1}/${maxScrolls})`);
        await Humanizer.smartScroll(page, Humanizer.randomInt(800, 1500));
        await Humanizer.randomWait(2000, 4000);

        // Select member names/links
        // Typically div[role="listitem"] contains member info
        const memberLinks = await page.$$('div[role="listitem"] a[role="link"]');
        
        for (const link of memberLinks) {
            const href = await page.evaluate(el => el.href, link);
            const name = await page.evaluate(el => el.textContent, link);
            
            if (href && name && !href.includes('/groups/') && name.length > 0) {
                // Filter out common UI links like "Invite" or "Add Friend" if they are caught
                if (name !== 'Add Friend' && name !== 'Invite') {
                    members.add(JSON.stringify({ name, url: href }));
                }
            }
        }
    }

    const memberList = Array.from(members).map(m => JSON.parse(m));
    console.log(`Parsed ${memberList.length} unique members.`);

    // Путь на рабочий стол
    const desktopPath = require('path').join(process.env.USERPROFILE, 'Desktop', 'parsing members');
    if (!fs.existsSync(desktopPath)) fs.mkdirSync(desktopPath, { recursive: true });

    const filename = require('path').join(desktopPath, `members_${groupId}.txt`);
    // Сохраняем просто ссылки по одной на строку для удобства рассылки
    const urls = memberList.map(m => m.url).join('\n');
    fs.writeFileSync(filename, urls);
    console.log(`Saved members to ${filename}`);

  } catch (error) {
    console.error('Error executing GroupMemberParser script:', error);
  } finally {
    if (browser) await browser.disconnect();
  }
}

const browserWsEndpoint = process.argv[2];
const groupId = process.argv[3];

if (browserWsEndpoint && groupId) {
  runGroupMemberParser(browserWsEndpoint, groupId);
} else {
  console.error('Usage: node GroupMemberParser.js <browserWsEndpoint> <groupId>');
}
