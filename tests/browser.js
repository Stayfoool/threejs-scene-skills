import { chromium } from 'playwright-core';
import { start } from '../serve.js';

export async function withPage(run, path = '/') {
  const server = await start();
  let browser;
  try {
    const executablePath = process.env.BROWSER_PATH;
    browser = await chromium.launch({
      ...(executablePath ? {executablePath} : {channel:process.platform==='win32' ? 'msedge' : 'chrome'}),
      args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
    });
    const page = await browser.newPage({viewport:{width:1040,height:650}});
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    page.on('console', msg => {
      if (msg.type()==='error') { errors.push(msg.text()); console.error(msg.text()); }
    });
    await page.goto('http://127.0.0.1:'+server.address().port+path+'?test');
    await page.waitForFunction(() => window.lab !== undefined,null,{timeout:10000});
    await run(page);
    if (errors.length) throw Error(errors.join('\n'));
  } finally {
    await browser?.close();
    server.close();
  }
}
