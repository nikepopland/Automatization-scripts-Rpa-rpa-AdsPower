const axios = require('axios');
const { execSync } = require('child_process');

const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k15436pc";

async function runTask(name, cmd) {
    console.log(`\n--- Starting Task: ${name} ---`);
    try {
        const output = execSync(cmd).toString();
        console.log(output);
    } catch (e) {
        console.error(`Task ${name} failed:`, e.stdout?.toString() || e.message);
    }
}

async function main() {
    try {
         //1. set language to english
     runTask("screenshot", `node scripts_final/SetLanguageEnglish.js`);


    } catch (error) {
        console.error("Global Error:", error.message);
    }
}

main();