const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

// Path to our DB
const dbPath = path.join(__dirname, 'schedules.json');

const runOpenClawForUrl = (url, email) => {
  return new Promise((resolve, reject) => {
    console.log(`[Runner] Starting OpenClaw workflow for ${url}...`);
    
    const emailToUse = email || `random_usr_${Math.floor(Math.random() * 10000)}@example.com`;
    const pwd = `SetPass123!`;
    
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
  
  const now = Date.now();

  for (let i = 0; i < data.schedules.length; i++) {
    const s = data.schedules[i];
    
    // Use epoch comparison — works correctly regardless of timezone
    if (s.status === 'pending' && new Date(s.time).getTime() <= now) {
      console.log(`[Runner] Processing scheduled task ${s.url} at ${s.time} (id: ${s.id})`);
      
      try {
        await runOpenClawForUrl(s.url, s.emailSettings === 'specific' ? s.email : null);
        data.schedules[i].status = 'completed';
        data.schedules[i].resultMessage = `Completed at ${new Date().toLocaleTimeString()}`;
        console.log(`[Runner] ✅ Task completed: ${s.id}`);
      } catch (err) {
        data.schedules[i].status = 'failed';
        data.schedules[i].resultMessage = `Failed: ${err.message || 'Unknown error'}`;
        console.error(`[Runner] ❌ Failed task ${s.id}: ${err.message}`);
      }
      
      requiresSave = true;
    }
  }

  if (requiresSave) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
    console.log(`[Runner] Database updated.`);
  }
};

// Check every 5 seconds (down from 60s) so ad-hoc runs fire almost instantly
console.log('🤖 Synup Runner started. Monitoring schedules.json every 5 seconds...');
setInterval(checkSchedules, 5000);
// Initial check
checkSchedules();
