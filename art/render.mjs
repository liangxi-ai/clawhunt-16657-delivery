import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { sky } from './sky.mjs';
import { island, millBlades } from './islands.mjs';
import { plane, pilot, seal, letter, mark, stamp } from './post.mjs';

const scene = (box, contents) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${box}" width="${box.split(' ')[2]}" height="${box.split(' ')[3]}" stroke-linecap="round" stroke-linejoin="round">${contents}</svg>`;
mkdirSync('.mogong_tmp', {recursive:true});
const scratch = mkdtempSync('.mogong_tmp/art-');
function rasterize(source, filename, width) {
  const output = `${scratch}/${filename}`;
  const quality = filename.endsWith('.webp') ? ['-quality','94'] : [];
  execFileSync('ffmpeg', ['-v','error','-c:v','librsvg','-width',String(width),'-i',source,'-frames:v','1',...quality,output]);
  renameSync(output, `assets/${filename}`);
}
function render(name, box, body, width, ext = 'png') {
  const source = `${scratch}/${name}.svg`;
  writeFileSync(source, scene(box,body));
  rasterize(source, `${name}.${ext}`, width);
}
try {
  render('sky','0 0 1600 900', sky,2160,'webp');
  for (const key of ['port','home','mill','garden','tower','grove','station','inn']) render(key,'0 0 400 500',island(key),640);
  render('sails','-110 -110 220 220',millBlades,400);
  render('plane','0 0 400 250',plane,720);
  render('pilot','0 0 200 202',pilot,400);
  render('letter','0 0 144 120',letter,288);
  render('seal','0 0 160 160',seal,320);
  render('stamp','0 0 148 160',stamp,296);
  render('mark','0 0 600 176',mark,1200);

  const place=(x,y,s,content)=>`<g transform="translate(${x} ${y}) scale(${s})">${content}</g>`;
  const cover = scene('0 0 1600 900', sky +
    `<path d="M-20 600Q120 314 380 456T915 600Q1130 425 1470 485" fill="none" stroke="#fffef0" stroke-width="10" stroke-dasharray="15 26"/>`+
    place(1060,50,1.24,island('tower'))+place(12,280,1.23,island('home'))+
    place(874,398,.56,island('mill'))+place(874+210*.56,398+158*.56,.56,millBlades)+
    place(510,150,1.46,`<g transform="rotate(-11 200 120)">${plane}</g>`)+place(133,231,1.12,letter));
  writeFileSync('cover.svg',cover);
  rasterize('cover.svg', 'cover.png', 1280);
} finally {
  rmSync(scratch, {recursive:true, force:true});
}
