import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';

// Force dynamic to prevent caching issues
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let browser: any = null;
  try {
    const body = await req.json();
    const { html, title } = body;
    const payloadSize = Buffer.from(JSON.stringify(body)).length;
    console.log(`[PDF] Request received for: "${title}" | Size: ${(payloadSize / 1024 / 1024).toFixed(2)} MB`);

    // Environment Diagnostics
    console.log(`[PDF] Environment: ${process.env.NODE_ENV}`);
    console.log(`[PDF] Current Directory: ${process.cwd()}`);

    if (!html || html.trim() === '' || html === '<p></p>') {
      return NextResponse.json({
        error: 'Note is empty. Please add content before exporting.'
      }, { status: 400 });
    }

    console.log("[PDF] Initializing Puppeteer...");

    // Basic configuration that works well on Render, Vercel, and Local Windows
    const launchOptions: any = {
      headless: "new",
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--font-render-hinting=none',
      ],
    };

    try {
      // Diagnostic: Check for environment overrides
      if (process.env.PUPPETEER_CACHE_DIR) {
        console.log(`[PDF] Using custom cache dir: ${process.env.PUPPETEER_CACHE_DIR}`);
      }

      browser = await puppeteer.launch(launchOptions);
      console.log("[PDF] Browser launched successfully.");
    } catch (launchError: any) {
      console.error("[PDF] Standard launch failed. Attempting local brute-force find...");
      
      try {
         // Fallback for Windows local development
         if (process.platform === 'win32') {
           // Check multiple possible root locations
           const possibleRoots = [
             process.cwd(),
             path.join(process.cwd(), '..'),
             path.join(process.cwd(), '..', '..'),
             path.resolve('./'), 
             path.resolve('../'),
           ];

           for (const root of possibleRoots) {
             const rootCache = path.join(root, '.cache', 'puppeteer', 'chrome');
             console.log(`[PDF] Checking local cache at: ${rootCache}`);
             
             if (fs.existsSync(rootCache)) {
               const versions = fs.readdirSync(rootCache);
               if (versions.length > 0) {
                 const latestVersion = versions[0];
                 const winPath = path.join(rootCache, latestVersion, 'chrome-win64', 'chrome.exe');
                 
                 if (fs.existsSync(winPath)) {
                   console.log(`[PDF] Found brute-force Chrome at: ${winPath}`);
                   browser = await puppeteer.launch({ 
                     ...launchOptions, 
                     executablePath: winPath 
                   });
                   if (browser) break;
                 }
               }
             }
           }
         }
      } catch (bruteError) {
         console.error("[PDF] Brute-force find failed too.", bruteError);
      }

      if (browser) {
        console.log("[PDF] Browser successfully launched via brute-force.");
      } else {
        console.error("[PDF] Puppeteer launch failed completely:", launchError);

        const isLinux = process.platform === 'linux';
        let detailedMsg = launchError.message;
        
        if (detailedMsg.includes('Could not find Chrome')) {
          detailedMsg = "Chrome browser was not found in the local cache.";
          detailedMsg += "\nFix: Run `npx puppeteer browsers install chrome` in your terminal.";
          
          if (isLinux && process.env.PUPPETEER_CACHE_DIR) {
            detailedMsg += `\nNote: Currently pointing to ${process.env.PUPPETEER_CACHE_DIR}`;
          }
        }

        throw new Error(`PDF Engine Error: ${detailedMsg}`);
      }
    }

    const page = await browser.newPage();
    await page.setDefaultNavigationTimeout(60000);

    const fullHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@400;600;700&family=Inter:wght@400;600;700&display=swap');
            
            body { 
              font-family: 'Crimson Pro', serif; 
              padding: 40px; 
              color: #1e293b; 
              line-height: 1.6; 
              font-size: 11pt;
              background: white;
            }
            
            h1, h2, h3, h4 { font-family: 'Inter', sans-serif; color: #0f172a; margin-top: 1.5em; }
            h1 { font-size: 26pt; font-weight: 800; border-bottom: 3px solid #6366f1; padding-bottom: 12px; margin-bottom: 35px; text-align: center; }
            h2 { font-size: 18pt; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 15px; }
            h3 { font-size: 14pt; color: #334155; margin-bottom: 10px; }
            
            p { margin-bottom: 1em; text-align: justify; }

            blockquote {
              border-left: 4px solid #6366f1;
              background: #f8fafc;
              padding: 15px 25px;
              margin: 25px 0;
              font-style: italic;
              color: #475569;
              border-radius: 0 8px 8px 0;
            }

            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin: 25px 0; 
              font-family: 'Inter', sans-serif;
              font-size: 10pt;
            }
            th { background: #f1f5f9; font-weight: 700; text-align: left; }
            th, td { border: 1px solid #e2e8f0; padding: 12px; }
            
            mark { background: #fde68a; color: #92400e; padding: 0 4px; border-radius: 2px; }

            .exported-visual { 
              display: block; 
              text-align: center; 
              margin: 35px 0; 
              page-break-inside: avoid;
            }
            
            .exported-visual img {
              max-width: 90%;
              height: auto;
              box-shadow: 0 4px 12px rgba(0,0,0,0.05);
            }
            
            ul, ol { margin-bottom: 1.5em; padding-left: 30px; }
            li { margin-bottom: 0.5em; }

            /* TASK LIST STYLING */
            ul[data-type="taskList"] { list-style: none; padding-left: 5px; }
            li[data-type="taskItem"] { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 8px; }
            input[type="checkbox"] { margin-top: 5px; width: 14px; height: 14px; accent-color: #6366f1; }

            @page { 
              margin: 25mm 20mm; 
              @bottom-center {
                content: counter(page) " / " counter(pages);
              }
            }
            .page-break { page-break-after: always; }
          </style>
        </head>
        <body>
          <div class="content">${html}</div>
        </body>
      </html>
    `;

    console.log("[PDF] Loading HTML content...");
    await page.setContent(fullHtml, {
      waitUntil: 'networkidle0',
      timeout: 30000
    });

    console.log("[PDF] Rendering visual elements...");
    await page.evaluate(async () => {
      const images = Array.from(document.querySelectorAll('img'));
      await Promise.all(images.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      }));
    });

    console.log("[PDF] Constructing A4 buffer...");
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: `<div style="font-size:10px; width:100%; text-align:center; color:#94a3b8; font-family: sans-serif;">${title} — <span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
      margin: { top: '25mm', right: '20mm', bottom: '25mm', left: '20mm' },
    });

    console.log("[PDF] Export successful. Cleaning up...");
    await browser.close();
    browser = null;

    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(title || 'note')}.pdf"`,
      },
    });

  } catch (error: any) {
    console.error('[PDF] Fatal Error:', error);
    if (browser) {
      try {
        await browser.close();
      } catch (closeError) {
        console.error("[PDF] Failed to close browser:", closeError);
      }
    }

    return NextResponse.json({
      error: `PDF Generation Failed: ${error.message || 'Internal server error'}`
    }, { status: 500 });
  }
}