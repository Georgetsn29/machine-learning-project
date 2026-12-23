import { writeFileSync, readFileSync } from 'node:fs';
const out = new URL('./project/', import.meta.url);
const INK='#2B2A3A', MUTED='#625E70', LINE='#E4E1E6', PAPER='#FFFFFF', PLUM='#3D4C80';
const BUTTER='#F8EBBB', MINT='#DBEADB', SKY='#DEE7F5', ROSE='#F7DDDA';
const SANS = `font-family: 'Noto Sans Georgian', 'Noto Sans', sans-serif`, SERIF = `font-family: 'Noto Serif Georgian', 'Noto Serif', serif`;
const page = (title, w, h, body, logic = 'renderVals() { return {}; }') => `<!doctype html>
<html lang="ka">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Georgian:wght@400;500;600&family=Noto+Serif+Georgian:wght@400;500;600&display=swap">
<style>
body{margin:0;background:${PAPER}}
a{color:${PLUM}}a:hover{color:#26315A}
input,select,button{font:inherit}
input:focus-visible,select:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #A9B8E0;outline-offset:2px}
.t{border-collapse:separate;border-spacing:0;overflow:clip}
.t tbody tr:last-child td,.t tbody tr:last-child th{border-bottom:0}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
${logic}
}
</script>
</body>
</html>
`;
let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
const g = () => (r() + r() + r() + r() - 2) * 0.87;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ge = v => String(v).replace('.', ',');
const P = (d, fill, x='') => `<path d="${d}" fill="${fill}"${x}></path>`;
const S = (d, c, w, x='') => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"${x}></path>`;

// ---------- fruit, each drawn in a 100x100 box ----------
const leaf = P('M51 19C55 5 72 -3 90 3C86 17 69 26 51 19Z', '#A8C69B') + S('M54 17C63 13 73 9 82 6', '#7FA374', 1.8);
const peachBody = 'M49 21C60 10 93 15 94 50C95 77 73 93 51 93C28 94 6 78 6 51C6 17 37 9 49 21Z';
const fruit = {
  peach: P(peachBody, '#F7BFA2') + P('M94 50C95 77 73 93 51 93C41 93 31 90 23 84C48 86 76 72 78 21C88 27 94 37 94 50Z', '#EF9C87') + S('M49 21C38 36 35 57 43 77', '#D9795F', 2.6) + S('M49 21C48 16 48 13 46 9', '#8A6A55', 3.4) + leaf,
  peach2: P(peachBody, '#F9CBA9') + P('M6 51C6 17 37 9 49 21C33 30 20 48 27 86C14 79 6 66 6 51Z', '#F1A68F') + S('M49 21C59 35 63 55 56 78', '#DB8066', 2.6) + S('M49 21C49 16 50 12 53 8', '#8A6A55', 3.4),
  half: P(peachBody, '#EF9C87') + P('M50 25C61 16 88 21 88 51C88 74 70 87 50 87C31 87 12 74 12 51C12 22 40 15 50 25Z', '#FBE2B4') + P('M50 36C63 38 67 51 63 62C60 71 54 75 49 74C39 72 34 61 37 50C39 42 43 36 50 36Z', '#BC7A5C') + S('M49 43C44 51 45 60 50 67M56 45C53 51 54 57 57 62', '#985A41', 2.2),
  plum: P('M51 14C75 13 87 34 85 57C83 80 67 93 50 93C31 93 16 78 15 55C14 32 28 15 51 14Z', '#A5B1DC') + P('M85 57C83 80 67 93 50 93C40 93 31 89 25 81C50 87 73 66 70 20C81 28 86 42 85 57Z', '#8291C6') + S('M51 14C40 31 37 60 46 86', '#6474AF', 2.6) + S('M26 40C24 47 24 54 26 61', '#D3DAF1', 4) + S('M51 14C50 9 52 4 57 0', '#8A6A55', 3.4),
  plum2: P('M49 15C74 12 88 35 86 58C84 79 68 92 50 92C32 92 16 80 15 57C14 33 27 17 49 15Z', '#B9B3DF') + P('M15 57C14 33 27 17 49 15C35 30 28 56 41 91C26 88 16 75 15 57Z', '#9A92CB') + S('M49 15C62 33 65 61 56 87', '#776EB0', 2.6) + S('M49 15C48 10 47 6 43 2', '#8A6A55', 3.4) + `<g transform="translate(-2 -4)">${leaf}</g>`,
};
const put = (k, x, y, size, rot, shade) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${size / 100}) translate(-50 -50)">${shade ? P('M20 90C36 80 92 78 108 86C114 96 86 106 60 105C36 105 14 100 20 90Z', shade, rot ? ` transform="rotate(${-rot} 50 50)"` : '') : ''}${fruit[k]}</g>`;
const mark = `<svg width="46" height="28" viewBox="0 0 46 28" aria-hidden="true">${put('plum', 32, 15, 25, 10)}${put('peach', 14, 15, 25, -6)}</svg>`;
const word = (x, y, t, size=24) => `<text x="${x}" y="${y}" font-size="${size}" fill="${INK}" text-anchor="middle" style="${SERIF.replace(/'/g, "&#39;")}">${t}</text>`;

const btn = `display: inline-flex; align-items: center; justify-content: center; min-height: 50px; padding: 0 24px; box-sizing: border-box; border: 0; border-radius: 8px; background: ${PLUM}; color: #FFFFFF; font-size: 16px; font-weight: 500; text-decoration: none; cursor: pointer`;
const quiet = `min-height: 44px; padding: 0; border: 0; background: none; color: ${PLUM}; font-size: 15px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer`;
const field = `width: 100%; height: 50px; box-sizing: border-box; padding: 0 14px; border: 1px solid #8D889B; border-radius: 8px; background: #FFFFFF; color: ${INK}; font-size: 16px`;
const brand = `<span style="display: inline-flex; align-items: center; gap: 10px; ${SERIF}; font-size: 18px; font-weight: 600; color: ${INK}">${mark}ML პროექტი</span>`;

// ---------- login: sorting fruit, with one on the wrong side ----------
const sh = '#EAD998';
const table1 = [['plum',96,118,118,-12],['plum2',262,72,104,18],['plum',420,150,126,8],['plum2',150,292,122,-20],['plum',318,270,106,28],['plum2',40,430,112,6],['plum',214,452,120,-8],['plum',586,46,100,-18],
 ['peach',640,268,146,8],['half',520,420,140,-14],['peach2',668,474,132,16],['peach',360,610,144,-10],['peach2',540,640,126,-22],['peach',690,690,140,14],['half',196,730,136,20],['peach2',410,778,122,6],['peach',18,760,124,-6],['plum',556,744,92,24]];
const loginArt = `<svg viewBox="0 0 720 800" preserveAspectRatio="xMidYMid slice" style="position: absolute; inset: 0; width: 100%; height: 100%" fill="none" role="img" aria-label="ნახატი: ხაზი ქლიავებს ატმებისგან ყოფს, ერთი ქლიავი კი ატმების მხარეს მოხვდა">
${table1.map(f => put(...f, sh)).join('\n')}
${S('M-10 628C64 612 108 566 178 556C262 545 318 520 372 452C424 386 446 318 506 250C560 188 640 166 734 122', INK, 3, ' stroke-dasharray="14 11"')}
</svg>`;
// ---------- register: labelled examples, then the unknown one ----------
const cells = [['peach','ატამი',-6],['plum','ქლიავი',8],['peach2','ატამი',10],['plum2','ქლიავი',-10],['half','ატამი',4],['plum','ქლიავი',-14],['peach','ატამი',12],['plum2','ქლიავი',6],['peach2','?',-8]];
const registerArt = `<svg viewBox="0 0 720 800" preserveAspectRatio="xMidYMax slice" style="position: absolute; inset: 0; width: 100%; height: 100%" fill="none" role="img" aria-label="ნახატი: წარწერიანი ატმები და ქლიავები, ბოლო ხილს წარწერის ნაცვლად კითხვის ნიშანი აქვს">
${cells.map(([k, t, rot], i) => { const x = 150 + (i % 3) * 210, y = 150 + Math.floor(i / 3) * 232; return put(k, x, y, 138, rot, '#C3D8C3') + word(x, y + (t === '?' ? 118 : 112), t, t === '?' ? 40 : 23); }).join('\n')}
${S('M478 535C520 512 628 514 654 538C680 566 676 716 648 738C616 756 510 754 484 732C462 706 460 566 486 530', '#C4593C', 3.5)}
</svg>`;
const input = (id, name, type, attrs='', hint='') => `<div style="display: flex; flex-direction: column; gap: 7px"><label for="${id}" style="font-size: 15px">${name}</label><input id="${id}" type="${type}"${attrs} style="${field}">${hint ? `<span id="${id}-hint" style="font-size: 14px; color: ${MUTED}">${hint}</span>` : ''}</div>`;
const auth = (file, title, lead, bg, art, fields, cta, foot) => writeFileSync(new URL(file, out), page(title, 1280, 800, `<div style="${SANS}; color: ${INK}; min-height: 100vh; display: flex; flex-wrap: wrap; background: ${PAPER}">
<div style="flex: 1.25 1 440px; min-height: 280px; position: relative; overflow: hidden; background: ${bg}">
${art}
</div>
<main style="flex: 1 1 360px; min-width: 0; box-sizing: border-box; padding: 40px clamp(24px, 6vw, 88px); display: flex; flex-direction: column; justify-content: center; gap: 28px">
${brand}
<div style="display: flex; flex-direction: column; gap: 10px; margin-top: 20px"><h1 style="margin: 0; ${SERIF}; font-size: clamp(30px, 3vw, 38px); line-height: 1.25; font-weight: 500">${title}</h1><p style="margin: 0; font-size: 16px; line-height: 1.65; color: ${MUTED}">${lead}</p></div>
<form style="display: flex; flex-direction: column; gap: 18px">
${fields}
<a href="Datasets.dc.html" style="${btn}; margin-top: 6px">${cta}</a>
</form>
<p style="margin: 0; font-size: 15px; color: ${MUTED}">${foot}</p>
</main>
</div>`));
const email = input('email', 'ელფოსტა', 'email', ' placeholder="name@example.com" autocomplete="email"');
auth('Main.dc.html', 'შესვლა', 'შენი მონაცემები იქ დაგხვდება, სადაც დატოვე.', BUTTER, loginArt, email + '\n' + input('pass', 'პაროლი', 'password', ' autocomplete="current-password"'), 'შესვლა', 'პირველად ხარ აქ? <a href="Register.dc.html">შექმენი ანგარიში</a>');
auth('Register.dc.html', 'რეგისტრაცია', 'ანგარიში გჭირდება, რომ მონაცემები შეინახო.', MINT, registerArt, input('name', 'სახელი', 'text', ' autocomplete="name"') + '\n' + email + '\n' + input('pass', 'პაროლი', 'password', ' autocomplete="new-password" aria-describedby="pass-hint"', 'მინიმუმ 8 სიმბოლო'), 'ანგარიშის შექმნა', 'უკვე გაქვს ანგარიში? <a href="Main.dc.html">შედი</a>');

// ---------- app shell ----------
const wrap = 'max-width: 1120px; margin: 0 auto; box-sizing: border-box; padding-left: 32px; padding-right: 32px';
const link = (href, t, on) => `<a href="${href}"${on ? ' aria-current="page"' : ''} style="display: inline-flex; align-items: center; min-height: 44px; font-size: 15px; color: ${INK}; ${on ? `text-decoration: underline; text-decoration-color: #EF9C87; text-decoration-thickness: 3px; text-underline-offset: 8px` : 'text-decoration: none'}">${t}</a>`;
const shell = inner => `<div style="${SANS}; color: ${INK}; min-height: 100vh; background: ${PAPER}">
<header style="${wrap}; padding-top: 20px; padding-bottom: 20px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 32px">
<a href="Datasets.dc.html" style="text-decoration: none; display: inline-flex; min-height: 44px; margin-right: 12px">${brand}</a>
<nav aria-label="მთავარი" style="display: flex; gap: 26px">${link('Datasets.dc.html', 'მონაცემები', true)}${link('#', 'მოდელები', false)}</nav>
<div style="margin-left: auto; display: flex; align-items: center; gap: 18px; font-size: 15px"><span style="color: ${MUTED}">name@example.com</span><a href="Main.dc.html" style="display: inline-flex; align-items: center; min-height: 44px">გასვლა</a></div>
</header>
<main style="${wrap}; padding-top: 36px; padding-bottom: 72px; display: flex; flex-direction: column; gap: 56px">
${inner}
</main>
</div>`;
const h1 = `margin: 0; ${SERIF}; font-size: clamp(30px, 3.2vw, 40px); line-height: 1.3; font-weight: 500`;
const h2 = `margin: 0; ${SERIF}; font-size: 22px; line-height: 1.45; font-weight: 500`;

// ---------- synthetic sample ----------
const rows = Array.from({ length: 200 }, () => {
  const h = 0.5 + 9.3 * (r() + r()) / 2, a = clamp(70 + (h - 5) * 2.5 + g() * 24, 35, 100), z = clamp(6.9 + g() * 1.8, 4, 9.5);
  const q = clamp(Math.round(h * 6 + a * 0.34 + (z - 7) * 1.5 + g() * 10), 5, 100);
  return { h: +h.toFixed(1), a: Math.round(a), z: +z.toFixed(1), q, p: q >= 51 };
});
const yes = rows.filter(d => d.p), no = rows.filter(d => !d.p);
const mean = (list, k) => list.reduce((t, d) => t + d[k], 0) / list.length;
const dot = (x, y, ok, R, t='') => ok
  ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R}" fill="#A5B1DC" stroke="#4A5B99" stroke-width="1.5">${t}</circle>`
  : `<path d="M${x.toFixed(1)} ${(y-R*1.2).toFixed(1)}l${(R*1.2).toFixed(1)} ${(R*2.1).toFixed(1)}h-${(R*2.4).toFixed(1)}z" fill="#F7BFA2" stroke="#B9502F" stroke-width="1.5" stroke-linejoin="round">${t}</path>`;
const icon = ok => `<svg width="16" height="16" viewBox="0 0 16 16" style="flex: none" aria-hidden="true">${dot(8, 8, ok, 5.5)}</svg>`;

// ---------- list ----------
const pic = (bg, inner, size=104) => `<svg width="${size}" height="${size}" viewBox="0 0 104 104" style="flex: none; display: block; background: ${bg}; border-radius: 6px" fill="none" aria-hidden="true">${inner}</svg>`;
const pencil = P('M80 28L87 32L66 70L58 76L59 66Z', '#F3CF72') + P('M59 66L66 70L58 76Z', INK) + P('M80 28L87 32L90 26C89 22 85 21 83 23Z', '#EF9C87');
const notebook = P('M26 24L70 18L78 80L33 87Z', '#FFFFFF') + P('M26 24L36 22.6L43 85.4L33 87Z', '#A5B1DC') + S('M47 36L65 33.6M48.500 47L66.500 44.600M50 58L62 56.300', '#8D889B', 2.6) + pencil;
const house = P('M0 82C22 74 70 76 104 83V104H0Z', '#B6CFAE') + P('M28 46L76 44L78 86L29 86Z', '#FFF6DE') + P('M66 24L73 24L73 40L66 36Z', '#C77560') + P('M20 49L50 20L85 46L77 50L51 30L28 52Z', '#E58F78') + P('M46 62L60 61.500L61 86L46.500 86Z', '#8291C6') + P('M33.500 55L42 54.600L42.300 64L33.800 64.300ZM65 54L73 53.700L73.300 63L65.300 63.300Z', '#A5B1DC');
const weather = P('M66 20C80 19 89 30 88 42C87 55 77 63 65 62C52 61 44 52 45 40C46 28 55 21 66 20Z', '#F5D27A') + P('M22 74C12 73 10 58 23 56C24 42 44 38 50 50C60 43 74 50 71 61C82 61 82 75 71 75Z', '#FFFFFF') + S('M32 83L28 92M48 83L44 92M64 83L60 92', '#8291C6', 3.4);
const small = (alt, inner) => `<svg width="168" height="84" viewBox="0 0 168 84" style="flex: none; display: block" fill="none" role="img" aria-label="${alt}">${inner}<path d="M1 82.500H167" stroke="#A9A4B4"></path></svg>`;
let flats = ''; for (let i = 0; i < 34; i++) { const x = 6 + i * 4.6 + r() * 5; flats += `<circle cx="${x.toFixed(1)}" cy="${clamp(72 - x * 0.36 + g() * 22, 6, 76).toFixed(1)}" r="3.6" fill="#B6CFAE" stroke="#4F7A54" stroke-width="1.2"></circle>`; }
let tl = ''; for (let i = 0; i <= 56; i++) tl += `${i ? 'L' : 'M'}${i * 3} ${(44 - 28 * Math.sin((i - 14) / 56 * 6.28) + g() * 9).toFixed(1)}`;
const item = (img, name, guess, n, c, date, chart, last) => `<li style="display: flex; flex-wrap: wrap; align-items: center; gap: 18px 24px; padding: 24px 0; border-bottom: ${last ? '0' : `1px solid ${LINE}`}">
${img}
<div style="flex: 1 1 230px; display: flex; flex-direction: column; gap: 6px"><h3 style="margin: 0; ${SERIF}; font-size: 21px; line-height: 1.4; font-weight: 500"><a href="Dataset.dc.html" style="color: ${INK}; text-decoration-color: #B8B3C2; text-decoration-thickness: 1px; text-underline-offset: 5px">${name}</a></h3><p style="margin: 0; font-size: 15px; line-height: 1.6">${guess}</p><p style="margin: 0; font-size: 14px; line-height: 1.6; color: ${MUTED}">${n} სტრიქონი, ${c} სვეტი<br>დამატებულია ${date}</p></div>
${chart}
</li>`;
const paper = `<div style="flex: 1 1 380px; min-width: 0; position: relative; padding: 6px 10px"><svg viewBox="0 0 500 330" style="display: block; width: 100%; height: auto" fill="none" role="img" aria-label="ფურცელზე დახატული გრაფიკი: მეტი მეცადინეობა, მეტი ჩაბარება">
${P('M30 30L470 12L486 296L44 318Z', '#EBC5C1')}${P('M22 22L464 8L478 288L36 308Z', '#FFFFFF')}
<g transform="rotate(-2 250 160)">${S('M74 44V262H438', '#A9A4B4', 1.6)}${rows.slice(0, 110).map(d => dot(74 + d.h / 10 * 366, 262 - (d.a - 30) / 70 * 205, d.p, 5.2)).join('')}
<text x="436" y="286" text-anchor="end" font-size="15" fill="${MUTED}">მეცადინეობის საათი</text><text x="74" y="34" font-size="15" fill="${MUTED}">დასწრება, %</text></g>
<g transform="translate(358 118) scale(1.5)">${pencil}</g>
</svg></div>`;
const LH = 1205;
writeFileSync(new URL('Datasets.dc.html', out), page('მონაცემები', 1280, LH, shell(`<div style="display: flex; flex-direction: column; gap: 24px">
<h1 style="${h1}">მონაცემები</h1>
<section style="background: ${ROSE}; box-sizing: border-box; padding: clamp(24px, 3.4vw, 44px); display: flex; flex-wrap: wrap; align-items: center; gap: 28px 40px">
<div style="flex: 1 1 320px; display: flex; flex-direction: column; align-items: flex-start; gap: 14px">
<p style="margin: 0; font-size: 15px; color: #5C5768">ბოლოს ამაზე მუშაობდი</p>
<h2 style="margin: 0; ${SERIF}; font-size: clamp(26px, 2.7vw, 34px); line-height: 1.3; font-weight: 500">სტუდენტების შედეგები</h2>
<p style="margin: 0; font-size: 16px; line-height: 1.7; max-width: 380px">რამდენს მეცადინეობდნენ, როგორ დადიოდნენ ლექციებზე, რამდენი ეძინათ და ჩააბარეს თუ ვერა.</p>
<p style="margin: 0; font-size: 14px; color: #5C5768">200 სტრიქონი, 5 სვეტი</p>
<a href="Dataset.dc.html" style="${btn}; margin-top: 8px">ცხრილის გახსნა</a>
</div>
${paper}
</section>
</div>
<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 40px 64px">
<section style="flex: 999 1 460px; min-width: 0">
<h2 style="${h2}">დანარჩენი ცხრილები</h2>
<ul style="margin: 4px 0 0; padding: 0; list-style: none">
${item(pic(MINT, house), 'ბინების ფასები', 'შეგიძლია გამოიცნო, რა ეღირება ბინა', 350, 7, '22.12.2026', small('ბინის ფართობი და ფასი ერთად იზრდება', flats))}
${item(pic(SKY, weather), 'ამინდის გაზომვები', 'შეგიძლია გამოიცნო ხვალინდელი ტემპერატურა', 365, 6, '20.12.2026', small('ტემპერატურა ერთი წლის განმავლობაში', P(tl + 'L168 82L0 82Z', SKY) + S(tl, '#5568A8', 2)), true)}
</ul>
<p style="margin: 10px 0 0; font-size: 14px; color: ${MUTED}">სამივე ცხრილი სანიმუშოა, რიცხვები მოგონილია.</p>
</section>
<section style="flex: 1 1 300px; box-sizing: border-box; background: ${BUTTER}; padding: 14px">
<div style="box-sizing: border-box; border: 2px dashed #A08B3C; padding: 24px 22px; display: flex; flex-direction: column; align-items: flex-start; gap: 14px">
<svg width="92" height="84" viewBox="0 0 92 84" fill="none" aria-hidden="true">${P('M12 10L58 5L76 22L82 74L19 81Z', '#FFFFFF') + P('M58 5L60 24L76 22Z', '#EADCA2') + S('M24 36L68 31M25.500 48L70 43M27 60L71 55M39 29L45 66M54 27L59 64', '#B8B3C2', 2)}${put('peach', 74, 66, 32, 10)}</svg>
<h2 style="${h2}">დაამატე შენი ცხრილი</h2>
<p style="margin: 0; font-size: 15px; line-height: 1.7">ჩააგდე აქ CSV ფაილი. პირველ სტრიქონში სვეტების სახელები უნდა ეწეროს.</p>
<button type="button" style="${btn}; margin-top: 4px">ფაილის არჩევა</button>
<p style="margin: 0; font-size: 14px; color: #5C5768">მაქსიმუმ 5 MB</p>
</div>
</section>
</div>`)));

// ---------- dataset ----------
const X = v => 44 + v / 10 * 580, Y = v => 312 - (v - 30) / 70 * 290;
const tx = `font-size="14" fill="${MUTED}"`;
const plot = `<svg viewBox="0 0 640 366" style="display: block; width: 100%; height: auto" role="img" aria-label="მეცადინეობის საათი და დასწრება; ნიშანი აჩვენებს, ჩააბარა თუ ვერ ჩააბარა">
${[40,60,80,100].map(v => `<path d="M44 ${Y(v).toFixed(1)}H630" stroke="${LINE}"></path><text x="34" y="${(Y(v)+5).toFixed(1)}" text-anchor="end" ${tx}>${v}</text>`).join('')}
${[0,2,4,6,8,10].map(v => `<text x="${X(v)}" y="334" text-anchor="middle" ${tx}>${v}</text>`).join('')}
<text x="334" y="360" text-anchor="middle" ${tx}>მეცადინეობის საათი</text>
${rows.map(d => dot(X(d.h), Y(d.a), d.p, 5.5, `<title>${ge(d.h)} სთ, დასწრება ${d.a}%, ქულა ${d.q}</title>`)).join('')}
</svg>`;
const key = (ok, t) => `<span style="display: inline-flex; align-items: center; gap: 8px">${icon(ok)}${t}</span>`;
const nYes = Math.round(yes.length / 10);
const crate = `<svg viewBox="0 0 320 262" style="display: block; width: 100%; max-width: 340px; height: auto" fill="none" role="img" aria-label="${nYes} ქლიავი და ${20 - nYes} ატამი: ${yes.length} სტუდენტმა ჩააბარა, ${no.length}-მა ვერა">
${Array.from({ length: 20 }, (_, i) => put(i < nYes ? 'plum' : 'peach', 32 + (i % 5) * 64, 34 + Math.floor(i / 5) * 65, 54, [-8, 6, 12, -4, 9, -12, 3][i % 7])).join('\n')}
</svg>`;
const tbl = (cols, body, min) => `<div style="overflow-x: auto"><table class="t" style="width: 100%; min-width: ${min}px; font-size: 15px; font-variant-numeric: tabular-nums">
<thead><tr>${cols.map((c, i) => `<th scope="col" style="width: ${c[1]}%; padding: 10px ${i === cols.length - 1 ? 0 : 14}px 10px ${i ? 14 : 0}px; text-align: ${c[2] ? 'right' : 'left'}; vertical-align: bottom; font-size: 14px; font-weight: 400; color: ${MUTED}; border-bottom: 1px solid #A9A4B4">${c[0]}</th>`).join('')}</tr></thead>
<tbody>
${body.map(row => `<tr>${row.map((v, i) => { const st = `padding: 13px ${i === cols.length - 1 ? 0 : 14}px 13px ${i ? 14 : 0}px; text-align: ${cols[i][2] ? 'right' : 'left'}; border-bottom: 1px solid ${LINE}`; return i ? `<td style="${st}">${v}</td>` : `<th scope="row" style="${st}; font-weight: 500">${v}</th>`; }).join('')}</tr>`).join('\n')}
</tbody></table></div>`;
const stat = (name, k) => {
  const v = rows.map(d => d[k]), lo = Math.min(...v), hi = Math.max(...v), B = 16, bins = Array(B).fill(0);
  v.forEach(x => bins[Math.min(B - 1, Math.floor((x - lo) / (hi - lo) * B))]++);
  const m = Math.max(...bins), y = mean(yes, k), n = mean(no, k), at = x => 8 + (x - lo) / (hi - lo) * 204;
  const hist = `<svg width="144" height="36" viewBox="0 0 176 36" preserveAspectRatio="none" style="display: block" role="img" aria-label="${name}: განაწილება">${bins.map((c, i) => { const h = Math.max(1.5, c / m * 35); return `<rect x="${i * 11}" y="${(36 - h).toFixed(1)}" width="9" height="${h.toFixed(1)}" fill="#B3AEBF"></rect>`; }).join('')}</svg>`;
  const gap = `<svg width="220" height="24" viewBox="0 0 220 24" style="display: block" fill="none" role="img" aria-label="${name}: ჩააბარა ${ge(y.toFixed(1))}, ვერ ჩააბარა ${ge(n.toFixed(1))}"><path d="M4 12H216" stroke="${LINE}" stroke-width="2"></path><path d="M${at(n).toFixed(1)} 12H${at(y).toFixed(1)}" stroke="#8D889B" stroke-width="3"></path>${dot(at(n), 12, false, 6)}${dot(at(y), 12, true, 6)}</svg>`;
  return [name, hist, gap, ge(y.toFixed(1)), ge(n.toFixed(1)), `${ge(lo)}–${ge(hi)}`];
};
const pick = (id, name, opts) => `<div style="display: flex; flex-direction: column; gap: 6px"><label for="${id}" style="${SERIF}; font-size: 20px; line-height: 1.4; font-weight: 500">${name}</label><select id="${id}" style="width: 100%; height: 50px; padding: 0 10px; border: 1px solid #7C87A8; border-radius: 8px; background: #FFFFFF; color: ${INK}; font-size: 16px; cursor: pointer">${opts.map(o => `<option>${o}</option>`).join('')}</select></div>`;
const check = (id, t) => `<label for="${id}" style="display: flex; align-items: center; gap: 12px; min-height: 40px; font-size: 16px; cursor: pointer"><input id="${id}" type="checkbox" checked="{{ ${id} }}" onChange="{{ ${id}t }}" style="width: 20px; height: 20px; margin: 0; accent-color: ${PLUM}">${t}</label>`;
const DH = 2302;
writeFileSync(new URL('Dataset.dc.html', out), page('სტუდენტების შედეგები', 1280, DH, shell(`<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 20px 28px">
${pic(ROSE, notebook, 112)}
<div style="flex: 1 1 300px; display: flex; flex-direction: column; gap: 6px"><h1 style="${h1}">სტუდენტების შედეგები</h1><p style="margin: 0; font-size: 16px; line-height: 1.6; color: ${MUTED}">სანიმუშო ცხრილი: 200 სტუდენტი, 5 სვეტი</p></div>
<button type="button" style="${quiet}">ცხრილის წაშლა</button>
</div>
<div style="display: flex; flex-wrap: wrap; align-items: stretch; gap: 40px 56px">
<section style="flex: 999 1 460px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
<h2 style="${h2}">ვინც მეტს მეცადინეობს, უფრო ხშირად აბარებს</h2>
<div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 24px; font-size: 15px"><span style="color: ${MUTED}">დასწრება, %</span><span style="display: inline-flex; flex-wrap: wrap; gap: 4px 22px">${key(true, 'ჩააბარა')}${key(false, 'ვერ ჩააბარა')}</span></div>
${plot}
</section>
<section style="flex: 1 1 300px; box-sizing: border-box; background: ${MINT}; padding: 30px 28px; display: flex; flex-direction: column; justify-content: space-between; gap: 22px">
<h2 style="${h2}">200 სტუდენტიდან <span style="white-space: nowrap">${yes.length}-მა</span> ჩააბარა, <span style="white-space: nowrap">${no.length}-მა</span> ვერა</h2>
${crate}
<p style="margin: 0; font-size: 14px; line-height: 1.6; color: #55525F">ერთი ხილი დაახლოებით 10 სტუდენტია. ქლიავმა ჩააბარა, ატამმა ვერა.</p>
</section>
</div>
<section style="display: flex; flex-direction: column; gap: 12px">
<h2 style="${h2}">რით განსხვავდებიან ისინი, ვინც ჩააბარა</h2>
<p style="margin: 0; font-size: 16px; line-height: 1.7; max-width: 640px">რაც უფრო შორსაა ნიშნები ერთმანეთისგან, მით მეტად ეხმარება ეს სვეტი მოდელს.</p>
${tbl([['სვეტი',20],['ყველა ერთად',17],['ორი ჯგუფის საშუალო',25],['ჩააბარა',11,1],['ვერ ჩააბარა',13,1],['უმცირესი–უდიდესი',14,1]], [stat('მეცადინეობის საათი','h'), stat('დასწრება, %','a'), stat('ძილის საათი','z'), stat('ქულა','q')], 900)}
</section>
<section style="box-sizing: border-box; background: ${SKY}; padding: clamp(24px, 3.4vw, 44px); display: flex; flex-direction: column; gap: 30px">
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px 24px"><svg width="150" height="56" viewBox="0 0 150 56" fill="none" aria-hidden="true">${put('peach', 26, 29, 48, -6)}${put('plum', 76, 29, 48, 8)}<text x="124" y="44" font-size="42" fill="${INK}" text-anchor="middle">?</text></svg><h2 style="margin: 0; ${SERIF}; font-size: 28px; line-height: 1.35; font-weight: 500">ახლა მოდელმა სცადოს</h2></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 32px 44px; align-items: start">
${pick('target', 'გამოიცნოს', ['ჩააბარა თუ ვერა', 'რა ქულა მიიღო'])}
<fieldset style="margin: 0; padding: 0; border: 0; min-width: 0"><legend style="padding: 0; margin-bottom: 4px; ${SERIF}; font-size: 20px; line-height: 1.4; font-weight: 500">ამ სვეტებით</legend>
${check('f1', 'მეცადინეობის საათი')}
${check('f2', 'დასწრება')}
${check('f3', 'ძილის საათი')}
${check('f4', 'ქულა')}
<p style="margin: 4px 0 0; font-size: 14px; line-height: 1.6; color: #55525F">ქულას ნუ მისცემ: ჩაბარებას ზუსტად ის წყვეტს და გამოსაცნობი აღარაფერი დარჩება.</p>
</fieldset>
<div style="display: flex; flex-direction: column; gap: 22px">${pick('algo', 'ამ მეთოდით', ['ლოგისტიკური რეგრესია', 'გადაწყვეტილების ხე', 'k უახლოესი მეზობელი'])}
<button type="button" style="${btn}">მოდელის გაწვრთნა</button>
<p style="margin: 0; font-size: 14px; line-height: 1.6; color: #55525F">160 სტუდენტზე ისწავლის, დარჩენილ 40-ზე შემოწმდება.</p></div>
</div>
</section>
<section style="display: flex; flex-direction: column; gap: 12px">
<h2 style="${h2}">პირველი სტრიქონები</h2>
${tbl([['მეცადინეობის საათი',24],['დასწრება, %',19,1],['ძილის საათი',19,1],['ქულა',16,1],['შედეგი',22]], rows.slice(0, 6).map(d => [ge(d.h.toFixed(1)), d.a, ge(d.z.toFixed(1)), d.q, `<span style="display: inline-flex; align-items: center; gap: 8px">${icon(d.p)}${d.p ? 'ჩააბარა' : 'ვერ ჩააბარა'}</span>`]), 640)}
<button type="button" style="${quiet}; align-self: flex-start">ყველა 200 სტრიქონის ნახვა</button>
</section>`), `state = { f1: true, f2: true, f3: true, f4: false };
renderVals() {
const v = { ...this.state };
for (const k of ['f1', 'f2', 'f3', 'f4']) v[k + 't'] = () => this.setState((s) => ({ [k]: !s[k] }));
return v;
}`));
const idx = new URL('canvas.json', out), c = JSON.parse(readFileSync(idx)); c.boards['Dataset.dc.html'].h = DH; c.boards['Datasets.dc.html'].h = LH; writeFileSync(idx, JSON.stringify(c, null, 1));
