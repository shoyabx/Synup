const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

// Path to our DB
const dbPath = path.join(__dirname, 'schedules.json');

// We use the signup-bot we made previously, assuming it's up one directory out of synup
// Or we can invoke openclaw browser directly. Let's use openclaw CLI directly to be standalone.
const runOpenClawForUrl = (url, email) => {
  return new Promise((resolve, reject) => {
    console.log(`[Runner] Starting OpenClaw workflow for ${url}...`);
    
    // We launch openclaw in the background:
    // 1. open browser
    // 2. navigate
    // 3. tell agent to signup
    const emailToUse = email || `random_usr_${Math.floor(Math.random()*10000)}@example.com`;
    const pwd = `SetPass123!`;
    
    // A simple chain of shell commands
    const cmd = `
      openclaw browser start &&
      openclaw browser navigate "${url}" &&
      sleep 5 &&
      openclaw agent --message "Please fill out the signup form on this page with email ${emailToUse} and password ${pwd}, then submit." --deliver
    `;

    exec(cmd, { shell: '/bin/bash' }, (error, stdout, stderr) => {
      if (error) {
        console.error(`[Runner] Exec error: ${error.message}`);
        return reject(error);
      }
      console.log(`[Runner] Success: ${stdout}`);
      resolve(stdout);
    });
  });
};

const checkSchedules = async () => {
  if (!fs.existsSync(dbPath)) return;
  
  const data = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  let requiresSave = false;
  
  const now = new Date();
  const currentHour = now.getHours().toString().padStart(2, '0');
  const currentMin = now.getMinutes().toString().padStart(2, '0');
  const currentTime = `${currentHour}:${currentMin}`;

  for (let i = 0; i < data.schedules.length; i++) {
    const s = data.schedules[i];
    
    // If pending and time has arrived or passed
    if (s.status === 'pending' && s.time <= currentTime) {
      console.log(`[Runner] Processing scheduled task ${s.url} at ${s.time}`);
      
      try {
        await runOpenClawForUrl(s.url, s.emailSettings === 'specific' ? s.email : null);
        data.schedules[i].status = 'completed';
      } catch (err) {
        data.schedules[i].status = 'failed';
        console.error(`[Runner] Failed task ${s.id}`);
      }
      
      requiresSave = true;
    }
  }

  if (requiresSave) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
    console.log(`[Runner] Database updated.`);
  }
};

// Check every 60 seconds
console.log('🤖 Synup Runner started. Monitoring schedules.json...');
setInterval(checkSchedules, 60000);
// Initial check
checkSchedules();
