import { buildTable } from './csv.js';
import { createRandom } from './random.js';
import { insertDataset } from './store.js';

// Invented numbers, marked as samples in the interface.
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const make = (count, row) => Array.from({ length: count }, (_, i) => row(i));

function students() {
  const random = createRandom(7);
  return make(200, () => {
    const hours = 0.5 + (9.3 * (random() + random())) / 2;
    const attendance = clamp(70 + (hours - 5) * 2.5 + random.normal() * 12, 35, 100);
    const sleep = clamp(6.9 + random.normal() * 0.9, 4, 9.5);
    const score = clamp(Math.round(hours * 6 + attendance * 0.34 + (sleep - 7) * 1.5 + random.normal() * 5), 5, 100);
    return [hours.toFixed(1), Math.round(attendance), sleep.toFixed(1), score, score >= 51 ? 'ჩააბარა' : 'ვერ ჩააბარა'];
  });
}

function flats() {
  const random = createRandom(21);
  const districts = [['ვაკე', 1500], ['საბურთალო', 1150], ['გლდანი', 700], ['ისანი', 850]];
  return make(350, () => {
    const [district, price] = districts[Math.floor(random() * districts.length)];
    const area = Math.round(35 + random() * 105);
    const rooms = clamp(Math.round(area / 32 + random.normal() * 0.4), 1, 5);
    const floor = 1 + Math.floor(random() * 16);
    const year = 1965 + Math.floor(random() * 60);
    const metro = 0.2 + random() * 3.8;
    const total = area * (price + (year - 1995) * 6 - metro * 45) * (1 + random.normal() * 0.07);
    return [area, rooms, floor, district, year, metro.toFixed(1), Math.round(total / 100) * 100];
  });
}

function weather() {
  const random = createRandom(5);
  let drift = 0;
  const days = make(366, (i) => {
    drift = drift * 0.75 + random.normal() * 1.9;
    const temperature = 13.5 - 11.5 * Math.cos(((i - 20) / 365) * 2 * Math.PI) + drift;
    const humidity = clamp(66 - drift * 2.5 + random.normal() * 9, 25, 100);
    const pressure = 1016 - drift * 0.8 + random.normal() * 4;
    const rain = humidity > 72 && random() < 0.7 ? (humidity - 70) * random() * 0.7 : 0;
    return [i + 1, temperature.toFixed(1), Math.round(humidity), Math.round(pressure), rain.toFixed(1)];
  });
  return days.slice(0, 365).map((day, i) => [...day, days[i + 1][1]]);
}

const SAMPLES = [
  {
    name: 'ამინდის გაზომვები', icon: 'weather', target: 'ხვალინდელი ტემპერატურა',
    about: 'ერთი წლის ტემპერატურა, ტენიანობა, წნევა და ნალექი. შეგიძლია გამოიცნო ხვალინდელი ტემპერატურა.',
    columns: ['დღე', 'ტემპერატურა', 'ტენიანობა, %', 'წნევა', 'ნალექი, მმ', 'ხვალინდელი ტემპერატურა'], rows: weather,
  },
  {
    name: 'ბინების ფასები', icon: 'house', target: 'ფასი, $',
    about: 'ფართობი, სართული, უბანი და მანძილი მეტრომდე. შეგიძლია გამოიცნო, რა ეღირება ბინა.',
    columns: ['ფართობი, მ²', 'ოთახები', 'სართული', 'უბანი', 'აშენების წელი', 'მეტრომდე, კმ', 'ფასი, $'], rows: flats,
  },
  {
    name: 'სტუდენტების შედეგები', icon: 'notebook', target: 'შედეგი',
    about: 'რამდენს მეცადინეობდნენ, როგორ დადიოდნენ ლექციებზე, რამდენი ეძინათ და ჩააბარეს თუ ვერა.',
    columns: ['მეცადინეობის საათი', 'დასწრება, %', 'ძილის საათი', 'ქულა', 'შედეგი'], rows: students,
  },
];

export async function addSamples(db, userId) {
  const existing = await db.collection('datasets').distinct('name', { userId, sample: true });
  const missing = SAMPLES.filter(({ name }) => !existing.includes(name));
  await Promise.all(missing.map(({ rows, columns, ...info }) => insertDataset(db, userId, { ...info, sample: true, table: buildTable(columns, rows()) })));
}
