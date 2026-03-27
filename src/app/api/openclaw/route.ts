import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';

const dbPath = path.join(process.cwd(), 'schedules.json');

const rwData = () => {
  if (!fs.existsSync(dbPath)) return { schedules: [] };
  return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
};

const writeData = (data: any) => {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // Simple command parsing from OpenClaw payload (assuming it passes a 'message' or 'text' field)
    const message = body.message || body.text || "";
    
    // Regex to extract URL. Highly simplified for demonstration.
    const urlMatch = message.match(/https?:\/\/[^\s]+/);
    const url = urlMatch ? urlMatch[0] : null;

    if (!url) {
      return NextResponse.json({ 
        response: "I couldn't find a valid URL in your message. Reply with 'sign up at https://example.com'." 
      });
    }

    // Since this is immediate via WhatsApp, we can trigger the setup immediately or schedule it for +5 mins.
    // For now, we will save it as 'pending' with the current time so the runner picks it up immediately.
    
    const now = new Date();
    // format to HH:MM locally
    const timeString = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

    const newSchedule = {
      id: Math.random().toString(36).substring(2, 9),
      url,
      time: timeString, // Immediate
      emailSettings: 'random',
      email: null,
      status: 'pending',
      createdAt: now.toISOString()
    };

    const data = rwData();
    data.schedules.push(newSchedule);
    writeData(data);

    return NextResponse.json({ 
      response: `👍 Added schedule for ${new URL(url).hostname}. Sign-up will begin shortly via OpenClaw.` 
    });

  } catch (err) {
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
