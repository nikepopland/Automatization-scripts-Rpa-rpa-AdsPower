const puppeteer = require('puppeteer-core');
const Humanizer = require('./Humanizer');

async function runFacebookGroupInviter(browserWsEndpoint, groupId, maxFriendsToInvite) {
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
    console.log(`Navigating to Facebook group: ${groupUrl}...`);
    await page.goto(groupUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(5000, 8000);

    // Проверка, что мы действительно на странице группы и что мы в ней состоим
    const isJoined = await page.$('button[aria-label="Joined"]');
    if (!isJoined) {
        console.log('Not in the group or group page not loaded correctly. Skipping invite operation.');
        return;
    }

    console.log('Looking for "Invite" button...');
    // Приоритетный селектор для кнопки "Invite"
    let inviteButton = await page.$('button[aria-label="Invite"]');
    
    // Альтернативный селектор (если есть div с ролью кнопки)
    if (!inviteButton) {
        inviteButton = await page.$('div[role="button"][aria-label="Invite"]');
    }

    if (inviteButton) {
      await inviteButton.click();
      console.log('Clicked "Invite" button.');
      await Humanizer.randomWait(3000, 5000); // Ждем открытия диалога приглашения

      // Проверка, что диалог приглашения открылся
      const inviteDialog = await page.$('div[role="dialog"][aria-label*="Invite"]');
      if (!inviteDialog) {
          console.log('Invite dialog did not open. Skipping friend selection.');
          return;
      }

      console.log('Selecting friends to invite...');
      // Чекбокс для выбора друга: ищем невыбранные чекбоксы внутри диалога
      const inviteCheckboxSelector = 'div[role="dialog"] div[role="checkbox"][aria-checked="false"]'; 
      const sendInvitesButtonSelector = 'button[aria-label="Send invites"]'; 

      // Ждем появления первых чекбоксов
      await page.waitForSelector(inviteCheckboxSelector, { timeout: 15000 }).catch(() => {
          console.log('No friends available to invite in the dialog.');
      });

      let invitedFriends = 0;
      for (let i = 0; i < maxFriendsToInvite; i++) {
          await Humanizer.randomWait(1000, 2000);
          // Прокручиваем диалог, если он есть
          await page.evaluate(() => {
              const dialog = document.querySelector('div[role="dialog"]');
              if (dialog) {
                  dialog.scrollTop += dialog.clientHeight * (0.5 + Math.random() * 0.5); // Прокрутка на 50-100% высоты диалога
              }
          });
          await Humanizer.randomWait(2000, 3000);

          const availableCheckboxes = await page.$$(inviteCheckboxSelector);
          if (availableCheckboxes.length > 0) {
              const randomIndex = Humanizer.randomInt(0, availableCheckboxes.length - 1);
              const checkbox = availableCheckboxes[randomIndex];

              const isVisible = await page.evaluate(el => el.offsetParent !== null, checkbox);
              if (isVisible) {
                  await checkbox.click();
                  invitedFriends++;
                  console.log(`Selected friend to invite. Total selected: ${invitedFriends}.`);
                  await Humanizer.randomWait(500, 1000);
              } else {
                  console.log('Selected checkbox is not visible, skipping.');
              }
          } else {
              console.log('No more available friends to select in this view.');
              break;
          }
      }

      if (invitedFriends > 0) {
          await Humanizer.randomWait(2000, 4000);
          const sendButton = await page.$(sendInvitesButtonSelector);
          if (sendButton) {
              await sendButton.click();
              console.log(`Sent ${invitedFriends} friend invitations.`);
              await Humanizer.randomWait(5000, 8000);
          } else {
              console.error('Send Invites button not found after selecting friends.');
          }
      } else {
          console.log('No friends were selected to invite.');
      }

    } else {
      console.error('"Invite" button not found on group page. Ensure you are a member of the group.');
    }

    console.log(`Finished inviting friends to group. Total invited: ${invitedFriends}.`);
    
    // Скриншот
    console.log('Taking final screenshot...');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const screenshotPath = `group_inviter_success_${timestamp}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Screenshot saved to ${screenshotPath}`);

  } catch (error) {
    console.error('FacebookGroupInviter error:', error);
    if (page) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        await page.screenshot({ path: `error_group_inviter_${timestamp}.png`, fullPage: false }).catch(err => console.error('Failed to take error screenshot in Group Inviter:', err));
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
const groupId = process.argv[3];
const maxFriendsToInvite = parseInt(process.argv[4], 10) || Humanizer.randomInt(1, 3);

if (browserWsEndpoint && groupId) {
  runFacebookGroupInviter(browserWsEndpoint, groupId, maxFriendsToInvite);
} else {
  console.error('Usage: node FacebookGroupInviter.js <browserWsEndpoint> <groupId> [maxFriendsToInvite]');
}
