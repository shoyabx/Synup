import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const dbPath = path.join(process.cwd(), 'schedules.json');

// Helper to interact with our simple JSON "database"
const rwData = () => {
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({ schedules: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
};

const writeData = (data: any) => {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
};

export async function GET() {
  const data = rwData();
  // Return the schedules ordered by newest first
  const sorted = [...data.schedules].reverse();
  return NextResponse.json({ schedules: sorted });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    let { url, time, emailSettings, email } = body;

    if (!url || !time) {
      return NextResponse.json({ error: 'URL and Time are required' }, { status: 400 });
    }

    // Normalise: strip spaces and ensure a protocol prefix
    url = url.trim().replace(/\s+/g, '');
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }

    // Determine if this is an ad-hoc (immediate) run:
    // If the scheduled time is within 10 seconds of now it's ad-hoc.
    const scheduledMs = new Date(time).getTime();
    const isAdHoc = Math.abs(Date.now() - scheduledMs) < 10_000;

    const newSchedule = {
      id: Math.random().toString(36).substring(2, 9),
      url,
      time,
      adHoc: isAdHoc,
      emailSettings,
      email,
      status: 'pending',
      resultMessage: null,
      createdAt: new Date().toISOString()
    };

    const data = rwData();
    data.schedules.push(newSchedule);
    writeData(data);

    // Normally this is where you'd register a cron job or background worker.
    // Given the local nature, we would run a separate cron to check this DB.

    return NextResponse.json({ success: true, data: newSchedule });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
